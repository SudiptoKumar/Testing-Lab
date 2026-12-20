import { randomUUID, createHash } from "node:crypto";
import { mkdir, readdir, readFile, writeFile, rename, open, rm, lstat, statfs, link, copyFile } from "node:fs/promises";
import { join } from "node:path";
import { constants, createReadStream } from "node:fs";
import { AppError, fail, apkUrl, downloadApk } from "./apk-download.mjs";

import { APK_MAX_BYTES as MAX_APK, APK_CHUNK_BYTES as CHUNK_SIZE, installFinished as terminal } from "./apps-protocol.mjs";
import { LOCAL_SERVER_URL, localServerUrls } from "./links-protocol.mjs";
// Keep runner consumers compatible with the existing export names.
export { MAX_APK, CHUNK_SIZE };
const RESERVE = 1024 * 1024 * 1024;
// A URL install reserves MAX_APK before it knows the size, so the quota must hold at least one
// MAX_APK, or every URL install fails with staging_full. Two leave room for one abandoned file.
const STAGING_QUOTA = 2 * MAX_APK;
const validPackage = (value) =>
  typeof value === "string" && /^[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z][A-Za-z0-9_]*)+$/.test(value) && value.length <= 255;
const validId = (value) => typeof value === "string" && /^[0-9a-f-]{36}$/.test(value);
const validSha = (value) => typeof value === "string" && /^[0-9a-f]{64}$/.test(value);
/**
 * Reuse of the last installed APK.
 *
 * Agents often install the same build again, for example to test from a fresh start. Each chunked upload
 * passes through Emuly's server, so a repeat costs the same transfer as the first one. The runner keeps
 * the last APK that installed, named by its SHA-256, in cache/. A create request may send `sha256`. If it
 * matches the kept copy, the operation answers `cached: true` and a hint: `complete` with no chunks
 * installs the kept copy. The agent decides: it may still send every chunk, and then nothing changes.
 * `complete` hashes the staged file in both cases, and a declared sha256 must match it.
 * Only one APK is kept, so the cache never holds more than MAX_APK. stagingSpace counts it and drops
 * it first when a new install needs the room.
 */
const CACHE_HINT =
  "This APK is already on the phone. Call complete now to install it without sending chunks. Send the chunks only if you need a fresh upload of the file.";

const errors = [
  [
    /INSTALL_FAILED_VERIFICATION_TIMEOUT/,
    "android_verification_timeout",
    "Android timed out during installation. Refresh apps before retrying.",
  ],
  [
    /INSTALL_FAILED_VERIFICATION_FAILURE/,
    "android_verification_failed",
    "The APK passed lab inspection, but Android rejected it. Review the device policy and install logs.",
  ],
  [
    /INSTALL_PARSE_FAILED_NO_CERTIFICATES|INSTALL_PARSE_FAILED_CERTIFICATE_ENCODING/,
    "android_certificate",
    "Android could not validate the APK certificate. Recheck the signed build.",
  ],
  [
    /INSTALL_FAILED_INVALID_APK|INSTALL_PARSE_FAILED_BAD_MANIFEST/,
    "android_invalid_apk",
    "Android rejected the package format. Choose a complete standalone APK.",
  ],
  [
    /INSTALL_FAILED_TEST_ONLY/,
    "android_test_only",
    "Android marked this build as test-only. Use a signed standalone build for this phone.",
  ],
  [
    /UPDATE_INCOMPATIBLE|INCONSISTENT_CERTIFICATES/,
    "signature_mismatch",
    "Android rejected a certificate mismatch. Choose an update signed by the installed app’s key. Its data was kept.",
  ],
  [
    /VERSION_DOWNGRADE/,
    "version_downgrade",
    "This APK is older than the installed app. Its data was kept. Choose a newer version.",
  ],
  [/INSUFFICIENT_STORAGE|ENOSPC/, "storage_full", "The phone does not have enough free storage."],
  [
    /NO_MATCHING_ABIS|CPU_ABI_INCOMPATIBLE/,
    "unsupported_abi",
    "This APK does not support this phone's processor. Try a universal APK.",
  ],
  [/OLDER_SDK|NEWER_SDK|DEPRECATED_SDK/, "unsupported_sdk", "This APK does not support this Android version."],
  [/MISSING_SPLIT/, "split_apk", "Choose a standalone or universal APK. Split APK sets are not supported."],
];

/** Runs one install step and logs how long it took, also when it fails. */
async function timed(id, step, work) {
  const startedAt = performance.now();
  try {
    return await work();
  } finally {
    process.stdout.write(`[apk-install] id=${id} step=${step} ms=${Math.round(performance.now() - startedAt)}\n`);
  }
}

function safeFailure(error) {
  if (error instanceof AppError) return { errorCode: error.code, message: error.message };
  const detail = `${error?.stdout ?? ""} ${error?.stderr ?? ""} ${error?.message ?? ""}`;
  const known = errors.find(([pattern]) => pattern.test(detail));
  return known
    ? { errorCode: known[1], message: known[2] }
    : { errorCode: "install_failed", message: "The APK could not be installed. Check the file and try again." };
}

// Keep these checks in apps.mjs. The Codespace setup copies an explicit allowlist of files.
// Command output may contain arbitrary file data. Return and log only fixed reasons.
const INPUT = "/input.apk";
const ANALYZER = "/sdk/cmdline-tools/latest/bin/apkanalyzer";
const BUILD_MISSING = "The lab cannot find Android Build Tools. Update the phone setup and try again.";
const CHANGED_KEYS =
  "Signing certificates differ between APK schemes. This lab requires the same signer across schemes, including after key rotation.";
const TOOL_FAILURES = [
  [
    /OutOfMemoryError|Cannot allocate memory|Could not reserve enough space|insufficient memory|unable to create native thread/i,
    "apk_memory",
    "The verifier ran out of memory. Free resources on the cloud phone and retry.",
  ],
  [
    /Error loading java.security|Could not create the Java Virtual Machine|UnsupportedClassVersionError|Could not initialize class|NoClassDefFoundError|Invalid JAVA_HOME/i,
    "apk_java",
    "The lab could not start its Java verification tools. Update the phone setup.",
  ],
  [
    /bwrap: (?!execvp)|prlimit:|Operation not permitted/i,
    "isolation_unavailable",
    "The lab cannot start isolated APK inspection. Update the phone setup and retry.",
  ],
  [
    /No such file or directory|(?:apksigner|aapt2|java|jarfile|executable|command) (?:was )?not found|Permission denied|Unable to access jarfile|can't find apksigner.jar|Could not find or load main class/i,
    "tools_unavailable",
    BUILD_MISSING,
  ],
];
const SIGNATURE_FAILURES = [
  [
    /public key mismatch between certificate and signature record|public key.*does not match/i,
    "apk_signer_mismatch",
    "The certificate and APK signature use different keys. Select the original signed APK.",
  ],
  [
    /digest mismatch|integrity check failed|did not verify against|digest of .* does not match/i,
    "apk_integrity",
    "The signed content has changed or is damaged. Upload the original signed build again.",
  ],
  [
    /signers? differ|different signer|different certificate|signature[s]? do not match|mismatch.*signer|signer.*mismatch|not signed by .*signer|signer.*not a signer|inconsistent signing|multiple signers.*v3/i,
    "apk_signer_mismatch",
    CHANGED_KEYS,
  ],
  [
    /signature stripped|signature.*missing|signature.*not found|signature.*not present|indicates.*signed.*but|no such signature/i,
    "apk_scheme_missing",
    "A required APK signature is missing. Export the complete signed APK again.",
  ],
  [
    /Missing META-INF\/MANIFEST\.MF|No JAR signatures|No signers found|No signatures found|No signature-related files/i,
    "apk_unsigned",
    "No usable APK signature was found. Choose a signed standalone APK.",
  ],
  [
    /Missing AndroidManifest.xml|AndroidManifest.xml.*(?:missing|not found)|Failed to determine.*minimum.*SDK|MinSdkVersionException/i,
    "apk_manifest",
    "Android could not read the app manifest. Choose a standalone APK, not a bundle or split set.",
  ],
  [
    /ZipException|not (?:a )?ZIP|end of central directory|Malformed APK|ApkFormatException|ZipFormatException/i,
    "apk_archive",
    "The file is not a readable APK archive. Check the download and upload the complete APK.",
  ],
];

function labFailure(error) {
  if (error?.code === "ERR_CHILD_PROCESS_STDIO_MAXBUFFER")
    return ["apk_output_limit", "The inspection output exceeded the lab limit. Ask the lab owner to check the build tools."];
  if (error?.signal === "SIGKILL")
    return ["apk_process_killed", "The lab stopped the verifier before it finished. Check available resources and retry."];
  if (error?.killed || error?.code === "ETIMEDOUT" || error?.signal === "SIGXCPU")
    return ["apk_timeout", "The lab ran out of time while checking the APK. Retry on an idle phone."];
  if (["ENOENT", "EACCES"].includes(error?.code)) return ["tools_unavailable", BUILD_MISSING];
  const text = errorText(error);
  const known = TOOL_FAILURES.find(([pattern]) => pattern.test(text));
  return known?.slice(1);
}

function errorText(error) {
  return [error?.stderr, error?.stdout, error?.message]
    .map((value) => String(value ?? "").slice(0, 8192))
    .join("\n")
    .replace(/^Picked up JAVA_TOOL_OPTIONS:.*$/gm, "");
}

function failInspection(error, step) {
  if (error instanceof AppError) throw error;
  const text = errorText(error);
  const signature = SIGNATURE_FAILURES.find(([pattern]) => pattern.test(text));
  const infrastructure = labFailure(error);
  if (infrastructure) fail(503, infrastructure[0], infrastructure[1]);
  if (step === "isolation")
    fail(503, "isolation_unavailable", "The lab could not start its isolated verifier. Restart the phone and retry.");
  if (signature) fail(400, signature[1], signature[2]);
  if (step === "metadata")
    fail(400, "apk_metadata", "Both Android tools failed to read the package details. Check that the APK is standalone.");
  if (step === "signature" && /DOES NOT VERIFY|Failed to verify|ERROR:/i.test(text)) {
    fail(400, "apk_signature_invalid", "Android rejected the signing data. Check the original build with apksigner verify.");
  }
  fail(503, "apk_tool_error", "The lab could not complete APK inspection. Retry and report this code if it persists.");
}

function audit(id, step, code, extra = "") {
  process.stderr.write(`[apk-check] id=${id} step=${step} reason=${code}${extra}\n`);
}

async function checked(record, step, work) {
  try {
    return await work();
  } catch (error) {
    try {
      failInspection(error, step);
    } catch (failure) {
      const status = Number.isInteger(error?.code) ? ` exit=${error.code}` : "";
      audit(record.id, step, failure.code, status);
      throw failure;
    }
  }
}

async function buildTools(sdk) {
  const choices = (await readdir(join(sdk, "build-tools")))
    .filter((name) => /^\d+(?:\.\d+){1,2}$/.test(name))
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
  if (!choices.length) fail(503, "tools_unavailable", BUILD_MISSING);
  const chosen = choices.includes("36.0.0") ? "36.0.0" : choices.at(-1);
  return `/sdk/build-tools/${chosen}`;
}

// Only successful apksigner processes reach here. An incomplete or inconsistent report fails closed.
// Compare complete certificate sets, independent of order. Never use DN text as an identity.
function signerReport(report) {
  const count = Number(report.match(/^Number of signers: (\d+)\s*$/m)?.[1]);
  const digests = [...report.matchAll(/^Signer #(\d+) certificate SHA-256 digest: ([a-f0-9]{64})\r?$/gim)];
  const schemes = new Set([...report.matchAll(/^Verified using v([\d.]+) scheme [^\r\n]*: true\r?$/gm)].map((m) => m[1]));
  if (
    !/^Verifies\r?$/m.test(report) ||
    !schemes.size ||
    !count ||
    count !== digests.length ||
    digests.some(([, index], i) => Number(index) !== i + 1)
  ) {
    fail(
      503,
      "apk_signer_report",
      "The Android verifier returned incomplete signer details. Update the lab tools and retry.",
    );
  }
  return {
    schemes,
    identity: digests
      .map((m) => m[2].toLowerCase())
      .sort((a, b) => a.localeCompare(b, "en"))
      .join(","),
  };
}

async function hasJarSignature(sandbox) {
  try {
    const names = await sandbox("/usr/bin/unzip", ["-Z1", INPUT, "META-INF/*.SF"]);
    return /^META-INF\/[^/\r\n]+\.SF\r?$/im.test(names);
  } catch (error) {
    // Info-ZIP status 11 means the member pattern had no matches.
    if (error?.code === 11) return false;
    throw error;
  }
}

async function verifySignatures(sandbox, tools) {
  const check = async (range = []) =>
    signerReport(await sandbox(`${tools}/apksigner`, ["-JXmx256M", "verify", "--verbose", "--print-certs", ...range, INPUT]));
  // First run Android's normal, unrestricted verification. Never recover from its failure.
  const main = await check();
  const jar = main.schemes.has("1") || (await hasJarSignature(sandbox));
  // A higher minSdk can skip a present JAR signature. Inspect actual signing identities
  // across Android generations, without requiring a v1 block on a modern-only APK.
  const probes = [];
  if (jar && (!main.schemes.has("1") || main.schemes.size > 1)) probes.push("23");
  if ((jar || main.schemes.has("2")) && (main.schemes.has("3") || main.schemes.has("3.1"))) probes.push("24");
  if (main.schemes.has("3") && main.schemes.has("3.1")) probes.push("28");
  for (const api of probes) {
    const result = await check(["--min-sdk-version", api, "--max-sdk-version", api]);
    if (result.identity !== main.identity) fail(400, "apk_signer_changed", CHANGED_KEYS);
  }
}

function packageMetadata(packageId, versionCode, minimum, testOnly, split) {
  if (split) fail(400, "split_apk", "This file is a split APK. Choose a standalone or universal build.");
  if (!validPackage(packageId) || !/^\d{1,32}$/.test(versionCode ?? "")) {
    fail(400, "apk_package", "The APK has an invalid package name or version code. Export a standalone APK.");
  }
  if (!/^\d+$/.test(minimum ?? "") || !Number.isSafeInteger(Number(minimum)) || Number(minimum) < 1) {
    fail(400, "apk_sdk_unknown", "The APK does not declare a readable minimum Android API level. Check the manifest.");
  }
  if (Number(minimum) > 36)
    fail(400, "unsupported_sdk", "This APK requires a newer Android version. Choose a build that supports API 36.");
  return { packageId, versionCode, testOnly };
}

async function analyzerMetadata(sandbox) {
  const analyze = (args) => sandbox(ANALYZER, [...args, INPUT]);
  const [id, version] = (await analyze(["apk", "summary"])).trim().split(/\s+/);
  const minimum = (await analyze(["manifest", "min-sdk"])).trim();
  const xml = await analyze(["manifest", "print"]);
  if (!/<manifest\b/.test(xml) || !/<application\b/.test(xml)) throw new Error("Missing manifest output");
  const testOnly = /<application\b[^>]*\bandroid:testOnly\s*=\s*["']true["']/.test(xml);
  const split = /<manifest\b[^>]*\ssplit=["'][^"']+["']|android:isSplitRequired=["']true["']/.test(xml);
  return packageMetadata(id, version, minimum, testOnly, split);
}

// The native SDK reader handles failures in the Java analyzer. Its output never substitutes for a signature.
async function nativeMetadata(sandbox, tools) {
  const dump = (args) => sandbox(`${tools}/aapt2`, ["dump", ...args, INPUT]);
  const badging = await dump(["badging"]);
  const tree = await dump(["xmltree", "--file", "AndroidManifest.xml"]);
  const pkg = badging.match(/^package: name='([^']+)' versionCode='(\d+)'/m);
  const minimum = badging.match(/^(?:minSdkVersion|sdkVersion):'(\d+)'/m)?.[1];
  if (!/\bE: manifest\b/.test(tree) || !/\bE: application\b/.test(tree)) {
    fail(400, "apk_manifest", "The Android manifest is incomplete. Export a standalone APK.");
  }
  const split = /(?:^package: .*? split='[^']+'|^\s*A: split="[^"]+"|:isSplitRequired\([^)]*\)=true)/m.test(
    badging + "\n" + tree,
  );
  const testOnly = /:testOnly\([^)]*\)=true\b/.test(tree);
  return packageMetadata(pkg?.[1], pkg?.[2], minimum, testOnly, split);
}

async function inspectMetadata(record, sandbox, tools) {
  try {
    return await analyzerMetadata(sandbox);
  } catch (error) {
    if (error instanceof AppError && !["apk_package", "apk_sdk_unknown"].includes(error.code)) throw error;
    const reason = error instanceof AppError ? error.code : (labFailure(error)?.[0] ?? "analyzer_failed");
    if (reason === "isolation_unavailable") throw error;
    audit(record.id, "metadata", reason, " retry=aapt2");
    return nativeMetadata(sandbox, tools);
  }
}

/**
 * Durable runner-owned operations. All paths derive from generated IDs, never filenames.
 * @param {{ root: string, sdk: string, run: Function, adb: Function, exclusive: Function, booted: Function, onChange?: (view: {stage: string, seq: number}) => void }} deps
 */
export async function createApps({ root, sdk, run, adb, exclusive, booted, onChange }) {
  await mkdir(root, { recursive: true, mode: 0o700 });
  const rootInfo = await lstat(root);
  if (!rootInfo.isDirectory() || rootInfo.isSymbolicLink()) throw new Error("Invalid app staging directory");
  const records = new Map();
  const jobs = new Map();
  let stopping = false;
  let mutation = Promise.resolve();
  /** @template T @param {() => Promise<T>} work @returns {Promise<T>} */
  const locked = (work) => {
    const result = mutation.then(work);
    mutation = result.catch(() => {});
    return result;
  };
  const dir = (id) => {
    if (!validId(id)) fail(404, "not_found", "Installation not found.");
    return join(root, id);
  };
  const file = (id) => join(dir(id), "source.apk");
  const save = async (record) => {
    // seq lives in operation.json, so it keeps rising after a restart and Emuly drops older pushes.
    record.seq = (record.seq ?? 0) + 1;
    record.updatedAt = new Date().toISOString();
    const target = join(dir(record.id), "operation.json");
    await writeFile(`${target}.new`, JSON.stringify(record), { mode: 0o600, flag: "w" });
    await rename(`${target}.new`, target);
    // Push is only a hint for Emuly, so a fault here must never break an install.
    try {
      onChange?.(view(record));
    } catch {}
  };
  const get = (id) => {
    dir(id);
    const record = records.get(id);
    if (!record) fail(404, "not_found", "Installation not found.");
    return record;
  };
  const view = (record) => {
    const result = { ...record };
    delete result.key;
    delete result.fingerprint;
    delete result.chunks;
    delete result.declaredSha;
    return { ...result, canCancel: ["uploading", "downloading", "validating"].includes(record.stage) };
  };
  const space = async (extra) => {
    const info = await statfs(root);
    if (info.bavail * info.bsize < RESERVE + extra)
      fail(507, "storage_full", "The phone needs more free disk space before installation.");
  };
  const cacheDir = join(root, "cache");
  const cached = (sha) => join(cacheDir, `${sha}.apk`);
  /** The kept APK, or null. */
  const keptApk = async () => {
    try {
      const name = (await readdir(cacheDir)).find((item) => /^[0-9a-f]{64}\.apk$/.test(item));
      if (!name) return null;
      const info = await lstat(join(cacheDir, name));
      return info.isFile() ? { sha256: name.slice(0, 64), size: info.size } : null;
    } catch (error) {
      if (error.code === "ENOENT") return null;
      throw error;
    }
  };
  const dropCache = () => rm(cacheDir, { recursive: true, force: true });
  /** After a success, keep the staged APK as the one cached copy. A failure here never fails the install. */
  const keep = async (record) => {
    if (!validSha(record.sha256)) return;
    try {
      await dropCache();
      await mkdir(cacheDir, { mode: 0o700 });
      await rename(file(record.id), cached(record.sha256));
    } catch {
      audit(record.id, "cache", "cache_unavailable");
    }
  };
  const stagingSpace = async (extra) => {
    let used = 0;
    const kept = await keptApk();
    if (kept) {
      if (kept.size + extra > STAGING_QUOTA) await dropCache();
      else used += kept.size;
    }
    for (const item of await readdir(root, { withFileTypes: true })) {
      if (!item.isDirectory() || !validId(item.name)) continue;
      try {
        used += (await lstat(file(item.name))).size;
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
      }
    }
    if (used + extra > STAGING_QUOTA)
      fail(507, "staging_full", "APK staging is full. Remove abandoned installation files before retrying.");
  };
  const source = async (id) => {
    const handle = await open(file(id), constants.O_RDWR | constants.O_NOFOLLOW);
    if (!(await handle.stat()).isFile()) {
      await handle.close();
      fail(400, "invalid_apk", "Invalid staged APK.");
    }
    return handle;
  };
  const cleanupSource = (record) => rm(file(record.id), { force: true });
  const finish = async (record, stage, failure = {}) => {
    record.stage = stage;
    if (failure.errorCode) {
      audit(record.id, stage, failure.errorCode);
      failure = { ...failure, message: `${failure.message} [${failure.errorCode}]` };
    }
    Object.assign(record, failure);
    await save(record);
    await cleanupSource(record);
  };
  const guardReady = async () => {
    if (stopping || !(await booted())) fail(409, "not_ready", "Start the phone before installing apps.");
  };
  async function inventory() {
    await guardReady();
    const output = await adb(["shell", "pm", "list", "packages", "-3", "--show-versioncode"]);
    const launchable = new Set((await launcherComponents()).map((component) => component.split("/")[0]));
    const apps = [];
    for (const line of output.split("\n")) {
      const match = line.trim().match(/^package:(\S+)(?:\s+versionCode:(\d+))?$/);
      if (!match || !validPackage(match[1])) continue;
      apps.push({ packageId: match[1], versionCode: match[2] ?? null, launchable: launchable.has(match[1]) });
    }
    return { apps: apps.sort((a, b) => a.packageId.localeCompare(b.packageId)), fetchedAt: new Date().toISOString() };
  }
  /**
   * Launcher activities as package/activity, in Android's order. inventory and open both use it, so an app
   * that the list shows as launchable can be opened. Not resolve-activity: for an app with two launcher
   * activities it returns Android's chooser (ResolverActivity), not one of the app's activities.
   */
  async function launcherComponents(packageId) {
    const output = await adb([
      "shell",
      "cmd",
      "package",
      "query-activities",
      "--components",
      "--user",
      "0",
      "-a",
      "android.intent.action.MAIN",
      "-c",
      "android.intent.category.LAUNCHER",
      ...(packageId ? [packageId] : []),
    ]);
    return output
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => /^[A-Za-z0-9_.$]+\/[A-Za-z0-9_.$]+$/.test(line));
  }
  async function installedVersion(packageId) {
    const output = await adb(["shell", "pm", "list", "packages", "--show-versioncode", packageId]);
    return (
      output
        .split("\n")
        .map((line) => line.trim().match(/^package:(\S+)\s+versionCode:(\d+)$/))
        .find((match) => match?.[1] === packageId)?.[2] ?? null
    );
  }
  // Each step logs its time, so a slow install shows which step was slow.
  async function inspect(record) {
    const sandbox = await timed(record.id, "file_checks", () => checkFile(record));
    record.priorVersionCode = await timed(record.id, "package_lookup", () => installedVersion(record.packageId));
    await timed(record.id, "server_url_scan", () => scanServerUrls(record, sandbox));
  }
  // APK parsers run without network, home, credentials or writable SDK access.
  // Returns the sandbox, so the server URL scan runs in the same isolation.
  async function openSandbox(record) {
    const javaHome = (await run("readlink", ["-f", "/usr/bin/java"])).trim().replace(/\/bin\/java$/, "");
    const common = [
      "--unshare-all",
      "--die-with-parent",
      "--new-session",
      "--cap-drop",
      "ALL",
      "--ro-bind",
      "/usr",
      "/usr",
      "--ro-bind",
      "/bin",
      "/bin",
      "--ro-bind",
      "/lib",
      "/lib",
      "--proc",
      "/proc",
      "--dev",
      "/dev",
      "--tmpfs",
      "/tmp",
      "--chdir",
      "/tmp",
      "--ro-bind",
      sdk,
      "/sdk",
      "--ro-bind",
      file(record.id),
      "/input.apk",
    ];
    // bwrap before 0.5 has no --clearenv, and some images still ship 0.4. Clearing the
    // environment through env -i keeps the parser isolated on every bwrap version.
    // The JVM sizes GC and compiler threads by core count, and glibc reserves a 64 MB malloc
    // arena per thread. On many-core hosts that exceeds --as=2G, so cap both.
    const environment = [
      "/usr/bin/env",
      "-i",
      `PATH=${javaHome}/bin:/usr/bin:/bin`,
      "HOME=/tmp",
      `JAVA_HOME=${javaHome}`,
      "MALLOC_ARENA_MAX=2",
      "LANG=C.UTF-8",
      "JAVA_TOOL_OPTIONS=-Xmx256m -XX:CompressedClassSpaceSize=64m -XX:ReservedCodeCacheSize=64m -Xss512k -XX:+UseSerialGC -XX:ActiveProcessorCount=2 -XX:TieredStopAtLevel=1",
    ];
    // Ubuntu x86_64 has a separate loader path; arm64 generally does not.
    try {
      await lstat("/lib64");
      common.push("--ro-bind", "/lib64", "/lib64");
    } catch {}
    // Java reads $JAVA_HOME/conf/security/java.security, which Debian links into /etc.
    // Bind the real directory so the link resolves; a missing bind otherwise fails the parser.
    try {
      const security = (await run("readlink", ["-f", `${javaHome}/conf/security/java.security`]))
        .trim()
        .split("/")
        .filter(Boolean);
      if (security[0] === "etc" && /^java-\d+-openjdk$/.test(security[1])) {
        const owner = `/${security.slice(0, 2).join("/")}`;
        common.push("--ro-bind", owner, owner);
      }
    } catch {}
    // RLIMIT_NPROC counts every process for the host UID, including unrelated Codespace services.
    // Keep parser CPU/address-space limits without preventing namespace creation on a busy UID.
    const sandbox = (tool, args) =>
      run("prlimit", ["--as=2147483648", "--cpu=60", "--", "bwrap", ...common, ...environment, tool, ...args], {
        timeout: 60_000,
      });
    await sandbox(`${javaHome}/bin/java`, ["-version"]);
    return sandbox;
  }
  async function checkFile(record) {
    const sandbox = await checked(record, "isolation", () => openSandbox(record));
    const tools = await checked(record, "tools", () => buildTools(sdk));
    await checked(record, "signature", () => verifySignatures(sandbox, tools));
    const metadata = await checked(record, "metadata", () => inspectMetadata(record, sandbox, tools));
    Object.assign(record, metadata);
    return sandbox;
  }
  async function scanServerUrls(record, sandbox) {
    // Before the app runs, tell the agent about server URLs that need a link. The scan reads the
    // JS bundle, dex and Flutter code. It is a hint only, so a failure never stops the install.
    try {
      const found = await sandbox("/bin/sh", [
        "-c",
        "unzip -p /input.apk 'assets/*' 'res/raw/*' 'classes*.dex' 'lib/*/libapp.so' 2>/dev/null | grep -aoE \"$1\" | sort -u | head -n 200",
        "sh",
        LOCAL_SERVER_URL,
      ]);
      record.serverUrls = localServerUrls(String(found));
    } catch {
      audit(record.id, "server_url_scan", "scan_unavailable");
    }
  }
  async function validateAndInstall(record, signal) {
    await locked(async () => {
      signal.throwIfAborted();
      record.stage = "validating";
      await save(record);
    });
    await inspect(record);
    signal.throwIfAborted();
    const queuedAt = performance.now();
    await exclusive(async () => {
      process.stdout.write(`[apk-install] id=${record.id} step=queue_wait ms=${Math.round(performance.now() - queuedAt)}\n`);
      await timed(record.id, "ready_check", guardReady);
      await locked(async () => {
        signal.throwIfAborted();
        record.stage = "installing";
        await save(record);
      });
      // Cancellation cannot race past the persisted installing transition.
      try {
        const result = await adb(
          ["install", "-r", ...(record.allowDowngrade ? ["-d"] : []), ...(record.testOnly ? ["-t"] : []), file(record.id)],
          { timeout: 300_000 },
        );
        if (/INSTALL_(?:FAILED|PARSE_FAILED)/.test(result)) {
          await finish(record, "failed", safeFailure({ stdout: result }));
          return;
        }
        if (!/^Success\s*$/m.test(result)) {
          await finish(record, "interrupted", {
            errorCode: "uncertain_outcome",
            message: "Android did not acknowledge installation. Refresh apps before you retry.",
          });
          return;
        }
      } catch (error) {
        if (
          !error.killed &&
          /INSTALL_(?:FAILED|PARSE_FAILED)/.test(String(error.stdout) + String(error.stderr) + String(error.message))
        ) {
          await finish(record, "failed", safeFailure(error));
          return;
        }
        throw error;
      }
      if ((await installedVersion(record.packageId)) !== record.versionCode) {
        await finish(record, "interrupted", {
          errorCode: "verification_failed",
          message: "Android did not confirm this package version. Refresh apps before retrying.",
        });
        return;
      }
      await keep(record);
      await finish(record, "succeeded");
    });
  }
  function launchJob(record, work) {
    const controller = new AbortController();
    const deadline = setTimeout(() => controller.abort("deadline"), 600_000);
    const done = Promise.resolve()
      .then(() => work(controller.signal))
      .catch(async (error) => {
        if (record.stage === "installing")
          return finish(record, "interrupted", {
            errorCode: error?.killed ? "adb_timeout" : "uncertain_outcome",
            message: error?.killed
              ? "Android did not respond in time. Refresh apps before retrying."
              : "Installation was interrupted. Refresh apps before trying again.",
          });
        if (terminal(record.stage)) return;
        if (controller.signal.aborted) {
          const cancelled = controller.signal.reason === "cancelled";
          return finish(record, cancelled ? "cancelled" : "failed", {
            errorCode: cancelled ? "cancelled" : "transfer_timeout",
            message: cancelled ? "Installation cancelled." : "The transfer timed out. Submit the APK again.",
          });
        }
        const failure =
          record.stage === "downloading" && !(error instanceof AppError)
            ? { errorCode: "download_failed", message: "The APK download failed. Check the direct HTTPS link and try again." }
            : safeFailure(error);
        await finish(record, "failed", failure);
      })
      .catch(() => {})
      .finally(() => {
        clearTimeout(deadline);
        jobs.delete(record.id);
      });
    jobs.set(record.id, { controller, done });
  }
  async function create(input) {
    return locked(async () => {
      await guardReady();
      if (!input || !["upload", "url"].includes(input.source) || !validId(input.key))
        fail(400, "invalid_input", "Invalid installation request.");
      if (input.source === "url") apkUrl(input.url);
      if (
        input.source === "upload" &&
        (!Number.isSafeInteger(input.totalBytes) || input.totalBytes <= 0 || input.totalBytes > MAX_APK)
      )
        fail(413, "too_large", "Choose an APK between 1 byte and 1 GiB.");
      const allowDowngrade = input.allowDowngrade === true;
      if (input.sha256 !== undefined && (input.source !== "upload" || !validSha(input.sha256)))
        fail(400, "invalid_input", "sha256 must be the lowercase SHA-256 of the APK.");
      const declaredSha = input.source === "upload" ? input.sha256 : undefined;
      // Without sha256 the fingerprint stays as it was, so retries from older clients still match.
      const fingerprint = createHash("sha256")
        .update(
          JSON.stringify([
            input.source,
            input.source === "url" ? input.url : [input.filename, input.totalBytes],
            allowDowngrade,
            ...(declaredSha ? [declaredSha] : []),
          ]),
        )
        .digest("hex");
      const previous = [...records.values()].find((item) => item.key === input.key);
      if (previous) {
        if (previous.fingerprint !== fingerprint) fail(409, "key_conflict", "This request key belongs to another file.");
        return view(previous);
      }
      const active = [...records.values()].find((item) => !terminal(item.stage));
      // The active install goes with the error, so the agent can wait for it or cancel it with no extra call.
      if (active)
        throw Object.assign(
          new AppError(409, "operation_active", "Another installation is active. Refresh its status first."),
          { active: view(active) },
        );
      if ([...records.values()].filter((item) => Date.now() - Date.parse(item.createdAt) < 60_000).length >= 6)
        fail(429, "rate_limit", "Too many installation requests. Try again in a minute.");
      await space(input.source === "upload" ? input.totalBytes : MAX_APK);
      await stagingSpace(input.source === "upload" ? input.totalBytes : MAX_APK);
      const record = {
        id: randomUUID(),
        key: input.key,
        fingerprint,
        source: input.source,
        filename:
          input.source === "upload"
            ? String(input.filename ?? "APK")
                .replace(/\p{Cc}/gu, "")
                .slice(0, 150)
            : apkUrl(input.url).hostname,
        stage: input.source === "upload" ? "uploading" : "downloading",
        bytesReceived: 0,
        allowDowngrade,
        totalBytes: input.source === "upload" ? input.totalBytes : null,
        chunks: [],
        createdAt: new Date().toISOString(),
      };
      if (declaredSha) {
        record.declaredSha = declaredSha;
        const kept = await keptApk();
        if (kept?.sha256 === declaredSha && kept.size === input.totalBytes)
          Object.assign(record, { cached: true, hint: CACHE_HINT });
      }
      await mkdir(dir(record.id), { mode: 0o700 });
      await writeFile(file(record.id), "", { mode: 0o600, flag: "wx" });
      await save(record);
      records.set(record.id, record);
      if (input.source === "url")
        launchJob(record, async (signal) => {
          const handle = await source(record.id);
          const hash = createHash("sha256");
          try {
            await downloadApk(input.url, {
              signal,
              maxBytes: MAX_APK,
              write: async (bytes, total) => {
                signal.throwIfAborted();
                await space(bytes.length);
                await handle.writeFile(bytes);
                hash.update(bytes);
                record.bytesReceived += bytes.length;
                record.totalBytes = total;
              },
            });
            await handle.sync();
            record.sha256 = hash.digest("hex");
            await save(record);
          } finally {
            await handle.close();
          }
          await validateAndInstall(record, signal);
        });
      return view(record);
    });
  }
  async function content(id, bytes, offset, digest) {
    return locked(async () => {
      const record = get(id);
      if (record.stage !== "uploading") fail(409, "invalid_stage", "This installation is not accepting file chunks.");
      if (
        !Buffer.isBuffer(bytes) ||
        bytes.length < 1 ||
        bytes.length > CHUNK_SIZE ||
        !Number.isSafeInteger(offset) ||
        offset < 0
      )
        fail(400, "invalid_chunk", "Invalid upload chunk.");
      const actual = createHash("sha256").update(bytes).digest("hex");
      if (actual !== digest) fail(400, "digest_mismatch", "The upload chunk failed its integrity check. Try again.");
      const prior = record.chunks.find((chunk) => chunk.offset === offset);
      if (prior?.digest === digest && prior.size === bytes.length) return view(record);
      if (offset !== record.bytesReceived || offset + bytes.length > record.totalBytes)
        fail(409, "offset_conflict", "Upload offset conflict. Refresh installation status.");
      await space(bytes.length);
      const handle = await source(id);
      try {
        await handle.truncate(offset);
        let written = 0;
        while (written < bytes.length)
          written += (await handle.write(bytes, written, bytes.length - written, offset + written)).bytesWritten;
        await handle.sync();
      } finally {
        await handle.close();
      }
      record.bytesReceived += bytes.length;
      record.chunks.push({ offset, size: bytes.length, digest });
      await save(record);
      return view(record);
    });
  }
  async function complete(id) {
    return locked(async () => {
      const record = get(id);
      if (record.stage !== "uploading") return view(record);
      if (record.cached && record.bytesReceived === 0) {
        // No chunks came, so install the kept copy. The hash check below proves it is the declared APK.
        const target = file(id);
        await rm(target, { force: true });
        try {
          await link(cached(record.declaredSha), target);
        } catch (error) {
          if (error.code === "ENOENT") {
            delete record.cached;
            delete record.hint;
            await save(record);
            fail(409, "cache_missing", "The kept APK is gone. Send the chunks.");
          }
          await copyFile(cached(record.declaredSha), target);
        }
        record.bytesReceived = record.totalBytes;
      }
      if (record.bytesReceived !== record.totalBytes) fail(409, "incomplete", "The upload is incomplete.");
      const hash = createHash("sha256");
      let size = 0;
      for await (const bytes of createReadStream(file(id), { flags: constants.O_RDONLY | constants.O_NOFOLLOW })) {
        size += bytes.length;
        hash.update(bytes);
      }
      if (size !== record.totalBytes)
        fail(409, "incomplete", "The staged file has an unexpected size. Submit the APK again.");
      record.sha256 = hash.digest("hex");
      if (record.declaredSha && record.sha256 !== record.declaredSha) {
        await finish(record, "failed", {
          errorCode: "digest_mismatch",
          message: "The APK does not match its sha256. Submit the APK again.",
        });
        return view(record);
      }
      record.stage = "validating";
      await save(record);
      launchJob(record, (signal) => validateAndInstall(record, signal));
      return view(record);
    });
  }
  async function cancel(id) {
    let job;
    await locked(async () => {
      const record = get(id);
      if (record.stage === "installing") fail(409, "installing", "Installation has started and cannot be cancelled.");
      if (terminal(record.stage)) return;
      job = jobs.get(id);
      job?.controller.abort("cancelled");
      if (!job) await finish(record, "cancelled");
    });
    if (job) await job.done;
    return view(get(id));
  }
  async function cleanup() {
    await locked(async () => {
      for (const record of records.values()) {
        const age = Date.now() - Date.parse(record.updatedAt);
        if (terminal(record.stage) && age > 86_400_000) {
          await rm(dir(record.id), { recursive: true, force: true });
          records.delete(record.id);
        } else if (record.stage === "uploading" && age > 1_800_000)
          await finish(record, "expired", { message: "Upload expired. Select the APK again." });
      }
    });
  }
  for (const item of await readdir(root, { withFileTypes: true })) {
    if (!item.isDirectory() || !validId(item.name)) continue;
    try {
      const record = JSON.parse(await readFile(join(dir(item.name), "operation.json"), "utf8"));
      if (record.id !== item.name) continue;
      // A restart ends every operation's story. Keeping old finished records would
      // present a stale failure as if it had happened just now.
      if (terminal(record.stage)) {
        await rm(dir(record.id), { recursive: true, force: true });
        continue;
      }
      records.set(record.id, record);
      if (record.stage === "installing") {
        const version = await installedVersion(record.packageId).catch(() => null);
        await finish(
          record,
          record.priorVersionCode !== record.versionCode && version === record.versionCode ? "succeeded" : "interrupted",
          { message: "The runner restarted. Refresh apps before trying again." },
        );
      } else await finish(record, "expired", { message: "The runner restarted. Submit the APK again." });
    } catch {
      // IDs and direct-child directory type were checked before any recursive removal.
      await rm(dir(item.name), { recursive: true, force: true });
      records.delete(item.name);
    }
  }
  await cleanup();
  const timer = setInterval(() => {
    void cleanup().catch(() => {});
  }, 60_000);
  timer.unref();
  /** The package/activity now in front, or null when Android does not say. */
  async function foreground() {
    try {
      const out = await adb(["shell", "dumpsys", "activity", "activities"]);
      return (
        out.match(
          /(?:mResumedActivity|topResumedActivity|ResumedActivity)[^\n]*?\s([A-Za-z0-9_.$]+\/[A-Za-z0-9_.$]+)/,
        )?.[1] ?? null
      );
    } catch {
      return null;
    }
  }

  return {
    inventory,
    create,
    content,
    complete,
    cancel,
    list: () => ({
      operations: [...records.values()]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 20)
        .map(view),
    }),
    status: (id) => view(get(id)),
    async open(packageId, { restart = false, clearData = false } = {}) {
      await guardReady();
      if (!validPackage(packageId)) fail(400, "invalid_package", "Invalid package ID.");
      if (!(await installedVersion(packageId))) fail(404, "not_installed", "This app is no longer installed.");
      // The first launcher activity of the package, in the order Android lists them.
      const component = (await launcherComponents(packageId)).find((line) => line.split("/")[0] === packageId);
      if (!component) fail(409, "no_launcher", "This app has no launcher activity.");
      if (clearData) {
        // pm clear also stops the app. A non-zero exit rejects; treat it like a "Failed" output.
        if (!/Success/.test(await adb(["shell", "pm", "clear", "--user", "0", packageId]).catch(() => "")))
          fail(409, "launch_failed", "Android could not clear this app's data. Refresh apps and try again.");
      } else if (restart) await adb(["shell", "am", "force-stop", "--user", "0", packageId]);
      // adb joins shell arguments; preserve a valid inner-class '$' literally. -W waits until the app is in front.
      // A cold start after pm clear can be slow. Wait 30 s, then answer with a clear error and not a raw 500.
      // The app may still come up after that, so the message says to check the screen.
      const result = await adb(["shell", "am", "start", "-W", "--user", "0", "-n", `'${component}'`], {
        timeout: 30_000,
      }).catch((error) =>
        error?.killed
          ? fail(409, "launch_failed", "Android did not finish opening this app in 30 s. Check the screen, then try again.")
          : Promise.reject(error),
      );
      if (/^Error:|Error type \d+|SecurityException/m.test(result))
        fail(409, "launch_failed", "Android could not open this app. Refresh apps and try again.");
      return {
        ok: true,
        component,
        foreground: await foreground(),
        ...(restart ? { restarted: true } : {}),
        ...(clearData ? { cleared: true } : {}),
      };
    },
    async stop() {
      stopping = true;
      for (const record of records.values())
        if (!terminal(record.stage) && record.stage !== "installing") await cancel(record.id);
    },
    resume() {
      stopping = false;
    },
  };
}

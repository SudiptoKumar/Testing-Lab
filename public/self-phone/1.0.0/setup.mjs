// Android Testing Lab | Real phone 1.0.0 | MIT. No npm packages at runtime.
// Delivered as one file. The copy command verifies these exact bytes before Node starts.
import { createHash, randomBytes } from "node:crypto";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import {
  chmodSync, copyFileSync, createReadStream, existsSync, lstatSync, mkdirSync, mkdtempSync,
  readFileSync, readdirSync, renameSync, rmSync, statfsSync, writeFileSync,
} from "node:fs";
import { createServer as httpServer } from "node:http";
import { createServer as tcpServer, connect, isIPv4 } from "node:net";
import { homedir } from "node:os";
import { basename, join } from "node:path";
import { createInterface } from "node:readline/promises";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

export const assets = {
  "win32-x64": {
    "url": "https://github.com/Stiviemain/paneless/releases/download/v1.0.0-beta.10/Paneless-1.0.0-beta.10-Portable.zip",
    "bytes": 64518813,
    "sha256": "db1bea61a1466f7d0cd4bd93e900e29026be85ade6b11cd983d5063fdd6cf165",
    "tree": "40b38e6e4982ee5ae8a7518ceee81bf091c45279c7d1b0280e6defafc018c3e0",
    "dir": "current"
  },
  "linux-x64": {
    "url": "https://github.com/Stiviemain/paneless/releases/download/v1.0.0-beta.10/Paneless-1.0.0-beta.10-linux-x64.tar.gz",
    "bytes": 65112321,
    "sha256": "a1a04e44a3613659b9c5c438665c7785e6ffa0670206239c3da43e31b3a09534",
    "tree": "0b3207140f6dc2d0824f33f9def928ce7278b08e82443b79618565f865af8194",
    "dir": "Paneless"
  },
  "darwin-arm64": {
    "url": "https://github.com/Genymobile/scrcpy/releases/download/v5.1/scrcpy-macos-aarch64-v5.1.tar.gz",
    "bytes": 12909236,
    "sha256": "7b7a3323ab4936bcfee60b4312c58406a8367339f528f5d3a0b871798a8eaa26",
    "tree": "46a57e030cd64e1127bcda959b1425290e395f66f0714ec843b090984a6468d6",
    "dir": "scrcpy-macos-aarch64-v5.1"
  },
  "darwin-x64": {
    "url": "https://github.com/Genymobile/scrcpy/releases/download/v5.1/scrcpy-macos-x86_64-v5.1.tar.gz",
    "bytes": 13835553,
    "sha256": "54a6b3184c72d6fb1a0dda7cb1f38cc6c83ea76f1d8d5ff221fe1a6870a2af93",
    "tree": "449bbea8769e0dc7295010d5dfe4cfab9de224e3f0d70361bf8d905901ab65ae",
    "dir": "scrcpy-macos-x86_64-v5.1"
  }
};
const win = process.platform === "win32";
const mac = process.platform === "darwin";
const platform = process.platform + "-" + process.arch;
const folder = ".android-testing-lab-phone";
const owner = "Android Testing Lab / real phone / 1\n";
const script = fileURLToPath(import.meta.url);
const say = text => console.log(text);
const stop = message => { throw new Error(message); };
const local = "127.0.0.1";
const sys = name => win ? join(process.env.SystemRoot, "System32", name + ".exe") : "/usr/bin/" + name;
const exe = name => name + (win ? ".exe" : "");
const panelDefaults = port => JSON.stringify({
  BrowserServerKeepReady: true, BrowserServerPort: port, OnboardingCompleted: true,
  AutoUpdate: false, AutoConnect: false, AssistantsEnabled: false, ClipboardSync: false,
  AutoDownloadMedia: false, AutoCopyOtp: false, CloseToTray: false,
}, null, 2);
const info = file => lstatSync(file, { throwIfNoEntry: false });
const isFile = file => {
  const stat = info(file);
  return stat?.isFile() && stat.nlink === 1;
};
export async function hashFile(file) {
  if (!isFile(file)) stop("Unsafe file or link. Setup stopped.");
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest("hex");
}

// Includes every DLL, helper and licence. Unknown files, symlinks and hard links fail closed.
export async function hashTree(dir) {
  if (!info(dir)?.isDirectory()) stop("The installation folder is missing or linked.");
  const paths = [];
  function walk(parent) {
    for (const item of readdirSync(join(dir, parent), { withFileTypes: true })) {
      const rel = parent ? parent + "/" + item.name : item.name;
      if (item.isDirectory()) walk(rel);
      else if (item.isFile() && !/[\r\n\\]/.test(item.name)) paths.push(rel);
      else stop("Unexpected link or file in the installation.");
    }
  }
  walk("");
  const hash = createHash("sha256");
  for (const name of paths.sort()) hash.update(await hashFile(join(dir, name)) + "  " + name + "\n");
  return hash.digest("hex");
}

export function managed(home, create = true) {
  const root = join(home, folder);
  const marker = join(root, ".owner");
  if (!info(root)) {
    if (!create) return null;
    mkdirSync(root, { mode: 0o700 });
    writeFileSync(marker, owner, { flag: "wx", mode: 0o600 });
  }
  const stat = info(root);
  if (!stat.isDirectory() || (!win && (stat.uid !== process.getuid() || (stat.mode & 0o077))) ||
      !isFile(marker) || readFileSync(marker, "utf8") !== owner) {
    stop("This folder is linked, shared or was created by someone else. No files changed.");
  }
  return root;
}

export function takeLock(root) {
  const lock = join(root, ".running");
  if (info(lock)) {
    if (!isFile(lock)) stop("Unsafe lock file. Setup stopped.");
    const pid = Number(readFileSync(lock, "utf8"));
    if (!Number.isSafeInteger(pid) || pid < 1) stop("Invalid session record. Setup stopped.");
    try { process.kill(pid, 0); stop("A session is running. Close Paneless or the viewer, then retry."); }
    catch (err) { if (err.code !== "ESRCH") throw err; }
    rmSync(lock);
  }
  writeFileSync(lock, String(process.pid), { flag: "wx", mode: 0o600 });
  return () => {
    if (isFile(lock) && readFileSync(lock, "utf8") === String(process.pid)) rmSync(lock);
  };
}

export function removeOwned(home, confirmed) {
  const root = managed(home, false);
  if (!root || !confirmed) return false;
  const allowed = /^(?:\.owner|\.running|runtime(?:\.exe)?|setup\.mjs|profile|bundle-[a-f0-9]{64}|stage-[a-zA-Z0-9_-]{6})$/;
  if (readdirSync(root).some(name => !allowed.test(name) || info(join(root, name)).isSymbolicLink())) {
    stop("Unexpected files in the setup folder. Nothing was removed.");
  }
  rmSync(root, { recursive: true, maxRetries: 2 });
  return true;
}

function fetchRelease(pin, file) {
  if (!/^https:\/\/github\.com\/(Stiviemain\/paneless|Genymobile\/scrcpy)\/releases\/download\//.test(pin.url)) stop("Unknown source.");
  const result = spawnSync(sys("curl"), ["-q", "--fail", "--location", "--show-error", "--progress-bar",
    "--proto", "=https", "--proto-redir", "=https", "--max-redirs", "5", "--connect-timeout", "20",
    "--max-time", "420", "--retry", "2", "--max-filesize", String(pin.bytes), "--output", file, pin.url],
    { stdio: "inherit", timeout: 900000 });
  if (result.status !== 0) stop("Download failed. Check your internet and GitHub access, then paste the same command again.");
}

export async function install(root, pin, download = fetchRelease) {
  const target = join(root, "bundle-" + pin.sha256);
  if (info(target)) {
    say("[2/5] Checking the installed files.");
    if (await hashTree(target) !== pin.tree) stop("The installed files changed. Close the app, uninstall this copy and start again.");
    return target;
  }
  const { bavail, bsize } = statfsSync(root);
  if (bavail * bsize < 550 * 1024 * 1024) stop("Free at least 550 MB in your home folder and retry.");
  const stage = mkdtempSync(join(root, "stage-"));
  try {
    const archive = join(stage, basename(pin.url));
    const output = join(stage, "files");
    mkdirSync(output, { mode: 0o700 });
    say("[2/5] Downloading " + basename(pin.url) + " and checking SHA-256.");
    await download(pin, archive);
    if (!isFile(archive) || info(archive).size !== pin.bytes || await hashFile(archive) !== pin.sha256) {
      stop("SHA-256 or size mismatch. Nothing from this download ran. Stop and check the release with the publisher.");
    }
    const extraction = spawnSync(sys("tar"), ["-xf", archive, "-C", output], { timeout: 90000 });
    if (extraction.status !== 0) stop("Could not unpack the verified release. Check disk space and the built-in tar tool.");
    if (await hashTree(output) !== pin.tree) stop("Unpacked files failed the safety check. Nothing was launched.");
    renameSync(output, target);
    return target;
  } finally { rmSync(stage, { recursive: true, force: true }); }
}

function cacheLauncher(root) {
  // Copy from the already verified temporary runtime. The offline command rechecks both hashes.
  for (const [source, name] of [[process.execPath, exe("runtime")], [script, "setup.mjs"]]) {
    const destination = join(root, name);
    if (info(destination)) {
      if (!isFile(destination)) stop("Unsafe launcher file. Setup stopped.");
      rmSync(destination);
    }
    copyFileSync(source, destination, 1);
    if (!win) chmodSync(destination, 0o700);
  }
}

async function ask(question) {
  if (!process.stdin.isTTY) stop("Reopen a normal interactive terminal to answer the prompt.");
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try { return (await rl.question(question + " ")).trim(); }
  finally { rl.close(); }
}

export function address(value) {
  const parts = value.split(":");
  const [ip, port] = parts;
  if (parts.length !== 2 || !isIPv4(ip) || !/^[1-9]\d{0,4}$/.test(port) ||
      Number(port) > 65535 || Number(port) < 1024 || Number(port) === 5555 ||
      !/^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(ip)) {
    stop("Enter the private Wi-Fi address and port shown on your phone, for example 192.168.1.20:37141. Otherwise use USB.");
  }
  return ip;
}

export function devices(output) {
  return output.split(/\r?\n/).flatMap(line => {
    const m = /^([A-Za-z0-9._:-]{1,200})\s+(device|offline|unauthorized|no permissions|recovery|sideload|bootloader|authorizing|connecting)(?:\s|$)/.exec(line);
    if (!m || /^(?:emulator-|localhost:|127\.|0\.0\.0\.0:)/i.test(m[1])) return [];
    const wifi = m[1].includes(":") || m[1].includes("._adb-tls-connect._tcp");
    return [{ serial: m[1], state: m[2], wifi }];
  });
}

function makeAdb(adb, env) {
  return (args, interactive = false) => {
    const result = spawnSync(adb, args, { env, encoding: "utf8", windowsHide: !interactive,
      stdio: interactive ? ["inherit", "pipe", "inherit"] : ["ignore", "pipe", "pipe"],
      timeout: interactive ? 120000 : 12000, maxBuffer: 1024 * 1024 });
    if (result.error) stop("ADB did not start or timed out. Check OS security alerts and close other phone tools. Do not bypass a warning.");
    return { ok: result.status === 0, text: (result.stdout || "").trim() };
  };
}

function list(adb) {
  const result = adb(["devices", "-l"]);
  if (!result.ok) stop("Could not start the local Android connection. Close other phone tools and try again.");
  return devices(result.text);
}

export async function findPhone(adb, method, prompt = ask, sleep = delay, attempts = 45) {
  let expected;
  if (method === "wifi") {
    say("Use the same private Wi-Fi. Keep Wireless debugging open on your unlocked phone.");
    const paired = list(adb).filter(row => row.wifi && row.state === "device");
    if (paired.length > 1) stop("Several wireless phones are connected. Disconnect all except yours, then try again.");
    if (paired.length === 1) {
      const serial = paired[0].serial;
      if (serial.includes(":")) address(serial);
      if ((await prompt("One wireless phone is connected. Is it yours? Type YES to continue.")).toUpperCase() !== "YES")
        stop("Stopped. Disconnect the other phone before trying again.");
      expected = serial;
    } else {
      const pairing = await prompt("Tap Pair device with pairing code. Type its IP:port here, or press Enter if already paired.");
      if (pairing) {
        address(pairing);
        say("Type the six digits only at the local ADB prompt and press Enter. Never send a code to the website.");
        // The official adb process reads the code from the terminal, never from argv or a log.
        const result = adb(["pair", pairing], true);
        if (!result.ok || !/successfully paired/i.test(result.text)) stop("Pairing failed. Open a fresh pairing code and try again.");
      }
      expected = await prompt("Return to Wireless debugging. Type the main IP address and port (different from the pairing port).");
      if (pairing && (pairing === expected || address(pairing) !== address(expected))) stop("Use the same Wi-Fi IP and the separate connection port.");
      address(expected);
      const connection = adb(["connect", expected]);
      if (!connection.ok || !/^(?:already )?connected to /i.test(connection.text)) stop("Could not connect. Check the main port, Wi-Fi and pairing, or use USB.");
    }
  } else if (method === "usb") {
    say("Connect a USB data cable. Unlock your phone and approve USB debugging only on this computer.");
  } else stop("Choose USB or Wi-Fi on the setup page.");

  let previous = "";
  for (let i = 0; i < attempts; i++) {
    const rows = list(adb);
    const matches = rows.filter(row => method === "usb" ? !row.wifi : row.serial === expected);
    if (matches.length > 1 || rows.filter(row => row.state === "device").length > 1)
      stop("More than one phone is connected. Leave just your phone on one connection and retry.");
    const row = matches[0];
    if (row?.state === "no permissions") stop("USB access denied. Use Wi-Fi or ask the computer owner about Android USB permissions. Do not run as root.");
    if (row?.state === "device") {
      if (method === "usb") {
        const usb = adb(["-d", "get-serialno"]);
        if (!usb.ok || usb.text !== row.serial) stop("Could not confirm one USB phone. Disconnect other devices and check your cable.");
      }
      const state = adb(["-s", row.serial, "get-state"]);
      if (state.ok && state.text === "device") return row.serial;
    }
    const status = row?.state === "unauthorized" || row?.state === "authorizing"
      ? "Unlock your phone, then tap Allow on the USB debugging prompt."
      : row?.state === "offline" ? "Phone offline. Reconnect it and keep it unlocked."
      : method === "wifi" ? "Waiting for the paired phone. Check the connection port."
      : "Waiting for your phone. Try another data cable or USB port if needed.";
    if (previous !== status) say(status);
    previous = status;
    if (i + 1 < attempts) await sleep(2000);
  }
  stop("Phone check timed out. " + previous + " Then paste the same command again.");
}

export function safeEnvironment(source) {
  const env = { ...source };
  for (const key of Object.keys(env)) {
    if (/^(?:ADB_|ANDROID_ADB_|ANDROID_SERIAL$|SCRCPY_|NODE_OPTIONS$|NODE_PATH$|TAR_OPTIONS$|DOTNET_STARTUP_HOOKS$)/i.test(key)) delete env[key];
  }
  return env;
}

async function freePort(port) {
  const probe = tcpServer();
  return new Promise((resolve, reject) => {
    probe.once("error", () => reject(new Error("The local viewer port is busy. Quit Paneless completely, then try again.")));
    probe.listen({ host: local, port, exclusive: true }, () => {
      const selected = probe.address().port;
      probe.close(() => resolve(selected));
    });
  });
}

export function openTab(url) {
  const parsed = new URL(url);
  if (parsed.origin !== "http://" + local + ":" + parsed.port || parsed.username || parsed.password || !parsed.port)
    stop("Refusing a non-local tab.");
  const [program, args] = win
    ? [sys("rundll32"), ["url.dll,FileProtocolHandler", url]]
    : [mac ? "/usr/bin/open" : "/usr/bin/xdg-open", [url]];
  const result = spawnSync(program, args, { timeout: 15000, stdio: "ignore", windowsHide: true });
  if (result.error || result.status !== 0) stop("Your browser did not open. Choose a default browser. For Paneless, select your phone and choose Mirror in browser.");
}

// Do not overwrite an existing user's profile or switch on a listener they disabled.
export function prepareSettings(dir, port) {
  if (!info(dir)) mkdirSync(dir, { recursive: true, mode: 0o700 });
  if (!info(dir).isDirectory()) stop("The Paneless settings folder is linked. Setup stopped.");
  const file = join(dir, "settings.json");
  if (!info(file)) {
    writeFileSync(file, panelDefaults(port), { flag: "wx", mode: 0o600 });
    return port;
  }
  if (!isFile(file) || info(file).size > 1024 * 1024) stop("Unexpected Paneless settings. No changes made.");
  let settings;
  try { settings = JSON.parse(readFileSync(file, "utf8").replace(/^\uFEFF/, "")); }
  catch { stop("Could not read Paneless settings. Open Paneless and check Browser tabs."); }
  const saved = settings?.BrowserServerPort ?? 47831;
  if (!Number.isInteger(saved) || saved < 1024 || saved > 65535) stop("Check your Paneless browser port in Settings.");
  return settings?.BrowserServerKeepReady === true ? saved : null;
}

export async function mirrorPage(port, serial, alive, attempts = 60, sleep = delay) {
  if (!Number.isInteger(port) || port < 1024 || port > 65535 || !/^[\w.:-]{1,200}$/.test(serial) || serial === "." || serial === "..")
    stop("Invalid mirror target.");
  const url = "http://" + local + ":" + port + "/mirror/" + encodeURIComponent(serial);
  for (let i = 0; i < attempts; i++) {
    if (!alive()) stop("Paneless exited. Quit other copies, check desktop access and OS security alerts, then try again.");
    let response;
    try { response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(1200) }); }
    catch { /* Still starting or already closed. */ }
    if (response?.ok) {
      const source = await response.text();
      if (source.includes("/ws/session?kind=") && source.includes("VideoDecoder") &&
          response.headers.get("content-security-policy")?.includes("frame-ancestors 'none'") && alive()) return url;
      stop("Unexpected page at the local address. Nothing opened. Close other apps using the viewer port.");
    }
    await response?.body?.cancel();
    await sleep(500);
  }
  stop("The phone was not ready in Paneless. Keep it unlocked. In Paneless select your phone and choose Mirror in browser.");
}

async function paneless(root, bin, serial, env) {
  const profile = join(root, "profile");
  if (!info(profile)) mkdirSync(profile, { mode: 0o700 });
  if (!info(profile).isDirectory()) stop("The profile folder is linked.");
  const childEnv = { ...env };
  if (!win) Object.assign(childEnv, { XDG_CONFIG_HOME: profile, XDG_CACHE_HOME: profile, XDG_STATE_HOME: profile });
  if (win && !env.LOCALAPPDATA) stop("Windows could not find your local app folder.");
  const settingsDir = win ? join(env.LOCALAPPDATA, "Paneless") : join(profile, "paneless");
  const port = prepareSettings(settingsDir, await freePort(0));
  if (port !== null) await freePort(port);
  const child = spawn(join(bin, exe("Paneless")), [], { cwd: bin, stdio: "ignore", env: childEnv });
  const done = new Promise(resolve => { child.once("exit", resolve); child.once("error", () => resolve(1)); });
  const alive = () => Boolean(child.pid) && child.exitCode === null && child.signalCode === null;
  if (port === null) {
    say("Your existing Paneless profile starts the browser only on request. Its settings were left unchanged.");
    say("[5/5] Select your phone in Paneless and choose Mirror in browser. To automate future launches, enable Keep ready under Browser tabs.");
  } else {
    try {
      const url = await mirrorPage(port, serial, alive);
      openTab(url);
      say("[5/5] The local mirror page is ready. Check the new browser tab for a live picture.");
    } catch (e) {
      if (!alive()) throw e;
      console.error("Automatic opening stopped. " + e.message);
      say("Use Mirror in browser in Paneless or close Paneless to end setup.");
      process.exitCode = 1;
    }
  }
  say("Keep this window open. To stop, close the tab and quit Paneless.");
  if (await done) stop("Paneless closed unexpectedly. Check your desktop session and OS warnings.");
}

// Mac viewer. Only the verified scrcpy server travels to Android. No account,
// clipboard, microphone, recording, ADB shell interface or external scripts.
function browserViewer() {
  const token = location.hash.slice(1);
  history.replaceState(null, "", "/");
  const canvas = document.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const status = document.querySelector("[role=status]");
  const headers = { "X-Lab-Session": token };
  const controller = new AbortController();
  let decoder, live = false, ended = false, config, codec, serial = Promise.resolve();
  function finish(message) {
    if (ended) return;
    ended = true;
    live = false;
    status.textContent = message;
    if (decoder && decoder.state !== "closed") decoder.close();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    controller.abort();
  }
  const failed = () => finish("Video stopped. Use a current Chrome or Edge browser, unlock your phone and run setup again.");
  function show(frame) {
    try {
      if (ended) return;
      if (frame.displayWidth !== canvas.width || frame.displayHeight !== canvas.height) {
        canvas.width = frame.displayWidth;
        canvas.height = frame.displayHeight;
      }
      ctx.drawImage(frame, 0, 0);
      if (!live) { live = true; status.textContent = "Live on this computer"; }
    } finally { frame.close(); }
  }
  function packet(flags, timestamp, data) {
    if (flags & 64) {
      config = data;
      for (let i = 2; i + 3 < data.length; i++) {
        if ((data[i] & 31) === 7 && data[i - 1] === 1 && data[i - 2] === 0) {
          codec = "avc1." + Array.from(data.slice(i + 1, i + 4), b => b.toString(16).padStart(2, "0")).join("");
          break;
        }
      }
      if (decoder && decoder.state !== "closed") decoder.close();
      decoder = new VideoDecoder({ output: show, error: failed });
      decoder.configure({ codec: codec || "avc1.42E01F", optimizeForLatency: true });
      return;
    }
    if (!decoder) return;
    const key = Boolean(flags & 32);
    if (key && config) {
      const bytes = new Uint8Array(config.length + data.length);
      bytes.set(config);
      bytes.set(data, config.length);
      data = bytes;
    }
    decoder.decode(new EncodedVideoChunk({ type: key ? "key" : "delta", timestamp, data }));
  }
  async function start() {
    if (!("VideoDecoder" in window)) return failed();
    const res = await fetch("/video", { headers, signal: controller.signal });
    if (!res.ok) return failed();
    const reader = res.body.getReader();
    let bytes = new Uint8Array(0);
    while (!ended) {
      const { done, value } = await reader.read();
      if (done) return finish("Disconnected. Paste the setup command again to reconnect.");
      const data = new Uint8Array(bytes.length + value.length);
      data.set(bytes);
      data.set(value, bytes.length);
      let offset = 0;
      while (offset + 12 <= data.length) {
        const meta = new DataView(data.buffer, offset, 12);
        const length = meta.getUint32(8);
        if (length > 8388608 || (meta.getUint8(0) & 128)) throw new Error("Unexpected video header");
        if (offset + 12 + length > data.length) break;
        const timestamp = Number(meta.getBigUint64(0) & 0x1fffffffffffffffn);
        packet(meta.getUint8(0), timestamp, data.slice(offset + 12, offset + 12 + length));
        offset += 12 + length;
      }
      bytes = data.slice(offset);
    }
  }
  function send(action) {
    if (!live || ended) return;
    serial = serial.then(async () => {
      const res = await fetch("/input", { method: "POST", headers, body: JSON.stringify(action), signal: controller.signal });
      if (!res.ok) failed();
    }).catch(failed);
  }
  let pointer = null;
  for (const [event, action] of [["pointerdown", 0], ["pointermove", 2], ["pointerup", 1], ["pointercancel", 1]]) {
    canvas.addEventListener(event, e => {
      if (!live) return;
      if (action === 0 && pointer === null) { pointer = e.pointerId; canvas.setPointerCapture(pointer); }
      if (e.pointerId !== pointer) return;
      const rect = canvas.getBoundingClientRect();
      const coord = (pos, length, pixels) => Math.max(0, Math.min(pixels - 1, Math.floor(pos * pixels / length)));
      send({ action, x: coord(e.clientX - rect.left, rect.width, canvas.width),
        y: coord(e.clientY - rect.top, rect.height, canvas.height), w: canvas.width, h: canvas.height });
      if (action === 1) pointer = null;
    });
  }
  document.querySelector("#back").onclick = () => send({ key: 4 });
  document.querySelector("#home").onclick = () => send({ key: 3 });
  document.querySelector("#stop").onclick = () => finish("Stopped. Turn off debugging and forget this computer on your phone.");
  addEventListener("pagehide", () => finish("Disconnected."));
  setTimeout(() => { if (!live) failed(); }, 22000);
  start().catch(failed);
}

export function control(input) {
  if (!input || typeof input !== "object") return null;
  if (input.key === 3 || input.key === 4) {
    const pair = Buffer.alloc(28);
    pair.writeUInt32BE(input.key, 2);
    pair[15] = 1;
    pair.writeUInt32BE(input.key, 16);
    return pair;
  }
  const { action, x, y, w, h } = input;
  if (![0, 1, 2].includes(action) || ![x, y, w, h].every(Number.isInteger) ||
      w < 1 || h < 1 || w > 4096 || h > 4096 || x < 0 || x >= w || y < 0 || y >= h) return null;
  const msg = Buffer.alloc(32);
  msg[0] = 2; msg[1] = action;
  msg.writeUInt32BE(x, 10); msg.writeUInt32BE(y, 14);
  msg.writeUInt16BE(w, 18); msg.writeUInt16BE(h, 20);
  msg.writeUInt16BE(action === 1 ? 0 : 65535, 22);
  return msg;
}

function html(nonce) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Real phone · Android Testing Lab</title>
<style nonce="${nonce}">*{box-sizing:border-box}body{margin:0;background:#101828;color:white;font:16px/1.5 system-ui;text-align:center}
main{display:flex;flex-direction:column;align-items:center;justify-content:center;height:100dvh;gap:14px;padding:16px}
h1,p{margin:0}h1{font-size:20px;letter-spacing:-.04em}p{font-size:14px;color:#b6e8df}
canvas{max-width:100%;max-height:calc(100dvh - 175px);touch-action:none;border-radius:12px;min-height:0}
button{border:0;background:#344054;color:white;border-radius:30px;padding:12px 20px;font-weight:600;min-height:44px}
#stop{background:#e3f8f3;color:#101828}</style></head><body>
<main><header><h1>Real phone</h1><p role="status">Waiting for video…</p></header>
<canvas width="360" height="720" aria-label="Android screen"></canvas>
<div><button id="back">Back</button> <button id="home">Home</button> <button id="stop">Stop</button></div></main>
<script nonce="${nonce}">(${browserViewer.toString()})();</script></body></html>`;
}

// A random fragment never goes in HTTP request paths. No CORS, cookies or remote binding.
// One authenticated video reader. Disconnect ends this session and tears down the forward.
export async function serveViewer(video, input, close) {
  const token = randomBytes(32).toString("hex");
  let active = false, host;
  const server = httpServer(async (req, res) => {
    const error = code => { res.writeHead(code); res.end(); };
    const origin = "http://" + host;
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    if (req.headers.host !== host || (req.headers.origin && req.headers.origin !== origin)) return error(403);
    if (req.url === "/" && req.method === "GET") {
      const nonce = randomBytes(16).toString("hex");
      res.setHeader("Content-Security-Policy", `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`);
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(html(nonce));
    }
    if (req.headers["x-lab-session"] !== token) return error(403);
    if (req.url === "/video" && req.method === "GET" && !active) {
      active = true;
      res.writeHead(200, { "Content-Type": "application/octet-stream" });
      res.flushHeaders();
      res.once("close", close);
      video.pipe(res);
      return;
    }
    if (req.url !== "/input" || req.method !== "POST" || req.headers.origin !== origin || !active) return error(403);
    if (!(Number(req.headers["content-length"]) <= 256)) return error(413);
    try {
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 256) return error(413);
      }
      const message = control(JSON.parse(body));
      if (!message) return error(400);
      if (!input.writable || input.writableLength > 4096) return error(503);
      input.write(message);
      res.writeHead(204); res.end();
    } catch { error(400); }
  });
  server.maxConnections = 12;
  await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, local, resolve); });
  host = local + ":" + server.address().port;
  const timeout = setTimeout(() => { if (!active) close(); }, 45000);
  return { url: "http://" + host + "/#" + token, stop() { clearTimeout(timeout); server.close(); server.closeAllConnections(); } };
}

async function videoSocket(port, alive) {
  const end = Date.now() + 15000;
  while (alive() && Date.now() < end) {
    const result = await new Promise(resolve => {
      const socket = connect(port, local);
      const failed = () => { socket.destroy(); resolve(null); };
      socket.setTimeout(1000, failed);
      socket.once("close", failed);
      socket.once("error", failed);
      socket.once("data", data => {
        if (data[0] !== 0) return failed();
        socket.pause();
        socket.setTimeout(0);
        socket.removeListener("error", failed);
        socket.removeListener("close", failed);
        if (data.length > 1) socket.unshift(data.subarray(1));
        resolve(socket);
      });
    });
    if (result) return result;
    await delay(140);
  }
  stop("scrcpy could not start video. Keep the screen unlocked, check Android permissions and reconnect.");
}

async function macMirror(tools, adb, env, serial) {
  const id = (randomBytes(4).readUInt32BE() & 0x7fffffff).toString(16).padStart(8, "0");
  const remote = "/data/local/tmp/atl-" + id + ".jar";
  const onPhone = args => adb(["-s", serial, ...args]);
  let port, child, video, input, viewer, finished = false;
  let signal;
  const done = new Promise(resolve => { signal = resolve; });
  const close = () => { finished = true; signal(); };
  process.once("SIGINT", close);
  process.once("SIGTERM", close);
  try {
    if (!onPhone(["push", join(tools, "scrcpy-server"), remote]).ok) stop("Could not send the temporary scrcpy helper. Reconnect your phone.");
    const result = onPhone(["forward", "tcp:0", "localabstract:scrcpy_" + id]);
    if (!result.ok || !/^\d{4,5}$/.test(result.text) || Number(result.text) > 65535) stop("Could not open a local connection to scrcpy.");
    port = Number(result.text);
    child = spawn(join(tools, "adb"), ["-s", serial, "shell", "CLASSPATH=" + remote, "app_process", "/",
      "com.genymobile.scrcpy.Server", "5.1", "scid=" + id, "tunnel_forward=true", "audio=false", "control=true",
      "video_codec=h264", "max_size=1280", "video_bit_rate=4000000", "max_fps=30", "send_device_meta=false",
      "send_dummy_byte=true", "send_stream_meta=false", "send_frame_meta=true", "clipboard_autosync=false",
      "power_on=false", "cleanup=true"], { env, stdio: "ignore" });
    child.once("error", close).once("exit", close);
    video = await videoSocket(port, () => !finished);
    video.once("error", close).once("close", close);
    input = connect(port, local);
    input.once("error", close).once("close", close);
    input.resume();
    viewer = await serveViewer(video, input, close);
    if (finished) stop("The phone disconnected before the viewer opened.");
    openTab(viewer.url);
    say("[5/5] The local viewer is ready. Check the new tab for a live picture. Keep Terminal open.");
    say("Close the tab, click Stop or press Control+C to end this session.");
    await done;
  } finally {
    viewer?.stop();
    video?.destroy();
    input?.destroy();
    child?.kill();
    process.off("SIGINT", close);
    process.off("SIGTERM", close);
    try {
      if (port) onPhone(["forward", "--remove", "tcp:" + port]);
      // The server normally unlinks itself, including its random filename.
      onPhone(["shell", "rm", "-f", remote]);
    } catch { say("Phone disconnected. Turn off debugging before leaving."); }
  }
}

const reminder = "Turn off debugging. Forget the paired computer or revoke USB debugging authorizations on your phone.";
export async function run(mode, target) {
  const pin = assets[platform];
  if (!pin || process.platform !== target || !["usb", "wifi", "uninstall"].includes(mode))
    stop("Choose the correct computer tab. Supported computers are Windows x64, Linux x64 and Mac (Intel or Apple silicon).");
  if (!win && process.getuid() === 0) stop("Use your regular account. Do not use sudo.");
  if (mode === "uninstall" && !managed(homedir(), false)) return say("There is no managed installation to remove.");
  const env = safeEnvironment(process.env);
  if (mode !== "uninstall" && target === "linux" && !env.DISPLAY && !env.WAYLAND_DISPLAY)
    stop("Open Terminal on a Linux desktop with a browser. A remote shell or WSL is not supported.");
  const root = managed(homedir());
  const unlock = takeLock(root);
  try {
    if (mode === "uninstall") {
      say("This removes the Lab copy and its private profile. Windows Paneless settings, ADB keys and other apps are kept.");
      const confirmed = (await ask("Quit Paneless and close other phone tools. Type REMOVE to confirm.")).toUpperCase() === "REMOVE";
      say(removeOwned(homedir(), confirmed) ? "Removed the Lab copy." : "Cancelled. Nothing was removed.");
      return;
    }
    cacheLauncher(root);
    const bundle = await install(root, pin);
    const bin = join(bundle, pin.dir);
    const tools = mac ? bin : join(bin, "scrcpy");
    const adb = makeAdb(join(tools, exe("adb")), env);
    if (!adb(["version"]).ok) stop("ADB could not start. Check system security notices and OS compatibility.");
    say("[3/5] Checking your Android phone. Debugging gives this computer full control.");
    const serial = await findPhone(adb, mode);
    say("[4/5] Starting " + (mac ? "the local scrcpy viewer." : "Paneless and its local browser service."));
    if (mac) await macMirror(tools, adb, env, serial);
    else await paneless(root, bin, serial, env);
  } finally { unlock(); say(reminder); }
}

if (process.argv[1] === script) {
  run(process.argv[2], process.argv[3]).catch(err => {
    const message = err.code === "ENOSPC" ? "There is not enough disk space. Free space, then retry."
      : err.code ? "Check folder permissions, disk space and OS security warnings. Do not run as administrator. (" + err.code + ")"
      : err.message;
    console.error("\nSetup stopped. " + message);
    process.exitCode = 1;
  });
}

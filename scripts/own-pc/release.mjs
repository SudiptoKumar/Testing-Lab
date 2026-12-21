// Each rendered entry point includes its full, reviewed payload including Compose.
// The download command authenticates every byte before invoking it.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
const read = file => readFileSync(new URL(file, import.meta.url), "utf8").replaceAll("\r\n", "\n").trimEnd();
const hash = body => createHash("sha256").update(body).digest("hex");
function save(file, content) {
  const output = new URL("../../" + file, import.meta.url);
  if (process.argv.includes("--check")) {
    if (content !== readFileSync(output, "utf8")) throw new Error("Stale generated file " + file);
  } else writeFileSync(output, content);
}
const common = read("common.sh") + "\n";
const linux = common + read("linux.sh.in").replace("@@COMPOSE@@", () => read("compose.yaml")) + "\n";
const scripts = {
  linux,
  macos: common + read("macos.sh.in").replace("@@LINUX@@", () => linux.trimEnd()) + "\n",
  windows: read("windows.ps1.in").replace("@@LINUX@@", () => linux.trimEnd()).replace("@@LINUX_SHA@@",hash(linux)) + "\n",
};
const manifest = {};
for (const [key, body] of Object.entries(scripts)) {
  const path = "/own-pc/1.0.0/" + key + (key === "windows" ? ".ps1" : ".sh");
  const url = "https://apptestlab.vercel.app" + path;
  const sha = hash(body);
  save("public" + path, body);
  const commands = {};
  for (const action of ["start","status","stop","uninstall"]) {
    const check = key === "macos" ? "shasum -a 256" : "sha256sum";
    commands[action] = key === "windows" ?
      "& { $ErrorActionPreference='Stop'; $p=[IO.Path]::GetTempFileName(); try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 90 -MaximumRedirection 0 -Uri '" + url + "' -OutFile $p; $bytes=[IO.File]::ReadAllBytes($p); if([BitConverter]::ToString([Security.Cryptography.SHA256]::Create().ComputeHash($bytes)).Replace('-','') -ne '" + sha + "'){throw 'Installer SHA-256 mismatch. Stop.'}; & ([scriptblock]::Create([Text.Encoding]::UTF8.GetString($bytes))) -Mode " + action + " } finally { Remove-Item -LiteralPath $p -Force } }" :
      "/bin/bash -c 'set -eu; umask 077; export PATH=/usr/bin:/bin; unset BASH_ENV ENV TAR_OPTIONS; p=$(mktemp); clean(){ rm -f \"$p\"; }; trap clean EXIT; curl -q -fsS --proto =https --max-time 90 -o \"$p\" " + url + "; echo \"" + sha + "  $p\" | " + check + " -c - || { echo \"Installer SHA-256 mismatch. Stop.\"; exit 1; }; /bin/bash \"$p\" " + action + "'";
    if (/[\r\n]/.test(commands[action])) throw new Error("Must be one line");
  }
  manifest[key] = {path, sha, commands};
  console.log(key, sha);
}
save("app/(marketing)/own-pc/commands.json", JSON.stringify(manifest,null,2)+"\n");

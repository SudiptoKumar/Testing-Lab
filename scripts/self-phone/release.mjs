// Regenerate reviewed copy commands from the exact public installer. Do not edit the JSON.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const project = fileURLToPath(new URL("../../", import.meta.url));
const version = "1.0.0";
const path = "public/self-phone/" + version;
const source = "https://apptestlab.vercel.app/self-phone/" + version + "/setup.mjs";
const sum = createHash("sha256").update(readFileSync(join(project, path, "setup.mjs"))).digest("hex");
const node = "v24.24.0";
const dist = "https://nodejs.org/dist/" + node + "/";
const pins = {
  "win-x64": ["97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc", "48d1892809ac34d21aed7b21b3fbf6d6a4273b34a6637215e02f2d8fcefcb38e"],
  "linux-x64": ["dde10a3a9dc4b3a942ecd0aef322dd9ed3ad869eebe7988cfba8101efd6ea937", "33a44002e9325102d5c6b62ded489d780fa5de598991538bc3c83187718ce48f"],
  "darwin-arm64": ["a729e07b7a04780eaf657544ab0a6d6c25a64a06f835cbc4caf50d9fe4126e14", "83f766c7d54f39f0f8f99bf6ae4364c1db505399c2fb270155d3d975d2789c37"],
  "darwin-x64": ["584e8ea7a28ae61bd74d550c23883026b6febf7c0def35588a0ff62128875272", "2e7ddcf69ddc3c213d7bf1e9d01cfa979e8b2d55473968f74c3f2f8d7de987b1"],
};

function powershell(mode, bundled = false) {
  const [archive, binary] = pins["win-x64"];
  const offline = mode === "uninstall";
  const dir = "node-" + node + "-win-x64";
  const statements = [
    "$ErrorActionPreference='Stop'",
    "$env:NODE_OPTIONS=$null", "$env:NODE_PATH=$null",
    "if(([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)){throw 'Use normal PowerShell, not Administrator'}",
    "if($env:PROCESSOR_ARCHITECTURE -ne 'AMD64'){throw 'Open 64-bit PowerShell on Windows x64'}",
    "$c=Join-Path $HOME '.android-testing-lab-phone'",
    "$t=New-Item -ItemType Directory -Path ([IO.Path]::Combine([IO.Path]::GetTempPath(),[guid]::NewGuid().ToString()))",
    "$p=Join-Path $t 'setup.mjs'",
    "$n=Join-Path $t 'node.exe'",
    "$z=Join-Path $t 'node.zip'",
    "function verify($f,$h){if((Get-FileHash -LiteralPath $f -Algorithm SHA256).Hash -ne $h){throw 'SHA-256 failed. Stop and check the release.'}}",
    "function getFile($u,$f){& \"$env:SystemRoot\\System32\\curl.exe\" -q -fS --progress-bar --proto '=https' --max-time 420 -o $f $u; if($LASTEXITCODE){throw 'Download failed. Check your internet and retry.'}}",
  ];
  const work = [
    "Write-Host '[1/5] Checking the setup and portable runtime. No admin access needed.'",
    offline ? "Copy-Item -LiteralPath \"$c\\setup.mjs\" -Destination $p" :
      bundled ? "Copy-Item -LiteralPath \"$PSScriptRoot\\setup.mjs\" -Destination $p" : "getFile '" + source + "' $p",
    "verify $p '" + sum + "'",
    offline ? "Copy-Item -LiteralPath \"$c\\runtime.exe\" -Destination $n" :
      `if(Test-Path -LiteralPath "$c\\runtime.exe"){Copy-Item -LiteralPath "$c\\runtime.exe" -Destination $n}else{getFile '${dist}${dir}.zip' $z; verify $z '${archive}'; & "$env:SystemRoot\\System32\\tar.exe" -xf $z -C $t '${dir}/node.exe'; if($LASTEXITCODE){throw 'Could not unpack Node. Check free disk space.'}; Move-Item -LiteralPath "$t\\${dir}\\node.exe" -Destination $n}`,
    "verify $n '" + binary + "'",
    `& $n $p ${mode} win32`,
    "if($LASTEXITCODE){throw 'Setup stopped. Read the message above.'}",
  ];
  const sep = bundled ? "\n  " : "; ";
  return "& { " + statements.join(sep) + sep + "try { " + work.join(sep) +
    " } finally { Remove-Item -LiteralPath $t.FullName -Recurse -Force } }";
}

function unix(os, mode, bundled = false) {
  const mac = os === "darwin", offline = mode === "uninstall";
  function branch(name, key) {
    const [archive, binary] = pins[key];
    return `${name}) d=node-${node}-${key}; a=${archive}; b=${binary};;`;
  }
  const select = mac ? branch("Darwin-arm64", "darwin-arm64") + " " + branch("Darwin-x86_64", "darwin-x64")
    : branch("Linux-x86_64", "linux-x64");
  const lines = [
    "set -euo pipefail", "umask 077", "unset NODE_OPTIONS NODE_PATH TAR_OPTIONS", "export PATH=/usr/bin:/bin",
    'fail(){ echo "$1" >&2; exit 1; }', '[[ $EUID != 0 ]] || fail "Use your normal account without sudo."',
    'case "$(uname -s)-$(uname -m)" in ' + select + ' *) fail "Select a supported computer tab.";; esac',
    'c="$HOME/.android-testing-lab-phone"', 't=$(mktemp -d)', 'clean(){ rm -rf -- "$t"; }', 'trap clean EXIT',
    'check(){ local s; s=$(' + (mac ? "shasum -a 256" : "sha256sum") + ' "$1"); [[ ${s:0:64} == "$2" ]] || fail "SHA-256 failed. Stop and check the release."; }',
    'get(){ curl -q -fS --progress-bar --proto =https --max-time 420 -o "$2" "$1" || fail "Download failed. Check your internet and retry."; }',
    'echo "[1/5] Checking the setup and portable runtime. No admin access needed."',
    offline ? 'cp "$c/setup.mjs" "$t/setup.mjs"' : bundled ? 'cp "$(dirname "$0")/setup.mjs" "$t/setup.mjs"' : 'get ' + source + ' "$t/setup.mjs"',
    'check "$t/setup.mjs" ' + sum,
    offline ? 'cp "$c/runtime" "$t/node"' :
      'if [[ -f "$c/runtime" ]]; then cp "$c/runtime" "$t/node"; else get "' + dist + '$d.tar.gz" "$t/n.tgz"; check "$t/n.tgz" "$a"; tar -xzf "$t/n.tgz" -C "$t" "$d/bin/node"; mv "$t/$d/bin/node" "$t/node"; fi',
    'check "$t/node" "$b"', 'chmod 700 "$t/node"', '"$t/node" "$t/setup.mjs" ' + mode + " " + os,
  ];
  return bundled ? lines.join("\n") : "/bin/bash -c '" + lines.join("; ") + "'";
}

function output(file, data) {
  const full = join(project, file);
  if (process.argv.includes("--check")) {
    if (readFileSync(full, "utf8") !== data) throw new Error("Regenerate " + file);
  } else writeFileSync(full, data);
}
const commands = {};
for (const [tab, os] of [["windows", "win32"], ["macos", "darwin"], ["linux", "linux"]]) {
  commands[tab] = {};
  for (const mode of ["usb", "wifi", "uninstall"]) {
    const line = tab === "windows" ? powershell(mode) : unix(os, mode);
    if (line.includes("\n") || !line.includes(sum)) throw new Error("Invalid copy command");
    commands[tab][mode] = line;
  }
}
output("app/(marketing)/real-phone/commands.json", JSON.stringify({ version, source, sum, commands }, null, 2) + "\n");
output(path + "/install.ps1", "# Run beside setup.mjs from the verified source archive. No policy changes.\nparam([ValidateSet('usb','wifi','uninstall')][string]$Mode='usb')\n" + powershell("$Mode", true) + "\n");
for (const os of ["darwin", "linux"]) {
  output(path + "/install-" + os + ".sh", "#!/bin/bash\n# Run beside setup.mjs from the verified source archive.\nmode=${1:-usb}\ncase $mode in usb|wifi|uninstall) ;; *) echo 'Choose usb, wifi or uninstall'; exit 1;; esac\n" + unix(os, '"$mode"', true) + "\n");
}
console.log("Verified command set for " + version + "   " + sum);

#!/bin/bash
# Run beside setup.mjs from the verified source archive.
mode=${1:-usb}
case $mode in usb|wifi|uninstall) ;; *) echo 'Choose usb, wifi or uninstall'; exit 1;; esac
set -euo pipefail
umask 077
unset NODE_OPTIONS NODE_PATH TAR_OPTIONS
export PATH=/usr/bin:/bin
fail(){ echo "$1" >&2; exit 1; }
[[ $EUID != 0 ]] || fail "Use your normal account without sudo."
case "$(uname -s)-$(uname -m)" in Darwin-arm64) d=node-v24.24.0-darwin-arm64; a=a729e07b7a04780eaf657544ab0a6d6c25a64a06f835cbc4caf50d9fe4126e14; b=83f766c7d54f39f0f8f99bf6ae4364c1db505399c2fb270155d3d975d2789c37;; Darwin-x86_64) d=node-v24.24.0-darwin-x64; a=584e8ea7a28ae61bd74d550c23883026b6febf7c0def35588a0ff62128875272; b=2e7ddcf69ddc3c213d7bf1e9d01cfa979e8b2d55473968f74c3f2f8d7de987b1;; *) fail "Select a supported computer tab.";; esac
c="$HOME/.android-testing-lab-phone"
t=$(mktemp -d)
clean(){ rm -rf -- "$t"; }
trap clean EXIT
check(){ local s; s=$(shasum -a 256 "$1"); [[ ${s:0:64} == "$2" ]] || fail "SHA-256 failed. Stop and check the release."; }
get(){ curl -q -fS --progress-bar --proto =https --max-time 420 -o "$2" "$1" || fail "Download failed. Check your internet and retry."; }
echo "[1/5] Checking the setup and portable runtime. No admin access needed."
cp "$(dirname "$0")/setup.mjs" "$t/setup.mjs"
check "$t/setup.mjs" 4ad910a8492a5289137a4dbdf8e441ab4ffa79aaf8a5007435d28873e4b3c46d
if [[ -f "$c/runtime" ]]; then cp "$c/runtime" "$t/node"; else get "https://nodejs.org/dist/v24.24.0/$d.tar.gz" "$t/n.tgz"; check "$t/n.tgz" "$a"; tar -xzf "$t/n.tgz" -C "$t" "$d/bin/node"; mv "$t/$d/bin/node" "$t/node"; fi
check "$t/node" "$b"
chmod 700 "$t/node"
"$t/node" "$t/setup.mjs" "$mode" darwin

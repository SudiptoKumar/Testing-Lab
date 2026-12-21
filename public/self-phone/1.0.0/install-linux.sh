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
case "$(uname -s)-$(uname -m)" in Linux-x86_64) d=node-v24.24.0-linux-x64; a=dde10a3a9dc4b3a942ecd0aef322dd9ed3ad869eebe7988cfba8101efd6ea937; b=33a44002e9325102d5c6b62ded489d780fa5de598991538bc3c83187718ce48f;; *) fail "Select a supported computer tab.";; esac
c="$HOME/.android-testing-lab-phone"
t=$(mktemp -d)
clean(){ rm -rf -- "$t"; }
trap clean EXIT
check(){ local s; s=$(sha256sum "$1"); [[ ${s:0:64} == "$2" ]] || fail "SHA-256 failed. Stop and check the release."; }
get(){ curl -q -fS --progress-bar --proto =https --max-time 420 -o "$2" "$1" || fail "Download failed. Check your internet and retry."; }
echo "[1/5] Checking the setup and portable runtime. No admin access needed."
cp "$(dirname "$0")/setup.mjs" "$t/setup.mjs"
check "$t/setup.mjs" 4ad910a8492a5289137a4dbdf8e441ab4ffa79aaf8a5007435d28873e4b3c46d
if [[ -f "$c/runtime" ]]; then cp "$c/runtime" "$t/node"; else get "https://nodejs.org/dist/v24.24.0/$d.tar.gz" "$t/n.tgz"; check "$t/n.tgz" "$a"; tar -xzf "$t/n.tgz" -C "$t" "$d/bin/node"; mv "$t/$d/bin/node" "$t/node"; fi
check "$t/node" "$b"
chmod 700 "$t/node"
"$t/node" "$t/setup.mjs" "$mode" linux

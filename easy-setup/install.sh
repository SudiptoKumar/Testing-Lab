#!/bin/bash
# Compatibility entry point for the reviewed ZIP.
set -eu
dir=$(cd "$(dirname "$0")/../public/own-pc/1.0.0" && pwd)
case $(uname -s) in
  Linux) exec /bin/bash "$dir/linux.sh" "$@" ;;
  Darwin) exec /bin/bash "$dir/macos.sh" "$@" ;;
  *) echo 'Use the Windows PowerShell installer on a Windows PC.' >&2; exit 1 ;;
esac

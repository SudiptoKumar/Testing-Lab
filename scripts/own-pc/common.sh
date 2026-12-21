#!/bin/bash
# Android Testing Lab. Powered by Holtdroid (Apache-2.0). Candidate, NOT VERIFIED.
set -Eeuo pipefail
umask 077
export PATH=/usr/sbin:/usr/bin:/sbin:/bin
unset BASH_ENV ENV CDPATH TAR_OPTIONS DOCKER_HOST DOCKER_CONTEXT DOCKER_CONFIG DOCKER_TLS_VERIFY COMPOSE_FILE COMPOSE_ENV_FILES COMPOSE_PROFILES
mode=${1:-start}
guest=${2:-}
case $mode in start|status|stop|uninstall) ;; *) echo 'Use start, status, stop or uninstall.' >&2; exit 2;; esac
portal=http://127.0.0.1:18808
base="$HOME/.android-testing-lab-own-pc"
fail() {
  if [[ -n ${log:-} ]]; then printf 'Stopped. %s\n' "$*" >>"$log"; fi
  printf 'Stopped. %s\n' "$*" >&2; exit 1
}
log=''
[[ $EUID != 0 && $HOME == /* && $HOME != / && -d $HOME && -O $HOME ]] || fail 'Use a regular account with your own home folder.'
[[ ! -L $base ]] || fail 'The setup directory is a link. No changes made.'
if [[ ! -e $base ]]; then
  [[ $mode == start ]] || { echo 'Own PC is not installed here.'; exit 0; }
  mkdir -m 700 "$base"
  echo 'atl-own-pc-v1' >"$base/owner"
fi
[[ -d $base && -O $base && ! -L $base/owner && -f $base/owner && $(<"$base/owner") == atl-own-pc-v1 ]] || fail 'Unrecognized folder. Nothing was removed.'
chmod 700 "$base"
cd "$base"
for file in .busy progress.log credentials compose.yaml lima lima-home ubuntu.yaml project; do
  [[ ! -L $file ]] || fail 'Unexpected symbolic link in the setup folder.'
done
if ! mkdir .busy 2>/dev/null; then
  if [[ -f .busy/pid ]] && grep -Eq '^[1-9][0-9]*$' .busy/pid && kill -0 "$(<.busy/pid)" 2>/dev/null; then fail 'Another setup is running. Wait for it to finish.'; fi
  [[ -f .busy/pid ]] || fail 'A setup is starting. Retry shortly.'
  rm -f .busy/pid; rmdir .busy; mkdir .busy || fail 'Could not lock setup.'
fi
echo "$$" >.busy/pid
trap 'rm -f "$base/.busy/pid"; rmdir "$base/.busy" 2>/dev/null || true' EXIT
log="$base/progress.log"
say() { printf '%s\n' "$*" | tee -a "$log"; }
r=1
stage='preflight'
trap 'r=$?; say "Failed during $stage (code $r). Read the message above. Run the same line to resume. Log: $log" >&2; exit "$r"' ERR
say "Own PC | $mode | NOT VERIFIED | $(date -u) | Log: $log"
confirm() {
  echo 'This permanently removes the Lab environment and its apps, data and password. Shared packages stay installed.'
  printf 'Type REMOVE to continue: '
  read -r answer </dev/tty && [[ $answer == REMOVE ]] || fail 'Cancelled.'
}
erase() {
  [[ $PWD == "$base" && ! -L $base && -O $base && $(<owner) == atl-own-pc-v1 ]] || fail 'Ownership check failed.'
  cd "$HOME"
  rm -rf -- "$base"
  echo 'Own PC removed. Shared packages and downloaded Docker image layers, if any, are unchanged.'
  exit 0
}
probe() { curl -q --noproxy '*' --max-time 3 -so /dev/null -w '%{http_code}' "$portal$1" || true; }
open_tab() {
  [[ $guest != --guest ]] || return 0
  if [[ $(uname -s) == Darwin ]]; then open "$portal" || echo "Open $portal"
  elif command -v xdg-open >/dev/null; then xdg-open "$portal" >/dev/null 2>&1 || echo "Open $portal"
  else echo "Open $portal in your browser."; fi
}
free_kib() { df -Pk "$1" | awk 'END {print $4}'; }

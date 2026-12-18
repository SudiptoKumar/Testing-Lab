#!/usr/bin/env bash
# Android Lab — one-command setup for Linux (Arch/CachyOS, Ubuntu/Debian, Fedora).
# Usage:
#   ./install.sh            install everything + start + open browser
#   ./install.sh start|stop|status|uninstall
#   ./install.sh --dry-run  print what would happen, change nothing
# Idempotent: safe to run again. Needs sudo for packages/Docker/kernel module.
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$DIR"
DRY_RUN=0
CMD="install"
for a in "$@"; do
  case "$a" in
    --dry-run) DRY_RUN=1 ;;
    install|start|stop|status|uninstall) CMD="$a" ;;
    -h|--help) grep '^#' "$0" | head -8; exit 0 ;;
    *) echo "Unknown option: $a" >&2; exit 2 ;;
  esac
done

say() { printf '\n==> %s\n' "$*"; }
run() { if [ "$DRY_RUN" = 1 ]; then echo "[dry-run] $*"; else "$@"; fi; }
sudo_run() { if [ "$DRY_RUN" = 1 ]; then echo "[dry-run] sudo $*"; else sudo "$@"; fi; }

compose() {
  if docker compose version >/dev/null 2>&1; then docker compose "$@";
  elif command -v docker-compose >/dev/null; then docker-compose "$@";
  else echo "Docker Compose not found." >&2; return 1; fi
}

# Port from .env without sourcing it (hash line must never be shell-expanded).
if [ -f .env ]; then
  LAB_PORT="$(sed -n 's/^LAB_PORT=//p' .env | tail -1)"
  LAB_PORT="${LAB_PORT:-8000}"
else
  LAB_PORT=8000
fi
compose_smart() {
  if docker info >/dev/null 2>&1; then compose "$@"; else sudo docker compose "$@"; fi
}

case "$CMD" in
  start)   compose_smart up -d; echo "Open http://127.0.0.1:${LAB_PORT}"; exit 0 ;;
  stop)    compose_smart down; echo "Stopped. Android data kept."; exit 0 ;;
  status)  compose_smart ps; exit 0 ;;
  uninstall)
    compose_smart down -v || true
    echo "Containers + Android data removed. Docker itself left installed."
    echo "Delete this folder to remove everything else: $DIR"
    exit 0 ;;
esac

# ---------- checks ----------
say "Checking this computer"
ARCH="$(uname -m)"
case "$ARCH" in x86_64|aarch64) ;; *) echo "Unsupported CPU: $ARCH" >&2; exit 1 ;; esac
RAM_GB=$(( $(awk '/MemTotal/{print $2}' /proc/meminfo) / 1024 / 1024 ))
DISK_GB=$(df -Pk "$DIR" | awk 'NR==2{print int($4/1024/1024)}')
echo "CPU: $ARCH   RAM: ${RAM_GB} GB   Free disk here: ${DISK_GB} GB"
[ "$RAM_GB" -ge 8 ]  || echo "WARNING: under 8 GB RAM — 1 Android session max, may be slow."
[ "$DISK_GB" -ge 25 ] || { echo "Need at least 25 GB free disk." >&2; exit 1; }
if grep -qi microsoft /proc/version 2>/dev/null; then
  echo "This is WSL2. Stock WSL2 kernel has no Android binder, so redroid" >&2
  echo "cannot boot here. Use install.ps1 on Windows (it creates a Linux VM)," >&2
  echo "or run this script on real Linux / inside a Linux VM." >&2
  exit 1
fi

# ---------- packages ----------
say "Installing Docker + tools (skips anything already present)"
if command -v pacman >/dev/null; then            # Arch / CachyOS / Manjaro
  # No "-Sy" partial upgrade (unsupported on Arch, can break the system):
  # install from the current sync DB, full upgrade only if that fails.
  sudo_run pacman -S --needed --noconfirm docker docker-compose git curl openssl \
    || sudo_run pacman -Syu --needed --noconfirm docker docker-compose git curl openssl
elif command -v apt-get >/dev/null; then         # Ubuntu / Debian
  sudo_run apt-get update
  sudo_run apt-get install -y docker.io docker-compose-v2 git curl openssl \
    || sudo_run apt-get install -y docker.io docker-compose git curl openssl
  # binder module ships in the extra-modules package on Ubuntu
  if ! grep -qw binder /proc/filesystems; then
    sudo_run apt-get install -y "linux-modules-extra-$(uname -r)" || true
  fi
elif command -v dnf >/dev/null; then             # Fedora
  sudo_run dnf install -y moby-engine docker-compose git curl openssl || \
    sudo_run dnf install -y docker docker-compose git curl openssl
else
  echo "Unsupported distro. Install Docker + Compose manually, then re-run." >&2
  exit 1
fi

if command -v systemctl >/dev/null; then
  sudo_run systemctl enable --now docker || true
fi
ME="${USER:-$(id -un)}"
if ! id -nG "$ME" | grep -qw docker; then
  sudo_run usermod -aG docker "$ME" || true
  echo "Added $ME to docker group (takes effect next login; using sudo for now)."
fi
DOCKER="docker"
docker info >/dev/null 2>&1 || DOCKER="sudo docker"

# ---------- binder (Android IPC in kernel) ----------
say "Checking Android binder support in kernel"
if [ "$DRY_RUN" = 1 ]; then
  echo "[dry-run] modprobe binder_linux / binder; mount binderfs if needed"
else
  sudo modprobe binder_linux devices="binder,hwbinder,vndbinder" 2>/dev/null \
    || sudo modprobe binder 2>/dev/null || true
  sudo modprobe ashmem_linux 2>/dev/null || true   # optional; memfd used instead
  if grep -qw binder /proc/filesystems; then
    sudo mkdir -p /dev/binderfs
    mountpoint -q /dev/binderfs || sudo mount -t binder binder /dev/binderfs || true
    echo "binder: OK"
    # persist across reboot where systemd exists
    if command -v systemctl >/dev/null && [ -d /etc/modules-load.d ]; then
      echo -e "binder_linux\nashmem_linux" | sudo tee /etc/modules-load.d/android-lab.conf >/dev/null || true
    fi
  else
    echo "ERROR: this kernel has no binder. redroid cannot boot." >&2
    echo "Arch/CachyOS: use a kernel with binder built in (linux-cachyos / linux-zen)." >&2
    echo "Ubuntu: install linux-modules-extra-\$(uname -r) and reboot, then re-run." >&2
    exit 1
  fi
fi

# ---------- password + pinned upstream ----------
if [ ! -f .env ]; then
  say "Creating your lab password (saved in .env, chmod 600)"
  if [ "$DRY_RUN" = 1 ]; then
    echo "[dry-run] generate password + bcrypt hash + pin ws-scrcpy commit -> .env"
  else
    PASSWORD="$(openssl rand -base64 18 | tr -d '/+=' | cut -c1-20)"
    HASH="$($DOCKER run --rm caddy:2-alpine caddy hash-password --plaintext "$PASSWORD")"
    [ -n "$HASH" ] || { echo "ERROR: password hash generation failed." >&2; exit 1; }
    # Pin ws-scrcpy to today's exact commit (reproducible, not floating master)
    REF="$(git ls-remote https://github.com/NetrisTV/ws-scrcpy.git HEAD | cut -f1)"
    [ -n "$REF" ] || { echo "ERROR: could not reach GitHub to pin ws-scrcpy. Check internet, re-run." >&2; exit 1; }
    umask 077
    # LAB_PASSWORD_HASH is single-quoted on purpose: a bcrypt hash is full of
    # "$" signs, and unquoted Compose/bash would eat them as variables,
    # silently breaking the login password.
    cat > .env <<EOF
LAB_PORT=8000
LAB_USER=lab
LAB_PASSWORD=$PASSWORD
LAB_PASSWORD_HASH='$HASH'
WS_SCRCPY_REF=$REF
REDROID_IMAGE=redroid/redroid:14.0.0-latest
EOF
    chmod 600 .env
    echo "Username: lab   Password: $PASSWORD"
    echo "(also saved in $DIR/.env — keep it private)"
  fi
else
  say "Existing .env found — keeping your password (idempotent)"
  # Repair .env files written by the first candidate, where the bcrypt hash
  # was unquoted and Compose would mangle its "$" signs.
  if [ "$DRY_RUN" != 1 ] && grep -q "^LAB_PASSWORD_HASH=[^']" .env; then
    sed -i "s|^LAB_PASSWORD_HASH=\(.*\)\$|LAB_PASSWORD_HASH='\1'|" .env
    echo "Repaired LAB_PASSWORD_HASH quoting in .env (login would have failed)."
  fi
fi

# ---------- start ----------
say "Downloading Android + building streamer (first time: several GB, be patient)"
if [ "$DRY_RUN" = 1 ]; then
  echo "[dry-run] docker compose pull redroid caddy; docker compose up -d --build"
  echo "[dry-run] wait for http://127.0.0.1:8000, then open browser"
  echo "Dry run complete. Nothing was changed."
  exit 0
fi
# Do NOT source .env in bash (the bcrypt hash must stay literal);
# Compose reads .env itself. LAB_PORT was parsed safely at the top.
if [ "$DOCKER" = "docker" ]; then compose up -d --build; else sudo docker compose up -d --build; fi

say "Waiting for the lab website"
for i in $(seq 1 60); do
  if curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:${LAB_PORT:-8000}/" | grep -qE '200|401'; then
    break
  fi
  sleep 5
  [ "$i" = 60 ] && echo "Still starting — check: ./install.sh status ; docker logs android-lab-redroid"
done

URL="http://127.0.0.1:${LAB_PORT:-8000}"
echo ""
echo "=================================================="
echo " Android Lab ready:  $URL"
echo " Username: lab   Password: see .env (LAB_PASSWORD)"
echo " Android takes ~1-2 min to boot first time."
echo " Stop: ./install.sh stop    Remove: ./install.sh uninstall"
echo "=================================================="
command -v xdg-open >/dev/null && xdg-open "$URL" >/dev/null 2>&1 || true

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
[[ $(uname -s) == Darwin && $(uname -m) == arm64 ]] || fail 'Own PC on Mac requires Apple silicon. Open Terminal without Rosetta or choose Real phone.'
export LIMA_HOME="$base/lima-home"
lima="$base/lima/bin/limactl"
vm=lab-android
if [[ $mode == uninstall ]]; then confirm; fi
if [[ $mode == start ]]; then
  stage='checking Mac resources'
  say '1/4 | Preparing the Linux VM. Allow several GB of downloads.'
  [[ $(sysctl -n hw.memsize) -ge 12884901888 ]] || fail 'Use a Mac with at least 12 GiB of memory.'
  if [[ ! -d $LIMA_HOME/$vm && $(free_kib "$base") -lt 41943040 ]]; then fail 'Free 40 GiB for the Linux VM first.'; fi
  stage='checking Lima'
  url=https://github.com/lima-vm/lima/releases/download/v2.3.1/lima-2.3.1-Darwin-arm64.tar.gz
  expected=79d2b6c357cfd1c4a93ead440d7f545c5b5e159d1c2090c4a2b418cfa4198bc1
  [[ ! -L lima.tgz ]] || fail 'Unexpected file link.'
  if [[ ! -f lima.tgz ]] || ! printf '%s  lima.tgz\n' "$expected" | shasum -a 256 -c - >/dev/null; then
    tmp=$(mktemp ./lima.XXXXXXXX)
    curl -q --proto '=https' --proto-redir '=https' -fSL --max-time 1200 --retry 2 "$url" -o "$tmp"
    printf '%s  %s\n' "$expected" "$tmp" | shasum -a 256 -c - || fail 'Lima checksum failed.'
    mv "$tmp" lima.tgz
  fi
  tmp=$(mktemp -d ./unpack.XXXXXXXX)
  tar -xzf lima.tgz -C "$tmp"
  [[ -x $tmp/bin/limactl ]] || fail 'The Lima archive layout has changed.'
  rm -rf ./lima; mv "$tmp" lima
  cat >ubuntu.yaml <<'VM'
vmType: vz
images:
  - location: "https://cloud-images.ubuntu.com/releases/noble/release-20261213/ubuntu-24.04-server-cloudimg-arm64.img"
    arch: "aarch64"
    digest: "sha256:ea34206e23c020547e9545654f3ac9369bfd6e02b5d29e0686b143a14cbe73a7"
cpus: 4
memory: "8GiB"
disk: "40GiB"
mounts: []
containerd:
  system: false
  user: false
portForwards:
  - guestIP: "127.0.0.1"
    guestPort: 18808
    hostIP: "127.0.0.1"
    hostPort: 18808
  - guestPortRange: [1, 65535]
    ignore: true
VM
fi
if [[ ! -d $LIMA_HOME/$vm && $mode != start ]]; then
  if [[ $mode == uninstall ]]; then erase; fi
  echo 'No VM created.'; exit 0
fi
[[ -x $lima && ! -L $LIMA_HOME/$vm ]] || fail 'Lima is incomplete. Run start again.'
export PATH="$base/lima/bin:$PATH"
if [[ $mode == uninstall ]]; then
  if [[ $("$lima" list "$vm" --format '{{.Status}}') == Running ]]; then "$lima" stop "$vm" || fail 'Close the VM and retry.'; fi
  "$lima" delete "$vm" --force; erase
fi
if [[ $mode == stop ]]; then "$lima" stop "$vm"; say 'The Linux VM is stopped.'; exit 0; fi
if [[ $mode == status ]]; then
  "$lima" list "$vm"
  if [[ $(probe /api/v1/sessions) == 401 ]]; then say 'Local password gate detected.'; else say 'Local service not confirmed.'; fi
  exit 0
fi
stage='starting the Apple silicon Linux VM'
say '2/4 | Starting Ubuntu in Lima. Keep Terminal open.'
if [[ ! -d $LIMA_HOME/$vm ]]; then
  "$lima" start --name="$vm" --yes ./ubuntu.yaml
else
  if [[ $("$lima" list "$vm" --format '{{.Status}}') != Running ]]; then "$lima" start --yes "$vm"; fi
fi
stage='preparing the guest'
say '3/4 | Setting up Android tools inside Linux.'
"$lima" shell --workdir /home/ "$vm" bash -s -- start --guest <<'GUEST'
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
[[ $(uname -s) == Linux && $(uname -m) =~ ^(x86_64|aarch64)$ ]] || fail 'Use 64-bit Linux on Intel, AMD or ARM.'
if grep -qi microsoft /proc/version; then fail 'This setup needs Linux binder. Use the Windows PowerShell VM setup outside WSL.'; fi
project=atl-ownpc
compose_file="$base/compose.yaml"
compose_spec() {
  cat <<'COMPOSE'
# Adapted from holtdroid/holtdroid v1.0.0, Apache-2.0. See docs/own-pc/NOTICE.
# Changes: password required, loopback only, one slot, no sync, no auto restart, pinned images.
services:
  api:
    image: ghcr.io/holtdroid/holtdroid@sha256:bdabb0f9b385189834f6100ce2cb822b51dc87c0713aa028f1315d3044f21307
    command: ["api", "--config", "/etc/holtdroid/config.yaml"]
    env_file: ["./credentials"]
    ports: ["127.0.0.1:18808:8080"]
    depends_on: [provider-docker]
    configs:
      - source: api-config
        target: /etc/holtdroid/config.yaml
    volumes:
      - data:/var/lib/holtdroid
      - cache:/var/cache/holtdroid
    networks: [local]
  provider-docker:
    image: ghcr.io/holtdroid/holtdroid@sha256:bdabb0f9b385189834f6100ce2cb822b51dc87c0713aa028f1315d3044f21307
    command: ["provider-docker", "--config", "/etc/holtdroid/config.yaml"]
    user: "0:0"
    configs:
      - source: provider-config
        target: /etc/holtdroid/config.yaml
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock
      - state:/var/lib/holtdroid
    networks: [local]
configs:
  api-config:
    content: |
      listen: ":8080"
      internalListen: ":8081"
      internalURL: http://api:8081
      auth:
        mode: password
        sessionKey: env:SESSION_KEY
        password: env:HOLTDROID_PASSWORD
      database:
        type: sqlite
        path: /var/lib/holtdroid/holtdroid.db
      storage:
        type: filesystem
        filesystem:
          dir: /var/cache/holtdroid
      recordings:
        enabled: false
        share: false
      ssh:
        enabled: false
        allowADB: false
        allowReverse: false
      adb:
        browser: false
        ownerOnly: true
      mcp:
        enabled: false
        allowEval: false
        allowFrida: false
        allowADB: false
      scripts:
        enabled: false
      webdriver:
        enabled: false
      appData:
        enabled: true
      sources:
        - name: local
          type: filesystem
          filesystem:
            dir: /var/lib/holtdroid/apks
      providers:
        - name: docker
          url: http://provider-docker:8080
  provider-config:
    content: |
      listen: ":8080"
      network: atl-ownpc-net
      slots: 1
      imagePullPolicy: Never
      image: ghcr.io/holtdroid/holtdroid-session@sha256:006bddb577b2b2d4ad84cb394c7d2174933aac69a49af3d37109799e94f40fd5
      redroid:
        images:
          "15": ghcr.io/holtdroid/holtdroid-redroid@sha256:862da632fbafe94086b21ebadc58d9692cd8607cec2e65b358c4aa8a8b121892
      stateFile: /var/lib/holtdroid/docker-state.json
networks:
  local:
    name: atl-ownpc-net
volumes:
  data:
  cache:
  state:
COMPOSE
}
root_cmd() { command -v sudo >/dev/null || fail 'An administrator must enable sudo on this computer.'; sudo -- "$@"; }
install_packages() {
  stage='installing signed system packages'
  if command -v pacman >/dev/null; then
    root_cmd pacman -S --needed --noconfirm docker docker-compose curl openssl
  elif command -v apt-get >/dev/null; then
    root_cmd apt-get update
    root_cmd apt-get install -y ca-certificates curl openssl docker.io docker-compose-v2
  elif command -v dnf >/dev/null; then
    root_cmd dnf -y install moby-engine docker-compose curl openssl
  else fail 'This system needs Docker Engine 28 or later and Docker Compose 2.23.1 or later from a trusted package manager.'; fi
}
binder_ready() { grep -qw binder /proc/devices && grep -qw binder /proc/filesystems; }
check_linux() {
  stage='checking Linux memory, disk and Android binder'
  say '10% | Checking memory, free space and binder. Docker can control this computer. Only use an isolated machine you trust.'
  [[ $(awk '/^MemTotal:/{print $2}' /proc/meminfo) -ge 7168000 ]] || fail 'Use a machine with at least 8 GB of RAM.'
  if ! binder_ready && ! command -v modprobe >/dev/null; then
    fail 'Android binder is missing and Linux cannot load kernel modules here. Use a full Linux host with binder and binderfs.'
  fi
  local disk=/var/lib
  [[ -d $disk ]] || disk=/
  if [[ ! -e project && $(free_kib "$disk") -lt 12582912 ]]; then fail 'Free at least 12 GiB on the drive containing /var/lib.'; fi
  if ! binder_ready; then
    say 'Linux may ask for your password to load binder or install signed packages. Typed passwords are hidden.'
    if ! root_cmd modprobe binder_linux && [[ -f /etc/lsb-release ]] && grep -q Ubuntu /etc/lsb-release; then
      root_cmd apt-get update
      root_cmd apt-get install -y "linux-modules-extra-$(uname -r)" || fail 'The running kernel has no matching binder package. Boot a supported Ubuntu kernel and retry.'
      root_cmd modprobe binder_linux || fail 'The current kernel could not load binder. Restart into a kernel with binder and binderfs.'
    fi
  fi
  binder_ready || fail 'Android needs binder and binderfs. This kernel does not offer both. Use a supported kernel, restart and rerun. No containers were started.'
  say '25% | Binder and binderfs are available. Checking Docker.'
  if ! command -v docker >/dev/null || ! docker compose version >/dev/null 2>&1 || ! command -v openssl >/dev/null || ! command -v curl >/dev/null; then
    install_packages
  fi
  if [[ ! -S /var/run/docker.sock ]]; then
    root_cmd systemctl start docker || fail 'Docker could not start. Check the system service and retry.'
  fi
}
if [[ $mode == start ]]; then check_linux; fi
if [[ $mode != start && ! -e project ]]; then
  if [[ $mode == uninstall ]]; then confirm; erase; fi
  echo 'Installation did not reach Docker. Run start to resume.'; exit 0
fi
[[ -S /var/run/docker.sock ]] || fail 'The Docker service is unavailable. Start Docker and try again.'
docker_bin=$(command -v docker) || fail 'Docker is missing. Run start again.'
prefix=()
if [[ ! -w /var/run/docker.sock ]]; then prefix=(sudo --); fi
dock() { "${prefix[@]}" "$docker_bin" --host unix:///var/run/docker.sock "$@"; }
dc() { dock compose --env-file /dev/null -p "$project" -f "$compose_file" "$@"; }
stage='checking Docker permissions and version'
engine=$(dock version --format '{{.Server.Version}}')
compose_ver=$(dock compose version --short)
[[ ${engine%%.*} =~ ^[0-9]+$ && ${engine%%.*} -ge 28 ]] || fail 'Update Docker Engine to 28 or later for safer local port binding.'
[[ $(printf '%s\n' 2.23.1 "${compose_ver#v}" | sort -V | head -1) == 2.23.1 ]] || fail 'Update Docker Compose to 2.23.1 or later.'
if [[ ! -f project ]]; then
  storage=$(dock info --format '{{.DockerRootDir}}')
  if [[ -d $storage && -r $storage && $(free_kib "$storage") -lt 12582912 ]]; then fail 'Docker needs at least 12 GiB of free disk space.'; fi
  existing=$(dock ps -aq --filter "label=com.docker.compose.project=$project")
  volumes=$(dock volume ls -q --filter "label=com.docker.compose.project=$project")
  networks=$(dock network ls --format '{{.Name}}')
  existing_provider=$(dock ps -aq --filter 'label=holtdroid.managed-by=holtdroid-provider-docker')
  [[ -z $existing$volumes$existing_provider ]] && ! grep -qx atl-ownpc-net <<<"$networks" || fail 'Another Holtdroid or Lab installation exists. Use a clean, dedicated Docker host.'
  images=$(dock ps --format '{{.Image}}')
  if grep -q 'holtdroid/holtdroid' <<<"$images"; then fail 'Another Holtdroid provider may be using this host.'; fi
  if [[ ! -e credentials ]]; then
    key=$(openssl rand -hex 32); password=$(openssl rand -hex 16)
    tmp=$(mktemp ./private.XXXXXXXX)
    printf 'SESSION_KEY=%s\nHOLTDROID_PASSWORD=%s\n' "$key" "$password" >"$tmp"
    mv "$tmp" credentials
  fi
  echo "$project" >project
fi
[[ $(<project) == "$project" && -O project && -O credentials && -f credentials ]] || fail 'Missing project identity or password file. Restore the private setup folder.'
chmod 600 credentials
grep -Eq '^SESSION_KEY=[0-9a-f]{64}$' credentials && grep -Eq '^HOLTDROID_PASSWORD=[0-9a-f]{32}$' credentials && [[ $(wc -l <credentials) -eq 2 ]] || fail 'The credentials file is damaged.'
# Never run a Compose file obtained from an earlier mutable working directory.
tmp=$(mktemp ./compose.XXXXXXXX)
compose_spec >"$tmp"; mv "$tmp" compose.yaml
dc config -q
if [[ $mode == status ]]; then
  dc ps -a
  if [[ $(probe /healthz) == 200 && $(probe /api/v1/sessions) == 401 ]]; then say "The password gate is up at $portal. Android readiness is shown after login."
  else say 'No protected portal confirmed. Run start to resume.'; fi
  exit 0
fi
if [[ $mode == stop || $mode == uninstall ]]; then
  [[ $mode != uninstall ]] || confirm
  # Session containers have their own lifecycle and are not Compose services.
  sessions=$(dock ps -aq --filter 'label=holtdroid.managed-by=holtdroid-provider-docker')
  [[ -z $sessions ]] || fail 'End every session in the portal first, then retry. No shared containers were removed.'
  dc stop
  if [[ $mode == uninstall ]]; then dc down --volumes; erase; fi
  say 'Stopped. Run start to resume.'; exit 0
fi
stage='downloading and verifying images'
say '40% | Checking three pinned images. The first download is several GB. Run this line again if interrupted.'
while read -r ref; do
  if ! dock image inspect "$ref" >/dev/null 2>&1; then
    timeout 2400 "${prefix[@]}" "$docker_bin" --host unix:///var/run/docker.sock pull "$ref" || fail 'Image download failed. Check disk space and access to ghcr.io, then retry.'
  fi
  digests=$(dock image inspect --format '{{range .RepoDigests}}{{println .}}{{end}}' "$ref")
  grep -Fxq "$ref" <<<"$digests" || fail 'An image did not match its pinned digest. Setup stopped.'
done < <(grep -Eo 'ghcr.io/holtdroid/[^ ]+@sha256:[a-f0-9]{64}' compose.yaml | sort -u)
stage='starting the private portal'
say '75% | Starting the portal. Chromium sync is off.'
dc up -d --pull never || fail 'Docker could not start the portal. Check Docker and port 18808, then retry.'
reject() { dc stop || echo 'Stop Docker and inspect the Lab project.' >&2; fail "$*"; }
binding=$(dc port api 8080) || reject 'Could not confirm the local port.'
[[ $binding == 127.0.0.1:18808 ]] || reject 'Unexpected port binding. Refusing to open the browser.'
say '90% | Checking the local address and password.'
for ((i=0;i<60;i++)); do
  [[ $(probe /healthz) != 200 ]] || break
  sleep 2
done
[[ $(probe /healthz) == 200 ]] || reject 'The portal did not answer. Inspect Docker logs for api and provider-docker.'
[[ $(probe /api/v1/sessions) == 401 ]] || reject 'The portal did not reject an anonymous request.'
password=$(sed -n 's/^HOLTDROID_PASSWORD=//p' credentials)
code=$(printf '{"password":"%s"}' "$password" | curl -q --noproxy '*' --max-time 8 -so /dev/null -w '%{http_code}' -H 'Content-Type: application/json' --data-binary @- "$portal/api/v1/auth/login") || reject 'Could not test the password.'
[[ $code == 200 ]] || reject 'Password login failed. The portal was stopped.'
say "100% | Private portal ready at $portal. Sign in, then create an Android 15 session."
printf 'Your local password (keep private): %s\n' "$password"
open_tab
GUEST
stage='checking the Mac connection'
for ((i=0;i<30;i++)); do
  [[ $(probe /api/v1/sessions) != 401 ]] || break
  sleep 1
done
[[ $(probe /api/v1/sessions) == 401 && $(probe /healthz) == 200 ]] || fail 'Could not verify the local VM connection. Close other apps on port 18808 and run start again.'
say '4/4 | Opening the local tab. Use the password shown above.'
open_tab

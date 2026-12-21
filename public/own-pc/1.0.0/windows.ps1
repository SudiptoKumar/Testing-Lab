# Android Testing Lab. Powered by Holtdroid (Apache-2.0). Candidate, NOT VERIFIED.
param([ValidateSet('start','stop','status','uninstall')][string]$Mode='start')
& {
  $ErrorActionPreference = 'Stop'
  Set-StrictMode -Version 3
  if ($env:PROCESSOR_ARCHITECTURE -ne 'AMD64') { throw 'Run 64-bit PowerShell on an Intel or AMD Windows PC.' }
  $user = [Security.Principal.WindowsIdentity]::GetCurrent()
  if (([Security.Principal.WindowsPrincipal]$user).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) { throw 'Open a regular PowerShell window. Only the signed installer or Windows Features may ask for administrator approval.' }
  $base = Join-Path $env:LOCALAPPDATA 'AndroidTestingLab-OwnPC'
  $url = 'http://127.0.0.1:18808'
  $vm = 'ATL-Ubuntu'
  $port = 22973
  $vb = "$env:ProgramFiles\Oracle\VirtualBox\VBoxManage.exe"
  $ssh = "$env:SystemRoot\System32\OpenSSH\ssh.exe"
  $keygen = "$env:SystemRoot\System32\OpenSSH\ssh-keygen.exe"
  $curl = "$env:SystemRoot\System32\curl.exe"
  $log = "$base\progress.log"
  $owner = "atl-ownpc-v1-$($user.User.Value)"
  function Stage([string]$text) {
    Write-Host $text
    Add-Content -LiteralPath $log -Value ("$(Get-Date -Format s) $text")
  }
  function WriteText($path, $value) {
    [IO.File]::WriteAllText($path, ($value -replace "`r`n","`n"), [Text.UTF8Encoding]::new($false))
  }
  function Fetch($uri,$file,$sum) {
    if ((Test-Path -LiteralPath $file) -and (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -eq $sum) { return }
    & $curl -q --proto '=https' --proto-redir '=https' --fail --location --retry 2 --max-time 3600 --progress-bar -o "$file.part" $uri
    if ($LASTEXITCODE) { throw 'Download interrupted. Check your internet and run the same command again.' }
    if ((Get-FileHash -LiteralPath "$file.part" -Algorithm SHA256).Hash -ne $sum) { throw 'SHA-256 mismatch. No file will run. Check the release.' }
    Move-Item -LiteralPath "$file.part" -Destination $file -Force
  }
  function OracleSigned($file) {
    $sig = Get-AuthenticodeSignature -FilePath $file
    if ($sig.Status -ne 'Valid' -or $sig.SignerCertificate.Subject -notmatch '(?i)\bOracle\b') { throw 'Oracle signature check failed. No installer or VM tool will run.' }
  }
  function VBox {
    $reply = & $vb @args
    if ($LASTEXITCODE) { throw "VirtualBox failed during $($args[0]). Check virtualization, available disk and the VM status. Restart Windows if VirtualBox was just installed." }
    $reply
  }
  function OwnedVM {
    $info = VBox showvminfo $id --machinereadable
    $path = (($info | Where-Object { $_ -like 'CfgFile=*' }) -replace '^CfgFile="|"$','').Replace('\\','\')
    if ($info -notcontains "name=`"$vm`"" -or $path -ne "$base\$vm\$vm.vbox") { throw 'VM name or path mismatch. Refusing to change it.' }
    (($info | Where-Object { $_ -like 'VMState=*' }) -replace '^VMState="|"$','')
  }
  function Key($file) {
    if (!(Test-Path -LiteralPath $file)) {
      $empty = '""'
      if ($PSVersionTable.PSVersion -ge [version]'7.3' -and $PSNativeCommandArgumentPassing -ne 'Legacy') { $empty = '' }
      & $keygen -q -t ed25519 -f $file -C atl -N $empty
      if ($LASTEXITCODE) { throw 'Windows OpenSSH could not create a local VM key.' }
    }
    if (!(Test-Path -LiteralPath "$file.pub")) { throw 'An SSH key was interrupted. Remove this unfinished VM with uninstall and retry.' }
  }
  function SeedISO {
    Key 'guest'
    Key 'server'
    $pub = (Get-Content guest.pub -Raw).Trim()
    $hostPub = (Get-Content server.pub -Raw).Trim()
    $hostPrivate = ((Get-Content server) | ForEach-Object { "    $_" }) -join "`n"
    WriteText "$base\known_hosts" "[127.0.0.1]:$port $hostPub`n"
    New-Item -ItemType Directory -Path seed -Force | Out-Null
    WriteText "$base\seed\meta-data" "instance-id: atl-$id`nlocal-hostname: atl-ubuntu`n"
    WriteText "$base\seed\network-config" "version: 2`nethernets:`n  ethernet:`n    match:`n      name: 'e*'`n    dhcp4: true`n"
    WriteText "$base\seed\user-data" @"
#cloud-config
ssh_pwauth: false
disable_root: true
ssh_authorized_keys:
  - $pub
ssh_keys:
  ed25519_private: |
$hostPrivate
  ed25519_public: $hostPub
growpart:
  mode: auto
  devices: ['/']
resize_rootfs: true
"@
    if (!('ATLSeed' -as [type])) {
      Add-Type -TypeDefinition @'
using System;
using System.IO;
using System.Runtime.InteropServices.ComTypes;
public static class ATLSeed {
  public static void Write(object source, string target, long length) {
    var input = (IStream)source;
    byte[] buf = new byte[65536];
    IntPtr count = System.Runtime.InteropServices.Marshal.AllocHGlobal(4);
    try {
      using (var file = new FileStream(target,FileMode.Create,FileAccess.Write)) {
        while (length > 0) {
          input.Read(buf,(int)Math.Min(length,buf.Length),count);
          int n = System.Runtime.InteropServices.Marshal.ReadInt32(count);
          if(n <= 0) throw new EndOfStreamException();
          file.Write(buf,0,n);
          length -= n;
        }
      }
    } finally { System.Runtime.InteropServices.Marshal.FreeHGlobal(count); }
  }
}
'@
    }
    $image = New-Object -ComObject IMAPI2FS.MsftFileSystemImage
    $image.FileSystemsToCreate = 3
    $image.VolumeName = 'CIDATA'
    $image.Root.AddTree("$base\seed",$false)
    $result = $image.CreateResultImage()
    [ATLSeed]::Write($result.ImageStream,"$base\seed.iso",([long]$result.TotalBlocks * $result.BlockSize))
  }
  function LocalGate {
    $statusCode = & $curl -q --noproxy '*' --max-time 3 -s -o NUL -w '%{http_code}' "$url/api/v1/sessions"
    return ($statusCode -eq '401')
  }
  if (!(Test-Path -LiteralPath $base)) {
    if ($Mode -ne 'start') { Write-Host 'Own PC is not installed.'; return }
    New-Item -ItemType Directory -Path $base | Out-Null
    & "$env:SystemRoot\System32\icacls.exe" $base /inheritance:r /grant:r "*$($user.User.Value):(OI)(CI)F" '*S-1-5-18:(OI)(CI)F' | Out-Null
    if ($LASTEXITCODE) { throw 'Could not make the VM folder private.' }
    WriteText "$base\owner" $owner
  }
  if (((Get-Item -LiteralPath $base).Attributes -band [IO.FileAttributes]::ReparsePoint) -or
      ((Get-ChildItem -LiteralPath $base -Force | Where-Object { $_.Attributes -band [IO.FileAttributes]::ReparsePoint })) -or
      ([IO.File]::ReadAllText("$base\owner") -ne $owner)) { throw 'Unexpected folder or link. No VM changes made.' }
  $lock = [IO.File]::Open("$base\busy",'OpenOrCreate','ReadWrite','None')
  $remove = $false
  Push-Location -LiteralPath $base
  try {
    Stage "Own PC | $Mode | NOT VERIFIED | Log: $log"
    if ($Mode -eq 'start') {
      Stage '1/6 | Windows needs a Linux VM. Allow several GB of downloads, 15-30 minutes or more and a possible restart.'
      if ((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory -lt 11GB) { throw 'Use a computer with at least 12 GB of RAM.' }
      if (!(Test-Path disk.vdi) -and [IO.DriveInfo]::new([IO.Path]::GetPathRoot($base)).AvailableFreeSpace -lt 40GB) { throw 'Free at least 40 GiB for Ubuntu.' }
      $cpu = Get-CimInstance Win32_Processor | Select-Object -First 1
      if (!$cpu.VirtualizationFirmwareEnabled -and !(Get-CimInstance Win32_ComputerSystem).HypervisorPresent) { throw 'Hardware virtualization is off. Ask the computer owner to enable it before installing.' }
      if (!(Test-Path $ssh) -or !(Test-Path $keygen)) {
        Stage 'Windows will ask permission to add the Microsoft OpenSSH Client feature.'
        $ps = "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe"
        $r = Start-Process $ps -Verb RunAs -ArgumentList '-NoProfile -Command "Add-WindowsCapability -Online -Name OpenSSH.Client~~~~0.0.1.0 -ErrorAction Stop"' -Wait -PassThru
        if ($r.ExitCode -or !(Test-Path $ssh)) { throw 'OpenSSH is unavailable. Restart Windows, then paste the same command again.' }
      }
      Stage '2/6 | Checking VirtualBox. Approve only the Oracle installer. This can briefly interrupt networking.'
      if (!(Test-Path $vb)) {
        $installer = "$base\VirtualBox.exe"
        Fetch 'https://download.virtualbox.org/virtualbox/7.2.24/VirtualBox-7.2.24-175303-Win.exe' $installer '689ce8e01977ebbc083ff2b7ba330f827d96e4a2d571738ef7882edf2a454bb5'
        OracleSigned $installer
        $r = Start-Process -FilePath $installer -Verb RunAs -ArgumentList '--silent' -Wait -PassThru
        if ($r.ExitCode -in 3010,1641) { throw 'Restart Windows and paste the same command to continue.' }
        if ($r.ExitCode -or !(Test-Path $vb)) { throw "VirtualBox did not finish (code $($r.ExitCode)). Check the Windows installer message and rerun after any restart." }
      }
    }
    if ($Mode -eq 'uninstall' -and (Read-Host 'Delete this VM, all Android apps, data and keys? Type REMOVE') -cne 'REMOVE') { throw 'Cancelled.' }
    if (!(Test-Path vm.id) -and $Mode -ne 'start') {
      if ($Mode -eq 'uninstall') { $remove = $true }
      else { Stage 'The VM has not been created yet.' }
      return
    }
    OracleSigned $vb
    if (!(Test-Path vm.id)) { WriteText "$base\vm.id" ([guid]::NewGuid().ToString()) }
    $id = ([guid](Get-Content vm.id -Raw)).ToString()
    $registered = (VBox list vms) -match [regex]::Escape("{$id}")
    if (!$registered -and $Mode -ne 'start') {
      if ($Mode -eq 'uninstall' -and !(Test-Path "$vm\$vm.vbox")) { $remove = $true; return }
      Stage 'The VM is not registered. Paste start again to repair it.'; return
    }
    if ($registered) { $state = OwnedVM } else { $state = 'new' }
    if ($Mode -eq 'status') {
      Stage "VM: $state. Local password gate detected: $(LocalGate). Android readiness is shown after login."
      return
    }
    if ($Mode -in 'stop','uninstall') {
      if ($state -eq 'running') {
        VBox controlvm $id acpipowerbutton
        for ($j=0;$j -lt 60 -and (OwnedVM) -eq 'running';$j++) { Start-Sleep 2 }
      }
      if ((OwnedVM) -ne 'poweroff') { throw 'Shutdown is unconfirmed. Check the VM in VirtualBox before retrying. No forced power off.' }
      if ($Mode -eq 'uninstall') { VBox unregistervm $id --delete; $remove = $true }
      else { Stage 'VM stopped. The SSH tunnel closes when Linux shuts down.' }
      return
    }
    Stage '3/6 | Checking Ubuntu and private VM storage.'
    if ($state -eq 'new') {
      if (Test-Path "$vm\$vm.vbox") { VBox registervm "$base\$vm\$vm.vbox" }
      else { VBox createvm --name $vm --uuid $id --basefolder $base --ostype Ubuntu_64 --register }
      $state = OwnedVM
    }
    if (!(Test-Path configured)) {
      if ($state -ne 'poweroff') { throw 'Use stop before finishing VM configuration.' }
      if (!(Test-Path disk.vdi)) {
        Fetch 'https://cloud-images.ubuntu.com/releases/noble/release-20261213/ubuntu-24.04-server-cloudimg-amd64.vmdk' "$base\ubuntu.vmdk" 'b96aab91c1eb75bb7f3bb74879190a2e22d19bac10623049c86ada6788927cd5'
        $copy = "$base\disk-$([guid]::NewGuid()).vdi"
        VBox clonemedium disk "$base\ubuntu.vmdk" $copy --format VDI
        VBox modifymedium disk $copy --resize 40960
        VBox modifymedium disk $copy --move "$base\disk.vdi"
      }
      if (!(Test-Path seed.ready)) { SeedISO; WriteText "$base\seed.ready" $id }
      VBox modifyvm $id --memory 8192 --cpus 4 --ioapic on --graphicscontroller vmsvga --nic1 nat --boot1 disk --boot2 none
      $info = VBox showvminfo $id --machinereadable
      if (!($info -match 'Forwarding.*atl-ssh,')) { VBox modifyvm $id --natpf1 "atl-ssh,tcp,127.0.0.1,$port,,22" }
      if (!($info -match 'storagecontrollername.*="SATA"')) { VBox storagectl $id --name SATA --add sata --controller IntelAhci }
      VBox storageattach $id --storagectl SATA --port 0 --device 0 --type hdd --medium "$base\disk.vdi"
      VBox storageattach $id --storagectl SATA --port 1 --device 0 --type dvddrive --medium "$base\seed.iso"
      WriteText "$base\configured" $id
    }
    Stage '4/6 | Waiting for Ubuntu. First boot can take several minutes.'
    if ($state -eq 'poweroff') { VBox startvm $id --type headless }
    elseif ($state -ne 'running') { throw "VM is $state. Resume it in VirtualBox or check its status." }
    $opts = @('-F','NUL','-i','guest','-p',"$port",'-o','IdentitiesOnly=yes','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','HostKeyAlgorithms=ssh-ed25519','-o','UserKnownHostsFile=known_hosts','-o','ConnectTimeout=4','-o','LogLevel=ERROR')
    $server = 'ubuntu@127.0.0.1'
    $ready = $false
    for ($j=0;$j -lt 100;$j++) {
      try {
        & $ssh @opts $server 'test -f /var/lib/cloud/instance/boot-finished' 2>ssh-last.log
        if (!$LASTEXITCODE) { $ready = $true; break }
      } catch { WriteText "$base\ssh-last.log" $_.Exception.Message }
      Start-Sleep 3
    }
    if (!$ready) { throw 'Linux did not finish starting. Check ssh-last.log, virtualization and port 22973. Run the same line to retry.' }
    Stage '5/6 | Running the Linux setup in the VM. Keep PowerShell open.'
    $linux = @'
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
'@
    $payload = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes(($linux -replace "`r`n","`n")+"`n"))
    $payload | & $ssh @opts $server 'umask 077 && base64 -d > atl.sh && echo "9ea9cb0341782ecac560f6768b6dec7a8fa74f301a7bfba45ff85788a98023f7  atl.sh" | sha256sum -c - && bash atl.sh start --guest'
    if ($LASTEXITCODE) { throw 'Linux setup stopped. Read the message above and rerun to resume.' }
    Stage '6/6 | Verifying the local connection.'
    $tunnel = $null
    if (Test-Path tunnel.pid) {
      $p = Get-CimInstance Win32_Process -Filter "ProcessId=$([int](Get-Content tunnel.pid -Raw))"
      if ($p -and $p.ExecutablePath -eq $ssh -and $p.CommandLine -like '*127.0.0.1:18808:127.0.0.1:18808*') { $tunnel = $p }
    }
    if (!$tunnel) {
      $a = $opts + @('-o','ExitOnForwardFailure=yes','-o','ServerAliveInterval=20','-o','ServerAliveCountMax=2','-N','-L','127.0.0.1:18808:127.0.0.1:18808',$server)
      $tunnel = Start-Process -FilePath $ssh -WorkingDirectory $base -ArgumentList $a -WindowStyle Hidden -PassThru
      WriteText "$base\tunnel.pid" "$($tunnel.Id)"
      Start-Sleep 2
      if ($tunnel.HasExited) { throw 'Could not reserve port 18808. Close the app using that port and retry.' }
    }
    for ($j=0;$j -lt 30 -and !(LocalGate);$j++) { Start-Sleep 1 }
    if (!(LocalGate)) { throw 'Local login is unavailable. Check port 18808, stop and rerun.' }
    Stage "Opening $url. Use the password shown above."
    Start-Process $url
  } catch {
    Stage 'Setup stopped. Read the error below. Run the same line to resume.'
    throw
  } finally {
    Pop-Location
    $lock.Dispose()
    if ($remove) {
      if ([IO.File]::ReadAllText("$base\owner") -ne $owner) { throw 'Unexpected owner.' }
      Remove-Item -LiteralPath $base -Recurse -Force
      Write-Host 'Lab removed. VirtualBox and Windows features were left installed.'
    }
  }
}

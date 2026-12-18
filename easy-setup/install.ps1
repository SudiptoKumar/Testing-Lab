<#
Android Lab - one-command setup for Windows 10/11.
Paste in PowerShell (normal, not admin - it will ask when needed):
  .\install.ps1
What it does, automatically:
  1. Checks RAM / disk / virtualization
  2. Installs VirtualBox via winget (if missing)   [may ask for a restart]
  3. Downloads Ubuntu Server ISO + verifies SHA-256 against Ubuntu's sums
  4. Creates a Linux VM (8 GB RAM, 4 CPU, 40 GB disk), unattended install
  5. Inside the VM runs install.sh (Docker + redroid Android + streamer)
  6. Opens http://127.0.0.1:8000 in your browser
Why a VM? Windows/WSL2 stock kernel has no Android "binder", so Android
cannot boot there. A real Linux VM kernel can. Docker Desktop has the same
stock-kernel limit - not used.
Commands: .\install.ps1 [-Start|-Stop|-Status|-Uninstall] [-DryRun]
Idempotent + resumable: state saved in state.json; re-run after any restart.
#>
[CmdletBinding()]
param(
  [switch]$Start, [switch]$Stop, [switch]$Status, [switch]$Uninstall,
  [switch]$DryRun
)
$ErrorActionPreference = 'Stop'
$Dir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $Dir
$VmName = 'AndroidLab'
$StateFile = Join-Path $Dir 'state.json'
$IsoUrl = 'https://releases.ubuntu.com/24.04/ubuntu-24.04.3-live-server-amd64.iso'
$SumsUrl = 'https://releases.ubuntu.com/24.04/SHA256SUMS'
$IsoPath = Join-Path $Dir 'ubuntu-server.iso'
$VBox = 'C:\Program Files\Oracle\VirtualBox\VBoxManage.exe'

function Say($m) { Write-Host "`n==> $m" -ForegroundColor Cyan }
function Run($exe, $args_) {
  if ($DryRun) { Write-Host "[dry-run] $exe $args_"; return }
  & $exe @args_
  if ($LASTEXITCODE -ne 0) { throw "Failed: $exe $args_" }
}
function Load-State {
  if (Test-Path $StateFile) { Get-Content $StateFile -Raw | ConvertFrom-Json }
  else { [pscustomobject]@{ stage = 'new'; vmPassword = $null } }
}
function Save-State($s) { $s | ConvertTo-Json | Set-Content $StateFile -Encoding utf8 }

$state = Load-State

# ---------- simple commands ----------
if ($Status)  { if (Test-Path $VBox) { & $VBox list runningvms }; exit 0 }
if ($Stop)    { Run $VBox @('controlvm', $VmName, 'acpipowerbutton'); exit 0 }
if ($Start)   { Run $VBox @('startvm', $VmName, '--type', 'headless')
                Write-Host 'Open http://127.0.0.1:8000'; exit 0 }
if ($Uninstall) {
  if (Test-Path $VBox) {
    & $VBox controlvm $VmName poweroff 2>$null
    Run $VBox @('unregistervm', $VmName, '--delete')
  }
  Remove-Item $StateFile -ErrorAction SilentlyContinue
  Write-Host 'VM deleted. VirtualBox + ISO left; delete this folder for full removal.'
  exit 0
}

# ---------- checks ----------
Say 'Checking this computer'
$ramGb = [math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory / 1GB)
$freeGb = [math]::Round((Get-PSDrive -Name ($Dir.Substring(0,1))).Free / 1GB)
$cpu = Get-CimInstance Win32_Processor | Select-Object -First 1
Write-Host "RAM: $ramGb GB   Free disk: $freeGb GB   CPU: $($cpu.Name)"
if ($ramGb -lt 12) { Write-Warning 'Under 12 GB RAM: VM gets 6 GB, 1 Android session, may be slow.' }
if ($freeGb -lt 45) { throw 'Need at least 45 GB free disk.' }
if (-not $cpu.VirtualizationFirmwareEnabled -and -not (Get-CimInstance Win32_ComputerSystem).HypervisorPresent) {
  throw 'Virtualization is OFF in BIOS/UEFI. Enable Intel VT-x / AMD-V, then re-run.'
}
$vmRam = if ($ramGb -ge 16) { 8192 } else { 6144 }

# ---------- VirtualBox ----------
if (-not (Test-Path $VBox)) {
  Say 'Installing VirtualBox (one time, via winget)'
  if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
    throw 'winget not found. Install "App Installer" from Microsoft Store, then re-run.'
  }
  Run 'winget' @('install', '--id', 'Oracle.VirtualBox', '-e', '--silent',
                 '--accept-package-agreements', '--accept-source-agreements')
  if (-not (Test-Path $VBox) -and -not $DryRun) {
    # Register resume-after-restart, then tell the user plainly.
    $cmd = "powershell -ExecutionPolicy Bypass -File `"$Dir\install.ps1`""
    Set-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\RunOnce' `
      -Name 'AndroidLabSetup' -Value $cmd
    $state.stage = 'vbox-installed'; Save-State $state
    Write-Host 'VirtualBox installed. RESTART Windows now - setup resumes automatically after login.'
    exit 0
  }
}

# ---------- Ubuntu ISO (hash-verified) ----------
if (-not (Test-Path $IsoPath)) {
  Say 'Downloading Ubuntu Server (about 3 GB, one time)'
  if ($DryRun) { Write-Host "[dry-run] download $IsoUrl + verify SHA-256 vs $SumsUrl" }
  else {
    Invoke-WebRequest $IsoUrl -OutFile $IsoPath
    $sums = (Invoke-WebRequest $SumsUrl).Content
    $expected = ($sums -split "`n" | Where-Object { $_ -match 'live-server-amd64\.iso' } |
                 Select-Object -First 1) -split '\s+' | Select-Object -First 1
    $actual = (Get-FileHash $IsoPath -Algorithm SHA256).Hash.ToLower()
    if ($actual -ne $expected.ToLower()) {
      Remove-Item $IsoPath; throw 'ISO hash mismatch - download corrupted/tampered. Re-run.'
    }
    Write-Host 'ISO SHA-256 verified.'
  }
}

# ---------- VM ----------
$vmExists = $false
if ((Test-Path $VBox) -and -not $DryRun) {
  $vmExists = (& $VBox list vms) -match "`"$VmName`""
}
if (-not $vmExists) {
  Say 'Creating Linux VM + unattended Ubuntu install (15-30 min, hands-free)'
  if (-not $state.vmPassword) {
    $state.vmPassword = -join ((48..57) + (97..122) | Get-Random -Count 20 |
                               ForEach-Object { [char]$_ })
    Save-State $state
  }
  $pwFile = Join-Path $Dir '.vmpw'
  if (-not $DryRun) { Set-Content $pwFile $state.vmPassword -NoNewline -Encoding ascii }
  Run $VBox @('createvm', '--name', $VmName, '--ostype', 'Ubuntu_64', '--register')
  Run $VBox @('modifyvm', $VmName, '--memory', "$vmRam", '--cpus', '4',
              '--vram', '64', '--graphicscontroller', 'vmsvga',
              '--nic1', 'nat', '--natpf1', 'lab,tcp,127.0.0.1,8000,,8000',
              '--paravirt-provider', 'hyperv')
  Run $VBox @('createmedium', 'disk', '--filename', (Join-Path $Dir 'disk.vdi'),
              '--size', '40960', '--format', 'VDI')
  Run $VBox @('storagectl', $VmName, '--name', 'SATA', '--add', 'sata', '--controller', 'IntelAhci')
  Run $VBox @('storageattach', $VmName, '--storagectl', 'SATA', '--port', '0',
              '--device', '0', '--type', 'hdd', '--medium', (Join-Path $Dir 'disk.vdi'))
  Run $VBox @('unattended', 'install', $VmName, '--iso', $IsoPath,
              '--user', 'labuser', '--full-user-name', 'Android Lab',
              '--password-file', $pwFile, '--hostname', 'androidlab.local',
              '--locale', 'en_US', '--time-zone', 'UTC',
              '--install-additions', '--start-vm=headless')
  $state.stage = 'vm-installing'; Save-State $state
} else {
  Say 'VM already exists - resuming'
  $running = (& $VBox list runningvms) -match "`"$VmName`""
  if (-not $running) { Run $VBox @('startvm', $VmName, '--type', 'headless') }
}

if ($DryRun) { Write-Host "`nDry run complete. Nothing was changed."; exit 0 }

# ---------- wait for guest, then provision inside ----------
Say 'Waiting for Ubuntu + Guest Additions (first install can take a while)'
$ready = $false
for ($i = 0; $i -lt 120; $i++) {
  Start-Sleep 15
  $info = & $VBox guestproperty get $VmName '/VirtualBox/GuestInfo/OS/Product' 2>$null
  if ($info -match 'Ubuntu') { $ready = $true; break }
  if ($i % 8 -eq 0) { Write-Host "  still installing... ($([math]::Round($i*15/60)) min)" }
}
if (-not $ready) { throw 'VM did not come up. Open VirtualBox, check AndroidLab screen, then re-run.' }

Say 'Installing Android Lab inside the VM (Docker + Android, several GB)'
# guestcontrol syntax: subcommand first, then --username/--password
# (Oracle VBoxManage guestcontrol reference). Fail loudly, never silently.
function Guest($args_) {
  & $VBox guestcontrol $VmName @args_
  if ($LASTEXITCODE -ne 0) { throw "guestcontrol failed: $args_" }
}
$cred = @('--username', 'labuser', '--password', $state.vmPassword)
Guest (@('mkdir') + $cred + @('--parents', '/home/labuser/android-lab'))
foreach ($f in 'install.sh','compose.yaml','Caddyfile','Dockerfile.ws-scrcpy','ws-entrypoint.sh') {
  Guest (@('copyto') + $cred + @('--target-directory', '/home/labuser/android-lab', (Join-Path $Dir $f)))
}
# Run install.sh as labuser (not root, so .env/docker group belong to the
# user). The dedicated lab VM gets passwordless sudo for labuser so the
# long unattended install never stalls on a sudo prompt that nobody can
# answer; the VM is NAT + 127.0.0.1-only, never exposed directly.
$provision = "cd ~/android-lab && chmod +x install.sh && " +
  "echo '$($state.vmPassword)' | sudo -S sh -c " +
  "'echo labuser ALL=\(ALL\) NOPASSWD:ALL > /etc/sudoers.d/labuser && chmod 440 /etc/sudoers.d/labuser' && " +
  './install.sh'
Guest (@('run') + $cred + @('--exe', '/bin/bash', '--wait-stdout', '--wait-stderr', '--', '-c', $provision))

$state.stage = 'done'; Save-State $state
Write-Host "`n=================================================="
Write-Host ' Android Lab ready:  http://127.0.0.1:8000'
Write-Host ' Username: lab   Password: shown above / VM ~/android-lab/.env'
Write-Host ' Stop: .\install.ps1 -Stop    Remove: .\install.ps1 -Uninstall'
Write-Host '=================================================='
Start-Process 'http://127.0.0.1:8000'

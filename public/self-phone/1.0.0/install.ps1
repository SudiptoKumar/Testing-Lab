# Run beside setup.mjs from the verified source archive. No policy changes.
param([ValidateSet('usb','wifi','uninstall')][string]$Mode='usb')
& { $ErrorActionPreference='Stop'
  $env:NODE_OPTIONS=$null
  $env:NODE_PATH=$null
  if(([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)){throw 'Use normal PowerShell, not Administrator'}
  if($env:PROCESSOR_ARCHITECTURE -ne 'AMD64'){throw 'Open 64-bit PowerShell on Windows x64'}
  $c=Join-Path $HOME '.android-testing-lab-phone'
  $t=New-Item -ItemType Directory -Path ([IO.Path]::Combine([IO.Path]::GetTempPath(),[guid]::NewGuid().ToString()))
  $p=Join-Path $t 'setup.mjs'
  $n=Join-Path $t 'node.exe'
  $z=Join-Path $t 'node.zip'
  function verify($f,$h){if((Get-FileHash -LiteralPath $f -Algorithm SHA256).Hash -ne $h){throw 'SHA-256 failed. Stop and check the release.'}}
  function getFile($u,$f){& "$env:SystemRoot\System32\curl.exe" -q -fS --progress-bar --proto '=https' --max-time 420 -o $f $u; if($LASTEXITCODE){throw 'Download failed. Check your internet and retry.'}}
  try { Write-Host '[1/5] Checking the setup and portable runtime. No admin access needed.'
  Copy-Item -LiteralPath "$PSScriptRoot\setup.mjs" -Destination $p
  verify $p '4ad910a8492a5289137a4dbdf8e441ab4ffa79aaf8a5007435d28873e4b3c46d'
  if(Test-Path -LiteralPath "$c\runtime.exe"){Copy-Item -LiteralPath "$c\runtime.exe" -Destination $n}else{getFile 'https://nodejs.org/dist/v24.24.0/node-v24.24.0-win-x64.zip' $z; verify $z '97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc'; & "$env:SystemRoot\System32\tar.exe" -xf $z -C $t 'node-v24.24.0-win-x64/node.exe'; if($LASTEXITCODE){throw 'Could not unpack Node. Check free disk space.'}; Move-Item -LiteralPath "$t\node-v24.24.0-win-x64\node.exe" -Destination $n}
  verify $n '48d1892809ac34d21aed7b21b3fbf6d6a4273b34a6637215e02f2d8fcefcb38e'
  & $n $p $Mode win32
  if($LASTEXITCODE){throw 'Setup stopped. Read the message above.'} } finally { Remove-Item -LiteralPath $t.FullName -Recurse -Force } }

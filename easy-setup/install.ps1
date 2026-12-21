# Compatibility entry point for the reviewed ZIP.
param([ValidateSet('start','status','stop','uninstall')][string]$Mode='start')
$ErrorActionPreference='Stop'
& (Join-Path $PSScriptRoot '..\public\own-pc\1.0.0\windows.ps1') -Mode $Mode

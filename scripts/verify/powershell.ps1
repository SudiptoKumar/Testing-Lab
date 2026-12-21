# Static parsing only. No host changes, UAC, networking, VMs or execution of the installers.
$ErrorActionPreference='Stop'
function Check([string]$name,[string]$body) {
    $errors=$null
    $tree=[Management.Automation.Language.Parser]::ParseInput($body,[ref]$null,[ref]$errors)
    if ($errors.Count) { throw "$name syntax error: $errors" }
    Write-Host "PASS parse $name"
    return $tree
}
Write-Host "PowerShell $($PSVersionTable.PSVersion)"
$win=Check 'Own PC' (Get-Content -Raw 'public/own-pc/1.0.0/windows.ps1')
$null=Check 'Real phone' (Get-Content -Raw 'public/self-phone/1.0.0/install.ps1')
foreach ($item in @('own-pc','real-phone')) {
    $data=Get-Content -Raw "app/(marketing)/$item/commands.json" | ConvertFrom-Json
    if ($item -eq 'own-pc') {$lines=$data.windows.commands} else {$lines=$data.commands.windows}
    foreach ($line in $lines.PSObject.Properties) { $null=Check "$item $($line.Name)" $line.Value }
}
$strings=$win.FindAll({param($n) $n -is [Management.Automation.Language.StringConstantExpressionAst]},$true)
$linux=$strings | Where-Object { $_.Value.StartsWith('#!/bin/bash') } | Select-Object -First 1
$bytes=[Text.Encoding]::UTF8.GetBytes(($linux.Value -replace "`r`n","`n")+"`n")
$sum=[BitConverter]::ToString([Security.Cryptography.SHA256]::Create().ComputeHash($bytes)).Replace('-','')
if ($sum -ne (Get-FileHash 'public/own-pc/1.0.0/linux.sh').Hash) { throw 'Different guest payload.' }
Write-Host "PASS guest transfer bytes $sum"
$cs=$strings | Where-Object { $_.Value.StartsWith('using System;') } | Select-Object -First 1
Add-Type -TypeDefinition $cs.Value
Write-Host "PASS seed ISO stream helper compiles. IMAPI2 COM not run."

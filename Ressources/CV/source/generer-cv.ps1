# Regenere le PDF du CV depuis cv.html, avec Microsoft Edge.
param([string]$Sortie = (Join-Path $PSScriptRoot '..\CV_Nathan_Dabonneville.pdf'))
$ErrorActionPreference = 'Stop'
$edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") |
    Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $edge) { throw 'Microsoft Edge est introuvable.' }
$Sortie = [IO.Path]::GetFullPath($Sortie)
$temp = Join-Path $env:TEMP ('cv-' + [guid]::NewGuid())
$pdf = "$temp.pdf"
$page = ([Uri](Join-Path $PSScriptRoot 'cv.html')).AbsoluteUri
Start-Process $edge -Wait -ArgumentList '--headless=new', "--user-data-dir=`"$temp`"", '--no-pdf-header-footer', '--virtual-time-budget=4000', "--print-to-pdf=`"$pdf`"", "`"$page`""
if (-not (Test-Path $pdf)) { throw 'Le PDF n''a pas ete cree.' }
Move-Item $pdf $Sortie -Force
Remove-Item $temp -Recurse -Force -ErrorAction SilentlyContinue
Write-Output "CV cree : $Sortie"

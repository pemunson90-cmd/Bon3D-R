param([Parameter(Mandatory=$true)][ValidatePattern('^[a-z0-9-]+$')][string]$Milestone)
$ErrorActionPreference = 'Stop'
$labRoot = $PSScriptRoot
$archiveRoot = Join-Path $labRoot 'checkpoints'
New-Item -ItemType Directory -Path $archiveRoot -Force | Out-Null
$archivePath = Join-Path $archiveRoot ($Milestone + '-source.zip')
if (Test-Path -LiteralPath $archivePath) { throw 'Checkpoint already exists. Choose a new milestone name.' }
$sources = Get-ChildItem -LiteralPath $labRoot -File | Select-Object -ExpandProperty FullName
$buildPath = Join-Path $labRoot 'dist'
if (Test-Path -LiteralPath $buildPath) { $sources += $buildPath }
Compress-Archive -LiteralPath $sources -DestinationPath $archivePath
$archiveHash = (Get-FileHash -LiteralPath $archivePath -Algorithm SHA256).Hash
$buildHash = (Get-FileHash -LiteralPath (Join-Path $buildPath 'Bon3D-Save-Lab.html') -Algorithm SHA256).Hash
$metadataPath = Join-Path $archiveRoot ($Milestone + '-SHA256.txt')
@("$archiveHash  $Milestone-source.zip", "$buildHash  dist/Bon3D-Save-Lab.html") | Set-Content -LiteralPath $metadataPath
Write-Output "Checkpoint preserved: $archivePath"
Write-Output "SHA256: $archiveHash"

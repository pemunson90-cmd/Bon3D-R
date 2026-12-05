param([Parameter(Mandatory=$true)][ValidatePattern('^[a-z0-9-]+$')][string]$Tag)
$ErrorActionPreference = 'Stop'
$labRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$checkpointPath = [IO.Path]::GetFullPath((Join-Path $labRoot "checkpoints/$Tag"))
if (-not $checkpointPath.StartsWith($labRoot + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) { throw 'Checkpoint must stay in the encounter lab.' }
if (Test-Path -LiteralPath $checkpointPath) { throw 'Checkpoint already exists. Use a new milestone name to preserve history.' }
New-Item -ItemType Directory -Path $checkpointPath | Out-Null
$sourcePaths = @((Join-Path $labRoot 'src'), (Join-Path $labRoot 'scripts'))
$sourcePaths += Get-ChildItem -LiteralPath $labRoot -File | Where-Object { $_.Extension -in '.md','.json','.html','.txt' } | Select-Object -ExpandProperty FullName
Compress-Archive -LiteralPath $sourcePaths -DestinationPath (Join-Path $checkpointPath 'source.zip') -CompressionLevel Optimal
Copy-Item -LiteralPath (Join-Path $labRoot 'build/Bon3D-R-Encounter-Lab.html') -Destination (Join-Path $checkpointPath 'Bon3D-R-Encounter-Lab.html')
Copy-Item -LiteralPath (Join-Path $labRoot 'HANDOFF.md') -Destination (Join-Path $checkpointPath 'CONTINUATION.md')
$evidencePath = Join-Path $checkpointPath 'evidence'
New-Item -ItemType Directory -Path $evidencePath | Out-Null
Get-ChildItem -LiteralPath (Join-Path $labRoot 'evidence') -File | Where-Object { $_.Extension -in '.json','.txt' -and $_.Name -ne 'tsconfig.local.json' } | ForEach-Object {
  Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $evidencePath $_.Name)
}
$hashes = Get-ChildItem -LiteralPath $checkpointPath -File -Recurse | ForEach-Object {
  $hash = Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256
  [PSCustomObject]@{ Name=$_.FullName.Substring($checkpointPath.Length + 1).Replace('\','/'); Bytes=$_.Length; SHA256=$hash.Hash }
}
$hashes | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $checkpointPath 'SHA256.json')
Write-Output "Preserved checkpoint $Tag in $checkpointPath"

param([Parameter(Mandatory = $true)][ValidatePattern('^[a-z0-9][a-z0-9.-]{0,100}$')][string]$Name)
$ErrorActionPreference = 'Stop'
$ghostRoot = $PSScriptRoot
$ghostArchivePath = Join-Path $ghostRoot ('checkpoints/' + $Name + '.zip')
$ghostHashPath = Join-Path $ghostRoot ('checkpoints/' + $Name + '.sha256.txt')
if ((Test-Path -LiteralPath $ghostArchivePath) -or (Test-Path -LiteralPath $ghostHashPath)) { throw 'Checkpoint name already exists; never overwrite a checkpoint.' }
$ghostExclude = @('build/core.test.mjs','build/expansion.test.mjs','build/ui-app.synthetic.js','build/ui-input.synthetic.js','qa/typecheck-config.json')
Add-Type -AssemblyName System.IO.Compression.FileSystem
$ghostArchive = [System.IO.Compression.ZipFile]::Open($ghostArchivePath, [System.IO.Compression.ZipArchiveMode]::Create)
$ghostCount = 0
try {
  Get-ChildItem -LiteralPath $ghostRoot -Recurse -File -Force | ForEach-Object {
    $ghostRelative = $_.FullName.Substring($ghostRoot.Length + 1).Replace('\','/')
    if (-not $ghostRelative.StartsWith('checkpoints/') -and $ghostRelative -notin $ghostExclude) {
      [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($ghostArchive, $_.FullName, $ghostRelative, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
      $ghostCount++
    }
  }
} finally { $ghostArchive.Dispose() }
$ghostHash = (Get-FileHash -LiteralPath $ghostArchivePath -Algorithm SHA256).Hash.ToLower()
($ghostHash + '  ' + $Name + '.zip') | Set-Content -LiteralPath $ghostHashPath -Encoding utf8NoBOM
Write-Output ('Preserved ' + $ghostCount + ' files in ' + $Name + '.zip; SHA256 ' + $ghostHash)

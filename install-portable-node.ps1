$ErrorActionPreference = "Stop"

$projectDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$nodeDir = Join-Path $projectDir "node"

if (Test-Path (Join-Path $nodeDir "node.exe")) {
    Write-Host "Portable Node.js is already installed."
    exit 0
}

Write-Host "Downloading portable Node.js (no administrator rights required)..."

$releases = Invoke-RestMethod -Uri "https://nodejs.org/dist/index.json" -UseBasicParsing
$release = $releases | Where-Object { $_.lts -and $_.files -contains "win-x64-zip" } | Select-Object -First 1
if (-not $release) {
    $release = $releases | Where-Object { $_.files -contains "win-x64-zip" } | Select-Object -First 1
}
if (-not $release) {
    throw "Could not find a Windows x64 ZIP release."
}

$version = $release.version
$url = "https://nodejs.org/dist/$version/node-$version-win-x64.zip"
$zipPath = Join-Path $env:TEMP "node-$version-win-x64.zip"
$extractDir = Join-Path $env:TEMP "caesar-node-$version"

Invoke-WebRequest -Uri $url -OutFile $zipPath -UseBasicParsing

if (Test-Path $extractDir) {
    Remove-Item -LiteralPath $extractDir -Recurse -Force
}
Expand-Archive -LiteralPath $zipPath -DestinationPath $extractDir

$sourceDir = Join-Path $extractDir "node-$version-win-x64"
if (-not (Test-Path (Join-Path $sourceDir "node.exe"))) {
    throw "The downloaded Node.js archive has an unexpected structure."
}

if (Test-Path $nodeDir) {
    Remove-Item -LiteralPath $nodeDir -Recurse -Force
}
New-Item -ItemType Directory -Path (Split-Path -Parent $nodeDir) -Force | Out-Null
Move-Item -LiteralPath $sourceDir -Destination $nodeDir

Remove-Item -LiteralPath $zipPath -Force -ErrorAction SilentlyContinue
Remove-Item -LiteralPath $extractDir -Recurse -Force -ErrorAction SilentlyContinue

Write-Host "Portable Node.js $version installed in: $nodeDir"

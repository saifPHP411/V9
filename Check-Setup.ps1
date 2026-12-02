$ErrorActionPreference = 'Stop'
$skill = Join-Path $PSScriptRoot '.agents/skills/blocky-shorts'
$missing = @()
foreach ($name in @('node','ffmpeg','ffprobe')) {
    if (Get-Command $name -ErrorAction SilentlyContinue) { Write-Host "OK: $name" } else { $missing += $name }
}
$python = if ($env:BS_PYTHON) { $env:BS_PYTHON } else { 'python' }
if (Get-Command $python -ErrorAction SilentlyContinue) {
    & $python -c 'import sys; assert sys.version_info >= (3,10); import numpy; from PIL import Image; print("OK: Python, NumPy, Pillow")'
    if ($LASTEXITCODE -ne 0) { $missing += 'Python 3.10+, NumPy, Pillow' }
} else { $missing += 'Python 3.10+ (on PATH)' }
if (Get-Command node -ErrorAction SilentlyContinue) {
    & node -e 'if(!globalThis.WebSocket || Number(process.versions.node.split(".")[0]) < 22) process.exit(1)'
    if ($LASTEXITCODE -ne 0) { $missing += 'Node.js 22+ with WebSocket' }
    & node (Join-Path $skill 'scripts/render.mjs') browser
    if ($LASTEXITCODE -ne 0) { $missing += 'Chrome or Edge (or set CHROME_PATH)' }
}
if ($missing.Count -gt 0) {
    Write-Host ('Missing or unusable: ' + ($missing -join ', ')) -ForegroundColor Yellow
    Write-Host 'Install only approved missing dependencies and reopen the terminal.'
    exit 1
}
Write-Host 'Prerequisite checks passed. Run Smoke-Test.ps1 for actual rendering verification.' -ForegroundColor Green

$ErrorActionPreference = 'Stop'
$skill = Join-Path $PSScriptRoot '.agents/skills/blocky-shorts'
$render = Join-Path $skill 'scripts/render.mjs'
$project = Join-Path $PSScriptRoot ('projects/benchmark-' + [Guid]::NewGuid().ToString('N').Substring(0,8))
function Run-Node {
    param([string[]]$Arguments)
    & node @Arguments
    if ($LASTEXITCODE -ne 0) { throw "Node command failed: $($Arguments -join ' ')" }
}
New-Item -ItemType Directory -Path $project -Force | Out-Null
Copy-Item (Join-Path $skill 'examples/codex-quality/story.json') (Join-Path $project 'story.json')
Run-Node -Arguments @($render,'check',$project,'--strict','--backend','webgl','--gpu')
Run-Node -Arguments @($render,'preview',$project,'--scale','0.25','--times','0.3,1.4,3.2','--frames','--backend','webgl','--gpu')
Run-Node -Arguments @($render,'frames',$project,'--strict','--backend','webgl','--gpu','--from','0','--to','2','--workers','1')
$python = if ($env:BS_PYTHON) { $env:BS_PYTHON } else { 'python' }
& $python -c 'from pathlib import Path; from PIL import Image; import sys; p=Path(sys.argv[1]); files=[p/"00000.png",p/"00001.png"]; assert all(f.is_file() and Image.open(f).size==(2160,3840) for f in files); print("PASS: two native UHD frames")' (Join-Path $project 'build/frames')
if ($LASTEXITCODE -ne 0) { throw 'Native frame validation failed.' }
Write-Host "Benchmark output: $project\build\preview\sheet.jpg"
Write-Host 'Two native UHD frames verified. Inspect visually; this is not a finished episode.'

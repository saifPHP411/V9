# Codex Cloud production
Use the repo root with `.agents/skills/blocky-shorts/` and `AGENTS.md`. Select a Linux cloud environment with Node 22.15+ (or 24), Python 3 and sufficient disk. Setup script: `bash cloud/setup.sh --install`. If installs are blocked, configure the environment's package access; do not disable security or download arbitrary binaries. In tasks, run `bash cloud/setup.sh` first. This checks dependencies and creates an actual 4x MSAA context. No GPU or unlimited compute is assumed.

Copy a benchmark to a writable project (never edit the bundled example):
```
cp -r .agents/skills/blocky-shorts/examples/codex-quality projects/benchmark
bash cloud/render.sh check projects/benchmark
bash cloud/render.sh preview projects/benchmark
bash cloud/render.sh motion projects/benchmark
```
Inspect actual frames and motion, not only metadata. Source `cloud/env.sh` before running review.py or bs.py with `$BS_PYTHON`. See skill for the mandatory review gate, approval, audio alignment and final MP4 checks. Render native frames with `bash cloud/render.sh frames projects/EPISODE` and repeat until DONE (one worker, resumable budget). Within a task, keep the project and backend unchanged. Task lifetime and disk are limited: check available space (`df -h`) and time before committing to a long render. Do not assume files persist across tasks; export approved deliverables through available artifact functionality before ending the task. Do not commit large video/PNG outputs, credentials or narration to GitHub. Keep the source project under version control only with user approval and without secrets. Never silently reduce final resolution or substitute a preview for the final video. If 4K is impractical in the cloud, report the measured throughput and offer local rendering or ask permission for a different resolution.

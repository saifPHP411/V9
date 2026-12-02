# Codex production workflow — V9
Open the extracted StreamChaos folder as a local Codex project. The project skill is `.agents/skills/blocky-shorts/SKILL.md`; invoke `$blocky-shorts` or ask Codex to use it. On Windows, use Chrome/Edge WebGL with `--backend webgl --gpu`; on Linux the EGL production backend is `--backend quality`. Verify GPU availability; the flag alone does not prove GPU acceleration. Review `Check-Setup.ps1` and `Smoke-Test.ps1`. No paid services are required for the local renderer. Codex itself is subject to account limits. Use the local interpreter (`python` on Windows, `python3` on Linux).

## Art direction, not just resolution
- Keep the canonical Bob identity. Use the included reference sheets, original layered hair and clothes. Give secondary characters individual clothes, hair, reactions and purpose.
- Every visible set must have foreground/midground/background depth, coherent architecture, grounded props, and surfaces appropriate to the story. No featureless walls or empty plaza substitutes. Preserve an intentionally empty street when required by the plot.
- Plan action arcs: anticipation, action, reaction, settle. Use walking/running movement events instead of slide. V9 has two-link sagittal foot targets and ankle compensation for movement events, not full-body collision-aware IK. Review foot contact and transitions on video.
- For each shot set composition, lighting and actor blocking. Avoid repetitive eye-level front views. Use closeups for reactions, establishing views for geography and medium two-shots for conversation. Ensure hair, eyes and props remain readable.
- For action, use shot-specific motion previews, especially rapid movement, contact, prop transfers and expression changes. Keep labels/captions off faces. Lighting changes need to support story and maintain face readability.
- If visual fidelity falls short, change geometry/materials/staging rather than repeatedly changing contrast, resolution or vague prompts. Maintain an asset inventory with source and license for external material.

## Verification steps
From the skill folder, set PROJECT to an episode folder (not a bundled example). Example Linux commands (use `python` on Windows and change backend flags consistently):

```sh
node scripts/render.mjs check PROJECT --strict --backend quality
node scripts/render.mjs preview PROJECT --scale .25 --frames --backend quality
node scripts/render.mjs motion PROJECT --shot 1 --scale .25 --fps 15 --backend quality
python3 scripts/review.py inspect PROJECT
# Inspect all images and actual motion; fix problems before approval.
# Only after review: python3 scripts/review.py approve PROJECT --notes "specific findings"
node scripts/render.mjs frames PROJECT --strict --backend quality --budget 240
python3 scripts/bs.py encode PROJECT --final
```

Review additional motion clips for critical scenes. Default preview covers all shots; use `--times` if needed but include at least two distinct timestamps per shot, or one for shots <=0.1s. Default motion file is `build/preview/motion.mp4`; use a representative shot or a time range of >=0.65 seconds. `--final` requires recorded review and real aligned narration. Previews are never final. The review gate is not machine scoring of quality and must not be treated as proof of artistic parity with reference videos.

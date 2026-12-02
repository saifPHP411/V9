# V5 — Stream Chaos Production
- Based on V3 to restore canonical mascot and the full cinematic lighting system; integrated V4 environments and rebuilt urban architecture.
- Added city and restaurant, architectural trim, framed windows, fabric/hair textures, larger conforming face decal, independent elbow/knee joints, new acting presets, tighter shots and timed word highlighting.
- Static batching reduces city draw-call meshes from 7063 to 356 in the bundled test. This is geometry grouping, not a measured rendering speedup.
- Native EGL with Skia Canvas compatibility, setup probe and backend auto-selection. Quality gate and benchmark scene included.
- Visual reference videos reviewed; no claim of matching or exceeding their overall production quality. Full video still requires visual and motion review.

# Cinema 3.0 — official mascot

- Bundled original avatar and full-body reference sheet.
- Canonical Bob preset, identity lock for old episodes, new-project default.
- Layered curved 3D hair, perched sunglasses, jacket lapels and pockets, cargo pockets, sneaker details, signature animated expression and beauty mark.
- Existing cinema settings retained; visual fidelity is an approximation, not a custom imported model.

# Cinema 2.0 — 2026-12-01

- Added ten camera presets, shot-specific lens defaults, quintic easing, true static framing, lateral truck motion and portrait composition shift.
- Added eight lighting profiles, directional fill/rim, two extra world moods, shot-local lighting overrides and deterministic timed lighting cues.
- Native UHD shadow maps increased to 4096² (four times the texel count); native EGL uses 25 comparison samples, eight selected point lights, two supplemental directional lights and soft highlight compression. Preserved native 4K, 4x native MSAA, browser multisampling and texture filtering.
- Added cinematic direction and shot QA, including motivated lighting, continuity, action and readable final choices. Preserved Arabic intake and supplied audio speed.
- Added cinema-demo fixture and preset unit tests.

## Verification performed for this archive
- Setup prerequisite check: Node 22, FFmpeg, FFprobe, Python, NumPy, Chromium executable found.
- `node tests/cinema.test.mjs`: passed.
- Node syntax checks for modified JS modules and Python compilation for EGL: passed.
- Standalone native EGL shader/raster smoke test: successfully rendered a synthetic lit triangle with 4096² shadow buffer and 4x MSAA at 2160×3840, producing 33,177,600 RGBA bytes. This tests shader compilation and raster allocation, not complete scene export or character animation.
- Chromium engine `check` on the cinema-demo scene did not complete within the attempted timeout. Native full engine execution also remains unverified because `@napi-rs/canvas` is absent in the testing environment. Full character-scene render, motion review, WebGL/native visual parity and objective comparison against the earlier version remain unverified. No quantified 10× visual-quality improvement is claimed.

## Reproduce on a supported runtime
`bash scripts/setup.sh`, then `node tests/cinema.test.mjs`, then `node scripts/render.mjs check examples/cinema-demo --strict`, then `node scripts/render.mjs preview examples/cinema-demo --scale 0.125`. Inspect frames at native resolution with `node scripts/render.mjs frames examples/cinema-demo --strict --from 0 --to 2`. Do not use a partial sequence for final delivery. If using Linux EGL fallback, install `@napi-rs/canvas` and use `--backend quality` consistently. The legacy-look switch disables the new default lighting and lens choices but is not a byte-identical rollback; retain the original archive for exact rollback.


## V6 Max
- Upgraded renderer defaults to ACES filmic tone mapping, stronger bloom tuning, better shadow bias, and anti-aliased WebGL output.
- Increased texture anisotropy and improved asphalt, grass, and concrete texture detail.
- Added new cinematic presets and fixed the pursuit camera preset.
- Enriched commercial building facades with awnings, shop windows, rooftop units, and more street dressing.
- Added a maximum-quality workflow section to the skill instructions.


## V7 — Cinematic Production Plus
- Native EGL depth-buffer background defocus and improved material highlight response.
- Distance-based walk/run cycles, non-walking slides, target gaze, six performance actions.
- School hall and park sets, refined mascot hair mesh and jacket details.
- Portrait crop guard, extended interior floors/ceilings, approximate framing audit.
- Five JS test suites, synthetic depth test, strict example checks and real native preview/4K frame.

## V8 Antigravity Edition
- Official workspace skill layout, Arabic quick start, Windows PowerShell prerequisite and smoke-test scripts.
- Windows Chrome/Edge discovery and explicit Python interpreter selection; Windows WebGL default; Linux EGL preserved.
- V7 art, mascot, animation and assets retained. No claim of new visual quality or completed Windows runtime validation.

## V9 — Codex Cinema
- Codex workspace instructions, native Windows/Linux paths, official Bob identity retained.
- Detailed street storefronts, canopies, balconies, window materials, furniture, upgraded cars and café equipment.
- Sculpted low-amplitude cloth folds, more layered hair, pant cuffs, shoe detail and ankle joints.
- Deterministic two-link sagittal gait for movement events, phase-based stance/swing, ankle compensation. Not collision-aware whole-body IK.
- EGL analytic environment reflection approximation.
- Preview evidence manifest and manual artistic approval enforced for narrated final encoding; contact sheet uses cached individual preview images.

# V7 verification (actual runs)
- Five JavaScript test suites passed, including canonical mascot identity, 90-mesh mascot rig, camera presets, deterministic gait/gaze, materials and new sets (school hall 283 meshes, park 176 meshes).
- Synthetic depth test passed: focused region remained unchanged and a distant alternating pattern was softened.
- Strict timeline/framing checks: max-quality, reference-quality, clap-town passed without warnings. Huss Training strict check reported missing word timestamps for `spaghetti` and `plate` because the example has no aligned recording; use real timing for those cues.
- Real native EGL preview: four frames at 540×960, assembled into a contact sheet. Inspection revealed cropped hair/face and exposed set edges in early versions; adjusted camera and interior floor/ceiling coverage and rerendered.
- Native EGL frame 18 decoded at 2160×3840; PNG verified. Short silent motion sample: 18 frames, 540×960, 12 fps, 1.5 seconds. Not a complete narrated video or a 30 fps 4K animation benchmark.
- Background defocus tested on EGL only; WebGL remains supported without the new depth effect. The procedural assets still do not establish parity with the reference videos. Full episode throughput, exact visual parity and advanced foot-locking are not verified.

# V8 packaging verification
- Six Node test files passed on Linux, including new Windows path and backend-selection unit tests. Real-canvas production tests passed (not skipped).
- Syntax checks passed for the updated driver, platform helper and EGL bridge.
- The Linux native backend timeline check printed a 6-second, 3-shot timeline with no warnings; this is not a new rendered video.
- The PowerShell scripts and Windows browser/GPU execution have not been run on Windows; Antigravity application integration has not been tested. The layout matches the official workspace skills documentation. Prior V7 preview remains a V7 result.

# V9 verification — Codex edition
- Six Node test suites passed (real canvas available), including analytic stance-distance and ankle-angle assertions.
- Native EGL strict timeline: 6 seconds, 3 shots, no warnings. Six real 540×960 preview frames and a 0.75-second motion clip at 12 fps were rendered. Native 2160×3840 frame 69 decoded and verified. Not a full-resolution video.
- `review.py inspect` verified all six samples, shot coverage, motion evidence, hashes and backend. `require_review` refused a final export without an approval. The artistic approval was not granted for this benchmark: it remains a simplified procedural look, not proven equal or superior to the supplied reference videos.
- A default preview run timed out because it rendered samples twice; contact sheet assembly was changed to use the already-rendered frames. The six-frame rerun succeeded.
- No full narrated final episode, Windows GPU test or actual Codex application session was executed. Windows-specific instructions are inherited from V8 and revised for Codex. Native EGL lighting improvement is not equivalent to ray tracing or full global illumination. No external professional assets added.
- The evidence JSON files in validation/v9 document the completed runs; they are not approvals and are not intended to be reused for a different episode. The linked standalone motion/4K files are actual V9 results.

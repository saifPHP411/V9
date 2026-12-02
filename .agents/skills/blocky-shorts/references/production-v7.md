# V7: directing at the renderer's practical limit

Use the procedural renderer as a stylized blocky animation engine, not as a Roblox Studio asset importer. The official Bob identity and original narration rate remain fixed. The bundled mascot model is an approximation of the reference, not the reference image itself.

## New supported scene and acting controls
- `school_hall`: `center`, `entrance`, `exit`, `lockers`, `classdoor`. A long school corridor with locker banks, classroom doors, room signs, bulletin boards and overhead fixtures.
- `park`: `center`, `path`, `left`, `right`, `fountain`, `far`. Walkways, trees, benches and fountain.
- `gaze`: optional actor entry string naming another actor or a world coordinate `[x,y,z]`. Head tracks the target with bounded yaw and pitch; does not turn the whole body. Use action/face direction to stage a believable dialogue, and review side profiles.
- Six new timeline actions: `startledTurn`, `stopBraced`, `checkPhone`, `whisper`, `celebrate`, `duck`. These are pose actions, not automatic physics or prop acquisition. For `checkPhone`, assign a held `phone` separately; inspect hand/face clearance. `startledTurn` accepts `side: left/right`.
- Walk/run leg and arm cycles now follow distance along the movement, with easing and start/stop blending. This reduces timing mismatch but is not exact inverse-kinematics foot locking. Slides no longer walk in place.

## Camera and materials
`camera.dof` is a strength from 0 to 1, and `camera.focus` can name an actor or supported target. The native EGL backend resolves the real depth buffer and applies masked background-only soft focus; close/medium/extreme shots default to restrained defocus. Captions are composited afterward. This effect is not implemented in WebGL or draft CPU output; choose `--backend quality` for consistent native previews/finals. Pillow is required for native depth processing. Keep it subtle, disable for wide/environment establishing views or a shot where the entire environment is important. Focus targets and exact poses must be checked in real frames. Refined head coverage defaults prevent excessively tight portraits; `allowCrop: true` permits an intentional tight crop. Large group shots still need a deliberately composed camera, and no software can guarantee that every actor is visible without inspection.

## Production gate
1. Run `node scripts/render.mjs check PROJECT --backend quality --strict` and inspect `build/framing-audit.json` (three sampled times per shot; projected head bounds are approximate, not occlusion tests). Address off-screen main characters unless intentional. Never treat a passing check as proof of visual quality.
2. Use `preview` with representative times at each reveal and `motion` on at least one active shot. Inspect eyes, hair, shoulder seams, hands, intersections, stage boundaries, camera transitions and shadow edges. Use a purpose-driven shot change rather than a static figure through several narration beats. Preserve sparse scenes if the plot requires it.
3. Compare stills and moving shots against the user's original reference footage. If procedural assets still fall below the desired look, report the gap; don't invent benchmark improvement multipliers. Professional rigged assets and authored environments are a further path, not bundled or implemented here.
4. Render a native 4K test frame on the intended backend before committing to the episode. Keep the original voice, no resolution reduction without approval, and use full-frame validation before delivering the final MP4.

Bundled example: `examples/max-quality/story.json` (6-second silent benchmark, three sets). It is a regression fixture, not a publish-ready episode.

# Direct and revise a reveal

Keep the important prop's state consistent when it is outside the frame. Let the shot sequence establish intent, show movement, reveal the prop, and then show the witness. In the Huss example Bob scans the farm, his shoes hurry along the path, the camera moves from his face to his plate, and the chef reacts.

## Anchor the move to the read

Use `camera.on` and `camera.whip.to` with an actor ID, `held:bob` (the object actually attached to Bob's hand), `feet:bob`, or `prop:plate` (a shot prop with `"id":"plate"`). Object framing follows its current world position. The usual shot size, angle, look offset and motion still apply. Inspect the headroom and the complete rim of the plate at the start, middle and end of the move.

A timing reference can target one spoken word within a caption. For example, `{"line":0,"word":"plate","occurrence":1,"offset":-0.06}` begins the move 60 ms before the first “plate” in the current shot's first caption. Line numbering begins at zero. Use a line reference such as `"#0"` for a pre-voice animatic. Word references require a corresponding entry in the aligned timing file. SRT and energy timing are approximate. Listen to the key word and adjust the offset after reviewing the actual recording.

## Secondary motion and sound

Use the following held prop for the example gag:

```json
{"type":"spaghetti","roll":{"at":{"line":1,"word":"spaghetti"},"dur":0.65,"distance":0.71,"sound":"plate_tap","gain":0.38}}
```

One meatball moves outward to the rim and returns as the actor steadies the plate. Use the actor's `steady` pose on the same cue. The distance sets lateral travel in plate-local units, with a sign for direction and a maximum absolute value of 0.85. The tap lands when the movement finishes. Set `sound:false` for a silent settle. Add `"steps":{"fromHz":2.7,"toHz":4.4,"gain":0.3}` to a walk or run action for accelerating footfalls over that move. Use `camera.whip.sfx:false` if a whoosh masks the spoken reveal.

## Revise a single shot

For a request by time, read the engine's shot boundaries or the aligned cues and determine which shot contains the event. If a request spans two shots, review them separately then inspect the cut. Write a JSON patch with complete replacement values for just the affected shot fields. To adjust one reaction in a cast entry, copy the current shot's entire cast and edit that reaction; fields such as cast and camera replace as a unit. A changed voice or different caption text needs a new alignment.

```bash
python3 scripts/revise-shot.py PROJECT 3 patch.json --out shot-3-review.mp4
python3 scripts/revise-shot.py PROJECT 3 patch.json --apply --out shot-3-applied.mp4
node scripts/render.mjs motion PROJECT --shot 3 --backend webgl --scale 1 --fps 30 --out shot-3-webgl.mp4
```

Shot numbers on the command line begin at one. The revision runs in a temporary copy, validates the scene, renders only the chosen shot's frames and uses the continuous project mix. On successful apply it saves a backup of the previous story and replaces the story atomically. Refresh the full render before encoding a final episode. For revisions inside an active named opening, the first-shot patch applies to that opening.

## Render a lit shot where WebGL is unavailable

```bash
node scripts/render.mjs motion PROJECT --shot 3 --backend cpu-lit --scale 1 --fps 30 --strict --out shot-3-lit.mp4
```

CPU-lit uses the same optional canvas binding and Node version as CPU preview. It renders the scene's animated geometry and facial textures with directional diffuse lighting and a 512×512 shadow depth pass. Natural daylight scenes suit this mode best. Night lighting, bloom, reflections and translucent materials can differ from the WebGL final. Identify the actual backend, frame rate and resolution in the handoff.

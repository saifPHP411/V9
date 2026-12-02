# Acting and motion proofs

## Stage the action

A lead actor can combine locomotion and hand animation. Give Bob a `walk` or `run` with a destination and overlap `carry` until the end of the shot. For a near-spill, add `steady` for roughly one second. It tilts his arm and torso, changes his expression, and counterbalances with the other arm. Both actions accept `arm: "L"` or `"R"`. Prop `spaghetti` includes its hand orientation. Use `slipper` as a held or placed prop. Fixed presets `bob` and `bobMom` are available across projects. Bob wears the official red open overshirt over a white tee, charcoal cargo pants, white/black sneakers, chestnut hair and sunglasses perched on his head. See [official mascot](official-mascot.md). His mother wears pink and has short brown hair.

Use `doubleTake` with `side: "left"` or `"right"` for a glance, return, and second look. Give another witness a different action such as delayed laughter. Set durations explicitly, direct eye lines toward the event and review the resulting camera angle.

## Pickup, pass and set down

A cast entry's `hold` works throughout a shot. For changes of ownership, use **one** shot prop with `grips`. The prop starts at its world coordinates. Each grip guides it to an animated hand or a new world position. The item keeps its authored yaw and stays level during a transfer. Space the characters close enough to reach and animate their arms at the same time. A transfer with zero duration snaps to the destination. Each transfer must end before the next begins. Set the starting state explicitly again across a cut.

```json
{"type":"spaghetti","at":[-1.4,2.77,6.6],"grips":[
  {"at":"#0","actor":"bob","arm":"R","dur":0.4},
  {"at":"#1","actor":"pal","arm":"L","dur":0.35},
  {"at":"#2","to":[1.4,2.77,6.6],"dur":0.4}
]}
```

## Motion proof

Run from the skill folder after creating the project. Use its approved audio and aligned timing. With estimated timing and no narration the output is an animatic. Report that in delivery.

```bash
node scripts/render.mjs motion <PROJECT> --start 0 --duration 8 --fps 15 --strict --out preview.mp4
```

The preview renders only the selected time window, mixes the project's voice, SFX and optional music, and trims the mix to the same window. Preview frames and temporary mix files live outside the final frame cache. The default scale is 0.5. For the best visual match to the final export use WebGL. If Chrome cannot launch or WebGL fails, CPU mode uses the same scene geometry, camera, poses and captions with simplified shading. It omits WebGL shadows and bloom. CPU mode needs Node 22.15+ or 24+ and the optional canvas binding. Where downloads are permitted, install it in the writable project with `npm install --prefix <PROJECT> --no-save --package-lock=false @napi-rs/canvas`, then pass `--backend cpu`. Check the final WebGL frames for lighting.

## Compare two openings

Use the bundled Huss Training story as a working example. Add top-level `openings` with named visual overrides for shot one. Allowed keys are set, setOpts, mood, cast, extras, props, camera, fx, in and out. Each supplied field replaces that complete field for shot one. The rest of the story and the spoken lines come from the base cut. In Huss Training, A opens on Bob carrying the plate and B shows him picking it up.

```bash
node scripts/render.mjs motion <PROJECT> --opening A --duration 3 --out hook-a.mp4
node scripts/render.mjs motion <PROJECT> --opening B --duration 3 --out hook-b.mp4
```

Compare subject recognition on frame zero, the visible action within the first second, and the connection to the first spoken line. To use the winner in the final render, set top-level `"opening": "B"` (or the selected name), run check and render the current timeline. For different spoken hooks, create two projects and align each recording separately.

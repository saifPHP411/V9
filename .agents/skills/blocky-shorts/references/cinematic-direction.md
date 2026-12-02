# Cinematic direction — production default

Native vertical UHD (2160×3840), 30 fps, no upscaled preview. Direct a sequence, not a collection of static images. Use `style.cinematic: false` only for an explicit legacy-look request; a specific `lighting` entry still enables that shot's rig. The WebGL and native EGL lighting implementations are different; lock one production backend for a whole episode. The native fallback implements directional lighting, exposure and a highlight shoulder, but does not implement the browser bloom pass. It is not a path tracer.

## Before authoring each episode
- Read the complete script and hear/align any supplied voice. Map location, time of day, emotion, action, and the visual information the audience needs at each beat. Do not invent dialogue or change source audio.
- Write a shot plan for yourself: time in/out, shot size, subject, dominant action, camera lens/angle/move, foreground/middle/background, key/fill/rim palette, cut motivation, caption area and continuity. Use fewer, stronger shots if the voice needs time. Avoid a series of identical straight-on medium shots.
- Start with a clear hook, then establish geography only when needed. Alternate information shots, action, detail inserts and reactions. Preserve the 180-degree line, matching eyelines, direction of travel, and prop/wardrobe continuity. Cut on movement or a reveal; do not apply transitions just because they exist.
- For every shot, provide purposeful movement or a deliberate stillness supported by acting: anticipation, action, settle, expression, glance or secondary motion. Add populated layers when appropriate to the story; an intentionally deserted town should stay deserted. Do not add background extras to an isolation premise.

## Camera presets (implemented)
Use `camera.preset` with `on`, and override any supported field when needed. Values below are vertical FOV degrees, not claimed physical focal lengths. A preset changes real camera placement and motion.

| Preset | Intended use | Default |
|---|---|---|
| establish | Place and geography | high, wide, crane down |
| dialogue | Read expressions and gesture | medium, 37°, gentle dolly in |
| reaction | Surprise, emotional response | close, 29°, small push |
| reveal | Object or consequence | full, subtle orbit |
| pursuit | Action/travel | cowboy, lateral truck |
| insert | Phone, clue, held item | extreme, 32°, gentle push |
| suspense | Rising threat | low medium, slow push |
| decision | Read a question or choices | medium, locked camera |
| hero | Character entrance | low cowboy, small orbit |
| isolation | Character against empty world | high wide, pull back |

`camera.compose: [0.46,0.43]` puts the camera target at 46% of image width, 43% of image height using projection shift, not cropping. Both values must be .2–.8. Frame actors with lead room and check all extrema of motion. Use `truck-left`/`truck-right` for real lateral parallax while looking at the target; `track-left`/`track-right` moves the viewpoint and look point together. `ease: "cinema"` provides smooth acceleration and deceleration. `static` is genuinely locked relative to the target (a moving target can still be followed). `raw` supports deliberate start/end camera transforms. Use the supported `prop:ID` or `held:ACTOR` targets for inserts; don't assume the object automatically fills the frame. Inspect the actual image and adjust distance or lens if necessary.

## Lighting profiles (implemented)
Default profile is selected from mood and whether the set is indoors; explicit profile overrides artistic key/fill/rim/exposure. Real directional fill and rim supplement the shadow-casting key. Key direction is world-space, not constantly rotated with the camera. Full-resolution shadow maps are 4096², compared with the earlier 2048²; native shading samples 25 neighboring shadow comparisons, retains 4x MSAA and filtered textures. WebGL retains multisampled HDR rendering, neutral tone mapping and restrained bloom. This improves the tools for a cinematic image, not a guarantee of photorealism or a tenfold measured gain.

| Profile | Use |
|---|---|
| daylight | Balanced warm daylight and cooler fill |
| comedy | Softer contrast and readable bright expressions |
| golden | Warm late-day key and rim |
| interior | Warm motivated room light with cool fill |
| mystery | Cool key, controlled ambient, cyan edge separation |
| night | Blue night with a readable face and restrained highlights |
| emergency | Warm danger light and red edge separation |
| storm | Desaturated overcast light |

World moods: `day`, `sunset`, `night`, `storm`, `redsky`. World mood governs sky, fog and set practical lights; lighting profile governs the shot rig. For gradual emotional lighting changes, use `lighting.cues`; these interpolate rig parameters deterministically, not the sky. Use a motivated hard cut or a separate shot for a sky change. Use `direction: [x,y,z]` for key-light direction and `azimuth` (degrees) to orient fill and rim. `keyPower`, `fillPower`, `rimPower` (0–2), `ambient` (.2–1.5), `exposure` (.6–1.5), `key`, `fill`, and `rim` can be customized. Avoid mixing too many saturated colors. Adjust the rig rather than indiscriminately increasing brightness; don't crush dark faces or clip bright skin. Do not promise ray-traced reflections, volumetric light, or physical depth of field: these are not implemented.

```json
{
  "mood": "day",
  "lighting": {"profile":"interior","azimuth":25,"cues":[{"at":"#2","dur":0.8,"profile":"emergency"}]},
  "camera": {"on":"bob","preset":"suspense","compose":[0.44,0.43],"amount":0.12}
}
```

## Editing rhythm and readability
Do not force the same cut duration into every story. A quick insert can be 0.5–1.2 s; establish/action/reaction commonly need 1.5–3 s; vary based on spoken timing and visual comprehension. For final interactive choices, make both options simultaneously visible, keep camera movement minimal, and hold after the last option appears for at least 4 seconds when duration permits (longer if text requires it). If a user-fixed duration cannot fit narration and reading time, flag the conflict rather than cutting words or silently stretching audio. Keep essential text away from the bottom 20% and right 15% of the frame; verify with a phone-size preview. Never place captions across the eyes or a crucial clue.

## Mandatory shot-level quality gate
Inspect representative frames at the start, middle, end and fastest action of each shot. Check close-ups at native pixel scale, face/prop visibility, set/camera intersections, motion continuity, shadows on the feet and props, flicker, skin highlight detail, silhouettes, lighting motivation, caption safe zones, and final option readability. Review the sequence with the actual audio. Compare a baseline and a revised frame when improving an existing shot; use the same time, cast and render backend. Do not label an untested change a verified improvement. Render native UHD only after the review; ask before any reduction. Check decoded dimensions, fps and audio before delivery. When compute or renderer availability prevents a test, state exactly which checks are missing.

The `examples/cinema-demo/story.json` fixture demonstrates a moving reveal with a light cue and a night reaction. It is a visual test scene, not a finished episode.

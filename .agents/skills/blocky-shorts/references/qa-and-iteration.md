# Review the cut before the full render

Run `node scripts/render.mjs check <PROJECT> --strict`. Resolve invalid cue references, missing sets/props/actions, and stale timing. Run `node scripts/render.mjs preview <PROJECT>` and open `build/preview/sheet.jpg`. Use `--times 0,0.5,1,4.2` for specific beats, including the frame before and after a reveal. A few samples through an action reveal bad poses and clipping. If the camera drifts or a gesture is hard to read, preview that range in motion.

| What to review | What must be visible or audible |
|---|---|
| First frame and first phrase | One clear subject or object already in a situation. The first phrase describes something specific. |
| Public scene | Background people appear within the actual frame, stay clear of the hero, and react or move like they belong there. |
| Action and reaction | The trigger and its effect can both be seen. Key gestures have enough time to complete. Character clothes, props and movement direction match across cuts. |
| Phone framing | Faces and props are legible, captions stay clear of them and of the right and bottom app overlays, and no people clip through furniture. |
| Reveal and last beat | The payoff visual is clear at phone size and arrives at the intended phrase. Give the reaction time to register. |
| Audio and timing | The voice is intelligible at low volume, the first and last syllables survive, and SFX/music support the story. Check all approximate cues and targeted word anchors against the original voice. |

Fix the underlying problem. For an empty world, bring a small set of visible extras into shot and give one an intentional reaction. For a static shot, add a gesture or movement with a purpose. For a cramped frame, widen or change angle. For a line that outruns its action, use a longer neighboring shot or a better cue anchor. Keep the approved narration unchanged unless the user requests a rewrite.

## Finish and verify

Render with `node scripts/render.mjs frames <PROJECT> --strict --budget 240`. Repeat to resume. If the story, VO timing, engine, or rendering settings changed, move `build/frames` to a separate backup folder and re-render from frame zero. The renderer checks the current inputs against the existing frames. Music and level revisions can reuse the frames if the timeline and events are unchanged.

Use `python3 scripts/bs.py encode <PROJECT> --final` for original voice. For an explicitly requested sound mix, run `python3 scripts/bs.py mix <PROJECT>`, then add `--mixed-audio` to the final encode command. Use preview mode for estimated timing. For an MP4 verify the audio and video streams with `ffprobe -v error -show_streams -show_format <MP4>` and inspect representative frames or playback from the actual export. Compare the runtime with the selected VO and the intended end hold. Deliver only the verified result.

If Chrome fails preflight, set `CHROME_PATH` to a working executable or use the available desktop renderer. If rendering stays unavailable, return the script, timing, or storyboard you completed and identify the missing dependency. If WebGL fails, use default software mode first. Use `--gpu` only with working hardware acceleration. If rendering is slow, use short preview ranges and repeat budgeted runs. Keep the requested final resolution.

## Cinematic acceptance
Apply the [cinematic shot-level quality gate](cinematic-direction.md) before final delivery. Record the backend, tested frame times and native dimensions; distinguish structural validation, actual still/motion renders and final decoded-video review. Do not claim visual superiority unless supported by comparisons.

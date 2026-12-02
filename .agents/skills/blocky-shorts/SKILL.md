---
name: blocky-shorts
description: Direct cinematic, story-driven 9:16 blocky 3D Shorts for stream chaos with native UHD rendering, purposeful cameras and shot-specific lighting. Use when asked for a Roblox-style Short, a clean ElevenLabs script, a timed storyboard, or an MP4 synced to supplied narration.
---

# Blocky Shorts — Stream Chaos V9 Codex Cinema

**Official Mascot:** Bob is the permanent Stream Chaos lead. Read [official mascot](references/official-mascot.md) and inspect the two bundled images before directing. The actual rig uses the locked `bob` preset; no old green-shirt/yellow-beanie design. Expressions adapt to the story, while identity stays fixed.

**Cinematic engine:** the highest supported quality is the default. Read [Cinematic direction](references/cinematic-direction.md) before planning any visual sequence; apply its actual camera presets, per-shot lighting and review gates.

Make short, original blocky 3D stories with a visible first-frame hook, expressive characters, clear action, and clean narration. The bundled Three.js renderer makes animation. Call the result blocky 3D animation or Roblox-style animation.

## Codex workspace rules

Read [Codex workflow](references/codex-workflow.md) before running commands. Keep new episodes under workspace `projects/`; never overwrite bundled examples. Ask before installing software, accessing external services, changing system settings, or spending money. Use free local tools by default. Do not request API keys unless the user explicitly wants an external voice service. Verify dependencies and run the small benchmark before a full render. Never claim the video is complete until an actual MP4 is verified.

## Mandatory visual quality gate

Read [V9 visual direction and quality gate](references/codex-workflow.md). Before `bs.py encode --final`, render current per-shot preview images (at least two distinct samples per shot) and a representative motion preview using the same production backend/GPU option. Use `review.py inspect PROJECT`; inspect the actual files, correct issues, then `review.py approve PROJECT --notes "specific visual observations"` only if every required criterion passes. The gate checks file hashes, coverage, backend, preview resolution and evidence integrity; the artistic judgement is the reviewer's, not an automatic aesthetic score. Never forge approval or reduce the user's 4K target. Use native 4K test frames for checking sharp edges. If new assets are needed, build original geometry or use user-provided/appropriately licensed local assets; keep a license record. Do not claim Blender or external asset support unless you have actually integrated and verified it.


Read [Production direction](references/production-v5.md) before making a storyboard. The user has rejected flat, low-detail 4K. Native pixel count is not visual quality. Use `city` for urban scenes, `street` for suburban scenes and `restaurant` for cafe scenes; do not use a blank studio as a substitute. Establish the environment briefly, then use medium, portrait and reaction shots where the performance is readable. Every shot needs a visible narrative purpose and deliberate staging. A sparse or intentionally abandoned environment still needs architecture, furnishings, material detail and depth. Do not add crowds to a story about an empty town.

Render representative frames and a short motion sample with the same backend and final materials before committing to full episode rendering. Inspect the actual images, not just their metadata. Correct face scale, intersecting objects, camera occlusion, light direction, action readability and background repetition. Do not describe a syntax check, an estimated storyboard or a mock canvas as visual validation. If the preview is below the approved reference quality, report that honestly, improve the assets/shot design, and never label it publish-ready just because it is 4K. If no production backend works, do not substitute CPU draft renders as a final video.

## Start each new video in Codex

Use this extracted folder as the working skill. Read the current episode brief, earlier answers for this episode, and supplied attachments before replying. Keep three fields: available material, video language, target duration. Ask for the first missing field in this order, in Arabic. Send exactly one question per turn and wait. When the user supplies multiple answers together, record all of them. Keep production language independent of the Arabic intake. For a revision, reuse the episode brief.

1. شو عندك جاهز؟ فكرة، سكربت، سكربت مع تسجيل صوتي، أو بدك أقترح عليك أفكار؟
2. بأي لغة بدك الفيديو؟
3. قديش بدك مدته؟

When audio is attached, measure its duration before the duration question with `ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 INPUT`. Use one question, for example “قديش بدك مدته، نفس مدة تسجيلك (٢٧٫٤ ثانية) أو مدة ثانية؟”. Replace the example duration with the measured value. “قد التسجيل” is a complete answer. A script or script plus audio attached to this episode answers the first question. A clearly specified language or request to use a supplied script verbatim in its original language already answers the second. Do not carry an assumed language or length from an earlier episode. If all three fields are known, start immediately.

For a supplied idea, write the script and stage it. For a supplied script, use its wording, split into beats, and start directing. If the user selected an idea/script but has not sent it yet, request that specific material. For a supplied recording, lock the original voice and align visual beats to it. If only audio is available, derive the transcript from the recording. If the user wants ideas, offer three concrete hooks in the selected language that fit the duration and let them choose. No routine format, style, voice, quality or approval questionnaire. Request a creative decision only when genuinely needed. If a requested shorter edit would cut or accelerate their narration, explain the conflict and ask which duration or replacement take they want. Set story.durationSeconds to the chosen duration in seconds. For longer videos, extend the visuals after the narration. A fractional end is rounded up to the next video frame. Preserve the source audio and its playback rate, pitch, speaker and full ending. Never auto-apply 1.15× to a supplied file.

## Script and voice handoff

1. Read [Story formula](references/story-formula.md). Open on the clearest visible consequence of the rule or problem. Put a character with a goal in the story early. Each beat should change the situation. Seed the ending in an earlier action or prop. Give the payoff a frame the viewer can read at phone size.
2. Show the complete narration in a paste-ready text block with zero blank lines, stage directions separate, and the estimated duration outside the block. For a storyboard handoff, list the cast and beat in/out, action and camera, make estimates explicit, and state what triggers the payoff.
3. For video production, read [Storyboard](references/storyboard.md), [Engine library](references/library.md), and [Audio](references/audio.md). Create a unique writable project with `python3 scripts/bs.py init <PROJECT>`. Put the approved words in story.json lines. Export the TTS text with `python3 scripts/bs.py script <PROJECT>`. The plain export has no empty lines or dance/camera notes. Prefer the clean Eleven v3 text. Try the hook and payoff in the selected voice before generating the full read when voice audition is requested. Use a clean, dry narration track for alignment.
4. Use the recording already supplied. If narration is requested and no recording or authorized voice generator is available, deliver the clean script and request the take. Use the optional ElevenLabs API only when authorized and configured. If there is no real VO yet, provide the clean script and optionally make a clearly labeled silent preview. Wait for the voice before final rendering. If the supplied audio differs from the approved words, identify the first difference and resolve it with the user.

## Align, then direct animation

1. Run `bs.py align` on the exact audio file to be mixed. Prefer word or character timestamps tied to that recording. Use SRT when it matches the same take. Pause-based alignment is a provisional fallback. If the audio has already been accelerated, use it directly. For timing metadata from an otherwise identical, uniformly accelerated original take, use the documented `--timestamp-speed` flag. Align a new take, trim, or spliced track anew.
2. Compare audio and timing at the opening, each reveal, and the last phrase. Review every cue with SRT or energy-based timing, correct timing against the recording, and label it as reviewed approximate timing if needed. If you cannot hear or otherwise verify approximate cue timing, deliver the clearly labeled preview and report what remains to verify.
3. Plan around the actual VO. Use `#0`, `#1`, etc. for shot-local cue anchors. Each key shot needs an actor or prop visibly changing state. For public scenes use foreground action and a few distinct background reactions or walkers placed where the camera sees them. Use eye lines, reaction cuts and coherent motion direction. Give quieter scenes deliberate gesture and prop business. Camera moves support action. Explicitly select a cinematic preset, motivated lighting profile and composition for each shot. Vary shots according to the emotional beat, not randomly; use stable decision shots with sufficient reading time. Put necessary action near frame center and keep timed captions clear of faces, props and the right/bottom overlays.
4. Keep the same cast IDs, looks, and recurring props across shots. Use supported actions, sets and props. Extend a missing engine capability only when the payoff depends on it and the extension can be previewed. For multi-part stories, resolve this episode's immediate question before the cliffhanger.

## Direct performances and recurring characters

Read [Acting and motion proofs](references/acting.md) for the exact actions, prop handoffs, opening variants, and preview commands. Cast recurring Bob as `bob` and his mother as `bobMom`. Carry their screen direction, clothing and signature gestures across cuts and episodes. Use the locked official mascot defined in [official mascot](references/official-mascot.md); compare against the bundled reference images.

Give each comic beat a visible cause, a change of posture and a reaction. Choose an actor or prop that performs each part. On the reaction shot, direct two witnesses differently and stagger their cues. Show the gag on mute once to check it reads. Then review it with the actual voice. For opening comparisons, render two short versions using the same voice, caption timing, and first-shot duration. Change the visual choice you want to compare. Label a qualitative choice as an editorial judgment.

## Reveal direction and shot revisions

Use [Reveal direction](references/reveals.md) to follow a held item on a spoken word, animate the food on a plate, or add footfalls linked to movement. When the request changes a particular shot, preview that shot using its original voice timing. Use the shot revision command to apply approved edits, then review the adjacent cut. For lighting review render the shot at the delivery resolution and frame rate. For final-quality review, use the same production backend and settings as the episode.


## V7 production and lens controls

Read [V7 production direction](references/production-v7.md) for distance-based locomotion, gaze, six additional acting actions, new school and park sets, real depth-based native lens softening and framing audits. Prefer the Linux native quality backend when depth-based lens softening matters; Windows WebGL does not implement that V7 effect. The official mascot and source narration must remain unchanged.

## Maximum-quality operating mode

When the user says the result still looks weak, do not merely rerender. Escalate quality deliberately: choose richer sets, closer facial coverage, stronger lighting design, more environment detail, more reaction shots, and less dead screen time. For every final delivery, compare the result against the best-looking shot in the episode and fix any shot that looks flatter, emptier, darker, or less detailed.

Before final delivery, the skill should prefer a short real preview render and judge: face readability, environment richness, shadow softness, camera variety, and whether the frame still looks good when paused.

## Render every episode at native portrait 4K

Run commands from the skill root `.agents/skills/blocky-shorts` or use absolute paths. On Windows use `python` (or the explicit interpreter in `BS_PYTHON`) wherever Linux examples say `python3`. Use `--backend webgl --gpu` consistently for hardware-accelerated Windows rendering, and verify an actual frame; `--gpu` alone does not prove hardware acceleration. Keep the project in its own writable directory. On Windows read [Antigravity setup](references/antigravity-windows.md) and run the workspace `Check-Setup.ps1`; on Linux use `bash scripts/setup.sh`. Use WebGL through working Chromium or the bundled native quality backend on Linux. The renderer ignores legacy story.width/height and creates the 3D buffers and lossless PNG intermediates at 2160×3840. Keep the original actor design, improve close-up texture detail and favor stable lighting. Default to 30 fps (60 fps only when explicitly requested or confirmed and tested), the cinematic key/fill/rim rig, 4096² native-resolution shadow maps, filtered textures and multisampled geometry. Read cinematic-direction.md for real supported options, backend differences and verification requirements. Keep rapid flashes and camera shake out unless specifically called for. Read [quality review](references/qa-and-iteration.md) for story and timing review.

1. After alignment and authoring, run `node scripts/render.mjs check PROJECT --strict`. Inspect composition with `node scripts/render.mjs preview PROJECT --scale 0.25 --frames`. For fast movement also use `node scripts/render.mjs motion PROJECT --shot 1 --scale 0.25 --fps 15 --backend quality` on an EGL-capable Linux host (or `--backend webgl` on a working browser host). Reduced inspection sheets and motion clips are previews, not final delivery.
2. Run `node scripts/render.mjs frames PROJECT --strict --budget 240`. Repeat until DONE. Keep the same backend on resume. If one backend fails, try the other at 4K. When resources are limited, use one worker and resume in batches. If native 4K remains impossible, tell the user the blocker and ask in Arabic before any lower-resolution delivery. Only after explicit consent set story.approvedOutput with the agreed integer width and height. Never upscale a preview.
3. For supplied narration, run `python3 scripts/bs.py encode PROJECT --final` to mux the aligned voice at its original speed. If the user requests music or effects, run `python3 scripts/bs.py mix PROJECT`, then `python3 scripts/bs.py encode PROJECT --final --mixed-audio`. Verify the final syllable, duration, and that background sound leaves narration clear. For a silent visual test use `python3 scripts/bs.py encode PROJECT --no-audio`.
4. Verify the actual decoded video with ffprobe (width, height, fps, frame count, stream duration). Review native-pixel crops from consecutive decoded frames around a moving eye or jawline and a high-contrast prop edge. Also inspect the clip at phone size. Look for stair-stepping, shimmer, decal clipping, halos and flashes. Correct problems and rerender before delivery. Report which checks actually ran, and deliver the MP4.
5. For a repeatable silent motion test, copy `examples/edge-motion` to a new project and use the same check, frames and encode commands. The prop rolls while the camera orbits the actor. Use decoded frames throughout the 1.6-second move for inspection.

A second worked project is [Huss Training](examples/huss-training/story.json), with two opening directions and a prop pickup. The complete earlier example is [Clap Town](examples/clap-town/story.json). It demonstrates existing engine identifiers and scene construction. Use its estimated run as a renderer preview.

## Codex Cloud
For a cloud task, read the workspace `cloud/README.md` and use its Linux setup and render wrapper. The native EGL backend is the preferred cloud path, with real multisampling and depth-based lens processing. Check available compute/disk, use resumable batches, retain the same quality settings throughout, and verify the actual output. Never treat the cloud as an unlimited video rendering service.

# Narration, alignment and mix

## Narration

- For English stream chaos shorts, default to a conversational male storyteller with a mid-low pitch and restrained comic or suspense delivery. Read the first sentence with intent and land the last word without rushing it.
- Paste `build/vo_script.txt` into Eleven v3. It has no blank lines. Use punctuation and optional sparse tags for expressiveness. Keep tags in a separate TTS copy. If using Multilingual v2 or Flash with explicit pauses, use `build/vo_script_v2_breaks.txt`. The plain transcript is `build/vo_transcript.txt`.
- Keep a supplied recording at its original playback speed and pitch. Use 1.15× only when specifically requested for a newly generated take.
- Save the selected clean voice as `audio/vo.mp3`, `audio/vo.wav` or pass its explicit path to `align --audio`, relative to the project or absolute. Mixing uses the same file recorded during alignment. For multiple voices, assemble the approved takes into one clean chronological track first.

## Alignment

Run one command from the skill directory, substituting the project path:

```bash
python3 scripts/bs.py align <PROJECT> --alignment build/el_alignment.json
python3 scripts/bs.py align <PROJECT> --srt audio/voice.srt
python3 scripts/bs.py align <PROJECT>
```

- ElevenLabs word/character timestamps are preferred if they belong to the selected take. Forced alignment uses the supplied transcript; verify against the actual read where it sounds different. This pipeline rejects different or missing words instead of inventing timing. Fix the source transcript/cues or agree on a new read. Spell out numbers and abbreviations in the narration if the timestamp source spells them out.
- SRT maps timestamped cues to words using approximate interpolation within each cue. The no-metadata path estimates boundaries from audio energy and syllable weights. Both need playback review. For energy audio, compare every phrase boundary, with special attention to short words, whispers, hard cuts, leading silence and repeated words. Use accurate word timing for tight dialogue and word-specific gags.
- `--timestamp-speed 1.15` rescales imported timestamps for the same original take uniformly sped up 1.15×. It does not modify the audio. If the timing source already matches the upload, leave the flag out. For trimmed or re-recorded speech align the actual upload again.
- Inspect `build/timing.json` and the printed lines. For a locally reviewed cue adjustment, update the line start/end times measured from the audio. Re-run `render.mjs check` and preview after corrections. Keep the approved words in order and leave timestamp provenance intact. Re-align after a script edit or a VO change.

## Optional authorized API

A configured `ELEVENLABS_API_KEY` and access to the API host are required. Keep credentials out of chat and files. With permission, `python3 scripts/elevenlabs.py align <PROJECT>` submits the selected voice and transcript for forced alignment, then `bs.py align <PROJECT> --alignment build/el_alignment.json` uses the result. The helper also offers `tts` and `sfx`. Follow the helper usage for allowed models and settings. Use an uploaded VO when the API is unavailable.

## Mix

Use the bundled synthesized SFX where they clarify action. Silence automatic cues on individual actions or FX with `"sfx": false` and use `gain` when one cue is intrusive. Add the user's approved or licensed music as `audio/music.mp3`. Keep hits and music behind the voice. The mixer ducks music during speech and fades it out. Start at `--sfx-db -4 --music-db -23` (the defaults), listen at phone volume, then lower the masking layer as needed. Check that both the first consonant and last syllable survive.

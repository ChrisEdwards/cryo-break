---
name: voice-dialogue
description: Generate, retake, and verify Cryo-Break dialogue using the established voice cast and local speech recognition. Load before adding, rewording or recording any line, however short, and for wrong words or pronunciation, and voice or delivery that drifts from the character.
---

# Cryo-Break dialogue

1. Find the exact subtitle and speaker in `src/levels/` or `src/game/` with `rg` or `node scripts/voices.ts list`. For a delivery fix, start with the line's cue in `DIRECTION` in `scripts/voices.ts`. `SPOKEN` handles pronunciation and timing that are specific to the recording. The cast lives in `scripts/voice-cast.json`.
2. Use the existing cast voice, model and settings for a single-line retake. Keep direction short. For the Engineer, preserve his low, gravelly register and get the emotion from phrasing and pace. The crane cheer drifted high with a broad excitement cue. A short cue for relieved warmth brought it back into the range of the adjacent lines.
3. Run the verified retake command. It makes one synthesis request for the chosen line, checks the resulting words locally, then writes the clip and manifest entry on a match. A failed take goes to the ignored `voice-previews/` directory for review. Use the transcript to decide whether to adjust direction, pronunciation or transcription spelling before spending another generation.
   - Misheard twice on the same word means the take is slurred, not the checker: a crisper cue fixed "Cool and canister"; `SPOKEN` with a pause and capitals fixed "Whole temperature".
   - Same wrong word from every take of a very short line? Ask a stronger model before paying for more: swap `base.en` for `small.en` in a copy of `scripts/transcribe-voice.py`. "Where's the tram?" failed five times as "trim", and `small.en` heard two of them right. Then `--reuse` with `--expect`. "AEGIS" after "are" came out as "ages" until `SPOKEN` spelled it "EEgis". Cues like "barely holding" made him say the first sentence twice.
   - Naming something on screen? Wait until it is there: project it with the camera. `los` alone passed through a grating deck, and SPARK named a robot nobody could see. `swarmInView` in `nursery-script.ts` has the whole rule: near, well inside the view, in the clear, for 0.3 s, and still so when he starts to speak.
4. For a delivery or identity issue, compare the take with one nearby shipped line from the same speaker. Find its filename in `public/voice/manifest.json`. Listen for register, texture, pacing and level, ideally in context. Speech recognition checks the words, so use the recording itself to judge performance. Let the next character's line inform how much pause to leave.
5. Check `node scripts/voices.ts list` and the git diff before publishing. Keep the retake, its direction or script change, and the manifest update together. If the subtitle text changed, run `node scripts/voices.ts prune` to retire the old recording and review the removals.

```sh
node scripts/voices.ts retake player 'Yeah, it worked! Good boy, Spark!'
node scripts/voices.ts verify player 'Yeah, it worked! Good boy, Spark!'
node scripts/voices.ts verify player 'Yeah, it worked! Good boy, Spark!' --audio /path/to/another-take.mp3
```

Use Node from the game setup plus `uv` and FFmpeg for verification. `uv` manages Python 3.12 and the transcriber dependencies. The first check may download the English speech model. Run `verify` on an existing clip to set this up without spending ElevenLabs credits. Generation needs `ELEVENLABS_API_KEY` in the environment or the gitignored `.env.local` or `.env`.

The comparison ignores case and punctuation and strips synthesis tags from the expected text. If recognition writes the same speech as digits or an abbreviation, listen first. Run `retake` with `--reuse /path/to/rejected-take.mp3 --expect 'alternate written transcript'` to check and publish the saved take without synthesizing it again. Reuse requires the same script, direction and cast. Keep `--expect` limited to alternate spellings of the same utterance.

For a cue or model audition, `node scripts/voices.ts try <speaker> '<line>'` saves a preview and an approximation of its in-game processing in `voice-previews/`. Use `retake` for the verified game recording. For scripted batch generation, `record` is still available.

## Hard to hear in the game

- **Measure before you touch a recording:** `npm run voice-levels` (100 s) plays every line through the game's own chain, alone and in a fight, and fails if the Engineer falls behind SPARK. `--save <name>` writes samples to `sound-previews/voice-mix/`, which `npm run listen` shows.
- **His recordings are quiet and all chest:** 8.5 LU below SPARK's and 11 dB less at 2-5 kHz, where words are. `src/audio/voice-chain.ts` fixes every line at playback: each clip levelled by its own loudness, low mids cut, presence added, and effects dipped while he talks (`PLAYER`, `PLAYER_POCKET`). A retake needs no loudness work.
- **Judge a mix by the voice over the rest at 1-5 kHz, not by overall loudness.** In a fight he went from 5 dB under it to 7 dB over, with the whole mix no louder.

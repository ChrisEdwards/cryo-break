---
name: sfx
description: Record, retake, place or fix Cryo-Break sound effects. Load before adding or changing any weapon, impact, hurt, door, machine, footstep or ambient sound, and when a sound is called weak, lame, fake, muted, a "boop", a "bling" or mismatched. Music is in `music`, spoken lines in `voice-dialogue`.
---

# Sound effects

You can't hear. Get the brief right, check what can be measured, and say plainly that it is unheard until Chris has listened.

## What Chris has turned down, and why

- **"Boop"** (the quench gun): a synth sweep from 175 to 41 Hz, and later half the recorded takes, held one steady pitch. For a gun ask for "no musical tone, no pitch sweep".
- **"Bling"** (being hit): the prompt asked for a "suit alarm blip", and the shield rang at 500 Hz. Being hit is a blow, not a chime: dull, heavy, from the side it came from, and a big one knocks your head and the music back (decision 265).
- **Weak and disconnected** (a lever that opens a door): the act and its result each need a sound, overlapping, loud enough to tell you the door opened.
- **One sound for every state** (a pipe that only dripped): a pipe, valve or machine sounds like what it is doing now, and changes when you change it (decision 181).
- **A door that "doesn't make much noise"**: one 1.6 s recording over a door that moves for 0.4 to 0.7 s, so its thump came after the door had stopped, and closing had no sound or slammed at the start.

## Doors and anything else that travels

- **Record the parts, not the event:** lock, slide, stop, slam. `src/game/door-sound.ts` plays each when that part moves, so doors of any speed land on their own thump. Give a new door a `DoorKind` there.
- **The weight is in the low end, and in the landing.** Put `impact_sub` under the slam of a big one.
- **Check what the player hears from where they stand.** The panner halves a sound at about 4.5 m; a door that opens at 6 m needs `volume` over 1.

## Where it comes from

`audio.play(name, { pos })`, or `{ follow }` for anything that moves. `src/audio/space.ts` does the rest: a sound behind a wall is heard from the doorway, a few dB down and duller.

- **Say what it is in `src/audio/placing.ts`** if it must be heard through walls (`WARNS`, `TELLS`, `SHAKES`: 5 to 8 dB lost at most, not 13 to 32) or is bigger than a metre (`SIZE`), or it is a point in one ear when you stand beside it.
- **Measure it** after touching `src/audio/`: `npm run -s playtest -- <level> --fight --run scripts/playtests/sound.js` (15 s; the numbers are in `result.json`). It renders the game's engine offline.

| | Now |
|---|---|
| Source at the side | 7 dB and 750 us between the ears |
| Front against behind; above against below, share over 4 kHz | 3.2 dB; 4.6 dB |
| 7 m ahead: open, by a doorway to the right, behind a wall | -30, -37 (6.6 dB to the right), -48 dB |
| 28 sounds through the ear model | 5.5% of the audio thread; panned by level, 4% |
| Finding a way; the whole stage per frame | 0.05 ms; 0.04 to 0.08 ms |

- **Look for ways past the wall first.** Trying the points in the listener's own room first ran out of tries before it reached the doorway. Points beyond the first hit, then the rest: 78 ways found became 130 of 488 pairs in the Foundry, for about the same time.
- **Turn the fan of rays a little each time round:** a doorway 6 m off fits between two rays 15 degrees apart.
- **Glide everything, the listener too.** At 60 steps a second a level buzzes.
- The offline engines can't be resumed or paused: guard `resume()` with `'startRendering' in ctx`.

## When the sound cuts out

`node scripts/sound-gaps.ts` (1 min) plays loud moments in real time and tells three faults apart: the mixer out of time, music that hasn't arrived (`--net 8`), a dip made on purpose. `--root <checkout>` compares with the old code, `--nodes` prices each kind of node.

- **A Mac never drops out.** Read the share of each slice's time: 40 to 48% here was too much for a machine half as fast, where Linux also gives the sound thread no priority.
- **Linux needs a longer buffer, asked for in seconds.** Chrome takes `'balanced'` as 10 ms there, often less than the card's own. `latencyFor` asks for 0.045.
- **Filters and panners move by the slice** (`thrifty`, `k-rate`), or 128 positions are worked out per slice: ten moving sounds cost 5.9% of the thread, now 2.5%, and still don't buzz.
- **A convolver left connected costs as much as ten moving sounds.** Only the room you are in is fed.
- **Anything that plays for ever is rendered once** into a seamless loop (`bed` in `ambience.ts`).
- **Name a level's music in `tracks`.** A track fetched when it was wanted left 8 s of nothing at 8 Mbit/s; now the old one plays until the new one is here.
- Chrome counts its own gaps (`playbackStats`). The load report has them: ask for *Copy load report*.

## Write the brief

`scripts/sfx-brief.json`: name, prompt, seconds, takes, gain.

- Name the object, the force and the material, then the layers in order: crack, body, tail. Then say what it must not have: beep, ringing, musical tone.
- Prompt and shared style together: 450 characters at most.
- Four or five takes for anything heard often: the game never plays the same one twice running.
- UI beeps, warning tones and musical cues stay synth recipes in `src/audio/sfx.ts`. A gun, a blow or a machine should be a recording.
- Leave room for what follows. The quench gun opens 0.11 s after its shot.

## Record

1. `node scripts/sfx.ts list` shows what is missing and the credits it costs. Recording spends credits: ask first, unless Chris asked for this sound.
2. `node scripts/sfx.ts record <name>`. Certificate errors: skill `corporate-tls-proxy`.
3. Throw out bad takes and `keep <name> <n…>`; the next `record` tops it up. Retake only what fails, never the whole bank.
4. Play it from the event itself, at the thing's position. A new name also goes in `src/audio/types.ts`.

## Measure what you can't hear

Share of energy under 200 Hz, and when the peak comes. "Hard deep clunk" gave lock bars with 1 to 4% down there: clicks. "Deep bass-heavy double thud… you feel in the chest" gave 38 to 77%. A part that marks a moment should peak within 0.06 s.

- **A recording never builds when you ask it to.** "Loudest at the very end" gave three flat takes. Play it with `swell` (s) and stop it on contact.
- **Know where a take peaks, and start it that much early.** A launch that peaked at 0.22 s is played 0.22 s before take-off.
- "Deep bass-heavy boom you feel in the chest" gave 94 to 96% under 200 Hz: nothing left for small speakers. Layer a crunch with it.

## Before you report

- `npm run listen` lists it for Chris. Say what to listen for, and where in the game to hear it.
- Name every sound nobody has heard yet.

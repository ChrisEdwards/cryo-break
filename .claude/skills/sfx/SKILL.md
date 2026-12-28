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

## Before you report

- `npm run listen` lists it for Chris. Say what to listen for, and where in the game to hear it.
- Name every sound nobody has heard yet.

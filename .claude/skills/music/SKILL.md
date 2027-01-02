---
name: music
description: Compose, retake or place music for Cryo-Break with ElevenLabs. Use when a level needs a track, when a track is called repetitive, monotonous, slow or sleepy, or when changing which music plays where.
---

# Music

The brief for every track is `scripts/music-score.json`. `scripts/music.ts` composes and masters. `src/audio/score.ts` lists the cues and `src/audio/recorded.ts` decides which fight track plays over which level track.

```sh
node scripts/music.ts list
node scripts/music.ts compose forge_battle_2   # costs credits; the raw take stays in music-raw/
node scripts/music.ts master forge_battle_2    # trim and level again, free
node scripts/music.ts audition                 # music-previews/index.html, for Chris's ears
```

Behind the proxy, set `NODE_EXTRA_CA_CERTS` (skill `corporate-tls-proxy`).

## What Chris likes

- **Full energy from the first beat.** No slow intro, no fade to silence, nothing sleepy where there is action.
- **It keeps changing.** "The music during attacking is too monotonous… just repeats forever." He wants a longer track with more variation. Key changes are welcome, and so are guitars.
- **No drum and bass, no fast breakbeats.** `forge_fight_2` (172 BPM) was "very poor choice in music style". What he loves in the Foundry is `forge`: 122 BPM, epic, with a big melody. Fight music should sound like that track getting angry, not like another song.
- **Few tracks, long stays.** One for the level, one or two for its fights, one for its big event. A new track for each room "changed too frequently". His model is Level 1: an intro, then the atrium's track for the rest of the level, broken only by fights and the purge.

## Write it in sections

One long prompt gives four minutes of one idea: two tracks composed that way measured *less* varied than the one he had called monotonous. Give the track `sections` instead, each 30–45 s with a name and its own **key, lead instrument, riff and drum pattern**. Put what never changes in `base` and what to rule out in `avoid`.

- Make neighbours contrast: guitars, then none; double-time, then half-time; low riff, then a high melody. Keep one tempo family so it still feels like one piece.
- A half-time section is a heavy breakdown, never a rest.
- **To make a variation of a track he likes, build on the recording, not on a description of it.** Set `like` to the track and give each section `from: { start, end, strength }`, 30 s at most, in seconds of its raw take. The styles then say only what changes. Two battle versions of `forge` made this way kept its 122 BPM, and 10 of 12 sections matched the notes of their own source section better than any other.
- A fight that deserves its own music has its own cue, set by the level's script. Every other fight plays on under the level's track.
- The manifest's `marks` say where sections start. A track that was parked comes back at the next section, never at its opening.
- **A first section often opens quiet and builds, whatever its style says.** `hydro` and its battle version each spent 40 s on one note in sixteenths while drums were added ("sucks… I never want to hear it again"), and skipping the quiet first 8 s with `startAt` didn't save them. Check the opening by notes as well as level: if they don't change, set `cutStart` to where the melody comes in, just before a kick. It cuts the recording for good, and `marks` follow it. `startAt` only skips.
- Takes fade over their last 2–4 s whatever the prompt says. `cutEnd` trims it so the loop meets at full level.
- Don't name a real recording, break or band. "Amen-style breakbeat" was refused as copyrighted; "fast chopped breakbeat drums" passed.

## Check, then hand over

Measure what can be measured: level at the start and end, dips of a second or more, and how different the sections are from each other compared with a track he likes. Notes by half minute (chroma distance): the two tracks Chris called repetitive scored 0.01, `forge` 0.09, `hydro` 0.18. That finds faults. It can't say whether the music is good, so tell Chris which tracks nobody has listened to.

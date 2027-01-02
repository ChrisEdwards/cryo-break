# Level 4 blockout

**The plan for building Habitation as a playable checkerboard**, the way [Level 3](../level-3/blockout.md) was built. Chris asked for it on 2027-01-02: Claude and Codex divide the work, and it must play from start to finish so that he can try it and tune it.

**What Chris will judge by playing it:** whether the route flows, whether the rooms are the right size and feel high and low, whether the commons is a good fight, and whether the quiet walk home holds or drags.

## Decided

- **Campaign Level 4** lives in `src/levels/habitation/`, status `blockout`: play it at `?level=habitation`.
- **Shape:** `layout.ts` holds the coordinates, taken from [the map](../../public/level-4-map.html). Geometry, script and tests share it. Where play proves a number wrong, change it there, and say so in *Handoff*.
- **No dressing.** Real outlines, floors, ceilings, ramps, large cover and landmarks as plain shapes, with simple readable light. This overrides the AAA art standard in `AGENTS.md` for this level only. The ambition goes into flow, shape, sightlines, fights, staging and timing.
- **Checkerboard:** `src/levels/shared/blockout.ts` and `blockout-round.ts`.
- **Progression is real:** fights, doors, truce, checkpoints and restarts all work.
- **Dialogue** is word for word from [STORY.md](../STORY.md#level-4--habitation-your-own-voice-locked). Lines not yet recorded show as subtitles.
- **Heat squads stay off,** as in the other two blockouts.
- **Porter and Attendant** are stand-ins with real behaviour and plain models.

## Who does what

| | Claude | Codex |
|---|---|---|
| First | Layout, the whole shell, level registration, robot routes | Porter and Attendant ([handoff.md](handoff.md)) |
| Then | Doors, fights, the truce, the morning, home, the sealed doors, checkpoints, the tram | The ride: Level 3's taller shaft, the dock landing, the same lift arriving here |
| Last | Merging, whole runs, this page | A review of the finished level, trying to break it |

Codex works in a worktree of its own. Claude merges.

## Units

- [ ] **1. The whole shell.** Every room on the map, joined up and walkable from the lift to the tram.
- [ ] **2. Porter and Attendant.**
- [ ] **3. The ride in,** played across from Level 3.
- [ ] **4. Arrival and the first fight:** receiving, galley and dining hall.
- [ ] **5. The commons:** the big fight on three floors, then one shutter lifts and morning comes up.
- [ ] **6. The quiet stretch:** street, home, sealed doors, truce.
- [ ] **7. Behind the walls, the terminal and the tram.**
- [ ] **8. The whole level:** full runs, restarts at every stage, times, and a list of what to change.

## Every unit is done when

- You can play to it and through it at `?level=habitation`.
- Its routes are in `playtest.json` and pass `walk`, and someone has looked at pictures of every room it touched.
- Typecheck, tests and the build pass, and its progression has tests.
- It left the next unit better equipped (*Continuous Learning* in `AGENTS.md`).

## Handoff

Facts the next unit needs and can't quickly find in the code.

### Unit 2: the robots

- `Porter` (`src/game/porter.ts`, `T.porter`) and `Attendant` (`src/game/attendant.ts`, `T.attendant`) are stand-ins with plain models and real behaviour. Set `chasePoint(from)` on each, as on a Crawler, and `rail` on an Attendant after spawning it.
- **Porter:** 260 health. White lamps and lowering forks for 0.9 s, then 13 m/s in a straight line for up to 23 m. A wall or crate stuns it for 1.5 s with its back open (2.5 times the damage). A catch costs 9 health and holds for about a second; firing, swinging, a freeze or its death frees you. All Porters share 4 s of mercy after a catch.
- **Attendant:** 90 health. Hangs 1.2 m under its rail at 7 m/s. A light cone marks the floor for 0.8 s before it drops (15 damage within 1.6 m). 20 damage or a freeze during that makes it fall stunned. On the floor: two swipes of 5, then a pause. It winches back up after 8 s if nobody has hit it for 2 s.
- Films: `scripts/playtests/porter.js` and `attendant.js`.

# Level 4 blockout

**The plan for building Habitation as a playable checkerboard**, the way [Level 3](../level-3/blockout.md) was built. Chris asked for it on 2027-01-02: Claude and Codex divide the work, and it must play from start to finish so that he can try it and tune it.

**Made bigger and longer on 2027-01-02.** Chris, after the first build: the level should be *"the size and length of play that is the same as the other levels"*, with no parallel high and low tracks, and a far bigger dining hall. Claude and Codex each drew a plan, merged them, and built half each.

## Decided

- **Campaign Level 4** lives in `src/levels/habitation/`, status `blockout`: play it at `?level=habitation`.
- **Shape:** `low-`, `quiet-` and `high-layout.ts` hold the coordinates. Geometry, script, robot routes and tests share them, and [the map](../../public/level-4-map.html) is drawn from the result.
- **No dressing.** Real outlines, floors, ceilings, ramps, large cover and landmarks as plain shapes, with simple readable light. This overrides the AAA art standard in `AGENTS.md` for this level only. The ambition goes into flow, shape, sightlines, fights, staging and timing.
- **Checkerboard:** `src/levels/shared/blockout.ts` and `blockout-round.ts`.
- **Progression is real:** fights, doors, truce, checkpoints and restarts all work.
- **Dialogue** is word for word from [STORY.md](../STORY.md#level-4--habitation-your-own-voice-locked). All of SPARK's, HALCYON's and the Engineer's are recorded. Briggs and the officer have no voice cast yet, so they are subtitles.
- **Heat squads stay off,** as in the other two blockouts.
- **Porter and Attendant** are stand-ins with real behaviour and plain models.

## Who built what

| | Claude | Codex |
|---|---|---|
| First build | The shell, fights, truce, home, sealed doors, tram | Porter and Attendant, the ride in |
| Bigger | Cold store, galley, dining hall, sports hall, the commons without its rings | Intake, fans, filter bay, laundry, muster, terminal, tram |
| Last | Draw calls, the map, this page | A review of the lower half, trying to break it ([report](handoff.md#report)) |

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

### Unit 3: the ride

`ride.ts`, measured in [the README](README.md#the-climb). Films: `scripts/playtests/freight-join.js`.

### How the level is wired

- **Start at any stage:** `?level=habitation&at=` `cold`, `galley`, `dining`, `sports`, `commons`, `street`, `home`, `doors`, `walls`, `fans`, `filters`, `laundry`, `muster`, `terminal` or `tram`.
- **Three thirds, each with its own files:** `low-` (lift to commons), `quiet-` (street and home), `high-` (past the yellow line): layout, build, crews, navigation. `script.ts` runs the first two and hands over to `High` in `high-script.ts` at the crossing.
- **The story is a chain of flags,** and restarting finds the level as the flags left it. `FIGHTS` in `script.ts` lists which event starts a fight and which flag ends it.
- **Solids are data** (`Solid` in `low-layout.ts`): the same list builds the tables and cover, and `net()` in `low-navigation.ts` draws the robots' routes round them.
- **Tables can be run over.** An unseen low hump covers each, so nothing snags; robots go round.
- **The mess deck runs in under the commons.** The first zone that holds a point wins, so the commons is registered before the rooms below it.
- **Two kinds of shutter:** `Shutter` slides up into the wall over it, `Roller` rolls up inside its own opening, for where there is a floor right above.
- **Waiting crews are `hold` and `stowed`:** with `hold` alone, gunfire in the commons woke the crews behind the walls.
- **SPARK leads** along a list of points with `lead.ts`. He opens the service door only when you have followed him to it.
- **Draw calls, budget 300:** 156 to 307 a view with the robots waiting. In a fight they peak at 870 in the commons and 650 to 770 in the galley, hall, sports hall and behind the walls, a good part of it shadows. The smaller first build peaked at 1,248. Cut before dressing.

### How it plays

Test player, real damage, no skipping: **7:50 to 8:10, lift to tram**, with 220 to 300 damage and no deaths in the last runs. Before, it was 5:42 to 6:30; Level 3 takes 7:38 to 8:01. Lines are timed by reading, a little slower than the recordings. A person looks around, so expect 11 to 15 minutes.

| Stretch | Time |
|---|---|
| Ride | 0:14 |
| Cold store and galley | 0:30 |
| Dining hall | 0:50 |
| Sports hall | 0:25 |
| Commons | 0:40 |
| Lit shutter to yellow line, no fight | 3:10 |
| Intake, fans, filter bay, laundry | 1:25 |
| Terminal to boarding | 0:50 |

**What to judge by playing:**
1. **The dining hall.** Does it feel like it fed 2,184 people, and do its two halves play differently?
2. **The quiet stretch** is unchanged: 2:40 of its 3:10 is talk. There is now far more fighting on each side of it.
3. **Behind the walls:** do the orange pins read at once, and do the sheets hide too much?
4. **The cold store can be won from its door** in 5 s by standing still with perfect aim, and the laundry in 20 s. Anywhere else the same trick kills you or runs dry (`habitation-threshold.js`).
5. **The balance:** the test player never died, and it aims well.

**Not built:** Briggs ducking under the banter (both at once), which needs his voice; heat squads; Level 5 to arrive in; the campaign's join without a results screen (decision 326).

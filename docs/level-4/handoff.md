# Codex's job: the ride in

Rewritten for each job. The whole plan is in [blockout.md](blockout.md). The robots are merged; thank you.

**Skills for this job:** read `.claude/skills/room-blockout/SKILL.md`, `.claude/skills/level-design/SKILL.md` (*Join the levels*) and `.claude/skills/playtest/SKILL.md`, one file per command. Write what you prove into the skill that covers it, in the same change.

**Read first:** [README.md](README.md): *Joins*, *The ride past the docks*, *What Level 3 has to change*.

**Where:** a new worktree, `.claude/worktrees/l4-ride`, on branch `l4-ride`. Never edit the main checkout: Claude is writing `script.ts`, `crews.ts`, `truce.ts` and `tram.ts` there. In `src/levels/habitation/` you own only `ride.ts` and the `lift` zone inside `arrival()` in `build.ts`. Don't touch recordings or `TODO.md`. No subagents.

## Build

### 1. Level 3's end (`src/levels/foundry-refit/`: `freight-*.ts`, `layout.ts`, `staging.ts`, `story.ts`)

- **The shaft goes on up.** Roof, guides, cables and ladder rise together from 26 to 54 m above the casting floor.
- **The dock landing** shows above you before the fade, 30 m up on the gate's side: a landing, its bridge plate folded up, a pair of shut pressure doors 8 m wide and at most 4 m high, marked for the docks, with a lamp that is lit. This room is a finished one, so build it from the same kit and materials as the rest of that shaft.
- **The counterweight falls at a third of the deck's speed,** stops clear of its buffers and passes you at about 14 m. Retime the camera so that it still sees the weight go by, then turns towards the gate's side before the fade.
- The deck's own speed and the fade height stay as they are.

### 2. Level 4's start (`src/levels/habitation/ride.ts`)

Export `rideIn(g: Game): { update(dt: number): void; skip(): void; readonly done: boolean; dispose(): void }`. It emits `arrived` on the game when the deck stops, once, whether ridden or skipped.

- **Move the shaft, not the player.** The player stands on the real deck at height 0, free to walk and look about, while the shaft's walls, guides, cables, counterweight, dock landing and receiving's shut gate come down past them. Nothing has to carry a moving body. An invisible collar keeps the player on the deck until it stops.
- **28 m at Level 3's deck speed,** about 13 s: start 20 m above the casting floor, pass the dock landing without stopping, with about 3 s of it in view on the gate's side, then stop level with receiving. Ease only the stop. The scorched tile gives way to painted wall above the docks.
- **Level 4 is a blockout:** checkerboard colours and plain shapes from `src/levels/shared/blockout.ts`, same sizes as Level 3's. Luggage trolleys and a queue rail on the side marked up to Habitation, an empty satellite cradle on the side marked down to the Foundry.
- After it stops, the scenery must join the static room: the gate opens on receiving, no gap to fall down, nothing left overlapping. What is drawn inside the shaft is yours, so take the shaft's drawn walls out of `arrival()` and leave its colliders if that is simplest.
- Fade in from black over 0.7 s. Hold Space to skip, like other scenes (`guided.ts`, `offerSkip`). A restart at the checkpoint never replays it.
- No lines: HALCYON speaks after `arrived`, and Claude wires that.
- Wire it into `index.ts` only far enough to test it. Claude replaces that on merging.

## Done when

- Played across in a browser: Level 3's last seconds and Level 4's first, side by side on one sheet, looking the same way. Name the mismatches and fix them.
- `npm run check -- foundry-refit` passes on your commit, and `npm run -s playtest -- habitation walk=arrival` passes.
- A test covers the ride: it ends once, ridden or skipped, at 25, 60 and 144 fps; the player can't leave the deck early; the floor is whole when it ends.
- Level 3's README, `docs/station.md` and the climb under *To settle* in Level 4's README say what you built.
- Committed in steps on `l4-ride`. Don't push or merge. Then **stop and report** at the end of this file, commit, and run `hc send t3q 'ride done'`.

## Ride report · l4-ride · checked ce47c0a

- Keep the lift zone in `build.ts`. Replace my temporary `index.ts` wiring. Call `rideIn(g)` in `init`, update every tick (including 0.55 s after `done` for the shutter), call `skip()` on respawn and traversal unlock, and `dispose()` on disposal. The player exists only from the first tick here. Start HALCYON on `arrived`. No lines or recordings changed.
- The real button and recorded timings put the fade at +11.42 m. I preserved its timing and raised the camera to see the weight pass before turning. At +20 m the blockout resumes at 2.14 m/s. The 28 m ride takes 13.57 s. Habitation remains dev-only. The replay uses `c.load` across the join, so campaign loading and audio continuity remain untested.
- Compare `/tmp/l4-ride-final/foundry-refit-sheet.jpg` or run `npm run -s playtest -- foundry-refit --sheet --run scripts/playtests/freight-join.js`. Fixed the camera cutting back towards the weight, the apron width and projection, the hidden lamp, and the low opening view. Same deck, console, rail and gate side in both directions. The walls and waiting freight are still blockout colours. Check sound, mouse feel and real frame rate by hand.
- All six ride tests passed. Browser Space and mid-ride restart each emitted once, including another restart. All six passes of `walk=arrival` passed. `npm run check -- foundry-refit` passed types, build, browser bake, 59/59 walks and both full runs. **Suite red** with 1,013 passing and five failures. Reran the affected files on 09f982bc and ce47c0a. Both failed the same four checks for campaign order, crew registration, missing habitation.avif and the missing Engineer recording “...This is mine. We lived here.” Pollinators freezing passed both reruns. Left those outside this job.

## Review report

Reviewed the dev blockout at `?level=habitation` on `l4-ride`, through 649044e9.

### What broke and what changed

- A reverse dash beat the dining, commons and terminal shutters. The first two also saved me outside a locked fight. Closing shutters now block passage as soon as the order comes, while the leaf takes 0.45 s to fall. All three let me move away and restart inside.
- A dash crossed the yellow line at 71% open. Turning immediately took me past the trigger before the old 95% check. The first crossing now ends the truce. Doubling back to the street and restarting used to lock me out. The crossing now stays saved until the terminal.
- Restarting half a second after clearing the commons queued the arch shot twice. One skip now ends it. Restarting during departure carried me up 14 m away from the tram's centre. It now keeps me in the cabin through the finish.
- The Bulwark took shield hits without fighting back. Both guards now defend and the distant Porter stays calm. Fixed duplicate guards at `?at=walls` and the open service shutter at `?at=terminal`.
- Moved coolant bottles clear of the galley and plaza lanes after off-centre walks snagged. All 21 walks and six vaults passed. A separate 140-jump sweep found landings on adjacent ramps and a bridge jump into a grav-lift. No fall out of the level. The live stuck check found no trap in 5,635 of 29,479 edges sampled.

### Checks

- Typecheck, build and all 1,034 tests passed. Trial 1 finished in 352 s without a death. Trial 3 with forced deaths finished in 424 s after 28 deaths. The truce lasted 193 s from commons clear to the line.
- Run `npm run -s playtest -- habitation --intro --hud --fight --run scripts/playtests/habitation-review.js` for shutters, arch and tram. Substitute `habitation-truce.js` for the early bridge visit, both grav-lifts, scene skips, Briggs restart and crossing. Add `-e 'globalThis.breakTruce = true'` for the street, shield and death beyond the line.

### Left for play and tuning

- **Dining can be won from the entrance.** Stationary pulse fire with automatic aim cleared all three waves in 19.7 s with 80 health and 66 cells left. The same tactic ran dry in the commons and died on the terminal floor. Try breaking the dining sightline or drawing the player farther in before the first drop.
- Robots landed hits at all 13 stationary spots within 25 s, including the bridge and upper terrace. With unlimited cells and invulnerability the commons could be cleared near the entrance in 85 s with three robot relocations. No permanent wave stall found. The final run took only 13 s from the yellow line to the terminal.
- The locked foreground lines match. Briggs's quiet overlapping aside and the war-room crowd still need audio staging. No lines or recordings changed. Judge the quiet stretch, sound, controls and frame rate in person.

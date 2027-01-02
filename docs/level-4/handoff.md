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

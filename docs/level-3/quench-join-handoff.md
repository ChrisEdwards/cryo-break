# Handoff: joining Level 2's pipe to the quench channel

Paused 2026-12-28 at Chris's request, to free up credits. Delete this file when the job lands.

- **Where:** branch `quench-join`, worktree `.claude/worktrees/quench-join`, from `main` at `ead1f6e`. Not merged, not pushed.
- **What to build:** `docs/level-3/README.md`, *The quench channel*; steps in `TODO.md`, *Room: Quench Channel*; decisions 271-276.
- **State:** The mouth now compiles. See progress below for checks and remaining work.

## Starting point

- `layout.ts`: start floor -3, `MOUTH` (pipe axis x 4, z -71.25), `start` [4.5, -3, -68.9], `WATERLINE` 1.5, `datum(r)` (the old floor profile: hang roof, rail and lamps from it; use `r.y` for things on the floor).
- `shell.ts`: `passage` takes a height function and `cut`, the number of floor spans it leaves out. `build.ts` lays that floor itself, with a hole.
- `quench-vault.ts`: `tide(dry, wet, foot, foot)` draws a level waterline; `side()` and `fine()` go with it.
- `quench-channel.ts`: walls, roof, frames, lamps, end wall and carrier heights moved to the new profile. Submerged tiles go through `soaked(b, 'quench-tiles', ...)`.
- `entry.ts`: `pipe_seen` trigger and overcharge pickup lowered.
- `shared/main-bore.ts`: joint rings, ladder ties, instrument lines, stains and `boreMouth` moved out of Level 2's `riser-bore.ts`, so both ends use the same parts. Meant to leave Level 2 looking the same: check `last-climb-up`.
- SPARK's *"This was all underwater until you pulled the plug."* is recorded (2.96 s, words verified) and is `lines.arrival`. Nothing plays it yet.

## Work order

1. **Write `quench-mouth.ts`.** It must export:
   - `MOUTH_SPANS` = 3, and `mouthFloor`, the outline of channel ribs 0-3 (left side, then right side reversed).
   - `mouthHole(r)`, a circle round `MOUTH`; `MOUTH_FOOT`, about -8.7, the zone's floor.
   - `quenchMouth(b)`: `boreMouth(p, MOUTH.y - MOUTH_RISE)`, lining down to about -8.5 with a dark disc, one `innerRing` with a cold white lamp, a studded floor flange (r 1.42-1.74), ladder on the +z side (yaw pi, rungs about 0.95 m off the axis, `ties` at 90 degrees), a QUENCH FEED stencil, icicles and rime at the rim.
   - The drawn ladder stands about 0.4 m above its top: stop it below the grate.
2. Typecheck, `tests/foundry-refit.test.ts`; in `playtest.json` move the start of route `channel-control` and spots `qc1`-`qc2`; walk it and look.
3. **Ice.** See *The fallen lid* below.
4. **Baskets** (`quench-plant.ts`): chain hoist on each carrier, bottoms just above 1.5. Lift about -3.1 for the tipped one (slipped chain), about -1.9 - seed * 0.12 for the others.
5. **Opening:** letterboxed climb of about 3 s with `lines.arrival`, skippable; SPARK drops the grate, which is then solid. A skip, a respawn and `?titan` end at `L.start` with it shut. It needs scripted climbing input in `game.ts` (a guide holds the player at `STILL`) and a faster climb pace. `scripts/playtest.ts` must skip it too.
6. Move `lines.open` to `channel_clear`; skip it if the player is already in the control room.
7. Published map (`public/level-3-map.html`: heights, start), `rooms.md` costs, "Not built yet" notes, `script.md` notes and line count (32), skill lessons, `TODO.md` ticks.
8. Rebase, then `npm run check -- foundry-refit`.

**Separate:** Level 2's cold white light at the top of the last climb lands only with the change that puts the new Foundry in the campaign.

## The fallen lid (decision 276)

Why the water wasn't frozen: `README.md`, *The quench channel*. Chris agreed on 2026-12-28.

- Shows as: a broken shelf of ice along the walls at 1.5, tilted slabs of lid along the sides, fresh glaze below the line, old heavy frost above it.
- Nothing in either level's script contradicts it, and the Pump Hall already has a frozen-over pool.
- Build: a new `quench-lid.ts` using `iceSheet` for the shelf, `crackBox` and `iceSlab` for the slabs, and `lakeIce`. Don't use `iceRim`: it finds "inwards" from the loop's centre, which is wrong on an S-bend.
- Fade the shelf out where the floor is less than about 2.3 m below it. Keep slabs off the lane and the robots' places (`entry.ts`), and run `tests/stuck.test.ts`.

## Progress

- Step 1 — Typecheck passed. Next work — Step 2 routes and pictures, then 3–8.

- Step 2 / round 1 — Raw disc failed at boot, fixed. Types, 7 Foundry tests, six passes and last climb passed. Next work — Steps 3–8.

- Step 3 / round 2 — Types, stuck 3/3 and QC comparisons passed, QC2 median 43 to 57 vs 61. Next work — Steps 4–8.

- Step 4 / round 3 — Types and QC pictures passed. Moved first load one rib past glare after review. Next work — Step 5 opening and reshoot, then 6–8.

- Step 5 / round 4 — Types, full climb, held skip, restart and both six-pass walks passed. Grate shut at 3 s. Next work — Step 6 fix dialogue, then 7–8.

- Step 6 / round 5 — 4 story tests passed after completing fixture, arrival film shows only underwater line. Next work — Step 7 docs and costs, step 8 rebase and check.

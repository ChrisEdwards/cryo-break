---
name: room-finish
description: Turn a playable checkerboard blockout into a finished room — models, textures, light, atmosphere — and prove it against its reference picture. Use when dressing, finishing or art-passing any Cryo-Break room, or judging whether one is done.
---

# Finish a room

Several rooms or a whole level: read `level-refit` first.

The blockout has settled where you walk and fight. Keep it. Finishing decides what every surface is, why it is there, and how light finds it. The bar is the [Tower Hall](../../../docs/level-2/rooms.md#04-tower-hall): match it at arm's length and beat it from the door.

## Before you build

1. Read the room in `docs/level-2/rooms.md` (*The deck*, *The look*, the room), its layout file, build file and handoff in `docs/level-2/blockout.md`. Load `level-design` and `playtest`; load `unique-skin` for hero machines, `volumetric-mist` for fog.
   **First or last room of a level?** Read the neighbouring level's side as well (`level-design`, *Join the levels*). If the picture leaves out the way in or out, correct the picture before building from it.
2. Open the room's reference pictures and its plates side by side. Write down the five things that make the picture: the big shape, where the light comes from, the darkest and brightest areas, the hero object, the materials that repeat.
   **Then run [one working day](../level-design/realism.md) through each picture,** and list its faults at the top of the brief, before you build: a builder copies what is painted, faults included. The picture needn't be exact, the built room must be right (Chris).
3. Research how current AAA games and three.js work build the hard parts of *this* room. Check three.js APIs against current docs.
4. List what already exists before making anything: the [ring kit](../../../docs/building-blocks.md#ring-kit) first (see it at `?level=kit-lab`; copy calls from `src/dev/kit-lab.ts`), the rest of `docs/building-blocks.md`, then `ice-and-water` for anything frozen or wet.

## Lessons, by job

Read each file **when you reach that job**, not all at the start. Use one command per file: Codex cuts output at 10,000 tokens, and a cut skill looks complete.

| Before you | Read |
|---|---|
| replace walls, floors, roofs or doorways | [gaps.md](gaps.md) |
| build the hero, a repeated part or anything seen across a hall | [cost.md](cost.md) |
| choose or write a material | [surfaces.md](surfaces.md) |
| place a lamp, or fix a view that is dark, flat, veiled or glaring | [light.md](light.md) |
| hunt a fault you can see but not explain | [measure.md](measure.md) |

## Build in this order

1. **Structure.** Replace every checkered surface with real construction: frames at a regular pitch, panels between them, a base, a cap, and a reason for every step in the wall or roof. No blank span wider than about 3 m.
2. **Hero object.** The one thing people remember. Spend the most triangles and its own skin here.
3. **Working layer.** Pipes, valves, trays, cabinets, fixtures: each connects to something at both ends and could be serviced.
4. **Light.** Only from fixtures you can see. One key, one way-on lamp, shadows that shape the hero. Check the picture in greyscale: the route must still read.
5. **Ice, water, frost, wear.** Where water and cold air would really leave them.
6. **Life.** One or two things that move, and sound to match.

Then make a second pass for the smallest scale: fasteners, labels, scuffs, drips, hoses. That is the difference between good and finished.

## A long wall or corridor that is "all the same"

What cured three rooms in Level 3 in one evening (Ingot Gallery, Repair Line, Dispatch Tunnel). More detail on a repeated bay never did.

- **Empty wall means missing work.** Write down the process the room exists for, cut it into steps, and give each bay between two frames one step, with a job stopped half-way. Eight bays told the Repair Line's story in the order a part went through it; the same arm, further along at each stop, ties them together.
- **A corridor gets stretches, not decoration.** Give each its own job, frame shape, wall paint and lamp colour, 10 to 17 m long. The tunnel's four can be told apart from any one frame.
- **Build a bay in its own frame** (x along the wall, y from the deck, z out of it) as one `Part`, return its collider sizes, and let one loop place them all. All eight stations cost no extra draws and 60,000 triangles in the heaviest view (rl3: 294 draws).
- **Take a bay's angle from its wall panel's two ends,** not from the room's centre. On a bend that widens, a board set square to the radius sank half into the tile. Curved walls are flat panels: a thing placed at the radius disappears behind them.
- **`plate` grows backwards from z 0.** Turned to lie along x, it starts at the origin and runs one way: shift it by half its length, or rails hang off one end of their brackets.
- **Shoot every bay on one sheet, square on, from 4.5 m.** Overlaps with what was already there (a skip inside the saw bench) show at once.
- **Letters: pale on a dark board.** Dark on cream vanished under the board's own lamp at 12 m.

## Building with the ring kit

1. **Wrap the blockout, don't delete it.** `collidersOnly(b, () => { …the blockout's calls… })` keeps every collider and drops the checkers. Lay the kit over the same outlines.
2. **Assemble in a `Part`, then `place` it.** Everything in a zone merges into a few draws, so detail costs triangles, not calls. A machine of your own is a `Part` of `box`, `turn`, `tube` and `plate` from `shape.ts` in named paints, with `boltRing`, `nameplate` and `mountFoot` for scale.
3. **Pick the room's lean before its parts.** The default wall is sage. Mix `WHITE_WALL`, `STEEL_WALL`, `TEAL_WALL` or `quilt` by what the wall is for, so neighbouring rooms differ.
4. **Pipes run somewhere.** Draw the line, then hang supports, valves, gauges and labels on `line.station(metres)` (past the end it goes on into thin air, so check against `line.length`). End each run in another, or on an elbow into the wall through `wallGland` (`kit/pipes.ts`), square to the wall and mid-bay, not at a corner or a doorway. Runs laid wall by wall stop at every corner: add an elbow piece there from `mitre` (`pumpMains`). A pipe that meets its wall at a slant looks sawn off. `pipe` notes its own runs, `noteRun` any other; add your room to `LOOKED_AT` in `tests/pipe-ends.test.ts` to find the loose ends.
5. **Give water a source.** `glaze` starts under a ledge, joint or pipe and `puddle` lies below the drip. `rime` on edges and rails is what reads as frozen from ten metres.
6. **Fake the bounce.** `wash` beside a fixture costs nothing. If the picture's far wall glows and yours is brown shade, light it with a [bounce volume](../../../docs/building-blocks.md#bounced-light), and match brightness region by region (10 × 6 cells), not by the frame's median. Spend real lamps on what must cast a shadow.
7. **Name what casts, and claim what you draw.** A lamp draws every caster six times: name the few paints that cast with `inCells` (`kit/cells.ts`), and give the lamps one plain sheet behind the walls. It cut two rooms' shadow triangles by two thirds with no visible change. Wrap the room in `b.claim(ZONE, …)`, or a panel filed under the neighbour's zone vanishes. Kit shapes thin out with distance and cull themselves: don't cut them up, and recolour them only inside `eachTier` ([how](../../../docs/building-blocks.md#detail-that-goes-with-distance)).
8. **Missing part?** Add it to the kit with a look in the lab if a second room would use it. Keep existing calls working: other rooms use them.

## In every room

- **Never build a thin line that will be seen from far off.** The Foundry hall's 34 mm wall joints, built as gaps between blocks, broke into black dashes past 15 m. Drawn in the shader (`wear: 'blocks'`, never thinner than a pixel, fading instead) they hold together at 60 m, for fewer triangles. For 60 cm tiles still span exactly 1.2 UV units per tile. Removing the physical channels and high studs took RL1 from 310k to 260k triangles.
- **Clean paint reads as plastic, whatever its colour.** The Foundry's doors and frames looked like toys until they wore `wear: 'chipped'`: rust primer round bare steel, along edges and in patches. Pair it with low relief (0.2 to 0.6) and little metal (0.1 to 0.2), and pick a tint darker than the picture seems.
- **Blockout ambient (1.3) flattens finished art.** Use 0.45–0.9, and lower it before adding lamps.
- **Look at the slit beside every doorway** from both sides with the door open: two kits' walls meet there, and neither closes it.
- **Cutting a floor to the room's plan leaves a hole under the door.** Two of Level 1's had 0.9 m of nothing between the rooms' floors, and players fell out of the map. `doorFrame` lays a sill; an opening without one needs its own. `tests/doorways.test.ts` checks both, and that no prop stands in the way.
- **Look through every door from both sides, open.** Cryo-Bay 2's end wall was one padded sheet from corner to corner, so the game's first door opened on a wall. It had no collider: every walk, `leaks.js` and `culling.js` passed. `tests/zfight.test.ts` now fails when anything is drawn across a doorway.
- **Two sheets less than 5 mm apart are a z-fight waiting for a neighbour.** The pass that parts them depends on everything else in that plane, so the test fails in someone else's room. Leave 2 cm. Everything one `Part` places in one paint moves together: a post poking past the deck's edge, its foot level with another's, shifted every floor joint in the Foundry's channel onto the deck (9 m² of flicker). Bury each foot and strip to a depth of its own (1 cm apart), and give a floor made with `b.geo` `{ floor: true }` so it never yields. If the gate fails on pieces you never touched, don't move those: `place` your new pieces as a `Part` of their own. In the Foundry's hall that took the total from 1,137 cm² back to the 992 it was; nudging the stairs' gratings made it 8,159.
- **Paving is one ribbon, seam to seam.** The Heart's walk was two panels wide, its ramps three and its dock a grid at another angle, each cut off where the next began: Chris saw joints that didn't meet and soil in the gaps. Give every piece the same number of columns and an exact cross-section to end on (`PATHS` in `heart-layout.ts`: `from`, `to`), and swing and widen the last 4.5 m to match it. Don't measure width on the seam itself: it lies on the floor's edge, reads as nothing and pinches its neighbours. Look straight down from 7 m at every junction; eye level hides it.
- **Measure how far the tile stands out of the wall's outline** before hanging anything: 8.5 cm in the Foundry's control room, 33 cm on the hall's curve. The first pour board was sunk in the wall, with only its cards showing.
- **Plates and fittings on a panelled wall miss its frames.** `walls` fits its pitch to each edge (5.58 m at 2.5 m gives one frame at mid-wall), so work out where the frames land before spacing anything by hand. A riser's plate was half under one.
- **A floor can be solid and not drawn.** Test it: sample each walk, cast a ray to the collider, and want a drawn, upward-facing triangle at that height (`tests/heart.test.ts`, `tests/atrium.test.ts`). It found ramps drawn inside out and gaps no screenshot had framed. The reverse, **drawn and not solid, hides wherever players only fall:** the Foundry's girder over the doors was 1.3 m deep, ran right round the hall, and had no collider, because every walk is on a floor. Wherever you can jump from a height, compare the topmost drawn upward triangle with a ray to the collider, over the whole room. In a dark room run `leaks.js` too: a band 1.2 m high stood open over the atrium's entrance and only looked black.
- **Run `npm run load-time` before you land.** "planes searched for" in its output means the bake was refused or was never made (`npm run check -- <level>` says which, and names the pieces): Level 1 went from 1.5 s to 6 s that way and nothing on screen showed it.
- **Get the shape right before the wear: look up photographs of the real machine first.** Chris turned down a crane I had scored 8. Its girders were solid boxes, its wheels sat inside the frame, its cab had a child's chair and a button in mid air. Rust can't save that. Real ones: laced channels with gussets, flanged wheels on pinned bogies with clear air round them, a cab that is mostly glass with the seat, sticks and panels at human size.
- **Ask what holds it up.** A bracket for the crane's track floated where the stairs leave no wall (ST5). Look at each support from both ends.
- **`turn` profiles run bottom to top on the outside** or the shape is inside out; **`barX` starts at 0,** not at its middle.

## Rules

- **Working floor stays clear:** what people operate backs onto a wall, rail or post ([realism.md](../level-design/realism.md)).
- **Collision is the blockout's.** Dressing never narrows a route (one railing 45 cm further in cost 6 of 20 late crossings onto the crane's track, and no walk noticed), adds a snag or blocks a shot the blockout allowed. New cover needs its own route check.
- **Adjacent surfaces never share a texture tile.** Use the variants, production lots and per-panel tint.
- **Budgets:** the table in [What a room may spend](../../../docs/building-blocks.md#what-a-room-may-spend). Textures made in code go through [Painters](../../../docs/building-blocks.md#painters), or they slow the load. See where a view's triangles go with `scripts/playtests/cost.js` before cutting anything.
- **No checkerboard left** in any view, including looking back, up, down and through doors.

## Compare until it's done

```sh
npm run -s playtest -- hydroponics compare=ph1,ph2 --out playtest-out/<name>
```

Each image has the reference picture on the left and your frame on the right. Several codes also give one sheet of them all, and each code prints brightness (10th/50th/90th percentile) and red over blue for picture and game: open the sheet, and one pair only when you need its detail. List every gap in shape, light, colour, material and density, worst first. Fix, reshoot, repeat. Do at least four rounds. Then look from the spots nobody framed: each entrance, each corner, straight up, and 1 m from the walls.

Before you score, open the lesson file for each part that is under 8.

Score each out of 10 against the picture: **shape, light, materials, density, hero, close-up**. Done means nothing under 8, and you would show the frame as the game's screenshot. Report the scores honestly with the remaining gaps.

## Several agents at once

Two or three at most (`AGENTS.md`). Finish shared parts before starting the rooms that use them.

- Work in your own worktree and branch, made by `npm run worktree -- <name>`. Give each playtest its own `--out`. Only run what answers the question; three playtests at a time is the machine's limit.
- Stay in your room's files. Shared code (materials, kit, foliage, level builder) may gain things, but don't change how another room looks.
- **Commit to your branch every time something works.** A usage limit can stop you mid-task.
- **Land small and often:** commit, `git rebase main`, typecheck and tests, then `git -C <main checkout> merge --ff-only <branch>` and push. If main moved, rebase again. Tick the `TODO.md` items you finished (rule in `AGENTS.md`).

## Finish

- `npm run check -- <level>` passes on your last commit (typecheck, tests, build, every walk, the level's full runs). The room's own script in `scripts/playtests/` still plays.
- `rooms.md` says what was built and what it costs per view; delete the stale blockout notes.
- **Teach the next agent.** Put what you proved in the lesson file it belongs to, replacing older advice; `SKILL.md` takes only what every room needs. Cut what didn't help.

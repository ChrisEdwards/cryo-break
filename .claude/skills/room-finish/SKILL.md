---
name: room-finish
description: Turn a playable checkerboard blockout into a finished room — models, textures, light, atmosphere — and prove it against its reference picture. Use when dressing, finishing or art-passing any Cryo-Break room, or judging whether one is done.
---

# Finish a room

The blockout has settled where you walk and fight. Keep it. Finishing decides what every surface is, why it is there, and how light finds it. The bar is the [Tower Hall](../../../docs/level-2/rooms.md#04-tower-hall): match it at arm's length and beat it from the door.

## Before you build

1. Read the room in `docs/level-2/rooms.md` (*The deck*, *The look*, the room), its layout file, build file and handoff in `docs/level-2/blockout.md`. Load `level-design` and `playtest`; load `unique-skin` for hero machines, `volumetric-mist` for fog.
2. Open the room's reference pictures and its plates side by side. Write down the five things that make the picture: the big shape, where the light comes from, the darkest and brightest areas, the hero object, the materials that repeat.
3. Research how current AAA games and three.js work build the hard parts of *this* room. Check three.js APIs against current docs.
4. List what already exists before making anything: `docs/building-blocks.md`, the Tower Hall's modules (`src/levels/hydroponics/tower-*.ts`, `grow-tower.ts`), `src/render/materials/`, `src/render/skin/`.

## Build in this order

1. **Structure.** Replace every checkered surface with real construction: frames at a regular pitch, panels between them, a base, a cap, and a reason for every step in the wall or roof. No blank span wider than about 3 m.
2. **Hero object.** The one thing people remember. Spend the most triangles and its own skin here.
3. **Working layer.** Pipes, valves, trays, cabinets, fixtures: each connects to something at both ends and could be serviced.
4. **Light.** Only from fixtures you can see. One key, one way-on lamp, shadows that shape the hero. Check the picture in greyscale: the route must still read.
5. **Ice, water, frost, wear.** Where water and cold air would really leave them.
6. **Life.** One or two things that move, and sound to match.

Then make a second pass for the smallest scale: fasteners, labels, scuffs, drips, hoses. That is the difference between good and finished.

## Rules

- **Collision is the blockout's.** Dressing never narrows a route, adds a snag or blocks a shot the blockout allowed. New cover needs its own route check.
- **Adjacent surfaces never share a texture tile.** Use the variants, production lots and per-panel tint.
- **Budgets per view:** under 300 draw calls and 1.5 M triangles with the room's own fight at its peak. Merge static geometry by material and visibility cell; instance repeats.
- **No checkerboard left** in any view, including looking back, up, down and through doors.

## Compare until it's done

```sh
npm run playtest -- hydroponics --run scripts/playtests/reference.js --size 1600x900 --out playtest-out/<name>
```

Look at your frame beside its reference picture at full size. List every gap in shape, light, colour, material and density, worst first. Fix, reshoot, repeat. Do at least four rounds. Then look from the spots nobody framed: each entrance, each corner, straight up, and 1 m from the walls.

Score each out of 10 against the picture: **shape, light, materials, density, hero, close-up**. Done means nothing under 8, and you would show the frame as the game's screenshot. Report the scores honestly with the remaining gaps.

## Several agents at once

- Work in your own worktree and branch, with a cloned `node_modules` (`cp -Rc`). Give each playtest its own `--out`. Only run what answers the question; three playtests at a time is the machine's limit.
- Stay in your room's files. Shared code (materials, kit, foliage, level builder) may gain things, but don't change how another room looks.
- **Land small and often:** commit, `git rebase main`, typecheck and tests, then `git -C <main checkout> merge --ff-only <branch>` and push. If main moved, rebase again. Never touch or commit `TODO.md`: Chris edits it.

## Finish

- Typecheck, tests and build pass. `walk` passes on the room's routes, and the room's script in `scripts/playtests/` still plays.
- `rooms.md` says what was built and what it costs per view; delete the stale blockout notes.
- **Teach the next agent.** Put what you proved in the skill it belongs to, replacing older advice. Cut what didn't help.

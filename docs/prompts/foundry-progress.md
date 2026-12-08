# Foundry Level 2: build progress (working notes)

Companion to `foundry-level-2.md`. Read that first; this file records what is done and the decided plan.

## Done (committed)
- `src/levels/shared/liftcar.ts`: the Spire Lift car (`LiftCar(g, x, y, z, yaw, {gateUp})`, `place(y)`, `drawScreen(readout)`, `local()`, `gatePos()`). `wake-cycle/spirelift.ts` drives it; Level 1 unchanged, tests green.
- `LevelBuilder.build()` merges per material per 32 m cell (`b.cell`), materials under 24k verts stay one mesh. `b.materialNames()`.
- `shell(poly, y0, { concave: true })`: winding-based inward walls, trimesh floor, ceiling clipped to the outline. `insidePoly`, `distPoly` exported from `game/level.ts`.
- Lazy materials: `ensureMaterials(mats, names)` (called in `Game.init` before `b.build`). `'name~f'` = frosted copy on `FROST.hall` (thaw at ignition), `'name~c'` = on `FROST.cold`. `FROST` exported from `render/materials`. Levels must set both values at start.
- `render/materials/recipes-foundry.ts`: brick/brick2/brick3, castIron/2/3, heatSteel/2/3, graphite/2, slag (hot, emissive)/slag2, concreteScorch/2/concreteLane, checker/2, copper/2, belt, chain, paintYellow/2, robotWhite. Preview trick: temporary vitest file writing PNGs (see git history of this note).
- `furniture.ts` exports `Prop`. Atlas: new signs (hotWork, ladleRoute, deck6, thermalOff, repairLine, castFloor, furnaceHall, toolCrib, quench, freight, highVolt, swl, molten, lowerDecks, qaBay, ppe) and screens (hullDT, shift, mimic, qa, thermal, crib, craneCab).

## Layout plan (x east, z south, north = -z; main floor y = 0)
- **A Hoist House** y=8: lift car at (0,8,0), yaw -PI/2 (gate faces west). Room x[-16,4] z[-8,8], ~12 m tall. West wall x=-16 has the big angled window into C (y 9.2-12.5, z -6..2). Sheave + hoist motor overhead, ropes to car hitch. South-wall door at x~-6 onto a gantry in B's tall east end; curved gantry stair descends to B (y 1.5).
- **B Ingot Gallery**: arc, spine radius 72.6 about centre (-43, -50.6), angles +32 deg (east, x~-4.5 z~11) to -30 deg (west, x~-79 z~12); width 12 (inner r 66.6, outer 78.6), two bays. East half floor y=1.5, step down to 0 mid-way. Concave shell. Crane booth with cyan card at the west end; vestibule + door north into C's south wall near x=-70. Rivet Crawlers + Wasps. Secret S1 behind collapsible ingot stack.
- **C Casting Floor**: x[-83,-17] z[-56,4] (east edge x=-17 so walls sit back to back with A). Sawtooth roof 22 m, pits 3 m deep, catwalk +6, crane cab +16 (S2 via Grav-Lift). Induction crucible glows. North-east door (x~-30, z=-56) = Titan's exit to a dead-end stub. Torches, Bulwarks, Crawlers.
- **D Repair Line**: x[-100,-86] z[-104,-14], 26 m pointed-arch trusses. Cyan door in a 2 m passage at x~-84.5, z~-24 (C west wall). Amber door at D's north end (x~-93, z~-104) then short passage NE into G (~z -111). Hanging chassis (suspended enemies), Slag Hauler intro, QA test bay with Nova Mortar at the north end, amber card, S3 in a chassis.
- **E Tool Crib**: L-shape x[-100,-84] z[-10,4], off C's west wall at z~-4. Empty fab cradle (STORY TODO).
- **G Arc Furnace Hall**: ellipse centre (-64,-132), a=32 (x), b=28 (z), dome crown 34. Ring catwalks +7, +14. Furnace at centre; slag pit; ladle rails; transformer vault; 4 coolant mains (rupturable). Charging bay door on SE wall (~(-44,-110)) with a short dark bay behind (Titan enters). Breakers: floor, +7, +14 (Grav-Lift route).
- **F Furnace Control**: wedge outside G's NE wall at y=14, ~x[-50,-36] z[-160,-148], angled glass wall into G, ignition console trigger, S4 in a ceiling duct.
- **H Quench Channel**: from G wall near (-44,-154) NE then east ~60 m to x~20, z~-156..-166; 4-6 m tall, water/ice channel in the middle.
- **I Heavy Freight Lift**: x[18,32] z[-162,-150], 12x10 platform, plate `LOWER DECKS`, `exit` trigger.

## Remaining (in order)
1. `src/levels/foundry/props.ts` kit (ladle, mould flasks, ingot stacks/racks, bridge crane, weld arm (dynamic), conveyor + chassis, transformer bank, gas cages, valve wheels, pumps, hose reels, tool cages, catwalk/railing, stairs with ramp colliders, coolant mains). Maybe a plain 'sand' recipe.
2. Zones A-I geometry in split files, lighting per zone (pre/post ignition).
3. `script.ts`: arrival in the car (gate rises, brake sets, caption `AEGIS-9 · DECK 6 · FOUNDRY`), Titan cameo, breakers + ignition, strike (generic Director event in `src/game/`), exit lift.
4. Enemies (`EnemyType` registry in Game.spawnEnemy; generic part hit-zones; `suspended` flag for hanging chassis): Rivet Crawler, Torch, Slag Hauler, Foundry Titan (boss; HUD boss bar must be generic, not `prime`).
5. Nova Mortar: WeaponId `nova`, slot 5 (index.html slot SVG), `novaAmmo` max 12 (Loadout + coldLoadout), `shells` pickup, arcing bounce-once projectile, rocket jump, viewmodel with shell counter.
6. Player wind/push vector for decompression; camera roll for the lurch.
7. Audio: SFX names + synth recipes, briefs in `scripts/sfx-brief.json`, MANIFEST; cues foundry_cold, foundry_combat, furnace, titan, breach in `CueId`/CUES + `scripts/music-score.json`. `.env` exists for recording.
8. Tests (keycard softlock, zones reachable, arena floor, breakers reachable, strike timing, Titan phases), browser verification + screenshots to `docs/img/foundry/`, report with all LINE TODO / STORY TODO.
- Rules: no `say()` calls (leave `// LINE TODO (who): ...`), keep `status: 'blockout'`, `game.after()` not setTimeout, commit with attribution line.

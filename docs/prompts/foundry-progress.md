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

## Built since (all committed)
- All zones A–I in `src/levels/foundry/*.ts`, props kit, per-zone lighting. Zone visibility: each `Zone.sees` lists the zones drawn from it (`'D@dDG'` = only while door dDG is open); static meshes are merged per zone (64 m cells under zone visibility), doors draw with either of their two zones, robots drop shadows past 24 m and small parts past 38 m.
- `script.ts`: arrival, Titan cameo through A's window, clamp breakers (shoot or wrench), ignition (electrodes drop, arc, thaw blue to orange over ~6 s), door bangs then the Titan through the charging bay, coolant rupture valves, the strike, quench steam and alarms, freight exit.
- `game/titan.ts` + `render/titan.ts`: the Foundry Titan (`TitanMotor` = gait, two-bone IK, servo springs; reused by the cameo). `titanHp`, `titanArmour` (armour floor at 50% until the strike) are pure and tested.
- `game/strike.ts`: the reusable strike (`Strike(g, {origin, breach, breachY, surface, force, duration, fragments, ...})`, `strikeDue`, `STRIKE_TIMING`). Player `wind` and `worldRoll`; `audio.setVacuum(k)`.
- Nova Mortar (`game/nova.ts`), Rivet Crawler, Torch, Slag Hauler.
- Audio: 26 new SFX recorded (`public/sfx`), 5 music cues recorded (`public/music`), synth fallbacks in `sfx.ts` / `score.ts`.
- Tests: `tests/foundry.test.ts`. Screenshots: `docs/img/foundry/`.
- Debug: `__cryo.render()` also reports `shadowCalls`; `__cryo.renderer`.

## Draw calls (steady state, every pass of the frame: scene, shadows, post ≈ 30)
A 536 · B 240 · C 455 · D 570 (12 robots awake) · G 293 · H 171 · I 116. Level 1 measures 600–800 the same way. Triangles stay under 0.7 M everywhere.

## Open
- A, C and D are over 300 calls: A looks through its window across all of C. Next steps would be merging rarely used materials per zone, instancing repeated props, and fewer parts per robot.
- The Titan model is a blockout made of boxes; the fight needs playtesting for balance.
- Rules: no `say()` calls (leave `// LINE TODO (who): ...`), keep `status: 'blockout'`, `game.after()` not setTimeout, commit with attribution line.

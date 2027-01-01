# Building blocks

Finished, reusable systems for any level: what each does, how to place it, and the rules it was built to. Jump to the one you need. Numbers live in `src/tuning.ts`.

| Need | Section | Try it |
|---|---|---|
| Ladders, mantling, hand levers | [Climbing](#climbing) | `?level=climb-course` |
| The station heat readout on the HUD | [Heat meter](#heat-meter) | `?level=climb-course&heat-readout` |
| Robots HALCYON sends when you run hot | [Heat squads](#heat-squads) | `?level=heat-range` |
| Plants, living or frozen | [Foliage](#foliage) | `?level=garden-lab` (living), `?level=foliage-lab` (frozen) |
| Soft light on walls the lamps don't reach | [Bounced light](#bounced-light) | the Heart |
| Water, ice, drips, fogged glass | [Water and ice](#water-and-ice) | `?level=foliage-lab` |
| Low-lying fog, coolant mist, smoke you can walk through | [Ground mist](#ground-mist) | `?level=wake-cycle`, the atrium purge |
| Frost growing over a window | [Water and ice](#water-and-ice) | `?level=hydroponics`, the opening |
| The Spire Lift car | [Lift car](#lift-car) | `?level=hydroponics` |
| Scenes timed to the words | [Scene timing](#scene-timing) | `?level=hydroponics`, the opening |
| Walls, floors, pipes, machinery and lights for the frozen ring | [Ring kit](#ring-kit) | `?level=kit-lab` |
| Textures painted in code, without slowing the load | [Painters](#painters) | any level |
| A big level that loads fast | [Loading a level](#loading-a-level) | `npm run load-time` |

All of these open outside the campaign save.

## Climbing

`src/game/climb.ts`, tuning `climb`, tests.

**Using it**
- Hand controls focus three ways (`src/game/hand-gear.ts`, numbers in `T.interact`): the aim cone at the grip (`workRange`/`workAimDot` or the authored `interaction`); within `nearRange`, simply facing the control in plan, however far down you look; and, if the control has a `volume`, aiming at the machine it is wired to (give a console's lever a box enclosing the console and its pedestal, as Level 1's crane drive master does). A focused control holds on looser limits, so the prompt never flickers. Focus plays `interact_focus`, rim-lights the handle and brings up the action prompt (`src/ui/action-prompt.ts`: key cap, hold ring, brackets on the grip); scripted prompts use `g.hud.prompt(text, key)`.
- Holding E with movement keys released walks the Engineer into `T.suit.contactRange` through the character controller. Only then does the control turn. Keep the approach level and clear, including a capsule radius of floor beyond the stopping point.
- `b.handGear({ …, ratchet: true })` keeps its place when released. `turned(signal)` reads it, to move a door or its bolts with the work. `g.handGear.lock(signal, on)` is an interlock: the control refuses the hand with a buzz. `g.handGear.withhold(signal, on)` offers nothing at all, no prompt, glow or buzz: for a control that starts a guided moment while a fight is still on (Level 1's crane). `g.handGear.carry(signal, object)` hangs a wheel on the door it frees, so it leaves with the door and its collider goes too (the water tank's top hatch; art from `valveWheel`). Don't slow a control down to wait for a line: letterbox the line.
- `b.ladder(base, top, yaw)`: both endpoints in the rung plane, at the deck heights. Leave room for the capsule on the ladder's +Z side, rotated by `yaw`, and support the top exit behind the rung plane.
- Place a catch deck under each required run.
- A hand control's `signal` can be a door's `openOn`, or be handled in the level script for moving scenery. The script's `onEmit` can return `false` to refuse a pull (the handle runs back with a locked buzz).
- `art` gives it the level's own look: what turns, a pointer that swings with the work, a status lens. The red wheel on a gate valve that Hydroponics uses twice is `handValve(b, …)` (`src/levels/kit/hand-valve.ts`): it draws only, so keep a pedestal collider.
- A control that can be worked more than once (Level 1's crane drive master): call `g.handGear.rearm(signal)` when it's ready again. The handle runs back and the prompt returns.
- A button: `kind: 'button'`, with `tilt` for a sloped desk. One tap of E walks you the last steps, and an open palm slaps it (`T.button`). It sits on a desk you build, which needs its own collider. A lift's green one is `b.handGear(startButton(signal, pedestal, seat))` (`src/levels/shared/start-button.ts`), then `g.handGear.carry(signal, car)` so it rides along; `spentButton` draws one already pressed. Use a button for "go", and a lever or wheel only where you'd expect to fight the machine.
- Check that a control can be reached from beside its desk, not only from in front: the hand works within `T.suit.contactRange` (0.80 m) of the eye, height included, and a button within `T.button.reach` (1.18 m), because a desk's corner held the player 0.9 to 1.14 m off and the tap did nothing.
- Lettering on a canvas: ask for `"DIN Condensed"`. Off a Mac, `src/render/sign-font.ts` loads our own cut of the same proportions. `fitText` shrinks a line that would run off its plate.
- A shut door gives its reason only to a player walking into it (`src/game/door-intent.ts`).

**How it behaves**
- **Ladders and rung runs are volumes.** Walk into one to grab it, with no key to press. You climb at combat pace (≈ 5–6 m/s): look plus forward, and a clear way to climb down.
- **Getting off:** jump kicks you off backwards, with a short lockout so you can't grab it again by accident. At the top you carry straight onto the floor above without stopping.
- **Mantles** keep the original ~0.2 s timing and sweep the player capsule from takeoff through the landing: clearance along the whole path, a safe landing at the top and bottom, and one fixed order of precedence between jump, dash, restraint and teleport.
- **Feel:** the view bobs hand over hand, gloved hands reach on the viewmodel, and the weapon lowers. The Engineer uses both hands. Rungs clang, or crunch where they're iced, and you hear breathing.
- **Hands on things** (`src/render/climb-hands.ts`, `grip.ts`, tuning `suit`): each grip is worked out from the bar, so a new control needs no pose: give it a clear round bar at least 14 cm long and 4.5 to 7 cm thick (`LEVER`, `T.climb.rungGrip`, `T.valve.tubeRadius`), with nothing within a finger's thickness behind it. `workingGrip()` says where the bar is and which meshes hide the fingers behind it. See every use with `scripts/playtests/hands.js`; `tests/pressure-suit.test.ts` holds the joints to human limits and the fingers to the bar.
- **Robots:** crawlers already hang, drop and leap. Stage them above and below a climb, or budget real climbing for them. Walkers get real ramps or stay on their own tier.
- **Hand-worked gear** (cranks, valve wheels, levers) has one contract: how you interact with it, its progress, its collider and its signal to doors.
- **Tests to keep passing:** grabbing, climbing, topping out, climbing down, kick-off and re-grab, mantling off centre, mantling while dashing, never snagging.

**The climb course** has a hatch, clean and iced rung runs, catch decks, a mantle ledge and a hold-**E** service bypass. The bypass opens its gate and releases two crawlers already hanging on different tiers. The lower deck gives you room to kick off and get the Pulse Repeater back up.

## Heat meter

The station heat readout on the HUD. It arrives on SPARK's *"Check your HUD."* (`CHECK_YOUR_HUD` says when that falls in the recording.)

**Using it**
- The level's `heatReadout` entry policy: `'briefing'` if a scene switches it on. Put `heatReadoutBeat(g).line` into that scene's dialogue, and call the same beat's `settle()` from the scene's `onEnd`.
- It stays off in Level 1 and is on from Level 2's opening onward, as a flag saved with the run.

**How it behaves**
- **It reads** `game.stationHeat` (its band, `trendK()`, `blame()`), in the same station terms as the HULL ΔT screens. The bar uses raw heat. The number and trend use the lagged hull sensor.
- **It shows heat only** (decision 145): no HALCYON mark, label or squad countdown. Her squads are announced by her voice and their doors. The status turning HIGH is the same point.
- **Readable at a glance in a fight:** a colour for each band, a pulse when it crosses a band, a soft tick on spikes, and a flourish when a Cryo-Break sheds heat.
- **It arrives once, where nobody can miss it:** big and glowing in the middle of the view, then it flies to its place (`meterArrival`, `T.meterArrival`).
- **It shows during guided moments,** inside the letterbox, because a guided moment hides the normal HUD.
- `stationHeat.reinforcementBandReached` covers skipped bands and cooling hysteresis.

The preview uses speech synthesis and doesn't change the campaign save.

## Heat squads

HALCYON sends more (STORY.md Part 6). `src/game/reinforce.ts` decides, `heat-director.ts` makes it physical; entries are in `squad-entries.ts` and `squad-port.ts`.

**Using it**
- `b.reinforce({ budget, squads })` gives the level its squads.
- **Doors need nothing placed.** Every level door is a way in. A squad appears behind a shut, unlocked door (on the far side from you, where there's room), and the door simply opens. Limit them with `b.reinforce({ doors: false | [ids] })`.
- **Ceiling vents:** `b.squadPort({ kind: 'vent', pos })` on a grille the room already has. Scrabbling and dust, then crawlers drop out one at a time.
- **Without level doors**, set `doors: false` and give every vent a room in `zones`. Build the grille with the room and bind its hinge to the port state in `start()` ([Foundry example](../src/levels/foundry-refit/extract.ts)). Use `squadsHeld()` to block new arrivals without pausing a fight, `director.standDown()` to refund a warning and `director.recallZones()` to empty a sector sealed for good, even during release.
- **Big housings:** `b.squadPort({ id, kind: 'gate' | 'bay' | 'hatch', pos, yaw, zones, label, paint })`. Keep the lane in front clear. They are a showpiece for a few rooms, not a fixture in every room (Chris, 2026-12-13).
- **Pipes** are not a squad entry yet. The port and the Eel exist and are fired by level scripts (`src/levels/hydroponics/pipe-port.ts`, [Level 2 robots](level-2/robots.md)).
- **Console:** `__cryo.heat(0.7)` and `__cryo.squads()`. `game.director.lastDispatch.blame` is a snapshot of what caused the last squad.
- HALCYON's line rotation is in `SquadLines`. Its rules and lines are in the [Level 2 script](level-2/script.md#lines-that-can-come-at-any-time).

**The rules**
- **What earns a squad:** the HIGH band (`reinforcementBandReached`). The cooldown (`T.reinforce.cooldown`, 24 s) runs from dispatch, and staying hot earns another squad after it. One squad is warned at a time, at most 2 are out, and the live-robot cap is 12, within DESIGN.md §9.4.
- **Order of events:** a valid entry and budget are reserved *before* HALCYON promises a squad. Once committed, it comes even if you cool down during the warning. Eligibility is checked again at dispatch, after fast zone changes, checkpoint restarts and quiet beats.
- **Stranded squads:** one that no port can reach waits hushed, then stands down after 25 s and is refunded.
- **Checkpoint restarts** recall squad robots near the checkpoint, restart a pending warning and hold new squads for 14 s.
- **No pop-in:** squads arrive physically through visible, telegraphed entries. A sound and a light on the entry come first. Units share attack tokens and wave bookkeeping. `arrive` flashes units into place and the straggler watchdog can visibly warp them, so neither may be used here.
- **Quiet beats** hold dispatch, hold wave stages (`Game.advanceWaves`) and clear robot shots as they start (`Game.quietBeat`). All three paths are tested.
- **The report:** squad kills score nothing, and a level with a response pays up to 8 points for drawing fewer squads (`gradeScore`), so playing cold isn't punished.

## Foliage

Living gardens: `src/render/foliage-living/`, planted with `src/levels/shared/garden-planter.ts`. Frozen crops: `src/render/foliage.ts`. The `living-plants` skill covers adding kinds, leaf textures and tuning.

**Planting a living garden**
- The level needs `owe(loadLeafSheet())` in its `preload`. Make one `GardenPlanter(seed)` per room, plant into it, then `garden.build(b, anchor)`: everything in it is one draw call and one visibility zone. `{ wind, bounce }` as a third argument sets the draught and lights the leaves from a [bounce volume](#bounced-light).
- `garden.bed(outline, top, mix, { back, scale, spacing, clear, inset })` fills an outline with a named mix: `kitchen`, `step`, `wall`, `shade`, `lip`, `understorey`, `carpet`, `border` (flowers beside a path), `gallery` (a trough high overhead). `back(x, z)` says how far back a point is, 0 at the front to 1, so tall crops stand behind low ones; by default the middle is the back.
- `garden.drape(line, [shortest, longest], { crops, every, bare, block, strands })` spills vines over an edge. The line runs with the drop on its left, seen from above. `garden.rail(a, b, drop)` hangs them on both sides.
- `garden.tree('fig' | 'citrus' | 'banana', pos, height)` and `garden.add(kind, pos, { scale, yaw })` for single plants.
- Beyond about 15 m plants turn into baked cards of two triangles, all but the trees. The cards of 36 kinds take 15.7 MB, and there is nothing to set up.
- Plants have no collision. Build kerbs and trunks solid in the room.
- Each plant sways in the draught, parts around whoever wades through, and loses the leaves a shot passes through for good (the 96 most recently shot plants).

**A garden frozen while still green:** `b.foliage({ pos, garden: planter.plants, frozen: 0.42, cap })`. Rimed and still; shots break it into ice; `climb()` raises the frost. If it grows only what the level's first garden does, it borrows that garden's cards. Example: the Tower Hall.

**Frozen crops and the older kit**
- `b.foliage({ species, pos, size, layout, seed, wind, frozen })`. The origin is the centre of the root plane, with `size` in metres and `layout` in columns and rows. Moss uses a vertical root plane facing local +Z.
- `b.foliage({ pos, plantings, frozen })` batches individually placed specimens in one visibility zone. Each planting has `species`, `pos`, `yaw`, `seed` and `height`. For `hanging-bean`, `hanging-pea`, `hanging-cucumber` and `hanging-sweet-potato`, `height` is the drop length. The vine spills over the lip along local +X before hanging.
- Set `height` to size a specimen, `seed` to repeat a planting.
- Author trays, channels and trellises as level geometry.

**What it does**
- **Species:** leafy greens on grow channels, tomato and bean vines on strings, dwarf citrus and fig trees, wheat or rice beds, herbs, ferns, moss on wet walls, seed trays.
- **Look:** instanced per bed, with leaf cards on real stems. Alpha-tested, with a dithered fade between detail levels. Light glows through leaves where the grow lights hit them, and leaves have a wet sheen.
- **It moves:** airflow from the fans sways it, in a vertex shader; leaves part when you or a robot push through; shots shred leaves locally from a pool of debris (nothing burns in the garden).
- **Frozen variant:** foliage holds its living shape and cool green pigment beneath a glossy glaze and vein frost. Branches snap when shot.
- Few shadow casters, and first-use assets prewarmed.
- **Hero tier** (`src/render/foliage-hero.ts`): set `hero: true` on a frozen `plantings` cluster. Within 7 m of the eye, plants swap to whole cupped and ruffled leaves, six-sided stems, tendrils, pods and blossoms. They stream by tray-sized chunk into one shared pool, so any number of plants costs two draw calls and a fixed triangle cap. Each chunk dissolves in over a third of a second while its base cards dissolve out on the same pixels, so there is no pop, and nothing stays half-faded when you stand still. A full pool keeps the nearest plants.

In the foliage lab, walk through the wheat or rice, shoot through the living crops, then cross the east passage to the flash-frozen collection.

## Bounced light

`bounceVolume({ min, max, cell, color, strength, sample })` (`src/render/materials/bounce-volume.ts`) makes walls as bright as light that has been round the room would, where ten pooled lamps can't reach. `sample(x, y, z)` returns how much light there is and which way it comes from; `field.apply(material, share)` adds it to any lit material. It is one small 3D texture (under 0.1 MB in the Heart) and one read a pixel, with no lamps and no draws. A second field on the same material needs its own name (`as: 'raking'`). `strength` is a shared value, so a script can dim it. A `floorPlan` floor takes it through `finish`.

`softGlowMaterial` and `glowSheet` (`src/render/materials/soft-glow.ts`) make a luminous ceiling: a sheet with a brightness at every point, darker at the hem, woven at 1 m. `frostedView` (`frosted-view.ts`) is a frosted pane with the shadow of a room on it, over a solid wall. Both take `level`, so they dim with the mains (`power` in `kit/pulse.ts`).

**How to fill it** (`src/levels/hydroponics/heart-bounce.ts`): say how bright the picture wants each part of the room, subtract what the lamps already give there, and return the rest. Keep it off places meant to be dark. Compare with the picture in a grid of regions, not by the whole frame's median: a dark wall and a hot floor average out.

## Water and ice

**Using it**
- `b.waterTank({ id, pos, outline, depth, frozen })` with a local X/Z perimeter at the fill plane. Place the tank housing and collision separately. Set `light` to the position of the overhead strip in tank space.
- `b.waterFlow({ kind, from, to, tank })`: attach it to a liquid tank by ID for up to four ripple sources. Flows can also stand alone.
- `b.condensation({ pos, size, yaw, amount, growSeconds })`: face local +Z toward the cold side and add glazing collision where needed.

- Frost on any standard material: `frostify(mat, amount, melt?, crystal?)` (`src/render/materials/frost.ts`). With `melt` (a centre and a radius), the frost thaws back from a point with a ragged edge: Cold Storage's rail melts outward from the fireball (`coldstorage-ice.ts`).

**Finished surfaces** (skill `ice-and-water` says which to pick and why). Objects go in with `b.live(object, at, update?)`; colliders are yours to add.

| What | Call | Notes |
|---|---|---|
| Lake ice | `iceSheet({ outline, holes, y, thickness, depthAt, frost, stressAt, underAt })` gives `top` and `under`; material `lakeIce({ below, shadows })` | `depthAt` is how thick it looks. `below` and `shadows` are the glow and dark shapes from underneath |
| Ice that breaks | `crackBox(...)` for slabs and rim, `new IceBreak({ slabs, rim, settle, clear, onLand })`, and `own` on the `fracts` entry | you choose where slabs rest, so lanes stay open |
| Iced racks | `coilIce({ plan, bottom, top, seed, weight, clear })` | two builds in a `THREE.LOD`: about 70,000 triangles within 13.5 m, 20,000 beyond, where each row's fringe is a card |
| Frost on a material | `hoarfrost(mat, { cover, up, pool, grown, through })` | `pool` for cold air lying low |
| Hoar on an edge, as fur | `feather(path, out, { h, seed, splay })` in `hoarMaterial()` (`materials/hoar-feather.ts`) | two crossed ribbons, needles cut in the shader: about 4 triangles a segment, one draw for a room |
| Clear ice hanging or poured | `clearIce(name, { body, cracks })` (`materials/clear-ice.ts`) | reads `color.r` as how white it is. No copy of the frame needed. See `coldstorage-ice.ts` |
| A scraped floor you fight on | `scrapedIce({ sheet, tracks, melt, lamps, warm })` (`materials/scraped-ice.ts`) | `lamps` are smeared in the ice; `melt` turns it to black water; `warm` is one lamp that shows only there. See `cold-floor.ts` |
| Mesh guard with hoar | `materials/mesh-guard.ts` | one sheet, wire drawn in the shader. See `cold-shell.ts` |
| Frost on an edge | `frostLip(path, { width, height, out, gaps })` with `frostLipMaterial()` | merge several into one mesh |
| Icicles | `icicles([...icicleRow(from, to, random, { big, skip })])` | two draw calls however many |
| Pond, puddles, draining tank | `new StillWater({ plan: waterPlan(...), bed, level, puddles, drips, drain })`, then `level`, `stir`, `splash` | update it every frame with the player's feet |
| Water in a lit room | `StillWater({ …, sky, room: { at, size } })` | `sky` is an environment picture for what the screen can't show; `room` an ellipsoid it is mirrored inside, so reflections move as you walk |
| Light off water onto a wall | `waterLight(geometry, { y, reach, strength, soft, round })` | an additive skin |
| Wet surfaces | `wetten(mat, { wet, runs, drops, soak, tide, round })`, `wetSteel('lining' \| 'steel', { tint, scum })` | `scum` lists heights of chalk tide lines. Call `flowWet(dt)` once a frame |
| A dripping edge | `dripLine(b, from, to, floor)` | returns the `drips` for `StillWater` |

The refracting ones (lake ice and still water) share one copy of the frame, colour and depth, taken during the normal draw (`src/render/scene-snapshot.ts`): no second scene render. Low quality takes no copy.

Milliseconds each adds to a held frame, GPU included, on the development Mac (copy of the frame included). The same frame was timed with the ice or water shown and hidden:

| View | 1080p high / low | 4K high / medium / low | Draws | Triangles |
|---|---|---|---|---|
| Lake ice from above (`ph1`, `ph2`) | 1.5 / 0.4 | 2.3 to 3.8 / 2.2 / 1.1 | 3 | 21,000 |
| Lake ice from below, filling the view (`ph3`) | 2.2 / 0.9 | 6.9 / 3.6 / 2.6 | 3 | 21,000 |
| Three coil racks (`cv1`), timed before the far build cut them from 507,000 triangles | 2.2 / 1.2 | 4.3 / 1.8 / 1.8 | 18 | 75,000 |
| Garden pond (`gh1`) | 0.4 / 0 | 0.8 / 0.6 / 0.2 | 3 | 1,300 |
| Tank water and wall light (`wt1`) | 1.0 / 0.2 | 2.8 / 1.8 / 0.8 | 3 | 5,300 |

`wetten`, `hoarfrost` on a room's own materials and the crop rafts aren't in these numbers: they add no pass, and `wetten` adds no draw.

**What it does:** still water with caustics; frozen tanks of cloudy ice with trapped bubbles; drips, trickles and mist; condensation fogging the cold side of glass.

In the lab, the irrigation tank is beside the east passage. Look down into it to see caustics on the liner and rings where the drops land. Cross the passage for the frozen return tank and look back through the fogged inspection glass.

**Window frost** (`src/render/window-frost.ts`): `growFrost()` grows fern crystals inward from a pane's edges once, as a texture of arrival times. `windowFrost()` shows it up to a shared `grow` value (0..1), so growing it costs nothing per frame. `breath` fogs a round patch for the frost to take. The panes of one window set can share one texture with different flips.

## Ground mist

**Using it:** `new GroundMist(game.post, game.camera, { box, field, ambient, lightGain, heave })` (`src/render/groundmist.ts`), then every frame set `amount` (0 switches it off) and `age`, and call `update(dt, lights)`. `field` is GLSL defining `vec3 mistBase(vec3 p)` (extinction per metre, how full the cover is, how much movers clear it) and `vec2 mistFlow(vec3 p)`. Feed movers to `stir(pos, radius, amount, vel)` and shots to `carve(from, to)`. The atrium's coolant purge is the worked example (`src/levels/wake-cycle/coolant-purge.ts`); skill `volumetric-mist` has the method.

**What it does:** a reduced-resolution pass marches rays through the box up to scene depth. It includes noise-carved billows on the level's density field, a flow map moving them, lamps, spots and muzzle flashes scattering into it, a shaded underside, and a wake where anything moves or fires through it. A second pass combines the mist with the full-resolution scene using depth to preserve silhouettes. Both passes switch off after warmup while `amount` is 0. If the mist hides things from robots, put the shape's numbers in one constant that both the GLSL and the rule read (`WELL_MIST`).

## Lift car

`src/levels/shared/liftcar.ts`. Wake Cycle and Hydroponics share the glazed cage, crosshead, rope hitch, vertical gate and walkable roof, with a hinged service grille. The gate and hatch colliders move with their respective parts. To give one level's car its own look, repaint it after it is built, as Hydroponics does (`car-dress.ts`): Level 1's stays as it was.

## Edge samples

`samples: 2` on a `LevelDef` draws the world with two samples a pixel, at high quality only. Rails, girders, gratings, pipes and wires stop breaking into dots, with nothing to coat. On in Wake Cycle and Hydroponics; off in the Foundry. The table is Hydroponics. Wake Cycle pays less: +0.6 ms in the middle of nine views, +1.4 at worst (`cs3`), +0.9 in the purge with 30 robots; its board, monitors, frost and coolant look the same.

| At 2268×1290 (Chris's screen at 1.5), added to a frame | 2 samples | 4 samples |
|---|---|---|
| Middle of eleven views | 1.1 ms | 3.1 ms |
| Heaviest view (Heart, west terrace, 47 ms) | 1.8 ms | 5.4 ms |
| Return fight, 12 robots | 1.1 ms | 3.0 to 3.6 ms |
| Worst (PH1; for four, GH1) | 2.4 ms | 5.5 ms |
| Memory, worked out | 94 MB | 164 MB |

Two mend rails and gratings nearly as well as four. `Post.sample` samples only the buffer the world is drawn in, and gives the passes after it a plain one; without that every full-screen pass pays for a resolve. `scene-snapshot.ts` copies from the sampled buffer, for ice, ponds and wet floors. The first frame ever drawn in each room takes no longer with it.

## Scene timing

For guided moments (`src/game/guided.ts`), example `src/levels/hydroponics/lift-script.ts`.

- **Silence between lines:** `pause` on the second line. It counts from the end of the one before. To hold back the whole scene, put the same `after` on every line, or a later line can be spoken first.
- **On a word inside a line:** `lineCues(g).during(text, clip, length, run)` from the line's `onStart` (`src/levels/shared/line-cues.ts`). It follows the recording, or the subtitle's reading time without one.
- **Opening without music:** `quietStart` on the `LevelScript`. The script then calls `audio.startMusic()` itself, once.

## Sound in the world

`src/audio/`: `space.ts` finds the way a sound takes to your ear, `stage.ts` puts it there, `placing.ts` says what each sound is. `src/game/sound-world.ts` gives them the level's walls. Rules and numbers: skill `sfx`.

- **A one-shot:** `audio.play(name, { pos })`. From something that moves: `{ follow: () => its live place }`, or `{ follow: this.mid }` in a robot.
- **A standing hum:** push an `EmitterDef` to `b.data.sounds`. **A moving one:** give the robot a `whirr` (`Mover` in `emitters.ts`).
- **A new loud, warning or far-carrying sound** goes in the lists in `placing.ts`: how big it is, and how much a wall may take.
- Walls, doors and glass need nothing: any solid collider with two big sides stops sound, and posts, crates and rails don't.
- **Music:** list every track a level plays in `tracks` on its `LevelScript`, so each is fetched before it is wanted.
- Numbers: `T.sound`.

## Painters

`src/render/painters.ts` paints the procedural textures (material recipes, skin weathering, ice patterns, leaf blades) in workers while a level loads. The texture object exists at once; its pixels arrive before the first frame. The pixels are the same as when they were painted on the page.

- **A new one:** write a function with no DOM and no three, add it to `paint-jobs.ts`, and call `commission(job, textures, done)`. Recipes and skins already go this way.
- **Pixels that hang on functions** (floor plans, bounced light) can't go to a worker. Wrap the work in `chore(() => …)`: it runs once everything else is under way, in time the page would spend waiting for the crew.
- **Order the longest first.** Ice patterns take 0.5 s and used to be asked for by the last shaders. A level with ice calls `orderIce()` in its `preload`.
- **Pixels off a canvas:** send the canvas as an `ImageBitmap` and let the painter read it (`bakeSkin`). `getImageData` cost the page 25 ms a skin. Draw stripes and anything else with a `clip` on a document canvas and copy it over: an `OffscreenCanvas` doesn't smooth a clip's edge.
- **Pixels from elsewhere** (a download, a worker of your own): `owe(promise)`. The first frame waits for it, the build doesn't.
- **Reading a texture's size or pixels in a level's build** goes in `whenPainted(texture, () => …)`: until its painter is done the size is 1 × 1 (Cold Storage's orange tank came out grey). The texture you make from it can exist at once and be filled in there.
- **Call `materials()` on a `ModelSkin` early in the build**, not on first sight: after loading, it is painted on the page and hitches.

## Loading a level

From page open to playable, built game, 16-core Mac (medians by turns, 2026-12-23): Wake Cycle 2.0 s, Hydroponics 4.7 s (17.2 s before the bake and the crew), with the same picture. Since 2026-12-24 the measurement ends when the title has been drawn: 2.6 and 5.2 s, on a busier Mac. Measure with `npm run load-time -- [level] [--runs 5] [--profile]`, or `--continue [seconds]` for the title's Continue, or `--windows` for a first visit on Windows, imitated. It prints how long the page waited for the workers; `--profile` names the functions that cost most, `--timeline` lays page, crew and painters on one clock, and `--against <commit>` loads this tree and that one by turns: with others on the machine, single numbers mean nothing (2.0 to 3.5 s for one build within an hour).

**What the player sees** (`src/boot/`, `src/start.ts`). The loading screen is up before the game is downloaded. `Progress` adds up stages that each count something real: bytes, sections, textures, shaders. It never goes back, and is 100% only at the end. The build writes the list of files and sizes into the page (`scripts/load-files.ts`).
- **A level that loads a new picture** lists it in `src/levels/files.ts`, or its megabytes aren't counted.
- **A new level** needs `public/loading/<id>.avif`, 2560x1440: `scripts/playtests/loading-art.js` with `--png`. No surprises in it.
- **No step over about 0.1 s** without `await breathe()`, or the bar stands still. `game.init` does it between steps; a big level gives `buildBySections`.
- **The load report** (`recorder.ts`) stays in the browser's storage until the player copies it. Tell it what went wrong with `screen.note(…)`.
- **`?safe`** is Low quality at 75% resolution: no lamp shadows, a quarter of the compiling. It is offered after a load that froze, failed or took over a minute.

**How it works**
- **An old page after a deploy** (`renew()` in `index.html`). Chrome brings back a tab with its page from the cache, however old, but `import()` asks the server, and a deploy has removed that build's scripts: "Failed to fetch dynamically imported module". A start that fails looks for a newer build and reloads into it, once.
- **The bake** (`src/game/level-bake.ts`, `scripts/level-bake.ts`). `vite build` builds each level once and ships what took longest to find out: which coplanar faces move, and which piece goes into which mesh. Nothing is committed, so nothing goes stale. While developing, the first load after a level changes searches (about 10 s slower) and keeps the answer in `node_modules/.cache/cryo-bake`. A bake that doesn't match, in its shapes or in how they are batched, is refused and the level is built the slow way. Every folder in `src/levels` gets one, listed in the campaign or not (`src/dev/every-level.ts`), and `tests/level-crew.test.ts` fails until a new level has a crew. `npm run check -- <level>` now has Chrome read the build's answer (`scripts/playtests/bake.js`) and names the pieces that differ.
- **Later shapes** (`src/render/later.ts`). Kit parts are recipes, made when somebody looks at one. The page seldom looks, so it makes few of them.
- **The crew** (`src/game/level-crew.ts`). For levels in `src/levels/crewed.ts` (all three campaign levels), workers run the same `build` and make the meshes between them. The page meanwhile makes colliders, lights, robots and materials, compiles the shaders, then fills the meshes. A lot too big for one hand is made in parts and put together on the page (`tasksOf`, `whole`). The whole level is there before play starts. Work starts at page open, before the game itself has been read (`src/start.ts`, `crew-staff.ts`), or on the preceding report. The title also prepares a Hydroponics save. Foundry waits for the click on Continue.

**What a crewed level's `build` must do**
- Not hang a count on the last bit of a sine: `Math.ceil(w / 3.5)` with `w` at 14 gave four bays in Node and five in Chrome. Write `Math.ceil(w / 3.5 - 1e-6)`.
- Come out the same every time: no `Math.random`, no clock. `tests/level-crew.test.ts` checks it.
- A material it derives is its own, whatever other level uses the same name. Go through `b.derive`; don't put one in `g.mats` by hand.
- Stay off the DOM: textures and canvases belong in `b.derive(…)` or the script, which workers never run.
- **Copy what you pass to a kit part if you change it afterwards.** The part may be made later: a loop variable that had moved on changed five pieces.
- Touch a kit part's attributes only if you must. Reading one makes it, on the page and in every worker.

**Working on load time**
- **What is left in Wake Cycle's 2 s:** each worker reads and builds the whole level for 0.5 s before it makes a mesh, and the page does the same for its colliders and lights. Only a `build` that can make one room at a time would save that, and then every room's order, seeds and names would have to be proved again.
- **A message to a worker that is still starting waits until the page is idle.** Painters hired mid-build sat for 4.5 s. Hire early and wait for "ready" (`staffed`), or put the orders in the worker's `name`. Deal jobs out at once: a busy page can't hear that a worker is free. Say "ready" from a `setTimeout`, not from the script's top level: until the script has ended the page still sets messages aside, and two painters in six sat idle for 1.4 s. A worker's first canvas waits for the page too, so the painters open one before they say it.
- **Six downloads at a time.** 130 voice clips asked for at page open held the crew's bake up for as much as 0.8 s. What the level can start without is fetched with `priority: 'low'`.
- **Look at who finishes last.** Four hands waited half a second for the one with the atrium. Seven hands instead of five gained nothing: each builds the level before it starts. Nor did hiring the painters as early as the crew: they take the cores the crew starts on.
- **A canvas you read back needs `willReadFrequently`.** Without it `getImageData` stands in line behind everything the GPU has been given: 170 ms for one set of stencils.
- **Longest frame through each door:** give the page 4 s first. Straight after a load the last voice clips are still being decoded, and that put 10 ms on some doors.
- **Compare with the last commit that isn't yours.** After a rebase the old build lacks the others' work too, and their rooms show up as your changed pictures and your lost time.
- **To prove a change alters no picture**, hash every pixel buffer that goes into `texSubImage2D/3D` before and after, in every zone. Screenshots differ in dust and screens.
- **Give a new lazy shape a tight `reach`.** `Part.add` asks every shape whether it is a bolt, and one that can't say is made on the page to find out. Loose bounds made 5,400 shapes there; exact ones took Level 1 from 3.05 s to 2.2 s, measured in turns. `tests/tiers.test.ts` holds the bounds to the truth: add your shape to its list.
- **Compile shaders with a render target bound.** `renderer.compile` for the screen makes different programs from the ones the post chain draws with: 260 programs instead of 159, and a second of linking in the first frame.

## Ring kit

The shared construction set for every deck: `src/levels/kit/`, made for the frozen ring, all visual, no colliders. Every part appears in [`src/dev/kit-lab.ts`](../src/dev/kit-lab.ts), which is the example to copy from. See it at `?level=kit-lab`, or:

```sh
npm run -s playtest -- kit-lab [-e 'globalThis.ONLY=["drum"]'] --run scripts/playtests/kit-lab.js --size 1600x900 --out playtest-out/lab
```

| Need | Use |
|---|---|
| The blockout's colliders without its checkerboard | `collidersOnly(b, () => { blockWalls(…); blockMesh(…) })` in `paint.ts` |
| Flat walls on any outline, doorways included | `walls(b, { outline, floor, roof, openings, style })`. Styles: `SAGE_WALL`, `WHITE_WALL`, `STEEL_WALL`, `TEAL_WALL`, `PLANT_WALL`, or your own. `bay` picks a bay's panels or leaves it bare |
| The cryo deck's walls | `vaultWalls(b, { outline, floor, roof, openings, style, screens, bay })` in `vault.ts`. Styles: `VAULT_WALL` (ink padding between pearl ribs), `CLINIC_WALL` (rounded pearl panels, chalk line). `bay` picks a filling: `quilt`, `panels`, `riser`, `hatch`, `plain`, `bare`. One arch of any size, as deep as you like: `vaultBay(w, h, { recess })` |
| A screen that must not move | Name it in `screens: [{ at, w, h, back }]`, `at` being the middle of its glass. No rib crosses it, and a plain dark mount brings the wall out to it. By hand: `screenMount` |
| Pearl ribs | `vaultRib(line, { width, depth, splices, socket, cap })`: `line` is [out, up] from the foot, bent with `bend`; the room is on +z. `cast: true` makes a deep casting with rolled shoulders and shaded sides, for ribs lit from the front |
| The lavender line | `pulseLine(part, points, facing)`. `VAULT_WALL` has it in its cornice; elsewhere give it a `channel`. The game drives every line at once, off the mains (`breathe`) |
| Coolant plumbing | `coolantMain` (white, with bellows and sprung brackets) and `goldLine` (thin, with bayonets) in `coolant.ts` |
| A pearl door | `const leaf = deckDoor(b, pos, axis, 3, 3.5, { color, window })`, then give `leaf` to the door. `dark: true` for a leaf that mustn't compete with a screen |
| Any section along any line: arches, seals, trim | `molding(points, facing, section)`; `archLine` and `rounded` make the points |
| Dark clinic floors | `floorPlan`'s `colors: CRYO_FLOOR`: any finish in your own colour, kept clean |
| A sheet bent both ways (a dome, a vault, a drum's bulge) | `bentSheet(rows, toward, shade, scale)` in `surface.ts` |
| Something of kit parts that breaks into pieces | `FractDef.chunks`, each from `loose(part)` in `live.ts` (`hatchPanels` in `podbay-shell.ts`) |
| The silver drum, bulging or not | `quilt(part, drumWall(line, floor, height, { lean }))` in `surface.ts`. The room is on the left as you walk `line`; `lean(up)` is how far the wall comes in at that height |
| Curved ring frames and bent panels | `clad(part, vaultWall(section, length, inside))`, or `clad` on a `drumWall` |
| A curve of your own: a wall that turns into a roof | `surface(length, height, at, inside)`, then `quilt`, `bentPanel`, `strip` and `upright` on it. `crop` takes one bay; `patch` is a plain bent sheet |
| Something fixed to a curve | `part.mergeAt(thing, onSurface(surface, along, up))` |
| A lane that bends | Give each wall its own surface, then place everything by metres along it (`gallery-lane.ts`): `slice` for a bay, `followed` for a pipe's points (`pipe(…, { curved: true, at: [joints] })`), `sweep` for any section run along it |
| Ceilings | `ceiling(b, { outline, y, beams, coffer })`, `duct`, `ringRib`. One that slopes or twists: `sheetRoof(b, box, roof, { px, pz, lots })` |
| A doorway in a deep wall, with a housing for the raised leaf | `portal(b, pos, axis, w, h, { leaf, casing, lamp })`. In a room taller than the raised leaf, give the door `lampStays: true` or its status lamps rise into the air |
| Trays of frozen seedlings | `src/render/frozen-seedlings.ts`; the Nursery's benches and racks show how |
| Floors | `floorPlan(b, { name, outline, levels, base, zones })`, then `deck` per level; `stairs`, `ramp`, `rail`, `edge`. `finish(m)` is your own last word on its material: the room's bounced light, a tile pattern |
| Pipes | `pipe` returns its line; hang `support`, `valve`, `gauge`, `wrapLabel` on `line.station(metres)`; `wallGland` where it goes into a wall, floor or casing; `hose`, `cableTray`, `sightGlass` |
| Kit parts on something that moves | `liveGroup(part, mats)` in `live.ts`: a `THREE.Group` with its lenses but no kit labels, to hang on a pivot (your pod in `yourpod.ts`). Rebuilding one with two hoses takes 1.5 ms. Frost, damp and wear are laid out in the room, so on something that travels they seem to scroll over it: take `const ride = rides(object)` and keep it at how far the object has gone |
| A braided hose | `tube` in paint `hoseBraid`, 42 mm radius |
| Sleep pods | `sleeperPod(b, opts, x, y, z, yaw)` for one with its colliders and screen, `PodBank` for ranks of them, both in `src/levels/wake-cycle/`. The canopy alone: `canopyMaterial` (`src/render/materials/canopy.ts`) |
| Machinery | `machines.ts`: `pumpSet`, `motor`, `volute`, `vessel`, `lyingTank`, `skid`, `cabinet`, `controlBox`, `fanUnit`, `manway`, `nameplate`. All return a Part standing on y = 0; `pumpSet` and `volute` also return where to pipe on from |
| Hatches, ladders, conduit | `access.ts`: `pressureHatch` (`open` for a coaming round the blockout's own door), `ladder` with a cage, `conduit` |
| Fewer shadows | `inCells(b, cell, casts, build)` in `cells.ts` lets only the paints you name throw them. (It also files by place whatever isn't a kit shape; kit shapes see to that [themselves](#detail-that-goes-with-distance)) |
| Seed drawers and their tags | `DrawerWall` and `accessionTag` in `../seed-drawers.ts` |
| Rails with lamps and ice | `rail(b, points, { lanterns: { every: 3 }, ice: 0.2 })` |
| Ice | `ice.ts`: `rime` along any edge (the white that reads at ten metres), `fringe` of icicles, `glaze` down a wall (`thick` 0..1 from clear skin to milky cascade), `puddle`, `skirt` (a solid bank). Loose frost on a floor: `drift` along a wall's foot and `patch`, in `drift.ts`; they fade to crumbs with no outline. For lakes, racks and pools: [Water and ice](#water-and-ice) |
| Round rooms and pipes | `kit/round.ts`: `shell` (welded plate, inside or out), `ringBar` (any section bent round an arc), `facing(r, deg, y, 'in' \| 'out')`, `grating`, `roundRail`, `print` for curved decals, `pool` for curved washes |
| Contact and wear | `Part.shade(w, d, x, y, z, strength, ry)`: the dark under a thing that stands on a floor, a decal and not a lamp, so it is nearly free. `decal({ kind: 'crack' })` is one tile broken from an edge; `scuff`, `rust`, `leak`, `drip` as before (`kit/labels.ts`) |
| The same parts, wet | `soaked(b, name, look, () => { … })`: everything placed inside wears `ringWet` (film, runs, drops, lime lines, chips). Paint `holed` is sheet with real holes |
| A long room without drawing all of it | `byRegion(b, (x, z) => name, build)` cuts your own meshes by place, so the camera and each lamp pay only for what they can see. Kit shapes [don't need it](#detail-that-goes-with-distance) |
| A whole deck under water that mirrors every fixture | `floorPlan`'s `wet: { film, rough, split }`; fixtures register themselves (`glints.ts`, `reflectLamps`). `film` instead gives glossy patches under real lamps. `split` keeps one storey's lamps off the next; `sky` tints the shared environment (its teal showed on dark floors); `level` dims every reflection from a script, and `glint(…, level)` one lamp's. `under` lays another finish below the zones; `even: 1` is polished resin instead of standing water, and `wall` keeps lamps on one side of that x out of the floor on the other |
| Say what throws a shadow | `casting(b, on, build)` in `casting.ts` (calls nest, the innermost wins), with `shadowShell(b, { outline, floor, roof, openings })` behind the walls to stop light leaking next door. Every room needs its own, on every side: a neighbour's is hidden with the neighbour |
| Lamps smeared on a wet floor | `wetStreaks(plan, { lamps, block, floor, rills })`: one additive draw for up to 20 lamps |
| Lights | `panelLight`, `growStrip`, `lantern`, `bulkhead`, `lowLamp`. `lamp` takes one of ten pooled lamps, `wash` fakes the bounce for nothing |

**One material.** Everything is the material `ring` in a named paint (`src/render/materials/ring-paints.ts`), so a room's whole construction merges into a few draws. A new colour is one line there. `clean: true` keeps damp runs, dirt and the photograph's own stains off it; `wear: 'stitch'` quilts it in diamonds, by its uv. `frost`, `wet`, `shade` and `wear` are per piece. For something that thaws or sweats while you watch, `Part.bake()` it into a mesh with its own `ringMaterial(undefined, weather)` and move `weather` (`jacket-pipe.ts`).

**Surfaces** are photographs made seamless by `node scripts/textures.ts [layer…] [--preview]` from `reference-images/hydroponics/MT*.jpeg`, or painted there when no photograph suits. The pictures were generated for this project; none is stock or third-party. A level loads only the surfaces its paints use, 11 MB each (Level 1: 7 of 18; Level 2: 17), so before you choose a paint on a surface no room of the level has yet, look for one on a surface it has. It's automatic: `put` and `Part` ask for what they wear, and a moving part made later gets its surface a moment later. Code that writes the paint byte itself must take it from `paintByte(paint)`.

**Prints share one atlas for the whole level** (`labels.ts`). A full atlas warns once in the console and then prints the wrong words. Repeat a title rather than number every bay, and keep gauge readings to a few values.

**Rails:** `b.physics.addRail(from, to, height, thick)` stops the player and robots and lets shots, sight and debris through. Boxes on each bar catch bolts. Ask `Q_FOOTING` whether a body can walk somewhere: `Q_WORLD` sees straight through a rail.

**Fewer draws, for a level of rooms:** `b.gatherGlows()` at the end of `build` puts every steady `emi_…` strip and lens in one material, colours on the vertices (flickering ones keep theirs). `b.cell = 0` stops big materials being cut along the grid when zones already cull. `b.geo(…, { batch, ownRoom: true })` keeps a piece near a door in its own room, where it would otherwise get a mesh of its own for both. Level 1 uses all three.

### Detail that goes with distance

Nothing to call. Every shape from `shape.ts`, `surface.ts` and `round.ts` carries a coarse version of itself and the distance at which its bevels and extra sides fall to about half a pixel. Bolts, needles and small icicles just go, at under two pixels. `LevelBuilder` turns a room's kit shapes into a `CellMesh` (`src/render/tiers.ts`): cells 4 m across, each culled by the view and drawn as finely as its distance needs, all in one draw. Each bolt switches by itself, so nothing pops; shadows always use the coarse version.

- **Don't cut kit shapes up yourself.** Loose triangles have no coarse version, and each lot costs a draw. `byRegion`, `inCells` and the Coil Vault's `bySector` let them through whole.
- **Changing a shape after making it:** transforms, `join`, `Part` and paint take the coarse version along. For anything else (colours or uv vertex by vertex) wrap it in `eachTier(g, (t) => …)`. A shape bent, or mapped anew, behind its back keeps full detail: right, but dear.
- **Your own `Faces`** are drawn whole at any distance. If it's a big count, return `tiered(fine, depth, () => coarse)`, `depth` being the largest thing the coarse one leaves out.
- **Something small and bright** can stay longer: `keepLonger(g, 4)`, as lenses do.
- **Thin tubes that must not break into dots:** the coat `{ fine: radius }`. The shader (`fineRing`) never draws them under 1.3 pixels across and darkens them by what it added, for one more draw a room. It's its own float attribute and its own material, so a tube without it is drawn exactly as before. On in Level 1's atrium and Cold Storage. A level drawn with [edge samples](#edge-samples) needs far fewer of these, or none: Level 2 has none.
- Once its geometry is on the graphics card the page's copy is let go, so nothing can read a kit mesh's vertices after its first frame (their count still tells).
- It fills in `BatchedMesh`'s own ranges, which three doesn't promise to keep. `tests/tiers.test.ts` fails if an upgrade moves them.

**The room next door.** A zone's `sees` can name the way through: `'zone@id'`, `id` being a door with `sight: true` or an opening in `b.data.openings`. Then the room beyond is drawn only while there is a clear line to the opening, and only what shows through it: its cells, doors, door frames and pickups that stay put. So **wrap what a room draws in `b.claim(ZONE, …)`**: a wall panel whose middle lies in the neighbour's zone box is taken for the neighbour's, and vanishes.

A `sight` door with a `window` shows the room beyond while it is shut, too. One without a window must hide it completely: shut leaves are sealed edge to edge (`buildDoorLeaf`'s `sealed`) and stand on a sill (`door` in `wake-cycle/doors.ts`). What a level's script adds to the scene is drawn with its room if you `g.tagZone` it: `inRoom` in `wake-cycle/script.ts` does that for everything a constructor adds. Live screens belong to no room, so they are always drawn.

**Prove it:** `scripts/playtests/culling.js` draws the same moment with and without culling from every spot and route in eight directions, and counts the views that differ. The answer should be none.

**Gaps in a room's walls** let the room next door show through. `scripts/playtests/leaks.js` finds them: it counts the pixels that see out of one room from its routes. `backing` (`kit/casting.ts`) stands a black sheet behind the walls and over the roof, and closes nearly all of them.

**What a view costs**, by room and material: `npm run -s playtest -- hydroponics -e 'globalThis.ONLY=["ph1"]' --run scripts/playtests/cost.js`.

### What a room may spend

Measured at high quality with `scripts/playtests/memory.js`. All rooms' textures stay on the GPU once seen.

| | Each room | Why |
|---|---|---|
| Triangles standing in the room | 300,000; 450,000 for the Pump Hall and Coil Vault | Distance saves drawing, not this: about 75 bytes each with the coarse version, and every one is made again at each load |
| Triangles and draws in any view | The whole view under 1.5 M and 300, robots and the rooms seen through doors included; the room alone under 150 draws | A finished ring room now draws 250,000–570,000 in its reference views |
| Textures of its own | 16 MB: one 1024 `ModelSkin`. A 2048 skin is 64 MB: only for a room's one hero machine, and say so in `rooms.md` | The level held 661 MB before the ring kit, which adds about 200 MB once. The ceiling is 1 GB |
| Lamps in view | 10 points, 4 spots, shared with the rooms beside it | Everything else is `wash` |

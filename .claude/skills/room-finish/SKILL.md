---
name: room-finish
description: Turn a playable checkerboard blockout into a finished room — models, textures, light, atmosphere — and prove it against its reference picture. Use when dressing, finishing or art-passing any Cryo-Break room, or judging whether one is done.
---

# Finish a room

Several rooms or a whole level: read `level-refit` first.

The blockout has settled where you walk and fight. Keep it. Finishing decides what every surface is, why it is there, and how light finds it. The bar is the [Tower Hall](../../../docs/level-2/rooms.md#04-tower-hall): match it at arm's length and beat it from the door.

## Before you build

1. Read the room in `docs/level-2/rooms.md` (*The deck*, *The look*, the room), its layout file, build file and handoff in `docs/level-2/blockout.md`. Load `level-design` and `playtest`; load `unique-skin` for hero machines, `volumetric-mist` for fog.
2. Open the room's reference pictures and its plates side by side. Write down the five things that make the picture: the big shape, where the light comes from, the darkest and brightest areas, the hero object, the materials that repeat.
3. Research how current AAA games and three.js work build the hard parts of *this* room. Check three.js APIs against current docs.
4. List what already exists before making anything: the [ring kit](../../../docs/building-blocks.md#ring-kit) first (see it at `?level=kit-lab`; copy calls from `src/dev/kit-lab.ts`), the rest of `docs/building-blocks.md`, then `ice-and-water` for anything frozen or wet.

## Build in this order

1. **Structure.** Replace every checkered surface with real construction: frames at a regular pitch, panels between them, a base, a cap, and a reason for every step in the wall or roof. No blank span wider than about 3 m.
2. **Hero object.** The one thing people remember. Spend the most triangles and its own skin here.
3. **Working layer.** Pipes, valves, trays, cabinets, fixtures: each connects to something at both ends and could be serviced.
4. **Light.** Only from fixtures you can see. One key, one way-on lamp, shadows that shape the hero. Check the picture in greyscale: the route must still read.
5. **Ice, water, frost, wear.** Where water and cold air would really leave them.
6. **Life.** One or two things that move, and sound to match.

Then make a second pass for the smallest scale: fasteners, labels, scuffs, drips, hoses. That is the difference between good and finished.

## Building with the ring kit

1. **Wrap the blockout, don't delete it.** `collidersOnly(b, () => { …the blockout's calls… })` keeps every collider and drops the checkers. Lay the kit over the same outlines.
2. **Assemble in a `Part`, then `place` it.** Everything in a zone merges into a few draws, so detail costs triangles, not calls. A machine of your own is a `Part` of `box`, `turn`, `tube` and `plate` from `shape.ts` in named paints, with `boltRing`, `nameplate` and `mountFoot` for scale.
3. **Pick the room's lean before its parts.** The default wall is sage. Mix `WHITE_WALL`, `STEEL_WALL`, `TEAL_WALL` or `quilt` by what the wall is for, so neighbouring rooms differ.
4. **Pipes run somewhere.** Draw the line, then hang supports, valves, gauges and labels on `line.station(metres)` (past the end it goes on into thin air, so check against `line.length`). End each run in another, or on an elbow into the wall through a gland, not at a corner or a doorway. `pipe` notes its own runs, `noteRun` any other; add your room to `LOOKED_AT` in `tests/pipe-ends.test.ts` to find the loose ends.
5. **Give water a source.** `glaze` starts under a ledge, joint or pipe and `puddle` lies below the drip. `rime` on edges and rails is what reads as frozen from ten metres.
6. **Fake the bounce.** `wash` beside a fixture costs nothing. If the picture's far wall glows and yours is brown shade, light it with a [bounce volume](../../../docs/building-blocks.md#bounced-light), and match brightness region by region (10 × 6 cells), not by the frame's median. Spend real lamps on what must cast a shadow.
7. **Name what casts, and claim what you draw.** A lamp draws every caster six times: name the few paints that cast with `inCells` (`kit/cells.ts`), and give the lamps one plain sheet behind the walls. It cut two rooms' shadow triangles by two thirds with no visible change. Wrap the room in `b.claim(ZONE, …)`, or a panel filed under the neighbour's zone vanishes. Kit shapes thin out with distance and cull themselves: don't cut them up, and recolour them only inside `eachTier` ([how](../../../docs/building-blocks.md#detail-that-goes-with-distance)).
8. **Missing part?** Add it to the kit with a look in the lab if a second room would use it. Keep existing calls working: other rooms use them.

What went wrong while making it, so you needn't repeat it:

- Lamps close above painted steel can make it look red-hot. Switch off each lamp separately. One overhead flood accounted for 4,331 of 4,411 near-white pixels in the 800 × 450 chassis view. Moving it up and out, reducing power and reach, and rolling off the sharpest highlights kept the rivets readable.
- A kit `plate` has an open back unless you set `back: true`. Check both sides of free-standing pieces. The first RL3 ribs showed bare dowels through the missing face.
- A black underside can swallow working lamps. With the sill closed, two dim washes per bay on the slot ceiling and sill cut RL2's black pixels from 9,314 to 1,552.
- At 1 m the Foundry web showed ten flat sides per hole. Use 14 below 4 m and ten above in the hall. Against bright ceramic use a dark insert inside the web and stop punching at 3 m. RL1 lost the white dots and 51k triangles. The splice and yoke read cleanly in railSteel (relief 0.3) in web1 and flood1.
- For a circular arena, shoot eight compass views from one standing eye. In the casting hall the moulds hid the low cage from the wheel. A flue to 28 m and orange stair to 8 m stood out. Five inset bays using the existing wall batches cost CF2 7,100 triangles and zero draws.
- Scale to the long view. At CF1 (40 m across), 1.2 m blocks with no studs above 4 m and 8.5 m between 55 cm frames cleared the pinstripes. The same camera fell from 348k to 185k triangles.
- Sample foreground colour under several lights. Neutral slate alone left QC1 at 0.75 red/blue. Keeping 18% of the hue in dim reflections and full colour in bright ones brought twelve deck views to 0.99–1.06.
- On TL2 and TN2 the deck plan changed the flats but left tread on the slopes. Set `under` and select `uDeckUnder` off-plan before sampling the deck textures (see `steelDeck`).
- A 24 m reflection cutoff left the 70 m casting floor blank even with brighter lamps. Setting wet.reach to 80 gave CF1 long highlights. Leave the default in small rooms.
- **Fine stripes shimmer.** Louvres 5 cm apart crawled at ten metres; 8 cm did not. Look at the far view too.
- **Relief made for a wall looks like stucco on a casting.** Turn it down on smooth, rounded things.
- **Never build a thin line that will be seen from far off.** The Foundry hall's 34 mm wall joints, built as gaps between blocks, broke into black dashes past 15 m. Drawn in the shader (`wear: 'blocks'`, never thinner than a pixel, fading instead) they hold together at 60 m, for fewer triangles. For 60 cm tiles still span exactly 1.2 UV units per tile. Removing the physical channels and high studs took RL1 from 310k to 260k triangles.
- **Clean paint reads as plastic, whatever its colour.** The Foundry's doors and frames looked like toys until they wore `wear: 'chipped'`: rust primer round bare steel, along edges and in patches. Pair it with low relief (0.2 to 0.6) and little metal (0.1 to 0.2), and pick a tint darker than the picture seems.
- **Two paints that blend by `shade` need nearly the same tint.** With the scorched ceramic 20 % darker than the clean one, soft soot turned into a chequerboard of tiles.
- **A dark metal in a dark room is a hole.** Pale metal needs something bright to mirror: check paints in the room's own light.
- **A brushed bar under a warm lamp is a broom handle.** Rails, struts and thin tube take a steel paint without grain (`railSteel`), and an amber key light stays pale (`0xffb673`, not `0xffa247`).
- **A lamp 90 cm off a wall burns a white disc over its own lens.** Stand the pooled lamp 1.5 m or more off, and make the lens brighter than the wall behind it. Then you see the fitting.
- **A kit circle's coarse version is made for pipes.** At 1.7 m radius it still has 35 sides. For big hoops that repeat, pass `tiered` your own far shape: 16 sides and the outline's corners (`hoop` in `grow-tower.ts`). In the Tower Hall that alone took 80,000 triangles off the view up the towers.
- **Count what is always drawn, by paint.** Plant pots hidden under leaves were 104,000 triangles in every view of the Tower Hall. Give such things a reach and nothing beyond it (`upClose`).
- **An old room needn't be rewritten to get the kit's culling.** Catch its old material names in `geo` and `push` and hand the shapes over in a kit paint (`hallSkin`).
- **Shadows cost more than the view.** Each pooled point lamp draws every caster up to six times. In a room whose lamps stand inside its shell, `place` the shell with `{ shadow: false }`; let one plain shape cast for a cluster of small ones. The tank went from 3.8 M shadow triangles to 1.9 M with no visible change. In the Coil Vault, plain boxes cast for the walls and roof, and only walkways and machines for themselves (`buildShadowShell`): 13 M fewer. Keep the wall that stops a neighbour's light.
- **Flat washes on a curved wall show hard edges.** Use `pool`.
- **Dark steel under true amber is rust, or wood.** Light it with `0xffc893` or paler and let the lens itself be amber. In a closed black box even that is brown: the Spire car went black at `0xffe6d2` with a blue-grey `ground` in its zone.
- **Hang a fixed lamp clear of what drives past it.** The lift car swallowed its landing's lamp and burned the sign white; 37 cm back, behind the gate line, the sign read and only the jade came in. Film the whole ride, a frame each half second: the still cameras never showed it.
- **Look up from right underneath.** Nothing lights a tray's or a sign's underside: it's a black hole over your head. Paint it pale, with ribs and a faint `wash`.
- **A black backing pokes through a twisted roof.** Two flat pieces bent to the same slope split along different diagonals. Set the backing well behind.
- **A pale plate under a warm lamp is plaster.** Make a hero door out of depth: ring, dished lid, dogs, wheel, on a darker leaf.
- **Coloured lamps tint everything grey.** Jade lamps over sage paint turned a steel lane green. Keep the lens coloured and the lamp near white; use neutral paint for structure, and colour only for the things that own it.
- **Small lamps steal places.** The pools hold ten points and four spots independently. An off-screen spot still competes by distance. Two dim rose ones put out the amber that made the picture: recount after adding any.
- **Puffed foil reaches further than its wall.** It bellied into a pipe 40 cm away. Look through glass and behind pipes.
- **A plain sheet behind a curved wall cuts through it.** Give it facets as fine as the wall's and stand it 10 cm back, then look at every bay: the hole shows only where the bend is tightest.
- **Seen through glass, a thing needs light behind it.** Water in a sight glass was grey milk until a lit panel stood at its back.
- **Count what is inside a batch, not only draws.** `renderer.info` calls a `BatchedMesh` or `CellMesh` one draw; the GPU gets one for each piece (`_multiDrawCount`), at about 2.5 µs. Hundreds are fine. Thousands of tiny things belong in one instanced draw (`FarPlants` in `foliage-living/living.ts`).
- **Ranks of one big thing: a `BatchedMesh` that swaps versions.** `setGeometryIdAt` per pod by distance to the eye, in `onBeforeRender`, with 60 cm of slack so none flickers (`pod-bank.ts`). 160 pods are two draws, and the pod bay's views lost about 60 % of their triangles. For the far version keep the outline, the lit face and the dark clasps; drop everything under 25 cm.
- **Things seen through a slot need gaps between them.** Five closed decks under the grating showed one deck's edges. In every other place, no two decks alike, all five show.
- **Close the back of a well.** Its end wall had no outer face, and the corridor's pit looked straight into it. `culling.js` found it: when the whole picture shows more than the culled one, the hole is in the room, not in the culling.
- **Many small things need two builds.** Thousands of drawers: one cheap instanced shape for all, and a pool of full models moved to the nearest few hundred.
- **A wall behind its collider needs two colliders.** Put a guard that shots pass (`physics.addRail`) on the old line and a trimesh along the wall you see. Keep the trimesh's foot 10 cm behind the guard: its facets cut the corners, and a walk snagged on one.
- **Silver cloth is a broad streak, and lamps are too small to give it one.** Mirror the bounce volume's own direction in the metal paints (the `lobe` in `thaw-light.ts`). With creases painted dark and folds round on your side, the bellows went from grey plastic to satin.
- **Stop a lamp's reach short of a screen.** A pooled lamp lights to 1.4 × its `dist`. Beyond that it can't be mirrored in the glass from any eye, so there's nothing to hunt for.
- **Plain black sheets behind the walls and under the thresholds** took the corridor's leaks from 8,806 pixels to 194. The shadow slabs don't do it: they aren't drawn.
- **Check foil at 1 m.** In LB3, 52 subdivisions per metre made spots. Pinched 16 cm facets alone looked like folded paper. Over them sample a 1024² film normal and height at two scales for fine wrinkles and short bright ridges, including on silver tape (`folded` in `orbital.ts`). Soften the ring reflection on tanks or it reads as a dent.
- **A target has to win its view.** Make the thing you must shoot the only warm, bright thing near it, with a pool of light round it, then check it from the far door and not from below.
- **Look for the neighbour before cutting your own room.** List the visible draws and triangles by zone, and look for meshes with no zone at all: 25 untagged screens were 75 draws in every view of Level 1 (`at3` 300 to 231). A door that stays open draws the whole room behind it from anywhere unless it has `sight: true`; that took 1.2 M off the Brine Gallery's bay. In the atrium, 40 to 50 draws of every heavy view went without touching a picture: small lights in one material (`gatherGlows`), a robot shield's twelve fixed nodes merged to two, a gun on show merged by paint, and no grid cut through a level that already culls by room (`b.cell = 0`).
- **Two rich clusters beat an even spread, and they can stand behind the collider.** The atrium's cut corners became bays 1.65 m deep, with the rail on the old wall line: real pumps and vessels, and no change to the fight. Pipes read as machinery from across a hall at 24 to 30 cm across; at 15 cm they were wire.
- **Ribs and trays near a ceiling lamp stripe every wall.** In a low room, let only what stands on the floor cast (`casting(b, false, …)` for the shell).
- A flood behind a raised lane shadows the lane below. Moving the bank across the slot and aiming back under the loaders brought RL2’s median from 12 to 36.
- **A far lamp goes out when nearer ones fill the pool.** The ten are picked by distance less half their range. Give the light at the end of a long view a long range and low power, or it is dark from the door.
- **Make the hero a different colour from its wall, then light its head.** Sage pumps on sage panels vanished. Teal bodies, pale heads and one spot from behind the entrance fixed it. Move pipes out of the entrance view.
- **Blockout ambient (1.3) flattens finished art.** Use 0.45–0.9, and lower it before adding lamps.
- **Coves on an angled plan need true mitres.** Interpolated corner normals twist the ribs and open holes in the roof.
- **A white cap is icing.** Frost above about 0.5 hides the paint; stop at 0.45 and let the shape show.
- **Look at the slit beside every doorway** from both sides with the door open: two kits' walls meet there, and neither closes it.
- **Marks on a screen or label go on after you have read it.** Frost grew over the last digit of the count. Read every figure at the distance the player reads it.
- **Black seams and slots crawl across a tall wall.** Back panels with mid-grey, and stop frame slots at head height (`plainAbove`).
- **Dotted white lines in the distance have two causes: test each by switching it off in one frozen view.** (1) A tight highlight on a bevel or thin pipe hits some pixels and misses others: soften its exponent by how fast the normal turns across a pixel, and give worn chamfers none (`satin` in `atrium-light.ts`). (2) Geometry thinner than a pixel: 24 mm lines at 20 m. In Level 2 [two samples a pixel](../../../docs/building-blocks.md#edge-samples) mend it for the whole level; elsewhere give thin tubes `{ fine: radius }` ([how](../../../docs/building-blocks.md#detail-that-goes-with-distance)). Prove it moving: sixteen frames 12 mm apart, and the mean difference of each from its two neighbours. The atrium fell 7 to 17 % by view, and its door lines, posts and gold lines went solid. A 10 cm line on the floor still dots at 25 m: seen that flat it is a sixth of a pixel, and no width cures it.
- **Measure every sign and screen before and after,** from the same camera: the 97th percentile of a crop is its letters, the median its ground. By eye the pod bay's signs were the same; *BAY 2* had lost a quarter, and a new bench lamp had lifted the crew log's black from 9 to 42. Move the lamp, not the sign.
- **White ribs and dark padding need different shares of the bounce.** One share turned ink quilting royal blue or left ribs grey. Mix by the paint's brightness in the shader: 0.2 for dark, 1.4 for pale (`inBay` in `podbay-light.ts`).
- **Name a stray shape by ray, not by eye.** Merged meshes are culled in cells, so a normal raycast misses them. Copy the mesh's position and index into a plain two-sided `Mesh`, cast through the bad pixel and read the corners of the triangle. A bar over one canopy was a 22 m kerb turned the wrong way.
- **A strong lamp shows up in every glossy screen.** One photo per sign misses it: the glint moves with the viewer. Mirror each lamp in each screen's plane for an eye every 25 cm of floor, and count the places that see it. Cryo-Bay 2's four floods whited out tablets from 143 places; moving each under 70 cm and re-aiming one made it none, with the room as bright.
- **For "endless rows", build past the end.** From the nave, most of what the side windows showed was the bay's end wall. Carrying the rows on another 24 m, where nobody can go, gave the picture its whole idea for one more batch of instances. Then dim the casings (light at 0.45) and brighten the canopies (1.7): the lit thing must make the pattern.
- **Look for one prop that owns a texture set.** A bedroll nobody notices held 16 MB of 'padded' maps on its own. List the textures only your room uses before you trim your own. White lettering needs one channel, not four (a red-format canvas and one line of shader), and nothing needs more texels than the screen shows from where the player can stand: that took the bay from 25 MB to 16 with no difference to be seen.
- **A new floor needs new footsteps.** The sound comes from `b.surface`, which a floor that is only drawn doesn't set.
- **Hidden faces do harm.** A flange's inner face shared the pipe's surface, and the pass that parts coincident planes pushed facets of the pipe in, leaving a slit. Leave out what can't be seen.
- **Cutting a floor to the room's plan leaves a hole under the door.** Two of Level 1's had 0.9 m of nothing between the rooms' floors, and players fell out of the map. `doorFrame` lays a sill; an opening without one needs its own. `tests/doorways.test.ts` checks both, and that no prop stands in the way.
- **Look through every door from both sides, open.** Cryo-Bay 2's end wall was one padded sheet from corner to corner, so the game's first door opened on a wall. It had no collider: every walk, `leaks.js` and `culling.js` passed. `tests/zfight.test.ts` now fails when anything is drawn across a doorway.
- **A part moves as one when planes are parted.** One more tread in a stair's `Part` shared a plane with something, and every tread's edge strip sank out of sight with it. Give a late addition its own `Part`.
- **Look for a missing panel by numbers.** Render the view before and after, blur the difference and take its maximum: a lost or recoloured panel stands far above the noise of moved edges, which hides it from an average.
- **A shape's outline shouldn't be its polygon.** For ice, stains and frost, let the shader cut a ragged edge inside a loose shape (`sheet-ice.ts`), and vary the border's width.

- **A milky veil has one main cause: find it, don't guess.** Take the picture's brightness percentiles (1, 5, 25, 50, 75, 95, 99) and your frame's, then switch off ambient, bloom, fog and light shafts one at a time and measure again. In the Heart it was the environment light, then bloom. Match the 5 % and 50 % first. If colour is still thin, set the zone's `rich` (0 to 1): saturation and contrast before the film curve. Hard-edged pale triangles across a view are light cones: a cone long enough to walk through needs its view direction worked out per pixel, not per corner, and must fade out near the eye. `buildBeam` and `buildBeamBatch` both do. Overlapping shafts add up: the Tower Hall's veil went when its crossing shafts were nearly halved. A cone that cuts into a wall or floor draws the same hard line: end it short, or paint the light on the surface instead (`channelBars` in the Tower Hall).
- **Texture seams on big plain panels read as cracks.** A padded or stitched layer, stretched over a dome, drew random dark lines. Use a plain layer there and build the joints as ribs at a regular pitch. Then stitch it: thin raised seams along each pad's own mesh lines (`stitches` in `heart-kit.ts`, about 100 triangles a pad) turned the Heart's blank brown dome into a quilt. For the same reason keep neighbours within 6 % of each other in shade: random light and dark panels are a checkerboard.
- **Time a render change with nothing else running,** both ways in turns within one frozen view, `readPixels` after each frame, and rest before each reading: `scripts/playtests/frame-time.js` does all this and says what each part of the picture costs. Readings drift under steady load (one still view went from 20 to 37 ms in 12 s, and back after 4 s of rest), beside other jobs readings were 2 to 5 ms too high, and the browser's GPU timer counts overlapping work twice.
- **A dark room is usually the zone, not the lamps.** Let the air settle first: a zone's exposure and fog take about 5 s to ease in, and frames taken sooner read up to a third too dark. Compare medians with the picture's, then raise `exposure`, with `amb` if the shadows are shut and `fog` if the 5 % is low. Pump Hall 58 → 74 (picture 74), Seed Archive 65 → 78 (74), Tower Hall's hallway 42 → 56 (72), with no lamp added. Too much `amb` is a veil again: past 0.8 the Tower Hall went flat; `rich: 0.4` gave it back its blacks and greens.
- **Judge scorch across joints at 4 m.** In the Foundry lab (`smoke4`), brown blocks stepped up the wall. A near-bone tint and the same smoke function sampled at each corner let the cloud cross the joints.
- **Bake the grain once and put broad marks in shade.** FS1 with FS2 flattened at 12 pixels kept ceramic pits without repeating smoke in the 2×2 preview. Two paints share the same 10.7 MiB pair.
- **Galvanised spangle at 1 m is camouflage.** Use painted or brushed steel on a wall you walk past.
- **A perforated deck needs dark holes, not a dimpled texture.** Under a lamp the dimples in a normal map catch the light and read as raised studs. The paint wear `slots` cuts square holes 5 cm apart in the shader, matt and nearly black, sharp at your feet and averaged out where they are finer than a pixel.
- **A lit panel in a warm room clips to white.** Tone mapping bleaches it, so aim low and saturated: the Heart's grow panels went from white to a pale rose gold at strength 1.25 to 2.1 with `(1, 0.46, 0.2)`, down from 2.4 to 3.8.
- **Lamps on a dome want pools, and a bounce volume gives them free.** Add light round each panel in its `sample` and drop the base (the Heart: 5.2 → 0.9, with 44/d² round each bank). An even dome is a sheet of leather, whatever its paint. Judge hue by red over green: the picture's was 1.32, the leathery one's 1.45.
- **A painted wash bigger than its surface is a film in the air.** Planter lamps drew 1.8 m of glow on 0.5 m fronts, and a cream haze lay over the beds behind. Cap it at the surface's edge. To find such a film, hide each mesh in turn and read one patch of pixels.
- **A strong lamp within about 4 m of a wall or dome burns a white patch on it,** and vines only hide it from some views. Move it toward the middle of the room: the four Heart views also got 6 to 16 % brighter.
- **Mirroring with `scale(-1)` turns a shape inside out,** and it vanishes. Rotate it, or build the other hand.
- **Thin beams wear down to bare metal all over.** Turn wear off on painted rails, or yellow goes brown.
- **Panel joints and corners are see-through.** They look like dark seams until a lamp next door shines in them. Call `backing(b, { outline, floor, roof, openings })` for every room (0.26 m back behind walls with recessed panels: at 0.1 m it hid them) and prove it with `scripts/playtests/leaks.js`. It cut the Seed Archive from 102,919 leaking pixels to 2,126, with `sa1` at 114 draws before and after. Then run it with `HOLES=1`, every room drawn: what is left is a hole anyone can see. It found the Tower Hall's 40 cm deck edge missing all round the pit (286,663 pixels, 728 with a steel edge), which had passed for shadow in every picture.
- **An open `sweep` with a corner in it faces the wrong way,** and draws nothing you can see. Sweep each flat separately, listed floor to roof.
- **A room is built again in workers.** Its `build` can't use the DOM, the clock or `Math.random`, and a kit part may be made after the call returns: see [Loading a level](../../../docs/building-blocks.md#loading-a-level).
- **Metal should mirror the room's own lights.** Silver under a small lamp pool is grey. Put the room's big lights in the material as shapes the reflection can hit (`towerMirror` in `hall-ring.ts`): foil, ice and wet floors then carry long jade streaks for no draws. On tread plate reflect off a nearly flat normal (0.22 of the bumps), or the streaks break into grey blotches, and stop the mirror at the room's walls: it lit the corridor next door. With many lights keep only the heart of each streak (`smoothstep` on the sum): the skirts of twelve towers painted the whole floor green.
- **A wet floor is dark before it is shiny.** At full albedo the Tower Hall's floor stayed pale and matt whatever its roughness. Halve the base (0.4 to 0.66), hold roughness near 0.2 to 0.35, and lay frost as loose speckle: solid patches read as camouflage.
- **A floor map's zones know what lies under them, not what they touch.** Two zones laid edge to edge get a staircase for a seam: run the lower one under the upper. And a zone's distance must be true on both sides: a constant outside it drew a seam over a whole corridor. Past a corner two edges are equally near, so split a mitred run at the corner's bisector (`mitreOf` in `tower-floor-plan.ts`): comparing distances turned each corner into a sheet of seam trim.
- **Two sheets less than 5 mm apart are a z-fight waiting for a neighbour.** The pass that parts them depends on everything else in that plane, so the test fails in someone else's room. Leave 2 cm.
- **Frost on dark steel embosses it like leather.** Keep `frost` at 0.05 on frames and posts, and put `rime` along their edges. On a second, colder visit whiten what faces up and leave uprights dark (`settled` in `hall-ring.ts`): a coat on everything is grey noise.
- **`shell` runs each wall half a metre past an outside corner,** in the collision too. Dress it as a pier; a black slab there is the blockout showing.
- **Tall labels fill the shared sheet,** and then signs in other rooms go wrong. Stack one-metre hazard tape. `tests/zfight.test.ts` fails when a label finds no room.
- **A coloured lamp comes out white.** The film curve pales anything bright: lavender given off at its own colour and strength 2 read as a white tube. Give off a deeper colour (`0xa88eff` to look like `0xc3b5ff`) at 1.3 or less, and let a faint halo carry the hue.
- **A lamp let into a groove vanishes from below.** At 4 cm deep the lip hid it from anybody standing near; at 14 mm it reads from everywhere.
- **Grooves fill in with distance.** A shape's coarse version drops whatever is finer than its tolerance: a 14 mm channel closed over its lamp eight metres off. Pass a `coarse` smaller than the groove.
- **Patterns that repeat by the hand's breadth belong in the shader,** not in a texture or in triangles: holes (`slots`) and quilting (`stitch`) stay crisp at 50 cm, average out from afar, and cost no memory. Quilting reads as cloth when it is matt (roughness 0.92), shallow, and its seam is a hairline; round pillows with dark, wide creases read as a leather sofa.
- **Tune a white paint under neutral light, then fix the room's light.** The same pearl went tan under a zone's orange `sky`, and right once `sky` was near neutral (0xd6dcec). Don't cool the paint to fight the zone.
- **"Clean" takes three things off,** not one: the photograph's own drips, the damp runs, and the zone's water film (`RING_COLD`). A paint's `clean` does all three.
- **A floor can be solid and not drawn.** Test it: sample each walk, cast a ray to the collider, and want a drawn, upward-facing triangle at that height (`tests/heart.test.ts`, `tests/atrium.test.ts`). It found ramps drawn inside out and gaps no screenshot had framed. In a dark room run `leaks.js` too: a band 1.2 m high stood open over the atrium's entrance and only looked black.
- **A pale rib lit from the front is a flat ribbon.** Bake a tone into each face of the section (sides 0.3 to 0.5 of the front), roll its shoulders, and darken the padding beside it.
- **A wash card can't show quilting.** Light laid over a surface has no direction. Put small wall lamps in a bounce volume with their true directions, so they rake the stitches, falling to ink within 3 m. In the atrium that took the arches from painted ovals to padding.
- **A room that reacts to a screen follows what the screen's shader uses,** not its on/off state. The sleeper board's glass is red before its alarm, and the hall first went red with it. Photograph the screen with your lamp on and off: they must match. A point lamp in front of glass leaves a spark in it; put it below, where the reflection misses every eye.
- **Give your own lamp `spare: [lamp]` in a strike,** or the brownout rewrites its gain. In lockdown the game also takes pure red for a beacon and pulses it: use `0xf0301c`.
- **Work out what the first look can see before fixing a roof's height.** The atrium's window at 30 m was out of frame from the door; at 22.8 it's in it.
- **See-through things draw twice.** The AO pass draws every `transparent` mesh again. If it lies on a surface or writes depth, set `userData.treatAsOpaque`; level meshes named `decal…` get it by themselves. A two-sided one doubles again: set `forceSinglePass`. Dust, sparks, beams and loot glows are light in air and cover nothing, so flag them too. A fight's peak depends on luck (what drops, where robots fall): run it several times with `Math.random` advanced by a different count. One run of the atrium's said 291, the next 308. Together they took 20 draws and 150,000 triangles off Cold Storage with no visible change.
- **Give every side of your room its own shadow wall, even where the neighbour has one.** A hidden room takes its shadow wall with it but not its lamps: two atrium lamps shone through onto Cold Storage's polished floor (4,146 pixels in `culling.js`, 0 after one slab). To find such a lamp, put out the pooled lights one at a time and compare.
- **Lamp shadows refresh one a rendered frame, while the clock runs.** After a jump in a script, alternate `p.step(1/60)` and `p.render()` about 20 times before you trust a shadow in a picture.
- **A frame drawn as one flat strip is tape.** Build it up: pale flange, dark web, pale back flange, stiffeners and a splice every few metres. The dark line between the flanges does the work.
- **A cone of light you stand in veils the whole view.** Halve `beam` for lamps near the entrance and keep the strong cones at the far end.
- **A white room needs dark in it.** Med-Deck's ward was flat with every wall pearl, however it was lit. Ink padding inside the alcoves and at both ends, a dark floor and plum bases made the same light read as white.
- **A luminous ceiling isn't a white sheet.** Dim it toward the hem, rib it, and put one row of brighter tiles down the spine (`glowSheet`). Keep it darker than the room's hero lamp.
- **Dark paint needs more of the bounce than pale.** Padding was a black hole beside well-lit pearl. Give ink about twice the share (`INK` in `med-light.ts`); at three times it turned electric blue.
- **Keep room lamps out of reach of a screen.** Its glass mirrors any pooled lamp whose light gets there, as a white star over the figures, from somewhere in the room; moving the lamp only moves the star. Lamps reach 1.4 times the `dist` you give: end that short of the glass.
- **A dome needs a level roof round it.** Cut into a roof of two heights, its rim dips where the step is.
- **`backing` and `shadowShell` stand 16 cm in front of the outline** unless `back` is more than that. At 0.12 the shadow wall covered the panels and the room went black.
- **Run `npm run load-time` before you land.** "planes searched for" in its output means the bake was refused: Level 1 went from 1.5 s to 6 s that way and nothing on screen showed it.

## Rules

- **Collision is the blockout's.** Dressing never narrows a route, adds a snag or blocks a shot the blockout allowed. New cover needs its own route check.
- **Adjacent surfaces never share a texture tile.** Use the variants, production lots and per-panel tint.
- **Budgets:** the table in [What a room may spend](../../../docs/building-blocks.md#what-a-room-may-spend). Textures made in code go through [Painters](../../../docs/building-blocks.md#painters), or they slow the load. See where a view's triangles go with `scripts/playtests/cost.js` before cutting anything.
- **No checkerboard left** in any view, including looking back, up, down and through doors.

## Compare until it's done

```sh
npm run -s playtest -- hydroponics compare=ph1,ph2 --out playtest-out/<name>
```

Each image has the reference picture on the left and your frame on the right. List every gap in shape, light, colour, material and density, worst first. Fix, reshoot, repeat. Do at least four rounds. Then look from the spots nobody framed: each entrance, each corner, straight up, and 1 m from the walls.

Score each out of 10 against the picture: **shape, light, materials, density, hero, close-up**. Done means nothing under 8, and you would show the frame as the game's screenshot. Report the scores honestly with the remaining gaps.

## Several agents at once

Two or three at most (`AGENTS.md`). Finish shared parts before starting the rooms that use them.

- Work in your own worktree and branch, with a cloned `node_modules` (`cp -Rc`). Give each playtest its own `--out`. Only run what answers the question; three playtests at a time is the machine's limit.
- Stay in your room's files. Shared code (materials, kit, foliage, level builder) may gain things, but don't change how another room looks.
- **Commit to your branch every time something works.** A usage limit can stop you mid-task.
- **Land small and often:** commit, `git rebase main`, typecheck and tests, then `git -C <main checkout> merge --ff-only <branch>` and push. If main moved, rebase again. Never touch or commit `TODO.md`: Chris edits it.

## Finish

- Typecheck, tests and build pass. `walk` passes on the room's routes, and the room's script in `scripts/playtests/` still plays.
- `rooms.md` says what was built and what it costs per view; delete the stale blockout notes.
- **Teach the next agent.** Put what you proved in the skill it belongs to, replacing older advice. Cut what didn't help.

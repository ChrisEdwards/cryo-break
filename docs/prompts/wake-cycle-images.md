# Wake Cycle: image prompts

Reference pictures for refitting Level 1: 36 prompts, grouped by room. Each block is complete, so copy one and paste it as it is. The design is in [rooms.md](../level-1/rooms.md); if it changes, update the prompts too.

**Room decor and models only.** Chris: *"The screens with the heat monitor should not change. Just the room decor and models."* Every screen, the sleeper board and HALCYON's core are copied from the plate as they are. Other things that already work keep their place and shape, better made.

## How to run them

1. **Plates:** `npm run playtest -- wake-cycle --run scripts/playtests/reference.js --size 1600x900 --out playtest-out/plates-l1`. One for each room view, taken from that code's pose in `playtest.json`. `AC1`, `AT5`–`AT7`, `CS4`, `SL2` and `SL3` put the level into the right state by themselves.
2. **`AT1` is the master.** Its approved version is AT1-D. Don't go on until it's approved.
3. **Attach three things** to every other room view: its plate, the approved `AT1.jpeg`, and the prompt. AT1-A, B and C show a gold machine: don't attach them.
   - **The plate decides** the camera and everything you can stand on, walk through, hide behind or press: floors, ramps, stairs, doors, rails, pods, tanks. It also decides **every screen, the board and HALCYON's core**: copy those exactly.
   - **The prompt decides** architecture, materials, light and dressing. Its *Paint over the plate* line names what to overrule. **Walls and roofs may move out and up where it says so.**
   - **The master** decides materials, colours and realism. Not layout.
4. **Model sheets** (`WM`) and **surfaces** (`WS`) have no plate. Attach `AT1` to the sheets, and any plate the sheet names.
5. **Save** as `reference-images/wake-cycle/<CODE>.jpeg`. Then `npm run playtest -- wake-cycle compare=at1` puts the game beside it.

**Order:** AT1 (AT1-D) · AT5 · AT2, AT4, AT3 · AT7, AT6 (attach AT5 to AT7) · WM4, WM1 · AC2, AC1, AC3, AC4 · WM3, CS1, CS2, CS3, then CS4 with CS2 attached · WM2, MD2, MD1, MD3, MD4 · TC2, TC1, TC3, TC4 · SL1, SL2, SL3 · WS1–WS6.

## Where the pictures are wrong

The game decides layout and every screen; the pictures decide architecture, materials and light.

- **AT1, AT5:** the walkway, side doors and small wall displays sit a little off the plate, and the board's frame in AT5 is wider on the left. Build them where they are today.
- **AT1:** the ribs lean towards bare steel. They are satin pearl enamel, not metal.
- **WM1:** the pod is the wrong shape. Today's pod (`cryopod.ts`) stays; AC2 to AC4 show it right. Take only the canopy's frost, the inner light and the hose fittings from this sheet.
- **AC1, AC2:** the lavender line is a bright neon stripe down the middle of the roof. Build it as `rooms.md` says: recessed in a cornice, soft, 4 cm wide.
- **AT3:** the walkway's edge is a solid white parapet. Keep today's edge and its collider, and take only the enamel and the dark cap.
- **CS2:** the floor went dark and dry. It's the pale ice sheet of CS1 and CS3.
- **CS4:** the thaw ends in a hard circle. Its edge is ragged and slushy, and only as wide as the thaw built today. The tanks keep their stencils.
- **MD2:** the draped trolley in the pool of light is new. It may stand there only if it's scenery with no collider in the fight's way.
- **MD1, MD4, TC1:** small amber lamps along the floor. Amber is the way on and nothing else, so leave them out or make them white.
- **MD3:** the far canister glows amber. Canisters are pale cyan everywhere.
- **MD1, MD4:** the glowing ceiling is nearly white-hot. Keep it even but dimmer, so the theatre's pool of light is brighter than the ward.
- **TC1:** the padded benches stand out from the wall. Keep them within today's colliders.
- **TC4:** the big bellows pipes in the pit are new. The pit's floor, the ways out of it and the jump stay as they are.
- **WM3:** the crane's cab has a new sloped shape. Today's cab stays; take the ice, the trolley's detail, and the tanks' steel bands and frost line.
- **AT6:** the purge pours from big columns at the picture's edges. The four manifolds stay where they are, and the mist keeps the shape the fight was tuned for.

## The same in every picture

- **The sleeper board** is exactly the plate's board: same place, size, layout and red. Nothing new in front of it, nothing brighter near it but the lift door.
- **HALCYON's core** is copied from the plate: blue column, white ring, wire sphere, small pale-blue screens in the same number and scatter. No machine, no face, no gold.
- **Every other screen** too: HULL ΔT, pod tablets, terminals, wall maps, the planning table's hologram. None moved, covered, restyled or added.
- **Pearl ribs** at a steady pitch, about 40 cm deep, square-shouldered with soft edges, plain and modern, each in a bolted floor socket. The same rib in the pod bay, the atrium and the lift's doorway.
- **Ink-blue padding between ribs**, in the atrium's arches too, with white coolant pipes climbing them. Plum-grey base; floors darker than walls.
- **One lavender line**, 4 cm wide, in a cornice. Never two, never a tube, never pink or blue.
- **Gold only on thin coolant lines** and their joints: cold, satin, small. Never glowing, never brass.
- **Pods:** the plate's, and `reference-images/cryo-pod.jpeg`. Only in the pod bay. Frost thick at the canopy's edge, thin in the middle, light from inside, one suited sleeper's outline.
- **Doors** round-cornered pearl with plum seals; Med-Deck's lit white, Cold Storage's edged blue, the lift's amber.
- **Canisters** squat, two pale-cyan bands. Cyan nowhere else but on the plate's own screens.
- **Orange** only on propellant tanks. **Amber** only for lamps on the way out, and the card.

## The story in every picture

A picture that breaks one of these is wrong, however good it looks:

- **The board reads as the plate's does:** calm before the strike, **1,472** and bled with red after it (AT5, AT7).
- **No sleepers round the atrium.** They're in the pod bay.
- **Nobody is awake**, and nobody is shown but outlines behind frost.
- **No Earth, planet or moon.** The only window is the round one at the top of the atrium: plain stars.
- **Eleven years, cared for.** Not new and gleaming like a showroom, not rusted, wet, overgrown or wrecked. The only disorder is the corridor's barricade.
- **No plants**: they belong to the next level.
- **Nothing military,** and no holes, fire or wreckage after the strike.
- **Nothing added:** no trays laid out for sleepers, no robot arms over the table, no shadow across the window.

**Make it again if you see:** a redesigned board, a changed or missing screen, a tidied or lavender core, pods in the atrium, a gold machine, brass or steampunk detail, a dark grey corridor with teal light, rust, a second light line, lettering that isn't on the plate, or a window with a view.

---

## Grand Atrium

**Feel:** being watched by something beautiful. **Its own note:** the board, HALCYON's core and every screen are copied from the plate; only the hall round them changes. The master, AT1-D, follows the same words.

### AT1. First sight, from the entrance **(the master picture)**

Sets the look for the whole level. AT1-D is this picture. Attach the AT2 and AT5 plates as well: they show the board clearly.

```text
The first view into the heart of a cryogenic vault: a huge round hall, 40 metres wide, as quiet as a cathedral at night. In the middle of the hall, exactly as the plate shows it, stands a see-through blue column of light with a white ring at its top, lit rings at its foot and a white wire sphere inside it, circled by a loose cloud of small pale-blue screens. Above the walkway the walls open into a tall ten-sided drum under a ribbed dome 30 metres high. Ten plain, modern pearl ribs, none crossing a wall screen, climb to a round window of cold stars at the crown. Between them tall arches hold deep ink-blue quilted padding with slim pearl ribs, and white coolant pipes with a few thin gold lines climbing them. It has been on standby for eleven years: pools of light, deep shade between them, the dome mostly in shadow, cool starlight falling through the round window. High on the far wall, above the walkway, hangs the wide dark status board, seen through the blue column and the floating screens just as in the plate. Below, the floor drops in shallow rings to a round well. A narrow bridge runs straight ahead across the well, past the pedestal, to a raised platform with plum consoles and a closed amber-lit door in the middle. A pillar stands either side of each end of the bridge, plain and modern, with a frosted white top. A walkway circles the hall 6 metres up with two ramps climbing to it. On the left wall is a softly lit white door; on the right, a door edged in blue light.

Paint over the plate. Keep its floor, well, bridge, pedestal, four pillars, platform, ramps, walkway and doors exactly where they are, and nothing brighter behind the floating screens than the plate has. Overrule the flat dark walls and low roof above the walkway: the ten-sided drum, its padded arches and the high dome. The black girders that hold the white ring become slim pearl stays. Remove the grey-green light cones. Copy the column, its rings, the wire sphere and the floating screens exactly: same size, number, colour, brightness and scatter. Do not make them glassier, tidier, fewer or lavender. Exactly the plate's board, same place, size, layout and red: before the strike that means calm, dark, with its pale count, and no red on it. Its own lettering and colours are as on the plate. Every lit screen, display and sign in the plate is copied exactly: same place, size, picture and colours, with nothing in front of it. Add no new ones.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. White coolant pipes, with cold satin gold only on the thinnest coolant lines and their joints, like laboratory cryogenic equipment. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no brass, no rivets for decoration, nothing steampunk.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, watermark, and any lettering or logo that is not on the plate.
```

### AT2. The hall from the side

The board and the screens in one view.

```text
Inside the round hall at the heart of a cryogenic vault, standing at the edge of its sunken well. In the middle of the hall, exactly as the plate shows it, stands a see-through blue column of light with a white ring at its top, lit rings at its foot and a white wire sphere inside it, circled by a loose cloud of small pale-blue screens. Above the walkway the walls open into a tall ten-sided drum under a ribbed dome 30 metres high. Ten plain, modern pearl ribs, none crossing a wall screen, climb to a round window of cold stars at the crown. Between them tall arches hold deep ink-blue quilted padding with slim pearl ribs, and white coolant pipes with a few thin gold lines climbing them. It has been on standby for eleven years: pools of light, deep shade between them, the dome mostly in shadow, cool starlight falling through the round window. On the far side is the raised platform with its amber-lit door, and high above that door, over the walkway, the wide dark status board, lit and unobstructed.

Paint over the plate. Keep floor, well, bridges, pedestal, pillars, platform and doors where they are. Overrule the walls and roof above the walkway. Remove the grey-green light cones, and ignore the blurred orange glow at the top right. Copy the column, its rings, the wire sphere and the floating screens exactly: same size, number, colour, brightness and scatter. Do not make them glassier, tidier, fewer or lavender. Exactly the plate's board, same place, size, layout and red: before the strike that means calm, dark, with its pale count, and no red on it. Its own lettering and colours are as on the plate. Every lit screen, display and sign in the plate is copied exactly: same place, size, picture and colours, with nothing in front of it. Add no new ones.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. White coolant pipes, with cold satin gold only on the thinnest coolant lines and their joints, like laboratory cryogenic equipment. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no brass, no rivets for decoration, nothing steampunk.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, watermark, and any lettering or logo that is not on the plate.
```

### AT3. From the walkway

The height.

```text
Standing on a walkway 6 metres up the wall of a round hall at the heart of a cryogenic vault, looking down across it over a low pearl parapet. In the middle of the hall, exactly as the plate shows it, stands a see-through blue column of light with a white ring at its top, lit rings at its foot and a white wire sphere inside it, circled by a loose cloud of small pale-blue screens. From here the screens wheel past level with your eyes. Above the walkway the walls open into a tall ten-sided drum under a ribbed dome 30 metres high. Ten plain, modern pearl ribs, none crossing a wall screen, climb to a round window of cold stars at the crown. Between them tall arches hold deep ink-blue quilted padding with slim pearl ribs, and white coolant pipes with a few thin gold lines climbing them. It has been on standby for eleven years: pools of light, deep shade between them, the dome mostly in shadow, cool starlight falling through the round window. Below: the ringed well with two bridges crossing to the pedestal, two glowing pale-cyan coolant canisters, dark floors with pearl inlays, tall white coolant valves on the side walls.

Paint over the plate. Keep the parapet's line, the well, bridges, pillars, ramps and doors. Copy the column, its rings, the wire sphere and the floating screens exactly: same size, number, colour, brightness and scatter. Do not make them glassier, tidier, fewer or lavender. Overrule the walls and roof above the walkway, and the parapet's flat orange top: make it satin pearl with a dark rubber grip. Remove the light cones and the green plants on the far side; a dry coolant pump skid stands in each place. Every lit screen, display and sign in the plate is copied exactly: same place, size, picture and colours, with nothing in front of it. Add no new ones.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. White coolant pipes, with cold satin gold only on the thinnest coolant lines and their joints, like laboratory cryogenic equipment. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no brass, no rivets for decoration, nothing steampunk.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, watermark, and any lettering or logo that is not on the plate.
```

### AT4. Looking back from the platform

The hall the other way.

```text
On a raised platform at one end of a round hall at the heart of a cryogenic vault, looking back the way you came. In the middle of the hall, exactly as the plate shows it, stands a see-through blue column of light with a white ring at its top, lit rings at its foot and a white wire sphere inside it, circled by a loose cloud of small pale-blue screens. Above the walkway the walls open into a tall ten-sided drum under a ribbed dome 30 metres high. Ten plain, modern pearl ribs, none crossing a wall screen, climb to a round window of cold stars at the crown. Between them tall arches hold deep ink-blue quilted padding with slim pearl ribs, and white coolant pipes with a few thin gold lines climbing them. It has been on standby for eleven years: pools of light, deep shade between them, the dome mostly in shadow, cool starlight falling through the round window. Behind the column, small and far off, the door you came in by, with dry coolant pump skids either side of it.

Paint over the plate. Keep floor, well, bridge, pillars, ramps, walkway and doors. Copy the column, its rings, the wire sphere and the floating screens exactly: same size, number, colour, brightness and scatter. Do not make them glassier, tidier, fewer or lavender. Overrule the walls and roof above the walkway. Remove the light cones and the green plants beside the entrance; the pump skids stand there instead. Every lit screen, display and sign in the plate is copied exactly: same place, size, picture and colours, with nothing in front of it. Add no new ones.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. White coolant pipes, with cold satin gold only on the thinnest coolant lines and their joints, like laboratory cryogenic equipment. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no brass, no rivets for decoration, nothing steampunk.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, watermark, and any lettering or logo that is not on the plate.
```

### AT5. The board

The strike has landed and the count has just finished falling. **The board is the whole picture.** AT5-D is this one. AT5-C was rejected: it kept the old plain walls.

```text
The same round hall a minute later, just after something has struck the station from outside. High on the far wall the wide status board glows red, the red bleeding across its blocks of tiny cells, its red light falling on the wall, the walkway and the floor. Everything else is dim: lamps down, the arches and dome sunk in shadow, haze in the air. At the left edge are the foot of the see-through blue column and the small floating screens, as the plate shows them. Above the walkway the walls open into a tall ten-sided drum under a ribbed dome 30 metres high. Ten plain, modern pearl ribs, none crossing a wall screen, climb to a round window of cold stars at the crown. Between them tall arches hold deep ink-blue quilted padding with slim pearl ribs, and white coolant pipes with a few thin gold lines climbing them. It has been on standby for eleven years: pools of light, deep shade between them, the dome mostly in shadow, cool starlight falling through the round window.

Paint over the plate. The status board is exactly the plate's board: same place, same size, same layout, same red. Copy it, with its own lettering and colours; do not redesign it, move it, crop it or cover it. Keep floor, platform, stairs, amber door, consoles and walkway. Copy the column, its rings, the wire sphere and the floating screens exactly: same size, number, colour, brightness and scatter. Do not make them glassier, tidier, fewer or lavender. Overrule the walls and roof above the walkway. Remove the coloured fringes at the edges and the light cones. Every lit screen, display and sign in the plate is copied exactly: same place, size, picture and colours, with nothing in front of it. Add no new ones.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. White coolant pipes, with cold satin gold only on the thinnest coolant lines and their joints, like laboratory cryogenic equipment. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no brass, no rivets for decoration, nothing steampunk.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake. The count on the board reads 1,472. No holes, fire, smoke or wreckage.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, watermark, and any lettering or logo that is not on the plate.
```

### AT6. The purge

Cold being poured on, on purpose.

```text
The round hall during an emergency coolant purge, seen from the raised platform across the sunken well. In the middle of the hall, exactly as the plate shows it, stands a see-through blue column of light with a white ring at its top, lit rings at its foot and a white wire sphere inside it, circled by a loose cloud of small pale-blue screens. The floating screens are the brighter coolant blue the plate shows. On the side walls tall white valve bodies with gold throats stand open, pouring heavy white vapour that falls, rolls over the dark floor at knee height and fills the well to its rim like milk, lit pale blue from below. Above the walkway the walls open into a tall ten-sided drum under a ribbed dome 30 metres high. Ten plain, modern pearl ribs, none crossing a wall screen, climb to a round window of cold stars at the crown. Between them tall arches hold deep ink-blue quilted padding with slim pearl ribs, and white coolant pipes with a few thin gold lines climbing them. It has been on standby for eleven years: pools of light, deep shade between them, the dome mostly in shadow, cool starlight falling through the round window. Red beacons turn over the closed doors.

Paint over the plate. Keep floor, well, bridge, pillars, ramps, walkway, doors and the vapour, which lies where the plate has it, with real depth and curling edges, clear above head height. Copy the column, its rings, the wire sphere and the floating screens exactly: same size, number, colour, brightness and scatter. Do not make them glassier, tidier, fewer or lavender. Overrule the walls and roof above the walkway. Remove the green plants and the light cones. Every lit screen, display and sign in the plate is copied exactly: same place, size, picture and colours, with nothing in front of it. Add no new ones.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. White coolant pipes, with cold satin gold only on the thinnest coolant lines and their joints, like laboratory cryogenic equipment. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit by the light column, blue light under the vapour and red door beacons; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no brass, no rivets for decoration, nothing steampunk.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, watermark, and any lettering or logo that is not on the plate.
```

### AT7. The way out

The fight is over.

```text
On a narrow bridge in the middle of the round hall, looking up a short wide stair to a raised platform and a door framed in warm amber light with a small green lamp over it: the brightest thing in the room. High above it, over the walkway, the wide status board, steady now. Above the walkway the walls open into a tall ten-sided drum under a ribbed dome 30 metres high. Ten plain, modern pearl ribs, none crossing a wall screen, climb to a round window of cold stars at the crown. Between them tall arches hold deep ink-blue quilted padding with slim pearl ribs, and white coolant pipes with a few thin gold lines climbing them. It has been on standby for eleven years: pools of light, deep shade between them, the dome mostly in shadow, cool starlight falling through the round window. White vapour thins at knee height and drains into the well. Plum watch consoles stand either side.

Paint over the plate. The status board is exactly the plate's board: same place, same size, same layout, same red. Copy it, with its own lettering and colours; do not redesign it, move it, crop it or cover it. Keep stairs, pillars, platform, table, door, side screens and walkway. Overrule the walls and roof above the walkway. Every lit screen, display and sign in the plate is copied exactly: same place, size, picture and colours, with nothing in front of it. Add no new ones.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. White coolant pipes, with cold satin gold only on the thinnest coolant lines and their joints, like laboratory cryogenic equipment. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no brass, no rivets for decoration, nothing steampunk.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake. The count on the board reads 1,472. No wreckage and no robot remains.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, watermark, and any lettering or logo that is not on the plate.
```

## Cryo-Bay 2

**Feel:** waking in a cathedral at night. **Its own note:** the light comes from the pods, which are already right.

### AC1. Lying in the pod

The first thing anyone sees.

```text
Lying on your back inside a sleep pod, looking up and out through its thick curved canopy. Fern-like frost has grown in from every edge of the glass and is just starting to clear in the middle. Through it, soft with cold, is a vast vault: tall satin pearl ribs curving up out of the dark on both sides to a spine 15 metres overhead, where one long line of lavender light runs away from you along the crown. Deep ink-blue quilting between the ribs. Close to the glass, a little right of centre, hovers one small round lamp with a pale green ring: a maintenance drone's light, its body only a dark shape behind the glare. At the bottom of the picture, tiny and far off, a lit doorway and the tops of two more pods. The frame of the canopy is pearl enamel with a plum seal. At the lower right, tilted, the edge of the small medical status screen, as the plate has it.

Paint over the plate. Keep the pod's frame, the small screen, the drone's light and the vault's centre line where they are. Overrule the roof: much higher, with strong pearl ribs. Replace the three short lamps with the one lavender line. Every lit screen, display and sign in the plate is copied exactly: same place, size, picture and colours, with nothing in front of it. Add no new ones.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. White coolant pipes, with cold satin gold only on the thinnest coolant lines and their joints, like laboratory cryogenic equipment. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no brass, no rivets for decoration, nothing steampunk.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake. The drone is a kind light, not a threat; show no detail of it.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, creatures, weapons, hands, game interface, watermark, and any lettering or logo that is not on the plate.
```

### AC2. The avenue

The picture the opening movement ends on.

```text
Standing at the head of a long, high nave in a cryogenic sleep hospital, 16 metres wide, 25 long and 15 high, looking down it to a small lit door. The sleep pods are exactly the plate's pods, better finished: leaning capsules about 2.3 metres long in pearl-white enamel with plum seals, on low bases. Each canopy is thick curved glass, white with frost ferns at its edges and thin at the middle, glowing cold blue-white from inside, with the dark outline of one sleeper in a padded suit and helmet behind it. Six of them face each other in two rows down the nave like tombs in a cathedral, on low steps with white cold vapour sliding off them. Tall pearl ribs rise between them, curve over full-height glass walls and meet overhead at one line of lavender light. Beyond the glass on both sides, six ranks of the same pods climb away into deep blue dimness, hundreds of glowing canopies, with a gantry crane standing over them. Down the middle of the floor runs a narrow strip of open grating, lit from beneath: through it you glimpse more pods, deck below deck. On the right, halfway down, a service bench stands in a small pool of clean white light. A small amber lamp hangs over the far door.

Paint over the plate. Keep the floor, steps, pods, grating, bench and door where they are, and the glass walls. Overrule the roof (15 metres, ribbed), the plain dark end wall (a deep pearl reveal round the door) and the blank white canopies. Every lit screen, display and sign in the plate is copied exactly: same place, size, picture and colours, with nothing in front of it. Add no new ones.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. White coolant pipes, with cold satin gold only on the thinnest coolant lines and their joints, like laboratory cryogenic equipment. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no brass, no rivets for decoration, nothing steampunk.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, watermark, and any lettering or logo that is not on the plate.
```

### AC3. Back to your own pod

The two closed pods stay plain: nothing points at them.

```text
Looking back up the nave of a cryogenic sleep vault at a low platform with three sleep pods side by side under a shallow half-dome of pearl ribs and ink quilting. The middle pod stands upright and open, empty, lit inside, its padding still rimmed with frost, its glass broken away. The sleep pods are exactly the plate's pods, better finished: leaning capsules about 2.3 metres long in pearl-white enamel with plum seals, on low bases. Each canopy is thick curved glass, white with frost ferns at its edges and thin at the middle, glowing cold blue-white from inside, with the dark outline of one sleeper in a padded suit and helmet behind it. The two pods either side of it are closed, leaning back, frosted over more heavily than any others in the room; the shape inside the right-hand one is slightly smaller. Frost has covered their number plates. White coolant pipes with frosted joints, a thin gold line beside them, cross the wall behind them. Another pod leans at the right edge.

Paint over the plate. Keep the three pods, platform, pipes and floor. Overrule the flat dark wall: a ribbed half-dome, pipes in white. The wall's own lettering stays, painted on the new surface. Every lit screen, display and sign in the plate is copied exactly: same place, size, picture and colours, with nothing in front of it. Add no new ones.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. White coolant pipes, with cold satin gold only on the thinnest coolant lines and their joints, like laboratory cryogenic equipment. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no brass, no rivets for decoration, nothing steampunk.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake. Nothing draws attention to the two closed pods: no name, no flowers, no special light. No tool, cut hose or damage near the empty pod except its broken glass.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, watermark, and any lettering or logo that is not on the plate.
```

### AC4. The next bay, through glass

How many there are.

```text
Beside a sleep pod on a low step, looking out through a full-height glass wall between pearl ribs into the next bay of a cryogenic vault. The sleep pods are exactly the plate's pods, better finished: leaning capsules about 2.3 metres long in pearl-white enamel with plum seals, on low bases. Each canopy is thick curved glass, white with frost ferns at its edges and thin at the middle, glowing cold blue-white from inside, with the dark outline of one sleeper in a padded suit and helmet behind it. Beyond the glass, six terraces of identical pods climb back 20 metres, eleven to a terrace, each terrace edged with a thin strip of cold light and a guard rail, the furthest fading into blue dimness. Over them stands a pearl gantry crane with one small amber beacon. White vapour lies in the troughs between the terraces and runs off the step in front of you.

Paint over the plate. Keep the pod, step, glass wall and terraces. Overrule the canopies (frosted, lit from inside, a sleeper in each) and the flat blue haze: clear dark air with depth. Every lit screen, display and sign in the plate is copied exactly: same place, size, picture and colours, with nothing in front of it. Add no new ones.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. White coolant pipes, with cold satin gold only on the thinnest coolant lines and their joints, like laboratory cryogenic equipment. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no brass, no rivets for decoration, nothing steampunk.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, watermark, and any lettering or logo that is not on the plate.
```

## Thaw Corridor

**Feel:** promise, then unease. **Its own note:** three different spaces in one passage.

### TC1. The rewarming walk

The clinic half of the corridor.

```text
A clinic passage in a sleep-research station, 5 metres wide and 25 long, Smooth pearl coves, a padded handrail, a long low bench ledge and rounded closed lockers on both sides, the padding a soft warm pale tone like birch: the only warm material here. Overhead hangs a row of long petal-shaped warming lamps, all switched off except one faint pilot glow. In the middle distance two equipment crates and a toppled chair stand across the walkway: a small, old barricade. Past it the white lining stops at a clean edge, the passage swells wider and higher into silver bellows, and beyond that a heavy round-cornered shutter is closed. On the right, an open security locker room glows amber.

Paint over the plate. Keep the floor, crates, chair, alcove, gap in the floor and shutter. Overrule the walls and roof completely: no hull plate, no yellow stripes, no rust. Every lit screen, display and sign in the plate is copied exactly: same place, size, picture and colours, with nothing in front of it. Add no new ones.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue shadow, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. White coolant pipes, with cold satin gold only on the thinnest coolant lines and their joints, like laboratory cryogenic equipment. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no brass, no rivets for decoration, nothing steampunk.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, watermark, and any lettering or logo that is not on the plate.
```

### TC2. The Break

The thing people remember about this corridor.

```text
At the lip of a gap where a space station is cut in two. The cold vault behind you rides on its own mounts, and here it meets the rest: a pleated silver metal bellows with deep folds, 7 metres high, wraps right round the passage like the inside of a lung. The floor stops at a hazard-edged lip, and 3.5 metres down, across an 8 metre gap, three white coolant mains as thick as a leg cross on sprung brackets with thin gold lines beside them, their joints furred with white frost, lit cold blue-white from below, slow vapour lying round them. One work lamp on the left. The floor starts again on the far side, and beyond it stands a heavy closed shutter with a small screen over it.

Paint over the plate. Keep both lips, the gap's length and depth, and the shutter. Overrule the side walls and roof (silver bellows on pearl ring frames, 1 metre further out and higher) and the empty pit (the pipes, against its walls and floor; leave the middle clear). Every lit screen, display and sign in the plate is copied exactly: same place, size, picture and colours, with nothing in front of it. Add no new ones.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. White coolant pipes, with cold satin gold only on the thinnest coolant lines and their joints, like laboratory cryogenic equipment. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no brass, no rivets for decoration, nothing steampunk.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, watermark, and any lettering or logo that is not on the plate.
```

### TC3. The dock end

Machines asleep. (They are in the game, not in the picture.)

```text
The far end of a passage in a cryogenic station: a pressure lock of thick ring frames, pearl on ink-blue panels, heavier and plainer than the clinic behind it. From the roof hang two empty service cradles with folded clamps, like dentists' arms, one each side. Under each, on a hazard-marked plate, stands a squat coolant canister glowing pale cyan in two bands: the only cyan in the picture. At the end, a round-cornered double door with a wide window, and through the window a pale lavender glow in a much larger dark space. A small amber lamp over the door.

Paint over the plate. Keep canisters, cradles, floor, pipes' routes and door. Overrule the wall and roof materials and the general teal tint. Every lit screen, display and sign in the plate is copied exactly: same place, size, picture and colours, with nothing in front of it. Add no new ones.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. White coolant pipes, with cold satin gold only on the thinnest coolant lines and their joints, like laboratory cryogenic equipment. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no brass, no rivets for decoration, nothing steampunk.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, watermark, and any lettering or logo that is not on the plate.
```

### TC4. Looking back

The same passage in the other direction.

```text
Looking back along a passage of a cryogenic station across a gap in the floor. In front, the heavy lip and the gap, cold light and vapour rising from frosted white pipes below, silver bellows pleats arching over it. Beyond it the passage narrows into a clean pearl clinic walk with a padded pale-birch handrail, closed rounded lockers and a line of switched-off petal lamps, two crates and a fallen chair across the walkway, and at the far end a white ring frame and a closed door with the lavender line running over it.

Paint over the plate. Keep floor, gap, crates, chair, ring frame and door. Overrule walls, roof and lamps as in TC1 and TC2. Every lit screen, display and sign in the plate is copied exactly: same place, size, picture and colours, with nothing in front of it. Add no new ones.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. White coolant pipes, with cold satin gold only on the thinnest coolant lines and their joints, like laboratory cryogenic equipment. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no brass, no rivets for decoration, nothing steampunk.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, watermark, and any lettering or logo that is not on the plate.
```

## Med-Deck

**Feel:** too clean, too ready. **Its own note:** the brightest room in the level, and the least comforting.

### MD1. The ward

Six made beds.

```text
The recovery ward of a sleep-research hospital on a space station, just inside its door. A low, softly lit white room with coved edges and a floating pearl ceiling glowing evenly all over. On both sides, recovery bays are rounded pearl alcoves, each with a curved headwall of ports built round the plate's instruments and screens, a curved curtain track with a chalk-blue curtain drawn back, and an empty bed made up with square corners. A dark blue resin floor with fine pale flecks and one chalk line inlaid in it, leading straight ahead to a wide portal in a frosted-glass screen wall. Through the portal is a darker room with one hard pool of white light on an operating table inside an upright white ring.

Paint over the plate. Keep the floor, beds, portals and door positions. Overrule the boxy walls, the tile ceiling and everything teal: rounded alcoves, coved glowing ceiling, chalk-blue. Every lit screen, display and sign in the plate is copied exactly: same place, size, picture and colours, with nothing in front of it. Add no new ones.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. White coolant pipes, with cold satin gold only on the thinnest coolant lines and their joints, like laboratory cryogenic equipment. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. This room is bright: even, white, almost shadowless, from a glowing ceiling. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no brass, no rivets for decoration, nothing steampunk.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, watermark, and any lettering or logo that is not on the plate.
```

### MD2. The theatre

HALCYON: 'Please lie on the table.'

```text
A surgical theatre in a sleep-research hospital on a space station, empty and ready. The roof is a shallow oval dome of pearl panels 8 metres up, and in it a round glowing clean-air ceiling 5 metres wide throws one hard-edged pool of white light on the pale floor below. In the pool stands a narrow padded table inside an upright white scanner ring. Over it hang two round surgical lamps on slim jointed pearl arms. Everything outside the pool falls into ink-blue shadow. Behind, one storey up, a long dark viewing gallery looks down through tall glass. A steel stand with instruments sealed under clear film waits beside the table.

Paint over the plate. Keep the table, scanner ring, both surgical lamps, gallery, its supports and ramps, all better made. Overrule the flat roof (oval dome, round clean-air ceiling) and everything teal. Every lit screen, display and sign in the plate is copied exactly: same place, size, picture and colours, with nothing in front of it. Add no new ones.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. White coolant pipes, with cold satin gold only on the thinnest coolant lines and their joints, like laboratory cryogenic equipment. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no brass, no rivets for decoration, nothing steampunk.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake. No blood, no used instruments, nobody on the table.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, watermark, and any lettering or logo that is not on the plate.
```

### MD3. From the gallery

A dark room over a bright table.

```text
In a dark observation gallery above a surgical theatre, looking along it and down through a long wall of tall angled glass. Plum upholstered low seats and slim desks with the plate's monitors stand along the glass, a soft dark carpet-like floor, one low strip of violet light at the skirting. Below, beyond the glass, far brighter: a white table in a hard round pool of light inside an upright scanner ring, and over it two round surgical lamps on slim jointed pearl arms, almost level with your eyes. The oval pearl dome curves over everything.

Paint over the plate. Keep the gallery floor, rails, ramp, window wall and desks. Overrule the black-and-teal rails (slim pearl posts, dark rubber grips), the flat ceiling and the wall behind. Every lit screen, display and sign in the plate is copied exactly: same place, size, picture and colours, with nothing in front of it. Add no new ones.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. White coolant pipes, with cold satin gold only on the thinnest coolant lines and their joints, like laboratory cryogenic equipment. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no brass, no rivets for decoration, nothing steampunk.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake. No blood, nobody on the table.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, watermark, and any lettering or logo that is not on the plate.
```

### MD4. The ward, looking back

Ordinary, and that is what is wrong with it.

```text
The recovery ward of a sleep-research hospital on a space station, looking back from its inner end. Rounded pearl alcoves with chalk-blue curtains on curved tracks and neatly made empty beds along both sides, a curved reception desk with the plate's two screens near the far wall, a softly glowing coved ceiling, a dark blue resin floor with a chalk line inlaid. The way out is a round-cornered pressure door with a window, and through it a dark hall with a pale lavender glow in it. A steel medicine cabinet stands close on the right. A thin lavender line runs along the cornice.

Paint over the plate. Keep floor, beds, desk, cabinet and doors. Overrule the boxy walls, the tile ceiling and everything teal. Every lit screen, display and sign in the plate is copied exactly: same place, size, picture and colours, with nothing in front of it. Add no new ones.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. White coolant pipes, with cold satin gold only on the thinnest coolant lines and their joints, like laboratory cryogenic equipment. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. This room is bright: even, white, almost shadowless, from a glowing ceiling. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no brass, no rivets for decoration, nothing steampunk.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, watermark, and any lettering or logo that is not on the plate.
```

## Cold Storage

**Feel:** stepping outside in winter. **Its own note:** white room, orange tanks. Nothing else is warm.

### CS1. Through the door

Where am I, and what is orange.

```text
Just inside an automated deep-freeze store on a space station, 26 metres wide and 11 high, at minus 60 degrees. A broad floor of scraped pale ice, blue where it's thick, with old wheel tracks frozen into it, and dark dry walkway round its edge. Standing on the ice, three thick-walled bright orange tanks banded in steel, each with a line of frost at the level of its liquid. High above, a travelling crane hangs from its rail, cab, trolley and rail all swallowed in clear ice with metre-long icicles, and through the cab's frosted window something small glows amber like a lantern. Six pearl sample drums in cages hang from the roof. Four hard white floodlights throw visible cones of cold air. On the left the wall is open behind a steel mesh guard onto an immense aisle: two faces of storage racks 12 metres high running away into frost and darkness. On the right a ramp climbs the wall to a raised gantry across the far end.

Paint over the plate. Keep the ice, tanks, canisters, crane, drums, ramp and gantry. Overrule the walls: padded freezer panels under hoarfrost, no pale grids; and open the left wall onto the rack aisle, behind mesh. Every lit screen, display and sign in the plate is copied exactly: same place, size, picture and colours, with nothing in front of it. Add no new ones.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. White coolant pipes, with cold satin gold only on the thinnest coolant lines and their joints, like laboratory cryogenic equipment. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. This one room is at minus 60 degrees: feathery white hoarfrost on every panel joint, thickest near the ceiling and round the door seals, thinning toward the floor. The only warm colours are the bright orange propellant tanks and one amber lamp. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no brass, no rivets for decoration, nothing steampunk.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, watermark, and any lettering or logo that is not on the plate.
```

### CS2. The crane, frozen to its rail

The puzzle in one picture.

```text
Standing on an ice floor in a deep-freeze store at minus 60 degrees, looking up at a travelling crane frozen to its rail. The rail, trolley and small glazed cab are locked in thick clear ice, layered and bubbled, with icicles up to a metre long, lit hard from one side so the ice shines. Behind the cab's frosted window a small card glows amber. Right under it on the ice stand two thick-walled bright orange propellant tanks banded in steel, the nearer one with a round vent valve on its side facing you and clear floor all round it. Around them pearl sample drums hang in cages. Behind, through a mesh guard, tall frosted storage racks run away into the dark.

Paint over the plate. Keep crane, rail, tanks, valve, drums, canisters and gantry. Overrule walls and roof: hoarfrosted padded panels, deep pearl trusses with finned cooling units between them, the rack aisle in the left wall behind mesh. Every lit screen, display and sign in the plate is copied exactly: same place, size, picture and colours, with nothing in front of it. Add no new ones.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. White coolant pipes, with cold satin gold only on the thinnest coolant lines and their joints, like laboratory cryogenic equipment. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. This one room is at minus 60 degrees: feathery white hoarfrost on every panel joint, thickest near the ceiling and round the door seals, thinning toward the floor. The only warm colours are the bright orange propellant tanks and one amber lamp. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no brass, no rivets for decoration, nothing steampunk.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, watermark, and any lettering or logo that is not on the plate.
```

### CS3. From the crane's console

The view the game turns you to when it fails, and when it works.

```text
On a raised steel gantry 5 metres up at one end of a deep-freeze store at minus 60 degrees, looking out across it over a guard rail. Straight ahead at eye height, on a rail running toward you, hangs a crane cab locked in thick clear ice with long icicles, a small card glowing amber behind its frosted glass. Below: the pale blue ice floor with old wheel tracks, three bright orange tanks, pearl drums hanging in cages at your own height. On the right the wall is open behind steel mesh onto an immense aisle of frosted storage racks, a tall slim stacker crane standing still in it, half lost in the dark. Hard white floodlights with cones of cold air.

Paint over the plate. Keep gantry, rails, gate, crane, tanks and drums. Overrule the walls and roof as in CS1. Rails: clean dark grey steel, frosted on top, no rust. Every lit screen, display and sign in the plate is copied exactly: same place, size, picture and colours, with nothing in front of it. Add no new ones.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. White coolant pipes, with cold satin gold only on the thinnest coolant lines and their joints, like laboratory cryogenic equipment. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. This one room is at minus 60 degrees: feathery white hoarfrost on every panel joint, thickest near the ceiling and round the door seals, thinning toward the floor. The only warm colours are the bright orange propellant tanks and one amber lamp. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no brass, no rivets for decoration, nothing steampunk.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, watermark, and any lettering or logo that is not on the plate.
```

### CS4. After the fire

The thaw, seen in the room.

```text
The same deep-freeze store minutes after a fireball. In the middle of the room everything the heat reached has changed: the crane's rail and cab are bare dark steel, dripping and steaming; the ice floor beneath is a wet black mirror; the frost is gone from roof, walls and drums in one clean round patch. The cab now stands docked at the raised gantry on the far side, its doors open, the warm light inside it bright: a small amber card within. In the far corners and along the rack aisle at the left edge the hoarfrost is still thick and white, untouched. Steam drifts through hard white floodlights. The bright orange tanks still stand, unmarked.

Paint over the plate. Keep crane, tanks, drums, canisters, gantry and ramp. Overrule the walls as in CS1. Remove the coloured fringes. Ignore the blurred yellow disc at the lower right. Every lit screen, display and sign in the plate is copied exactly: same place, size, picture and colours, with nothing in front of it. Add no new ones.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. White coolant pipes, with cold satin gold only on the thinnest coolant lines and their joints, like laboratory cryogenic equipment. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. This one room is at minus 60 degrees: feathery white hoarfrost on every panel joint, thickest near the ceiling and round the door seals, thinning toward the floor. The only warm colours are the bright orange propellant tanks and one amber lamp. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no brass, no rivets for decoration, nothing steampunk.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake. The only exception to 'no water': the round patch above and below the crane. No flames, no holes, no broken walls.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, watermark, and any lettering or logo that is not on the plate.
```

## Spire Lift

**Feel:** leaving, too easily. **Its own note:** this is the car and shaft Level 2 opens in, before the frost. Attach `EL1.jpeg` from Hydroponics as well.

### SL1. From the platform

Where white ends.

```text
Looking into an open freight lift from the hall it serves. The doorway is a deep reveal of smooth satin pearl ribs, two metres thick, with a thin lavender line running round it. At the threshold, a worn steel sill, the white stops: inside stands a square open car of black steel framing with pale painted wall panels, coved ribs, a grated floor, a ladder on the back wall, a small control post on the right with lit buttons, and one warm-white ceiling lamp. Above the car's roof rail, the dark shaft of riveted black plate goes up out of sight, with cables running into it.

Paint over the plate. Keep the car, its ladder, control post, roof rail and opening. Overrule the blotched brown walls either side (pearl ribs) and every rust-brown surface (black steel, pale painted panels). Every lit screen, display and sign in the plate is copied exactly: same place, size, picture and colours, with nothing in front of it. Add no new ones.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: riveted black steel plate, planed bright guide rails on bolted brackets, steel cables, pale painted panels in the car with coved ribs and thin painted lines, steel worn bright only at edges and treads. Clean and dry, no frost, no rust. Mostly dark, lit only by the car's own ceiling lamp and what the scene names.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, watermark, and any lettering or logo that is not on the plate.
```

### SL2. Climbing

Between two worlds.

```text
Inside a moving freight lift car, looking out through its open front at the shaft wall sliding past: riveted black steel plate, a planed guide rail, brackets, a cable tray. A thin line of lavender light set in the shaft wall ends just at the bottom of the opening; above it the plate is dark. The car: pale painted panels between black steel posts, tall frosted glass side panes, coved ceiling ribs with thin painted lines, a long vent in the ceiling, one warm-white lamp, a grated floor with a hazard-striped sill.

Paint over the plate. Keep the car's shape, panes, lamp, vent and sill. Overrule the brown steel (black posts, pale panels) and the concrete wall outside (riveted black plate). Every lit screen, display and sign in the plate is copied exactly: same place, size, picture and colours, with nothing in front of it. Add no new ones.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: riveted black steel plate, planed bright guide rails on bolted brackets, steel cables, pale painted panels in the car with coved ribs and thin painted lines, steel worn bright only at edges and treads. Clean and dry, no frost, no rust. Mostly dark, lit only by the car's own ceiling lamp and what the scene names.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, watermark, and any lettering or logo that is not on the plate.
```

### SL3. The first jade light

The next level, a glow above.

```text
Inside a rising freight lift car, looking out through its open front. The shaft wall of riveted black plate is sliding down past the opening, and from above a cold jade-green light is starting to spill down it, edging every rivet and the guide rails: at the top of the opening the underside of a landing is just coming into view, a black steel sill with the plate's sign panel over closed shutters and two upright jade light strips. The car itself is lit by one warm-white lamp: pale painted panels, black steel posts, frosted side panes. Two colours of light meet on the ceiling.

Paint over the plate. Keep the car, sign panel and light. Overrule the concrete (riveted black plate) and brown steel. Remove the coloured fringes. Every lit screen, display and sign in the plate is copied exactly: same place, size, picture and colours, with nothing in front of it. Add no new ones.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: riveted black steel plate, planed bright guide rails on bolted brackets, steel cables, pale painted panels in the car with coved ribs and thin painted lines, steel worn bright only at edges and treads. Clean and dry, no frost, no rust. Mostly dark, lit only by the car's own ceiling lamp and what the scene names.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, watermark, and any lettering or logo that is not on the plate.
```

## Model sheets

### WM1. The sleep pod

Refinish of the model already in the game; also attach `reference-images/cryo-pod.jpeg` and keep its shape.

```text
A cryogenic sleep pod for one adult, about 2.3 metres long, a capsule leaning back at 50 degrees on two hydraulic rams over a low base. Pearl enamel shell with chamfered edges, plum seals, a thick curved canopy with rounded corners, one small gold coolant coupling with a frosted joint and a braided hose at one side, the small status screen on a post exactly as in the picture. The canopy is frosted thick at the edges and thin in the middle, lit from inside behind the head, showing the dark outline of a sleeper in a padded suit and helmet. Close-ups: the frosted canopy; the gold coupling.

Materials: satin pearl-white enamel, plum-grey seals and upholstery, thin satin-gold coolant lines, dark rubber, brushed steel. Clean, cold and well kept for eleven years: slight wear, no rust, no dirt.

Style: photorealistic model reference sheet for a 3D artist. Plain mid-grey background, soft even light, no dramatic shadows, no scene. The same object in every view, with the same proportions, parts and colours. Views: front, side, three-quarter from the front, three-quarter from behind, and two close-ups of the parts named above. Format: 16:9, highest resolution. No people, no readable words, labels, dimension lines or watermark.
```

### WM2. The operating table, the ring and the lamps

Med-Deck's hero. Also attach the MD2 plate and keep its shapes.

```text
Surgical equipment for a hospital theatre on a space station: a narrow operating table with a padded plum top on one pearl pedestal; an upright white scanner ring 2.4 metres across round it, a softly lit inner edge, a small cradle on its base that holds a card; its small screen exactly as the plate has it; two round surgical lamps with white petals of light on slim jointed pearl arms from the ceiling. Close-ups: the padded top's edge and controls; the card cradle. No blades, no needles, no blood.

Materials: satin pearl-white enamel, plum-grey seals and upholstery, thin satin-gold coolant lines, dark rubber, brushed steel. Clean, cold and well kept for eleven years: slight wear, no rust, no dirt.

Style: photorealistic model reference sheet for a 3D artist. Plain mid-grey background, soft even light, no dramatic shadows, no scene. The same object in every view, with the same proportions, parts and colours. Views: front, side, three-quarter from the front, three-quarter from behind, and two close-ups of the parts named above. Format: 16:9, highest resolution. No people, no readable words, labels, dimension lines or watermark.
```

### WM3. Crane 2 and a propellant tank

Cold Storage's two characters.

```text
A small overhead crane cab 1.8 metres wide with sloping windows, hung from a trolley on a double steel rail, in pearl paint with dark grey steel, a hook and cable beside it. Show it once clean and once swallowed in thick clear ice with long icicles. Beside it, a thick-walled propellant tank 2.4 metres tall, bright orange, a domed top with lifting eyes, steel bands, short bolted feet and a round vent valve with a handwheel, a frost line halfway up. Close-ups: the iced trolley on the rail; the vent valve.

Materials: satin pearl-white enamel, plum-grey seals and upholstery, thin satin-gold coolant lines, dark rubber, brushed steel. Clean, cold and well kept for eleven years: slight wear, no rust, no dirt.

Style: photorealistic model reference sheet for a 3D artist. Plain mid-grey background, soft even light, no dramatic shadows, no scene. The same object in every view, with the same proportions, parts and colours. Views: front, side, three-quarter from the front, three-quarter from behind, and two close-ups of the parts named above. Format: 16:9, highest resolution. No people, no readable words, labels, dimension lines or watermark.
```

### WM4. Ribs, walls and a door

The building kit.

```text
Building parts of a cryogenic vault, side by side: a curved pearl rib with a floor socket, bolted splice and cap; a wall bay of ink-blue padded quilting between two ribs with a plum base and a recessed cornice that holds a thin lavender light line; a clinic wall bay of rounded pearl panels with a chalk-blue line; a length of white coolant main with a sprung bracket and small bellows, and a thin satin-gold line beside it with a frosted bayonet joint; a round-cornered pearl pressure door with thick plum seals and a wide window. Close-ups: the splice and its fasteners; the cornice with the light line.

Materials: satin pearl-white enamel, plum-grey seals and upholstery, thin satin-gold coolant lines, dark rubber, brushed steel. Clean, cold and well kept for eleven years: slight wear, no rust, no dirt.

Style: photorealistic model reference sheet for a 3D artist. Plain mid-grey background, soft even light, no dramatic shadows, no scene. The same object in every view, with the same proportions, parts and colours. Views: front, side, three-quarter from the front, three-quarter from behind, and two close-ups of the parts named above. Format: 16:9, highest resolution. No people, no readable words, labels, dimension lines or watermark.
```

## Surfaces

The game paints its own textures; these are what to match.

### WS1. Pearl enamel

```text
A flat wall of satin pearl-white enamelled steel panels, about 2 by 2 metres in all, panels 60 to 90 centimetres wide with fine even joints, flush captive fasteners at the corners, two access hatches, very slight differences of white between panels, faint polishing swirls, a little yellowed sealant in one joint. No rust, no scratches through the paint.

Style: photorealistic material photograph for a game texture artist, seen exactly face on, lit evenly from all sides, no perspective, no shadows cast from outside the frame, no vignette. The pattern continues past every edge. Format: square, highest resolution. No readable words, no logos, no watermark.
```

### WS2. Ink quilting

```text
Deep ink-blue technical fabric padding, about 1.5 by 1.5 metres, stitched in tall narrow channels with a fine flat seam and small covered buttons at the crossings, slightly satin, soft folds near the seams, dust-free.

Style: photorealistic material photograph for a game texture artist, seen exactly face on, lit evenly from all sides, no perspective, no shadows cast from outside the frame, no vignette. The pattern continues past every edge. Format: square, highest resolution. No readable words, no logos, no watermark.
```

### WS3. Silver bellows

```text
Pleated stainless steel bellows seen face on, about 1.5 by 1.5 metres, deep horizontal folds 15 centimetres apart, soft satin sheen, fine welds along the crests, faint frost in the deepest folds.

Style: photorealistic material photograph for a game texture artist, seen exactly face on, lit evenly from all sides, no perspective, no shadows cast from outside the frame, no vignette. The pattern continues past every edge. Format: square, highest resolution. No readable words, no logos, no watermark.
```

### WS4. Dark clinic floor

```text
Seamless blue-grey resin floor with fine pale and plum flecks, about 2 by 2 metres, satin, one narrow chalk-coloured inlaid line crossing it, faint polished arcs from small wheels.

Style: photorealistic material photograph for a game texture artist, seen exactly face on, lit evenly from all sides, no perspective, no shadows cast from outside the frame, no vignette. The pattern continues past every edge. Format: square, highest resolution. No readable words, no logos, no watermark.
```

### WS5. Freezer wall

```text
Padded pearl freezer panels, about 2 by 2 metres, under hoarfrost: feathery white crystals up to 3 centimetres long along every joint and fastener, thinning to a fine bloom at the middle of each panel, so the panel still shows.

Style: photorealistic material photograph for a game texture artist, seen exactly face on, lit evenly from all sides, no perspective, no shadows cast from outside the frame, no vignette. The pattern continues past every edge. Format: square, highest resolution. No readable words, no logos, no watermark.
```

### WS6. Coolant pipes

```text
A wall run of cryogenic pipework seen face on, about 1.5 by 1.5 metres: four white enamelled coolant pipes 12 centimetres across, two thin satin-gold lines beside them, plain modern clamps and brackets on ink-blue padding, white frost only at two joints.

Style: photorealistic material photograph for a game texture artist, seen exactly face on, lit evenly from all sides, no perspective, no shadows cast from outside the frame, no vignette. The pattern continues past every edge. Format: square, highest resolution. No readable words, no logos, no watermark.
```

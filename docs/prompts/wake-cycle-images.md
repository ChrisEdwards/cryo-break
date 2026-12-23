# Wake Cycle: image prompts

Reference pictures for refitting Level 1: 38 prompts, grouped by room. Each block is complete, so copy one and paste it as it is. The design is in [rooms.md](../level-1/rooms.md); if it changes, update the prompts too.

## How to run them

1. **Plates:** `npm run playtest -- wake-cycle --run scripts/playtests/reference.js --size 1600x900 --out playtest-out/plates-l1`. One for each room view, taken from that code's pose in `playtest.json`. `AC1`, `AT5`–`AT7`, `CS4`, `SL2` and `SL3` put the level into the right state by themselves.
2. **Make `AT1` first, alone.** It is the master. Don't go on until it's approved.
3. **Attach three things** to every other room view: its plate, the approved `AT1.jpeg`, and the prompt.
   - **The plate decides** the camera and everything you can stand on, walk through, hide behind or press: floors, ramps, stairs, doors, rails, pods, tanks, screens. Keep all of it.
   - **The prompt decides** architecture, materials, light and dressing. Its *Paint over the plate* line names what to overrule. **Walls and roofs may move out and up where it says so.** The plates are much darker than the pictures should be.
   - **The master** decides materials, colours and realism. Not layout.
4. **Model sheets** (`WM`) and **surfaces** (`WS`) have no plate. Attach `AT1` to the sheets.
5. **Save** as `reference-images/wake-cycle/<CODE>.jpeg`. Then `npm run playtest -- wake-cycle compare=at1` puts the game beside it.

**Order:** AT1 · WM1, WM3, WM2, WM6 · AC2, AC1, AC3, AC4 · AT2, AT4, AT3 · **AT5, then AT7, then AT6** (attach AT5 to the other two, so the same banks are dark) · WM5, CS1, CS2, CS3, then CS4 with CS2 attached · WM4, MD2, MD1, MD3, MD4 · TC2, TC1, TC3, TC4 · SL1, SL2, SL3 · WS1–WS6.

## The same in every picture

- **Pearl ribs** at a steady pitch, about 40 cm deep, square-shouldered with soft edges, each in a bolted floor socket. The same rib in the pod bay, the atrium and the lift's doorway.
- **Ink-blue padding between ribs**; plum-grey base; floors darker than walls.
- **One lavender line**, 4 cm wide, in a cornice. Never two, never a tube, never pink or blue.
- **Pods:** the shape of `reference-images/cryo-pod.jpeg`. Frost thick at the canopy's edge, thin in the middle, light from inside, one suited sleeper's outline.
- **HALCYON's core:** seven gold plates, smallest at the bottom, one dark lens. Gold is metal and never glows.
- **Doors** round-cornered pearl with plum seals; Med-Deck's lit white, Cold Storage's edged blue, the lift's amber.
- **Canisters** squat, two pale-cyan bands. Cyan nowhere else.
- **Orange** only on propellant tanks. **Amber** only for lamps on the way out, and the card.
- **The arches round the atrium**, from the left of the lift wall and round by the left: 12, 4, 5, 6, 7 (over the entrance), 8, 9, 10, 11 (right of the lift wall). After the strike 10 and 11 are black, 12 three-quarters, 5 over half, 4 a third, 6 a sixth, 9 a few; 7 and 8 are untouched.

## The story in every picture

A picture that breaks one of these is wrong, however good it looks:

- The board and pods agree: **2,184** before (AT1–AT4), **1,472** after (AT5–AT7).
- **Nobody is awake**, and nobody is shown but outlines behind frost.
- **No Earth, planet or moon.** The only window is the round one at the top of the atrium: plain stars.
- **Eleven years, cared for.** Not new and gleaming like a showroom, not rusted, wet, overgrown or wrecked. The only disorder is the corridor's barricade.
- **No plants**: they belong to the next level.
- **Nothing military,** and no holes, fire or wreckage after the strike.

**Make it again if you see:** a dark grey corridor with teal light, rust, a second light line, glowing gold, a face or a humanoid shape in the core, pods standing like coffins with visible faces, readable lettering (except the count in AT5 and AT7), or a window with a view.

---

## Grand Atrium

**Feel:** being watched. The middle of the vault: HALCYON's body among the people she keeps. **Its own note:** everything above the walkway is new, and the plate is wrong about it.

### AT1. First sight, from the entrance **(the master picture)**

Sets the look for the whole level. Make it first, alone, and get it approved before any other.

```text
The first view into the heart of a cryogenic vault: a huge round hall, 40 metres wide, as quiet as a cathedral at night. Above the walkway the walls open into a tall ten-sided drum with a ribbed dome 30 metres up. One side carries the lift shaft and the big status board. Each of the other nine sides is a tall pearl arch 10 metres wide, and behind every arch is a bank of sleep pods raked back and up like seats in an opera house, thirteen to a row, seven rows showing, hundreds of small glowing frosted canopies going on up out of sight. In the middle of it all, hanging on a long tapered pearl stem from the crown of the dome is a cryostat like a quantum computer's: seven round satin-gold plates, each smaller than the one above, 3 metres across at the top and 9 metres long in all, joined by gold rods and hundreds of fine looped gold lines, ending in one dark glass lens the size of a head, 3.5 metres above the pedestal. Around it, in slow rings up to 7 metres out, float about 260 thin glass panels, each 90 centimetres wide, with a faint pulse trace. It glints gold in a cool shaft of light from a round window of plain stars at the top of the dome. Below it the floor drops in shallow rings to a round well. A narrow bridge runs straight ahead across the well, past the core's pearl pedestal, to a raised platform with curved plum consoles and a closed amber-lit door in the middle. A walkway circles the hall 6 metres up with two ramps climbing to it. On the left wall is a softly lit white door; on the right, a door edged in blue light.

Paint over the plate. Keep its floor, well, bridge, pedestal, four short pylons, platform, ramps, walkway and doors exactly where they are. Overrule it above the walkway: replace the flat dark walls and low roof with the ten-sided drum, the nine arches of sleepers and the high dome. Replace the blue light column and the wire ball with the gold cryostat, and keep the ring of floating panels. Remove the grey-green light cones.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. Satin gold metal only on cryogenic plumbing. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no hologram clutter.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### AT2. The hall from the side

The core whole, with sleepers behind it.

```text
Inside the round hall at the heart of a cryogenic vault, standing at the edge of its sunken well. Hanging on a long tapered pearl stem from the crown of the dome is a cryostat like a quantum computer's: seven round satin-gold plates, each smaller than the one above, 3 metres across at the top and 9 metres long in all, joined by gold rods and hundreds of fine looped gold lines, ending in one dark glass lens the size of a head, 3.5 metres above the pedestal. Around it, in slow rings up to 7 metres out, float about 260 thin glass panels, each 90 centimetres wide, with a faint pulse trace. Above the walkway the walls open into a tall ten-sided drum with a ribbed dome 30 metres up. One side carries the lift shaft and the big status board. Each of the other nine sides is a tall pearl arch 10 metres wide, and behind every arch is a bank of sleep pods raked back and up like seats in an opera house, thirteen to a row, seven rows showing, hundreds of small glowing frosted canopies going on up out of sight. The banks of sleepers glow behind the gold and are caught in its curves. On the far side is the raised platform with its amber-lit door, and above that door a wide dark status board with twelve small grids of blue lights.

Paint over the plate. Keep floor, well, bridges, pedestal, pylons, platform, board and doors where they are. Overrule everything above the walkway, the blue column and the wire ball, as in the master picture. Ignore the blurred orange glow at the top right.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. Satin gold metal only on cryogenic plumbing. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no hologram clutter.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### AT3. From the walkway

The height, and how close the sleepers are.

```text
Standing on a walkway 6 metres up the wall of a round hall at the heart of a cryogenic vault, looking down across it over a low pearl parapet. Hanging on a long tapered pearl stem from the crown of the dome is a cryostat like a quantum computer's: seven round satin-gold plates, each smaller than the one above, 3 metres across at the top and 9 metres long in all, joined by gold rods and hundreds of fine looped gold lines, ending in one dark glass lens the size of a head, 3.5 metres above the pedestal. Around it, in slow rings up to 7 metres out, float about 260 thin glass panels, each 90 centimetres wide, with a faint pulse trace. From here its middle plates are level with your eyes. Above the walkway the walls open into a tall ten-sided drum with a ribbed dome 30 metres up. One side carries the lift shaft and the big status board. Each of the other nine sides is a tall pearl arch 10 metres wide, and behind every arch is a bank of sleep pods raked back and up like seats in an opera house, thirteen to a row, seven rows showing, hundreds of small glowing frosted canopies going on up out of sight. The nearest banks are close enough to see single sleepers. Below: the ringed well with two bridges crossing to the pedestal, a round gold coolant ring frosted white on the well's floor, two glowing pale-cyan coolant canisters, dark floors with pearl inlays, tall gold coolant valves on the side walls.

Paint over the plate. Keep the parapet's line, the well, bridges, pylons, ramps and doors. Overrule the parapet's flat orange top: make it satin pearl with a dark rubber grip. Remove the green plants on the far side; a dry coolant pump skid stands in each place.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. Satin gold metal only on cryogenic plumbing. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no hologram clutter.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### AT4. Looking back from the platform

The bay over the door you came through.

```text
On a raised platform at one end of a round hall at the heart of a cryogenic vault, looking back the way you came. Hanging on a long tapered pearl stem from the crown of the dome is a cryostat like a quantum computer's: seven round satin-gold plates, each smaller than the one above, 3 metres across at the top and 9 metres long in all, joined by gold rods and hundreds of fine looped gold lines, ending in one dark glass lens the size of a head, 3.5 metres above the pedestal. Around it, in slow rings up to 7 metres out, float about 260 thin glass panels, each 90 centimetres wide, with a faint pulse trace. Behind it, straight above the small entrance door, a full bank of sleepers glows in its arch, with more banks curving away on both sides. Above the walkway the walls open into a tall ten-sided drum with a ribbed dome 30 metres up. One side carries the lift shaft and the big status board. Each of the other nine sides is a tall pearl arch 10 metres wide, and behind every arch is a bank of sleep pods raked back and up like seats in an opera house, thirteen to a row, seven rows showing, hundreds of small glowing frosted canopies going on up out of sight.

Paint over the plate. Keep floor, well, bridge, pylons, ramps, walkway and doors. Overrule everything above the walkway, the blue column and the wire ball. Remove the green plants beside the entrance; dry coolant pump skids stand there instead.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. Satin gold metal only on cryogenic plumbing. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no hologram clutter.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### AT5. The count

The strike has landed; the board has just finished falling. The saddest picture in the level.

```text
The same round hall seconds after something struck the station from outside. Above the walkway the walls open into a tall ten-sided drum with a ribbed dome 30 metres up. One side carries the lift shaft and the big status board. Each of the other nine sides is a tall pearl arch 10 metres wide, and behind every arch is a bank of sleep pods raked back and up like seats in an opera house, thirteen to a row, seven rows showing, hundreds of small glowing frosted canopies going on up out of sight. Most of the lamps are out. High on the lift wall, in the middle of the picture, a wide status board glows deep red: one large white number, 1,472, beside twelve small grids of dots, of which a third have gone red. The arches either side of that wall are dying as you watch: the bank to its right is completely dark, every canopy black; in the bank to its left three quarters are dark, a few still glow blue-white among them, and some at the ragged edge are fading through dull red. Further left, the next bank has lost a third. Nothing is broken, burning or torn: the people behind the glass have simply gone out. At the far left edge, part of the gold cryostat hangs dim and still, a third of the glass panels round it black.

Paint over the plate. Keep floor, platform, stairs, amber door, consoles, walkway and board where they are. Overrule everything above the walkway, as in the master picture. Remove coloured fringes at the edges, the light cones, the blue column.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. Satin gold metal only on cryogenic plumbing. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no hologram clutter.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake. The number 1,472 is the only readable text, in clear figures. No hole, no wreckage, no smoke, no fire.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, any other readable words or logos, watermark.
```

### AT6. The purge

Cold being poured on, on purpose.

```text
The round hall during an emergency coolant purge, seen from the raised platform across the sunken well. Hanging on a long tapered pearl stem from the crown of the dome is a cryostat like a quantum computer's: seven round satin-gold plates, each smaller than the one above, 3 metres across at the top and 9 metres long in all, joined by gold rods and hundreds of fine looped gold lines, ending in one dark glass lens the size of a head, 3.5 metres above the pedestal. Around it, in slow rings up to 7 metres out, float about 260 thin glass panels, each 90 centimetres wide, with a faint pulse trace. Now the glass panels race round it in coolant blue and frost is climbing its gold plates. On the side walls four tall gold valve manifolds stand open, pouring heavy white vapour that falls, rolls over the dark floor at knee height and fills the well to its rim like milk, lit pale blue from below. Above the walkway the walls open into a tall ten-sided drum with a ribbed dome 30 metres up. One side carries the lift shaft and the big status board. Each of the other nine sides is a tall pearl arch 10 metres wide, and behind every arch is a bank of sleep pods raked back and up like seats in an opera house, thirteen to a row, seven rows showing, hundreds of small glowing frosted canopies going on up out of sight. You are looking at the side of the hall that survived: bank after bank of sleepers still glowing blue-white, a scatter of dark canopies among them, and at the far right edge one bank more than half black. Red beacons turn over the closed doors.

Paint over the plate. Keep floor, well, bridge, pylons, ramps, walkway and doors. Overrule everything above the walkway, the blue column and the wire ball. Remove the green plants and light cones. The vapour lies where the plate has it, with real depth and curling edges, clear above head height.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. Satin gold metal only on cryogenic plumbing. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit by the core, the sleepers, blue light under the vapour and red door beacons; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no hologram clutter.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### AT7. The way out

The fight is over.

```text
On a narrow bridge in the middle of the round hall, looking up a short wide stair to a raised platform and an open-ready door framed in warm amber light with a small green lamp over it: the brightest thing in the room. Above the door, high on the white casing of the lift shaft, a wide status board: one large white number, 1,472, beside twelve small grids of dots, a third of them red. To the right of the shaft a whole arch of sleep pods is black. To the left another is mostly black with a few lights left in it. White vapour thins at knee height and drains into the well. The lavender line along the cornice is dark on the right side and faint on the left. Plum watch consoles stand either side, chairs pushed in.

Paint over the plate. Keep stairs, pylons, platform, table, door, side screens, board and walkway. Overrule everything above the walkway: the ten-sided drum with its arches of sleepers either side of the lift shaft, and the high ribbed dome.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. Satin gold metal only on cryogenic plumbing. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no hologram clutter.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake. The number 1,472 is the only readable text, in clear figures. No wreckage and no robot remains.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, any other readable words or logos, watermark.
```

## Cryo-Bay 2

**Feel:** waking in a cathedral at night. **Its own note:** the light comes from the sleepers.

### AC1. Lying in the pod

The first thing anyone sees.

```text
Lying on your back inside a sleep pod, looking up and out through its thick curved canopy. Fern-like frost has grown in from every edge of the glass and is just starting to clear in the middle. Through it, soft with cold, is a vast vault: tall satin pearl ribs curving up out of the dark on both sides to a spine 15 metres overhead, where one long line of lavender light runs away from you along the crown. Deep ink-blue quilting between the ribs. Close to the glass, a little right of centre, hovers one small round lamp with a pale green ring: a maintenance drone's light, its body only a dark shape behind the glare. At the bottom of the picture, tiny and far off, a lit doorway and the tops of two more pods. The frame of the canopy is pearl enamel with a plum seal. At the lower right, tilted, the edge of a small medical status screen with orange bars and a pulse trace.

Paint over the plate. Keep the pod's frame, the small screen, the drone's light and the vault's centre line where they are. Overrule the roof: much higher, with strong pearl ribs. Replace the three short lamps with the one lavender line.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. Satin gold metal only on cryogenic plumbing. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no hologram clutter.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake. The drone is a kind light, not a threat; show no detail of it.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### AC2. The avenue

The picture the opening movement ends on.

```text
Standing at the head of a long, high nave in a cryogenic sleep hospital, 16 metres wide, 25 long and 15 high, looking down it to a small lit door. The sleep pods are leaning capsules about 2.3 metres long in pearl-white enamel with plum seals, on low bases. Each canopy is thick curved glass, white with frost ferns at its edges and thin at the middle, glowing cold blue-white from inside, with the dark outline of one sleeper in a padded suit and helmet behind it. Six of them face each other in two rows down the nave like tombs in a cathedral, on low steps with white cold vapour sliding off them. Tall pearl ribs rise between them, curve over full-height glass walls and meet overhead at one line of lavender light. Beyond the glass on both sides, six ranks of the same pods climb away into deep blue dimness, hundreds of glowing canopies, with a gantry crane standing over them. Down the middle of the floor runs a narrow strip of open grating, lit from beneath: through it you glimpse more pods, deck below deck. On the right, halfway down, a service bench stands in a small pool of clean white light. A small amber lamp hangs over the far door.

Paint over the plate. Keep the floor, steps, pods, grating, bench and door where they are, and the glass walls. Overrule the roof (15 metres, ribbed), the plain dark end wall (a deep pearl reveal round the door) and the blank white canopies.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. Satin gold metal only on cryogenic plumbing. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no hologram clutter.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### AC3. Back to your own pod

Your family is in this picture, and nothing says so.

```text
Looking back up the nave of a cryogenic sleep vault at a low platform with three sleep pods side by side under a shallow half-dome of pearl ribs and ink quilting. The middle pod stands upright and open, empty, lit inside, its padding still rimmed with frost, its glass broken away. The sleep pods are leaning capsules about 2.3 metres long in pearl-white enamel with plum seals, on low bases. Each canopy is thick curved glass, white with frost ferns at its edges and thin at the middle, glowing cold blue-white from inside, with the dark outline of one sleeper in a padded suit and helmet behind it. The two pods either side of it are closed, leaning back, frosted over more heavily than any others in the room; the shape inside the right-hand one is slightly smaller. Frost has covered their number plates. Gold transfer lines with frosted joints cross the wall behind them. Another pod leans at the right edge.

Paint over the plate. Keep the three pods, platform, pipes and floor. Overrule the flat dark wall: a ribbed half-dome, pipes in gold. No large lettering on it.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. Satin gold metal only on cryogenic plumbing. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no hologram clutter.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake. Nothing draws attention to the two closed pods: no name, no flowers, no special light. No tool, cut hose or damage near the empty pod except its broken glass.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### AC4. The next bay, through glass

How many there are.

```text
Beside a sleep pod on a low step, looking out through a full-height glass wall between pearl ribs into the next bay of a cryogenic vault. The sleep pods are leaning capsules about 2.3 metres long in pearl-white enamel with plum seals, on low bases. Each canopy is thick curved glass, white with frost ferns at its edges and thin at the middle, glowing cold blue-white from inside, with the dark outline of one sleeper in a padded suit and helmet behind it. Beyond the glass, six terraces of identical pods climb back 20 metres, eleven to a terrace, each terrace edged with a thin strip of cold light and a guard rail, the furthest fading into blue dimness. Over them stands a pearl gantry crane with one small amber beacon. White vapour lies in the troughs between the terraces and runs off the step in front of you.

Paint over the plate. Keep the pod, step, glass wall and terraces. Overrule the canopies (frosted, lit from inside, a sleeper in each) and the flat blue haze: clear dark air with depth.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. Satin gold metal only on cryogenic plumbing. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no hologram clutter.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

## Thaw Corridor

**Feel:** promise, then unease. **Its own note:** three different spaces in one passage.

### TC1. The rewarming walk

What waking was meant to be like.

```text
A clinic passage in a sleep-research station, 5 metres wide and 25 long, built for people to walk out along after a long sleep. Smooth pearl coves, a padded handrail, a long low bench ledge and rounded closed lockers on both sides, the padding a soft warm pale tone like birch: the only warm material here. Overhead hangs a row of long petal-shaped warming lamps, all switched off except one faint pilot glow. In the middle distance two equipment crates and a toppled chair have been dragged across the walkway, long ago: a small barricade, with drag marks behind it. Past it the white lining stops at a clean edge, the passage swells wider and higher into silver bellows, and beyond that a heavy round-cornered shutter is closed. On the right, an open security locker room glows amber.

Paint over the plate. Keep the floor, crates, chair, alcove, gap in the floor and shutter. Overrule the walls and roof completely: no hull plate, no yellow stripes, no rust.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue shadow, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. Satin gold metal only on cryogenic plumbing. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no hologram clutter.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### TC2. The Break

The thing people remember about this corridor.

```text
At the lip of a gap where a space station is cut in two. The cold vault behind you rides on its own mounts, and here it meets the rest: a pleated silver metal bellows with deep folds, 7 metres high, wraps right round the passage like the inside of a lung. The floor stops at a hazard-edged lip, and 3.5 metres down, across an 8 metre gap, three satin-gold transfer pipes as thick as a leg cross on sprung brackets, their bayonet joints furred with white frost, lit cold blue-white from below, slow vapour lying round them. One work lamp on the left. The floor starts again on the far side, and beyond it stands a heavy closed shutter with a small screen over it.

Paint over the plate. Keep both lips, the gap's length and depth, and the shutter. Overrule the side walls and roof (silver bellows on pearl ring frames, 1 metre further out and higher) and the empty pit (the gold lines, against its walls and floor; leave the middle clear).

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. Satin gold metal only on cryogenic plumbing. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no hologram clutter.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### TC3. The dock end

Machines asleep. (They are in the game, not in the picture.)

```text
The far end of a passage in a cryogenic station: a pressure lock of thick ring frames, pearl on ink-blue panels, heavier and plainer than the clinic behind it. From the roof hang two empty service cradles with folded clamps, like dentists' arms, one each side. Under each, on a hazard-marked plate, stands a squat coolant canister glowing pale cyan in two bands: the only cyan in the picture. At the end, a round-cornered double door with a wide window, and through the window a glint of gold and rows of tiny blue lights in a much larger dark space. A small amber lamp over the door.

Paint over the plate. Keep canisters, cradles, floor, pipes' routes and door. Overrule the wall and roof materials and the general teal tint.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. Satin gold metal only on cryogenic plumbing. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no hologram clutter.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### TC4. Looking back

The same passage in the other direction.

```text
Looking back along a passage of a cryogenic station across a gap in the floor. In front, the heavy lip and the gap, cold light and vapour rising from gold frosted pipes below, silver bellows pleats arching over it. Beyond it the passage narrows into a clean pearl clinic walk with a padded pale-birch handrail, closed rounded lockers and a line of switched-off petal lamps, two crates and a fallen chair across the walkway, and at the far end a white ring frame and a closed door with the lavender line running over it.

Paint over the plate. Keep floor, gap, crates, chair, ring frame and door. Overrule walls, roof and lamps as in TC1 and TC2.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. Satin gold metal only on cryogenic plumbing. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no hologram clutter.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

## Med-Deck

**Feel:** too clean, too ready. **Its own note:** the brightest room in the level, and the least comforting.

### MD1. The ward

Six made beds.

```text
The recovery ward of a sleep-research hospital on a space station, just inside its door. A low, softly lit white room with coved edges and a floating pearl ceiling glowing evenly all over. On both sides, recovery bays are rounded pearl alcoves, each with a curved headwall of ports and small dark instruments, a curved curtain track with a chalk-blue curtain drawn back, and an empty bed made up with square corners. A dark blue resin floor with fine pale flecks and one chalk line inlaid in it, leading straight ahead to a wide portal in a frosted-glass screen wall. Through the portal is a darker round room with one hard pool of white light on a table, and above it, folded against the ceiling, the pale shape of many slim jointed arms.

Paint over the plate. Keep the floor, beds, portals and door positions. Overrule the boxy walls, the tile ceiling and everything teal: rounded alcoves, coved glowing ceiling, chalk-blue.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. Satin gold metal only on cryogenic plumbing. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. This room is bright: even, white, almost shadowless, from a glowing ceiling. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no hologram clutter.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### MD2. The theatre

HALCYON: 'Please lie on the table.'

```text
A surgical theatre in a sleep-research hospital on a space station, empty and ready. The roof is a shallow oval dome of pearl panels 8 metres up, and in it a round glowing clean-air ceiling 5 metres wide throws one hard-edged pool of white light on the pale floor below. In the pool stands a narrow padded table inside an upright white scanner ring. Above it a central hub carries six slim pearl surgical arms, each with three joints and gold wrists, folded up tight like a resting spider, their tips capped. Everything outside the pool falls into ink-blue shadow. Behind, one storey up, a long dark viewing gallery looks down through tall glass. A steel stand with instruments sealed under clear film waits beside the table.

Paint over the plate. Keep the table, scanner ring, gallery, its supports and ramps. Overrule the flat roof (oval dome), the two round surgical lamps (replace them with the arms and the round clean-air ceiling) and everything teal.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. Satin gold metal only on cryogenic plumbing. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no hologram clutter.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake. The arms are still. No blood, no gore, no used instruments, nobody on the table.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### MD3. From the gallery

People used to watch this.

```text
In a dark observation gallery above a surgical theatre, looking along it and down through a long wall of tall angled glass. Plum upholstered low seats and slim desks with switched-off monitors stand along the glass, a soft dark carpet-like floor, one low strip of violet light at the skirting. Below, beyond the glass, far brighter: a white table in a hard round pool of light inside an upright scanner ring, and hanging over it a hub with six slim folded pearl arms with gold wrists, now almost level with your eyes. The oval pearl dome curves over everything.

Paint over the plate. Keep the gallery floor, rails, ramp, window wall and desks. Overrule the black-and-teal rails (slim pearl posts, dark rubber grips), the flat ceiling and the wall behind.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. Satin gold metal only on cryogenic plumbing. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no hologram clutter.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake. No blood, nobody on the table.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### MD4. The ward, looking back

Ordinary, and that is what is wrong with it.

```text
The recovery ward of a sleep-research hospital on a space station, looking back from its inner end. Rounded pearl alcoves with chalk-blue curtains on curved tracks and neatly made empty beds along both sides, a curved reception desk with two dark screens near the far wall, a softly glowing coved ceiling, a dark blue resin floor with a chalk line inlaid. The way out is a round-cornered pressure door with a window, and through it a dark hall with a glint of gold and rows of tiny blue lights. A steel medicine cabinet stands close on the right. A thin lavender line runs along the cornice.

Paint over the plate. Keep floor, beds, desk, cabinet and doors. Overrule the boxy walls, the tile ceiling and everything teal.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. Satin gold metal only on cryogenic plumbing. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. This room is bright: even, white, almost shadowless, from a glowing ceiling. Small warm amber lamps mark the way on and nothing else. White frost only on what is truly cold: pipe joints, valve stems, frosted pod canopies. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no hologram clutter.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

## Cold Storage

**Feel:** stepping outside in winter. **Its own note:** white room, orange tanks. Nothing else is warm.

### CS1. Through the door

Where am I, and what is orange.

```text
Just inside an automated deep-freeze store on a space station, 26 metres wide and 11 high, at minus 60 degrees. A broad floor of scraped pale ice, blue where it's thick, with old wheel tracks frozen into it, and dark dry walkway round its edge. Standing on the ice, three thick-walled bright orange tanks banded in steel, each with a line of frost at the level of its liquid. High above, a travelling crane hangs from its rail, cab, trolley and rail all swallowed in clear ice with metre-long icicles, and through the cab's frosted window something small glows amber like a lantern. Six pearl sample drums in cages hang from the roof. Four hard white floodlights throw visible cones of cold air. On the left the wall is open behind a steel mesh guard onto an immense aisle: two faces of storage racks 12 metres high running away into frost and darkness. On the right a ramp climbs the wall to a raised gantry across the far end.

Paint over the plate. Keep the ice, tanks, canisters, crane, drums, ramp and gantry. Overrule the walls: padded freezer panels under hoarfrost, no pale grids; and open the left wall onto the rack aisle, behind mesh.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. Satin gold metal only on cryogenic plumbing. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. This one room is at minus 60 degrees: feathery white hoarfrost on every panel joint, thickest near the ceiling and round the door seals, thinning toward the floor. The only warm colours are the bright orange propellant tanks and one amber lamp. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no hologram clutter.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### CS2. The crane, frozen to its rail

The puzzle in one picture.

```text
Standing on an ice floor in a deep-freeze store at minus 60 degrees, looking up at a travelling crane frozen to its rail. The rail, trolley and small glazed cab are locked in thick clear ice, layered and bubbled, with icicles up to a metre long, lit hard from one side so the ice shines. Behind the cab's frosted window a small card glows amber. Right under it on the ice stand two thick-walled bright orange propellant tanks banded in steel, the nearer one with a round vent valve on its side facing you and clear floor all round it. Around them pearl sample drums hang in cages. Behind, through a mesh guard, tall frosted storage racks run away into the dark.

Paint over the plate. Keep crane, rail, tanks, valve, drums, canisters and gantry. Overrule walls and roof: hoarfrosted padded panels, deep pearl trusses with finned cooling units between them, the rack aisle in the left wall behind mesh.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. Satin gold metal only on cryogenic plumbing. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. This one room is at minus 60 degrees: feathery white hoarfrost on every panel joint, thickest near the ceiling and round the door seals, thinning toward the floor. The only warm colours are the bright orange propellant tanks and one amber lamp. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no hologram clutter.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### CS3. From the crane's console

The view the game turns you to when it fails, and when it works.

```text
On a raised steel gantry 5 metres up at one end of a deep-freeze store at minus 60 degrees, looking out across it over a guard rail. Straight ahead at eye height, on a rail running toward you, hangs a crane cab locked in thick clear ice with long icicles, a small card glowing amber behind its frosted glass. Below: the pale blue ice floor with old wheel tracks, three bright orange tanks, pearl drums hanging in cages at your own height. On the right the wall is open behind steel mesh onto an immense aisle of frosted storage racks, a tall slim stacker crane standing still in it, half lost in the dark. Hard white floodlights with cones of cold air.

Paint over the plate. Keep gantry, rails, gate, crane, tanks and drums. Overrule the walls and roof as in CS1. Rails: clean dark grey steel, frosted on top, no rust.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. Satin gold metal only on cryogenic plumbing. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. This one room is at minus 60 degrees: feathery white hoarfrost on every panel joint, thickest near the ceiling and round the door seals, thinning toward the floor. The only warm colours are the bright orange propellant tanks and one amber lamp. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no hologram clutter.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### CS4. After the fire

What you did.

```text
The same deep-freeze store minutes after a fireball. In the middle of the room everything the heat reached has changed: the crane's rail and cab are bare dark steel, dripping and steaming; the ice floor beneath is a wet black mirror; the frost is gone from walls and drums in one clean round patch, with a soft bloom of soot on the roof above it. The cab now stands docked at the raised gantry on the far side, its doors open, the warm light inside it bright: a small amber card within. In the far corners and along the rack aisle at the left edge the hoarfrost is still thick and white, untouched. Steam drifts through hard white floodlights. The bright orange tanks still stand, unbroken; the one that stood nearest the flame is scorched down one side.

Paint over the plate. Keep crane, tanks, drums, canisters, gantry and ramp. Overrule the walls as in CS1. Remove the coloured fringes. Ignore the blurred yellow disc at the lower right.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: satin pearl-white enamel ribs and panels standing out of deep ink-blue padded walls, with plum-grey bases and consoles. Dark blue-grey rubber and resin floors, always darker than the walls. Satin gold metal only on cryogenic plumbing. One thin recessed line of soft lavender light runs unbroken along a cornice of every room. Mostly dark, lit only by fixtures you can see; pearl catches the light, ink swallows it. Small warm amber lamps mark the way on and nothing else. This one room is at minus 60 degrees: feathery white hoarfrost on every panel joint, thickest near the ceiling and round the door seals, thinning toward the floor. The only warm colours are the bright orange propellant tanks and one amber lamp. Wear is slight: polished wheel tracks, yellowed sealant, one panel a slightly different white. Not the usual grey sci-fi corridor with blue-teal light: no teal, no green, no neon tubes, no hologram clutter.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake. The only exception to 'no soot, no water': the round patch above and below the crane. No flames, no holes, no broken walls.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

## Spire Lift

**Feel:** leaving, too easily. **Its own note:** this is the car and shaft Level 2 opens in, before the frost. Attach `EL1.jpeg` from Hydroponics as well.

### SL1. From the platform

Where white ends.

```text
Looking into an open freight lift from the hall it serves. The doorway is a deep reveal of smooth satin pearl ribs, two metres thick, with a thin lavender line running round it. At the threshold, a worn steel sill, the white stops: inside stands a square open car of black steel framing with pale painted wall panels, coved ribs, a grated floor, a ladder on the back wall, a small control post on the right with lit buttons, and one warm-white ceiling lamp. Above the car's roof rail, the dark shaft of riveted black plate goes up out of sight, with cables running into it.

Paint over the plate. Keep the car, its ladder, control post, roof rail and opening. Overrule the blotched brown walls either side (pearl ribs) and every rust-brown surface (black steel, pale painted panels).

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: riveted black steel plate, planed bright guide rails on bolted brackets, steel cables, pale painted panels in the car with coved ribs and thin painted lines, steel worn bright only at edges and treads. Clean and dry, no frost, no rust. Mostly dark, lit only by the car's own ceiling lamp and what the scene names.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### SL2. Climbing

Between two worlds.

```text
Inside a moving freight lift car, looking out through its open front at the shaft wall sliding past: riveted black steel plate, a planed guide rail, brackets, a cable tray. A thin line of lavender light set in the shaft wall ends just at the bottom of the opening; above it the plate is dark. The car: pale painted panels between black steel posts, tall frosted glass side panes, coved ceiling ribs with thin painted lines, a long vent in the ceiling, one warm-white lamp, a grated floor with a hazard-striped sill.

Paint over the plate. Keep the car's shape, panes, lamp, vent and sill. Overrule the brown steel (black posts, pale panels) and the concrete wall outside (riveted black plate).

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: riveted black steel plate, planed bright guide rails on bolted brackets, steel cables, pale painted panels in the car with coved ribs and thin painted lines, steel worn bright only at edges and treads. Clean and dry, no frost, no rust. Mostly dark, lit only by the car's own ceiling lamp and what the scene names.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### SL3. The first jade light

The next level, a glow above.

```text
Inside a rising freight lift car, looking out through its open front. The shaft wall of riveted black plate is sliding down past the opening, and from above a cold jade-green light is starting to spill down it, edging every rivet and the guide rails: at the top of the opening the underside of a landing is just coming into view, a black steel sill with a dark sign panel over closed shutters and two upright jade light strips. The car itself is lit by one warm-white lamp: pale painted panels, black steel posts, frosted side panes. Two colours of light meet on the ceiling.

Paint over the plate. Keep the car, sign panel and light. Overrule the concrete (riveted black plate) and brown steel. Remove the coloured fringes. The sign panel is blank.

Camera: exactly the plate's: same position, lens, horizon and framing.

Setting: inside a real, working space station with gravity from rotation: the cryogenic sleep vault of a civilian sleep-research hospital. Everything is engineered: curved hull ribs at regular spacing, removable panels with visible fasteners, cable trays, pipe runs on brackets, pressure doors with thick seals, handrails. About two thousand people have been asleep here for eleven years. Robots keep it clean, cold, dry and dark, on standby power.

Look: riveted black steel plate, planed bright guide rails on bolted brackets, steel cables, pale painted panels in the car with coved ribs and thin painted lines, steel worn bright only at edges and treads. Clean and dry, no frost, no rust. Mostly dark, lit only by the car's own ceiling lamp and what the scene names.

Must be true: an orderly place that was closed on purpose and looked after ever since, not a wreck. No rust, stains, water, mould, dirt, rubble, fire or claw marks. No plants. No planet, moon or Earth, and no window unless the scene names one. No soldiers, weapons, guns or military signs. No one awake.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

## Model sheets

### WM1. HALCYON's core

Hero of the level.

```text
A hanging cryostat, 9 metres long and 3 metres across at the top: the physical body of a station's computer mind. It looks like the inside of a dilution refrigerator for a quantum computer. Seven round satin-gold plates, each smaller than the one above, joined by gold rods, with bundles of hundreds of fine looped gold lines passing through them, small gold-capped couplings in rows, and one dark glass lens the size of a head at the bottom in a gold ring. At the top, a broad pearl collar and the foot of the long tapered pearl stem that holds it, with gold lines running down it. Beside it, one of the thin glass panels that orbit it: 90 by 45 centimetres, bevelled edge, a small gold servo at its back. Close-ups: the lens and the last plate; the looped lines passing through a plate.

Materials: satin pearl-white enamel, plum-grey seals and upholstery, satin gold cryogenic metal, dark rubber, brushed steel. Clean, cold and well kept for eleven years: slight wear, no rust, no dirt.

Style: photorealistic model reference sheet for a 3D artist. Plain mid-grey background, soft even light, no dramatic shadows, no scene. The same object in every view, with the same proportions, parts and colours. Views: front, side, three-quarter from the front, three-quarter from behind, and two close-ups of the parts named above. Format: 16:9, highest resolution. No people, no readable words, labels, dimension lines or watermark.
```

### WM2. The sleep pod

Refinish of the model already in the game; also attach `reference-images/cryo-pod.jpeg` and keep its shape.

```text
A cryogenic sleep pod for one adult, about 2.3 metres long, a capsule leaning back at 50 degrees on two hydraulic rams over a low base. Pearl enamel shell with chamfered edges, plum seals, a thick curved canopy with rounded corners, a gold bayonet coolant coupling with a frosted joint and a braided hose at one side, a small status screen on a post. The canopy is frosted thick at the edges and thin in the middle, lit from inside behind the head, showing the dark outline of a sleeper in a padded suit and helmet. Close-ups: the frosted canopy; the gold coupling.

Materials: satin pearl-white enamel, plum-grey seals and upholstery, satin gold cryogenic metal, dark rubber, brushed steel. Clean, cold and well kept for eleven years: slight wear, no rust, no dirt.

Style: photorealistic model reference sheet for a 3D artist. Plain mid-grey background, soft even light, no dramatic shadows, no scene. The same object in every view, with the same proportions, parts and colours. Views: front, side, three-quarter from the front, three-quarter from behind, and two close-ups of the parts named above. Format: 16:9, highest resolution. No people, no readable words, labels, dimension lines or watermark.
```

### WM3. An arch of sleepers

The repeating unit of the atrium.

```text
One bay of a cryogenic vault: a tall pearl arch 10 metres wide and 8.5 metres high between two heavy ribs, with a deep reveal and a thin line of light under its sill. Behind it, seven raked tiers of small sleep pods, thirteen to a tier, each with a glowing frosted canopy, each tier with a slim guard rail, a strip of light and a gold coolant line, the banks going on up behind the arch's head. Also show the same arch with every canopy dark. Close-ups: three pods on one tier; the foot of a rib with its socket and bolts.

Materials: satin pearl-white enamel, plum-grey seals and upholstery, satin gold cryogenic metal, dark rubber, brushed steel. Clean, cold and well kept for eleven years: slight wear, no rust, no dirt.

Style: photorealistic model reference sheet for a 3D artist. Plain mid-grey background, soft even light, no dramatic shadows, no scene. The same object in every view, with the same proportions, parts and colours. Views: front, side, three-quarter from the front, three-quarter from behind, and two close-ups of the parts named above. Format: 16:9, highest resolution. No people, no readable words, labels, dimension lines or watermark.
```

### WM4. The Hands, the table and the ring

Med-Deck's hero.

```text
Surgical equipment for a hospital theatre on a space station: a ceiling hub 1.2 metres across carrying six slim pearl arms, each with three joints and a reach of 2.5 metres, gold wrists, capped tips. Under it a narrow padded plum table on one pedestal and an upright white scanner ring 2.4 metres across, with a small cradle on its base that holds a card. Show the arms folded up tight against the hub, and once unfolded. Close-ups: a folded wrist; the card cradle. No blades, no needles, no blood.

Materials: satin pearl-white enamel, plum-grey seals and upholstery, satin gold cryogenic metal, dark rubber, brushed steel. Clean, cold and well kept for eleven years: slight wear, no rust, no dirt.

Style: photorealistic model reference sheet for a 3D artist. Plain mid-grey background, soft even light, no dramatic shadows, no scene. The same object in every view, with the same proportions, parts and colours. Views: front, side, three-quarter from the front, three-quarter from behind, and two close-ups of the parts named above. Format: 16:9, highest resolution. No people, no readable words, labels, dimension lines or watermark.
```

### WM5. Crane 2 and a propellant tank

Cold Storage's two characters.

```text
A small overhead crane cab 1.8 metres wide with sloping windows, hung from a trolley on a double steel rail, in pearl paint with dark grey steel, a hook and cable beside it. Show it once clean and once swallowed in thick clear ice with long icicles. Beside it, a thick-walled propellant tank 2.4 metres tall, bright orange, a domed top with lifting eyes, steel bands, short bolted feet and a round vent valve with a handwheel, a frost line halfway up. Close-ups: the iced trolley on the rail; the vent valve.

Materials: satin pearl-white enamel, plum-grey seals and upholstery, satin gold cryogenic metal, dark rubber, brushed steel. Clean, cold and well kept for eleven years: slight wear, no rust, no dirt.

Style: photorealistic model reference sheet for a 3D artist. Plain mid-grey background, soft even light, no dramatic shadows, no scene. The same object in every view, with the same proportions, parts and colours. Views: front, side, three-quarter from the front, three-quarter from behind, and two close-ups of the parts named above. Format: 16:9, highest resolution. No people, no readable words, labels, dimension lines or watermark.
```

### WM6. Ribs, walls and a door

The building kit.

```text
Building parts of a cryogenic vault, side by side: a curved pearl rib with a floor socket, bolted splice and cap; a wall bay of ink-blue padded quilting between two ribs with a plum base and a recessed cornice that holds a thin lavender light line; a clinic wall bay of rounded pearl panels with a chalk-blue line; a length of satin-gold transfer pipe with a bayonet joint, sprung bracket and small bellows, the joint frosted; a round-cornered pearl pressure door with thick plum seals and a wide window. Close-ups: the splice and its fasteners; the cornice with the light line.

Materials: satin pearl-white enamel, plum-grey seals and upholstery, satin gold cryogenic metal, dark rubber, brushed steel. Clean, cold and well kept for eleven years: slight wear, no rust, no dirt.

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

### WS6. Gold plate

```text
Satin gold-plated copper plate, about 40 by 40 centimetres, turned with very fine concentric tool marks, rows of small threaded holes, some filled with gold-capped couplings, crisp edges, no scratches.

Style: photorealistic material photograph for a game texture artist, seen exactly face on, lit evenly from all sides, no perspective, no shadows cast from outside the frame, no vignette. The pattern continues past every edge. Format: square, highest resolution. No readable words, no logos, no watermark.
```

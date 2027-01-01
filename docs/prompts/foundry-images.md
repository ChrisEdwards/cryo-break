# Foundry: image prompts

Reference pictures for finishing Level 3: 28 room views painted over the blockout, 14 model sheets, 12 surfaces. The rooms follow [the design](../level-3/README.md) and [the dressing notes](../level-3/dressing.md).

**Each picture's text is here once.** The four shared blocks below are added by the script, so a change to the look reaches every prompt:

```sh
node scripts/image-prompt.mjs foundry CF1        # the whole prompt, ready to paste
node scripts/image-prompt.mjs foundry --all playtest-out/l3-prompts   # one file each
```

## How to run them

1. **Plates:** `npm run playtest -- foundry-refit --run scripts/playtests/reference.js --size 1600x900 --out playtest-out/plates-l3`, one for each room view, from that code's pose in `playtest.json`.
2. **CF1 is the master.** Nothing else is painted until it is approved. It gets the Level 1 and 2 masters as a bar for realism, not for style.
   **Approved 2026-12-27**, on the second try. The first came back with concrete-looking walls, a gate at half its size, the loader's bay missing and even grey light. *CF1, corrected* below fixed it by editing that picture with the plate beside it. The shared blocks now say those things for every room.
3. **Attach to every other room view:** its plate, the approved `CF1.jpeg`, and any picture its entry names. The plate decides the camera and everything you stand on, walk through or hide behind. The prompt decides architecture, materials and light. The master decides colour and realism.
4. **Sheets** get the master. **Surfaces** get nothing.
5. **Save** as `reference-images/foundry-refit/<CODE>.jpeg`.

## The same in every picture

- **Hull ring frames:** blue-black steel, 50 cm deep, about 4 m apart, with round lightening holes and bolted splice plates.
- **Wall:** bone-pale ceramic heat-shield blocks, 60 cm square, a steel stud in each, held in slim steel channels. Clean high up, scorched smoky brown near the casting work. A 1.2 m dark steel kick plate at the foot.
- **Floor:** dark steel deck plates about 2 m across with flush bolts, worn bright along the routes.
- **Machines:** dull burnt-orange enamel, chipped to dark primer on the edges, oil in the seams. The paint never glows.
- **Moulds:** soot-black graphite, two bolted halves, bright steel locating pins.
- **People could work here:** the floor that loads cross is bare. Controls, benches and stores back onto a wall, rail or post, with level floor in front. Loads hang from beams over their balance point, pipes and cables run to something at both ends, green starts and red stops. The power has been off for eleven years: nothing drips, ripples or steams.
- **Work lamps:** square white floodlights with a wire guard on a yoke bracket, always visible, always from the side.
- **Rails:** pale galvanised tube, dark rubber top grip, orange kick strip.
- **Amber** is a small caged lamp on the way on, or the amber door. **Blue** is the repair line's door and card, until [the crane walk](../level-3/crane-walk.md) replaces both with a bare steel door. **Cyan** is coolant. Nothing else uses them.

**Make it again if you see:** glowing or molten metal, fire, embers, brick, concrete, stone, a peaked factory roof, daylight, a window onto space or Earth, a teal-and-orange film look, warm fog, rows of identical cone lamps, rust everywhere, a wrecked or abandoned ruin, people, robots, guns, an eyeball or camera-like lens on the satellite, leftover checkerboard, or a moved floor, ramp, door or window.

## Shared text

### SETTING

```text
Setting: the foundry of a real, working orbital space station with gravity from rotation. It cast and machined parts for the station and serviced its satellites, and everything in it was launched in pieces and bolted together: deep curved hull ring frames at a regular pitch, replaceable wall blocks held in steel channels, cable trays, pipe runs on brackets, bolted machine beds, handrails, pressure doors with thick seals. The shift walked out eleven years ago and left the work where it was: a half-loaded cart, tongs on a hook, one mould still under the ladle. Robots have kept it swept since. It has been kept dark and bitterly cold.
```

### LOOK

```text
Look: heavy, handsome and frozen in the middle of a job. Four materials in strong contrast. Bone-pale ceramic heat-shield blocks, 60 cm square, line the walls between blue-black steel hull frames, clean high up and scorched smoky brown near the casting work, so the room is pale where light falls. They are smooth, matte and crisp-edged like the skin of a spacecraft, never concrete or masonry. Big machines wear dull burnt-orange enamel, chipped to dark primer on the edges, with oil in the seams. Moulds and castings are soot-black graphite and grey sand-cast iron. Bright cut steel shines only where a tool, a chain or a wheel has touched it. Dark steel deck plates, worn bright along the routes, always darker than the walls. Light: hard white work floodlights on visible brackets, from the side, one of them clearly the strongest, raking across every surface so that edges shine and big shapes throw long, sharp shadows over the floor and up the walls. Separate pools of light with real blue-black shade between them, never even grey light, yet with enough detail in the shade to see the way. Faint cold haze shows in the beams. Amber marks the way on and nothing else, one or two lamps in a view: small, flat, modern industrial bulkhead lamps behind a wire guard, never lanterns. Hoarfrost and short icicles only where it is truly coldest: coolant joints, the frozen metal, the undersides of steel. Nothing is hot.
```

### TRUE

```text
Must be true: every piece of metal is cold and solid. No glow, no molten metal, no fire, no embers, no sparks. Not a ruin: no rubble, collapse or heavy rust, only honest wear. No brick, concrete, stone or wood construction, no factory roof, no daylight, no window onto space, no planet. A civilian workshop: no weapons, soldiers or military markings.
```

### STYLE

```text
Style: photorealistic environment concept art for a AAA first-person game, the finished quality of a shipped blockbuster: physically believable materials and light, rich layered detail from large shapes down to bolts and tool marks, crisp from near to far, natural contrast with readable shadows, no blown highlights. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, floating items, glowing pickups, hands, weapons, game interface, watermark, and any lettering that is not on the plate.
```

### PLATE

```text
Paint over the attached plate. Its checkerboard is unpainted: replace every square with real construction, down to the last one. The plate's colours are only a builder's code and mean nothing: never carry its teal, blue, white or orange into the painting. Every colour comes from this text and the master picture. Wherever they appear, the casting wheel's rim, the crane, its cab and the ladle are the same dull burnt orange, the moulds are the same round black flasks with bolted lids, and the freight gate is two dark ribbed steel leaves in a pale frame with a worn orange lintel, all exactly as in the master. Keep exactly: the camera, lens, horizon and framing, the outline and height of every floor, ramp, trench, ledge, rail, opening, door and window, and the place and size of every object the text names. Openings and doors stay exactly as large in the picture as on the plate: don't shrink them, move them or leave one out, and never fill a dark opening with wall. Ignore the plate's floating glowing items; leave them out. The attached master picture shows the level's materials, colours, light and realism: match those, not its layout, and don't copy its objects into other rooms. The bridge crane with its cab, the ladle, the wheel and the big extraction hood exist only in the casting hall, and appear only if this text or the plate shows that hall.
```

### SHEET

```text
Style: a photorealistic model sheet for a AAA game artist, in the materials, colours and wear of the attached master picture. Plain mid-grey background, soft even studio light with one harder light from the side, no floor clutter, no text, no labels, no people. Show the complete object large in three-quarter view, then the front, side and back, all the same object to the same scale, then three close-ups of the parts a player will stand beside. True proportions, buildable, every joint, bracket and fastener with a purpose. 16:9, highest resolution. Nothing glows or is hot.
```

### SURFACE

```text
Style: a seamless, tileable texture photograph. Flat, straight-on view of the surface filling the whole square frame, evenly lit with no shadows from outside the frame, no vignette, no perspective, no objects, no lettering. The left edge continues into the right edge and the top into the bottom. Fine, believable detail at every size, with no single mark so strong that it would show as a repeat. Square, highest resolution.
```

---

## Where the pictures are wrong

The blockout wins on every position and size.

- **Colours:** the first CF4 painted the blockout's colour codes: a green wheel, a grey crane, a bright orange gate. The plate text now rules that out.
- **CF1:** the freight gate is too far right and too wide, and the wheel sits a little low. There is one deck on the left wall, not two.
- **IG1:** the gallery has a small monorail hoist and no crane or cab. The space through the right-hand doorway is the low control room, not a hall.
- **RL1:** no handrail along the upper gallery's edge, and the machines hang as high as on the plate. The wooden patterns are finer than this: see FM5.
- **QC1:** the ramp drops 2 m, steeper than it looks here.
- **LB1:** the satellite lost its rocket motor: the bell nozzle belongs at its left end (FM3). The way out is as wide and high as the plate's opening, not a small hatch. Wear: a clean room, not a showroom, so add a few scuffs and tyre marks.
- **FL1:** no ring galleries in the shaft, and the gate opens to the plate's full height.
- **CF5:** the pour and more of the wheel show at the right, as on the plate.
- **CR1:** the window is one sweep of glass with no posts, as in CR2. The way to the gallery shows its tall racks, not store shelves. No icicles inside, and a little more light on the floor.
- **CF2:** no cab over the ladle. The trench is a curved cut round the near side with a ramp at each end, not a full pit.
- **CF6:** the pour leaves the ladle's lip, as in CF1 and CF4, not its underside. One deck on each side.
- **RL3:** no handrail on the gallery's edge. The amber light leaks from a gap behind the third stand, not from a doorway.
- **QC3:** the shadow on the left wall is the ladle's, copied from the master. It should be a basket's.
- **IG2, IG3:** no rail along the rack aisle's edge and no amber lamp on the side wall: amber is only on the way out.
- **RL2, RL5:** the slot through the inside of the bend is open, with no glass, and shows the line on the other side. The bend turns left as on the plate, and there is no rail on the gallery. The amber door shows at the end of the slot.
- **RL4:** a small empty card holder stands in the middle of the bench. No white floodlight: the amber lamp is the only strong light.
- **LB2 wins over LB1** for the satellite itself.
- **TN1:** the dents are the Titan's own steel feet: take their outline from its model, rougher and overlapping, not neat soles.
- **TN2:** the tunnel's lights go out one by one towards the mouth, so the ribs there are black against the hall.
- **CF3:** the shadows on the far wall are the moulds' clean outlines.
- **FL2:** no ring galleries in the shaft, and the gate is one tall clear opening: no beam crosses the view.
- **CB1:** the far side is open to the hall, with the wall several metres off.
- **FM1:** the pour is 9 m from lip to mould, about five people tall, so stretch it. The splash is lower and rounder than here.
- **FM2:** twelve moulds, not eleven.
- **FM4:** the forged double hook is what carries a chassis, so it belongs above it. An empty carrier is the trolley and hook alone, with no walkway on the rail.
- **FM6:** the floodlight is about 60 cm wide and the amber lamp 25 cm, smaller beside the wall than drawn.
- **FM7:** the freight gate is 8 m wide and 12 m high, taller than it is wide.
- **FM9:** the booth is 12 m wide with an open front, as in the blockout.
- **FM10:** no walkway on the basket rail.
- **FM13:** the counterweight hangs behind the platform between two rails on the shaft wall, 7 m wide, and is cast iron, not stone. The platform has no frame of its own.
- **FM8:** the cab is the blockout's: 6 m square with its far side open.
- **FM12:** the window has no posts and its glass is straight up, as in the blockout.
- **Surfaces:** flatten the large pale patches of FS2, FS4 and FS7 when baking, and put scorch and worn paths back by vertex colour where they belong, or they repeat every tile. Leave out FS8's welds (an existing paint surface will do) and FS11's strip of tape. FS10 is too brown: take its grain, not its colour.
- **CR2:** the gate is narrower and further right, and one deck stands off the right-hand wall. The cab hangs from the west end of the girder, not over the ladle.
- **TL1:** no handrails beside the ramp.
- **CF4:** no crane cab in this view (it hangs further west, by the west deck), and the jump platform is drawn twice its size.

## Rooms

### CF1. The casting floor, first sight **(the master)**

Attach: `../hydroponics/TH2.jpeg` and `../wake-cycle/CS1.jpeg`, as a bar for realism and density only.

```text
The first step onto the casting floor of an orbital foundry: a huge oval hall, 74 metres long and 28 metres high, under a dark vault of curved hull frames. One machine fills the middle and it stopped in mid-pour. A casting wheel, a slow steel turntable 18 metres across and waist-high above a man's reach, carries a ring of twelve soot-black moulds like giant bolted flasks. Over it, hung on two thick hanger links from an orange travelling crane that spans the whole hall, a burnt-orange ladle the size of a truck is tipped on its side. From its lip a sheet of silver metal, wide and thin at the top, folded like heavy cloth as it narrows, hangs all the way down into one black mould, frozen solid at the instant it fell. Where it struck, a low ragged crown of splash stands up and a tongue of metal has run over the mould's edge. The silver is dull and dark-skinned with bright torn creases where it cracked as it cooled, and white frost along its folds. It is the brightest, strangest thing in the room: a hard white floodlight on the crane rakes across it from the side. Everything else leads to it.

Behind, the pale tiled walls curve away between blue-black frames, scorched brown nearest the wheel, dim at the top. A boxy orange crane cab hangs from the beam at the upper left. High steel decks with rails cling to the walls. Behind the ladle, across the hall, stands a tall freight gate marked by two small amber lamps. At the left a low hatch leads off. A trench opens in the deck round the wheel's right side. Circular rails and worn tracks in the deck plates ring the wheel. At the edges of the floor stand a few things from the last shift, small against the scale: a cart of black mould halves, a rack of long-handled tongs, a coiled hose.

Overrule only these parts of the plate: the flat dark ceiling becomes a ribbed vault with cable trays and extraction ducts gathered over the wheel; the plain cylinder pour becomes the folded sheet of metal; the crane becomes a real box-girder bridge crane with end trucks and wire ropes.
```

### CF1, corrected

Attach the first CF1, then its plate.

```text
Edit the first attached picture, keeping its orange bridge crane, cab, ladle, folded frozen pour, black moulds, ribbed vault and photorealistic finish. The second attached picture is the plate: a plain checkerboard model of the same hall from the correct camera. Correct these things and nothing else.

1. Framing: match the plate's camera exactly. It is low, near the floor, with a very wide lens. The wheel is smaller and further away, its deck level with the plate's, its left and right edges where the plate has them. The ladle hangs higher above the moulds, as in the plate, so the frozen pour is taller and thinner: a long ragged ribbon of folded metal, falling clear through empty air before it meets the mould.
2. The freight gate behind the pour is huge: 8 metres wide and 12 metres high, reaching as high as the plate's orange panel, two heavy ribbed dark steel leaves in a thick pale frame with a worn orange lintel and one small amber lamp on each side.
3. Between the low hatch on the left and that gate, the wall opens into a black machine bay 10 metres high, exactly where the plate has its dark recess. Deep, unlit and empty, with only the edges of two padded steel arms catching light. It should be a little frightening.
4. The walls are not concrete or masonry. They are clean, bone-white ceramic heat-shield blocks, 60 cm square, smooth and matte like the skin of a spacecraft, crisp-edged, each with one small steel stud, set in slim dark steel channels. Pale and bright where the lamps strike, smoky brown scorching only in soft clouds low down behind the wheel.
5. Light: far more contrast. One hard white floodlight from the right rakes across the ladle and pour, so the metal has brilliant edges and black hollows and throws a long, sharp shadow across the floor and up the left wall. The far wall behind the pour falls into deep blue-black shade, so the silver stands out against darkness. The other lamps make separate pools with real darkness between them. Faint cold haze shows only in the main beam.
6. The splash where the pour meets the mould is a low, smooth, uneven crown with rounded bead ends, not spikes. Handrails are pale galvanised tube, not yellow.
7. The steel floor is worn in broad, bright curved tracks round the wheel, with fine scratches and dull oil-dark patches between, not evenly shiny.

Photorealistic, the finished quality of a shipped AAA game. 16:9, highest resolution, crisp near to far. No people, robots, glowing or molten metal, fire, lettering or checkerboard.
```

### CF2. The wheel from the east deck

```text
Standing on a railed steel deck 6 metres up the wall of the foundry's oval casting hall, looking down across it. From here the machine makes sense: the great turntable with its ring of twelve soot-black moulds, gear teeth round its rim, a drive motor and gearbox in orange at its foot, one mould in the pouring position under the tipped ladle. The frozen pour hangs between them, seen edge-on as a thin twisted sheet of silver. The crane bridge runs away overhead to the far wall. A curved trench cuts round the near side of the wheel with a ramp at each end. Worn bright rings in the deck show where a heavy walking machine has circled the wheel for years. On the far wall, a blue-lit door. To the right, a low hatch, then a black opening 10 metres high, deep and unlit.

The rail across the foreground is pale galvanised tube with a dark rubber grip, frosted underneath, close enough to touch. Floodlights on the far wall silhouette the moulds and rake across the deck plates.

Overrule: the flat ceiling becomes the ribbed vault of the master.
```

### CF3. In the pouring trench

```text
Down in the pouring trench, 3 metres below the foundry floor, close against the casting wheel. On the left the turntable's edge curves overhead like the hull of a ship: a thick steel rim with gear teeth, the bottoms of the black moulds showing over it, and beneath it a drum of dark riveted plate with an inspection hatch and grease lines. The trench floor is grating over a catch pan, splashed with old spilled metal in flat silver puddles, cold and frosted. The right wall is scorched ceramic block, with a drain pipe along its foot. Ahead the trench climbs to the main floor, and high on the pale wall beyond hangs a railed steel deck. The crane's girder crosses above.

Light falls in from above in hard white slabs between the moulds, leaving their shadows down the right-hand wall. It is tight but clearly wide enough to run through, with nothing on the floor to trip on.
```

### CF4. From the blue door

```text
The casting hall from its west side. The wheel and its ring of soot-black moulds stand square in the middle of the picture, with the tipped burnt-orange ladle above and the frozen silver pour falling between them, lit hard from the right so that every fold has a bright edge and a black hollow. On the left, across a wide empty floor of worn deck plates, the tall freight gate: two heavy leaves in dark steel with a pale frame, two small amber lamps, and beside it a warning strip of worn orange. On the right a trench runs under the wheel, and further right a low round jump platform is set flush in the deck, a steel ring with cyan coolant light in a thin gap round its edge.

The hall's pale tiled walls curve right round behind, broken by blue-black frames, pipe risers and a long low window with a dark room behind it. Overrule: the flat ceiling becomes the ribbed vault of the master.
```

### CF5. Back again, out of the tunnel

```text
The same casting hall seen again from its darkest corner, just outside a low service hatch. It should feel as if something has changed. On the left, close by, the wall opens into a machine bay 10 metres high, black inside: a parking bay for a giant walking loader, empty, its padded steel shoulders and charging arms still swung open, scuffed bright at the height of huge feet and hands. A few metres further on stands the tall freight gate with its two small amber lamps, the way out. On the right the tipped ladle looms overhead, much closer than before, its scorched orange belly and frozen silver lip catching a hard white light, with the wheel of black moulds beneath.

Between here and the gate there is only open floor, deck plates polished by enormous footfalls, and one long shadow lying across them from the bay. Lower the light in the near corner; keep the gate clear and inviting beyond it. Overrule: the flat ceiling becomes the ribbed vault of the master.
```

### CF6. From the lift gate

```text
The casting hall from its north wall, with the freight gate behind you. The ladle is almost overhead, seen from below and behind: a huge scorched orange bucket in a forged steel yoke with its tilting gearbox on one side, soot running down from the lip, slag frozen in drips under its rim. Beyond it the frozen pour drops to the wheel. To the right the orange crane cab hangs from the girder, dark behind its windows. On the far right a railed deck clings to the wall over a door with a blue-lit frame. On the left another high deck throws a hard shadow down the pale tiles.

The light comes from beyond the machine, so the ladle and the moulds are dark shapes with bright rims, and the floor between shines in long wet-looking reflections on worn steel. Overrule: the flat ceiling becomes the ribbed vault of the master.
```

### QC1. The quench channel, first view

```text
The first room of an orbital foundry, just up from a maintenance shaft: a tall, winding channel where fresh castings were once lowered into water to cool. The deck runs ahead and slopes down round a bend to the left of a tall curved wall. The lower half of the walls is stained by old water: a pale mineral tide line, then dark. Frozen spray clings to the outer wall in a thick white fan, stopped as it splashed, beside a tipped wire basket as big as a car, hanging on chains from a rail in the roof, still holding a few grey castings. Through the gap at the bend you see the next stretch: a steel grating crossing overhead, lit from above so its slats are black against white, and beyond it a fat coolant pipe with frost on its joints.

A single hard white strip of light behind the basket picks out the edge of the ice. The rest is deep blue-black shade and pale tile. The running line down the middle is wide and clear. Overrule: the flat ceiling becomes curved hull frames with the basket's overhead rail; the basket and ice stand only against the left-hand wall, never on the floor ahead.
```

### QC1, corrected

Attach the first QC1, then its plate.

```text
Edit the first attached picture, keeping its walls, tide marks, curved hull frames, orange overhead rail, frozen spray, steel floor, light and photorealistic finish. The second attached picture is the plate: a plain checkerboard model of the same channel from the correct camera. Its colours are only a code. Correct these things and nothing else.

1. The hanging basket is welded from straight, thick steel rod in a square open grid inside a heavy rolled steel rim, like an industrial heat-treatment basket, scorched dark and worn bright on the edges. Not woven, not wicker, no rope-like binding. Same place, size and tilt, still holding a few rough grey castings.
2. The crossing overhead is a thin open steel grating with no handrails, lit from above, so that its slats show as black lines against white light and a person's feet on it would be seen from below. Its height and width are the plate's. Beyond it, level across the passage, runs the frosted silver coolant pipe with one worn orange bolted collar in its middle, as on the plate.
3. The floor slopes down where the plate's does: a ribbed steel ramp starts just before the bend and drops two metres to the next stretch.
4. Only one amber lamp, far down the passage: a small, modern, flat industrial bulkhead lamp behind a wire guard. Remove the others. No lanterns.

Photorealistic, the finished quality of a shipped AAA game. 16:9, highest resolution, crisp near to far. No people, robots, lettering or checkerboard.
```

### QC2. Under the coolant pipe

```text
Down in the foundry's frozen quench trench. Right across the passage at head height and above runs a coolant pipe a metre thick, wrapped in dented silver lagging, heavy with frost, dripping short icicles. In its middle is the thing to look at: a bolted collar joint in worn orange with a ring of bright steel nuts and a frosted pressure gauge, a thin crack of cyan light round its seal and white cold vapour rolling off it. The dark space behind the collar is left empty, so it stands out like a target. Beyond it the channel narrows between tall tiled walls and climbs a ramp towards a small amber-lit doorway.

The floor is steel grating over a shallow sheet of clear ice, with drain slots. Work rails, chain hoists and a hanging hook line the left wall above head height. Hard white light from the far right, cyan only at the collar. Overrule: the flat ceiling becomes curved hull frames and pipe runs.
```

### QC3. The climb out

```text
Looking up a long steel ramp out of the quench channel. Tall pale tiled walls lean in on both sides between blue-black hull frames, tide-marked and frosted at the foot, clean and dry at the top. The ramp is ribbed steel with a worn bright path up its middle and a row of drain slots. At the top, small and welcoming, an open doorway with a thick rubber seal and one amber lamp above it, and past it the dim low light of a control room. Overhead a rail carries empty quench baskets, one behind another, up and out of the picture.

The light falls in bars from floodlights high on the right wall, so the ramp is striped bright and dark all the way up. Overrule: the flat ceiling becomes hull frames and the basket rail.
```

### CR1. The control room

```text
A low, wide, quiet control room overlooking a foundry hall, only 3.6 metres high, curved like a ship's bridge. After the bare steel outside this is where people sat: rubber floor, padded dark ceiling panels with small round downlights mostly off, a curved bank of consoles in pale enamel and worn orange with real switches, levers and dead gauges, high-backed chairs pushed away in a hurry, a flask and a glove left on a ledge. The low block in the middle of the plate is a planning table: a waist-high steel model of the casting wheel under a scratched glass top. A long window follows the curve of the right-hand wall, floor of the hall beyond, the ring of black moulds just showing above its sill. On the left an opening leads through to a store.

Instrument light only: a few dim white console lamps still on standby, one small amber lamp by the opening, and cold white light spilling in through the window from the hall, laying the window frame's shadow over the floor. The room is dark so that the window wins. Overrule: the flat ceiling becomes the padded panels.
```

### CR2. The window

Attach CF1 and CF4.

```text
The view through a control room's long curved window, down across the foundry's casting hall. It must show three things clearly. First, the frozen pour: the burnt-orange ladle tipped under its crane at upper left, silver metal hanging from its lip into the ring of black moulds. Second, straight across the hall, the tall freight gate with its two small amber lamps, lit by one hard white floodlight so that its frame and heavy leaves are the clearest shape on the far wall. Third, the wide empty floor between, deck plates polished in a broad curved track by something very heavy. A high railed deck stands off the wall on the right.

The window is one clean sweep of thick glass with no posts, so nothing blocks the view, set in a deep dark rubber-edged frame that follows the curve; frost only in its far corners. The sill is pale worn enamel with a line of old switches. The room itself is almost black. Overrule: the hall's flat ceiling becomes the ribbed vault of the master.
```

### IG1. The ingot gallery

```text
Standing in the doorway between a control room and a long, tall, curving gallery where a foundry sorted its metal. Down the left side, following the curve, stand ten tall steel racks, each one packed with sawn metal bars stacked end-on: hundreds of round, square and hexagonal ends, each cut face polished bright with fine saw rings, in steel, copper-grey and dark iron. Every rack differs: some full, some half empty with bars slipped sideways, one holding a single huge billet. A light on each rack rakes across the cut ends, so they glitter one after another round the bend. A sunken trench with a loading track runs down the middle. At the far end, small but unmistakable, a crane operator's booth on the platform glows cool blue inside, against a matte dark wall.

On the right, past a thick door post, the curved window of the control room looks into a much larger dim hall. Overrule: the flat ceiling becomes hull frames with a monorail hoist hanging over the trench, its hook at rest; the plate's plain blocks become the racks, same places and size.
```

### IG2. The loading trench

```text
Down in a sunken loading trench, 3 metres deep, between the racks of an ingot gallery. The walls are dark steel plate with rubber bumpers scarred by years of carts, a cable tray and a hose along the left. Two narrow rails run in the floor, worn to mirrors. Above the left edge the racks tower up, their sawn bar ends glittering in the raking light, some reaching out over the edge. Ahead a ribbed ramp climbs up and out to the crane booth, its window glowing cool blue under a worn orange beam: the brightest thing in view, exactly where the plate shows it.

A low steel cart loaded with three grey billets stands tight against the left wall well before the ramp, leaving the way clear. Light comes in from the left between the racks, in stripes across the right-hand wall. Overrule: the flat ceiling becomes hull frames and the monorail hoist.
```

### IG3. The rack aisle

```text
Walking the upper aisle of a curved ingot gallery, right beside the racks. On the left, close enough to touch, the nearest rack: heavy blue-black uprights, orange arms with rubber pads, and bars of metal as thick as a leg, their sawn ends polished with fine curved saw marks, a dab of old paint on each. The next racks repeat away round the bend, no two filled alike. On the right the floor drops into the loading trench, its edge marked by a worn orange lip. Beyond the trench rises a tall wall of pale heat-shield tile between blue-black frames, with a long pipe run and a crane rail along it. At the end the operator's booth glows cool blue behind glass, with a dark matte wall behind it.

Hard light rakes along the cut faces from the far end, so each rack is a bank of bright coins against black. Overrule: the flat ceiling becomes hull frames and the monorail hoist.
```

### TL1. The tool crib's issue arch

```text
The entrance to a foundry's tool crib, a low fan-shaped vault where tools were handed out. You look straight in through a thick door frame. A few steps inside, two worn orange posts and a curved steel head form an issue arch across the way: a tool cradle hangs from the middle of it, padded clamps open and empty, brass fittings and a coiled frosted hose, with cold white light and a little cyan vapour falling round it from a nozzle ring above. Behind, both side walls curve away covered in a tool board: dark perforated steel with hundreds of tools in shallow fitted pockets, wrenches, calipers, tongs, steel dies in matched pairs, each outlined in white paint, everything in its place but a few empty outlines. Straight ahead, a low opening leads down to the vast dim casting hall.

Warm-white strip lights are tucked under the shelves, so brass and steel shine out of the dark; the arch is the brightest thing. The way through the arch is wide open. Overrule: the flat ceiling becomes a low ribbed steel vault; the plate's floating gun and its ring are left out: the cradle is empty.
```

### TL2. Looking back up the crib

```text
Looking back up a broad ramp into a foundry's tool crib from its lower end. The ramp is ribbed dark steel, worn bright up the middle. Both side walls lean away, lined with tool boards behind steel mesh, deep drawers with brass label holders, racks of long-handled ladles and tongs, and a workbench folded flat against the wall on the right. At the top the orange issue arch stands in the doorway with its empty cradle, and past it a glimpse of tall racks of sawn metal bars in cold light.

The light comes from the top of the ramp and slides down it, catching brass and the edges of the drawers. Nothing stands on the ramp. Overrule: the flat ceiling becomes a low ribbed steel vault.
```

### RL1. The repair line splits

```text
The start of a foundry's repair line: a tall curved hall, 13 metres high, where walking machines were hung up and stripped. Overhead a heavy conveyor rail curves away into the distance, and from it hang the bodies being repaired: first a bare loader chassis as big as a van, headless and armless, burnt orange, its panels off and wiring looms hanging, then another beyond, and another. Empty hook carriers with blackened forged hooks hang either side. Under them the floor divides. On the left a ramp climbs to an upper gallery, where huge pale wooden shapes stand against the wall. In the middle the deck slopes down into a low lane that runs under the hanging machines round the bend. On the right a smooth pale tiled wall curves away.

White strips of light run along the conveyor and shine down through the chassis, throwing their shadows on the lane. Overrule: the flat ceiling becomes steel trusses carrying the conveyor; the plate's plain blocks are the chassis, its thin posts the hook carriers.
```

### RL2. Under the hanging machines

```text
In the low lane of a foundry's repair line, looking up and along it as it curves. Stripped loader bodies the size of vans hang nose to tail just overhead from the conveyor, seen from beneath: burnt-orange frames, open bellies with bundled hoses and bright hydraulic rods, one with a new steel plate clamped on and half its bolts in. Chains and forged hooks hang between them, higher than a player's jump. The left wall is dark plate under the edge of an upper gallery. On the right a long low window cut into the inside of the bend looks across an unlit gap at another stretch of the line, and at its far end a sliver of clean white light shows from a room not yet reached.

The lane's floor is oil-dark steel with drip trays set flush and a worn bright path. White strip lights above the machines break into bars between them. Nothing stands in the lane. Overrule: the flat ceiling becomes trusses and conveyor.
```

### RL3. The pattern store

```text
The upper gallery of a foundry's repair line, used as its pattern store. Along the left wall stand giant wooden patterns, the master shapes from which moulds were made: laminated honey-pale timber, beautifully jointed, sealed with worn amber-brown varnish and black at the edges. The nearest is a pair of curved fingers taller than a person, on a wooden base: one half of an enormous machine's grab. Beyond it a gear wheel two metres across, a segmented pipe elbow, another pair of fingers, smaller and further away round the bend, each on its own steel stand, strapped to the wall. Tool marks, dowels and glue lines show in the raking light. Behind the third stand, a gap in the wall where a thread of warm amber light leaks out.

On the right the gallery's edge drops to the low lane, and level with your eyes hang the stripped orange loader bodies, a finished steel copy of the same grab bolted to one of them. The way ahead is wide and clear. The wood is the one warm material in the whole foundry. Overrule: the flat ceiling becomes trusses and conveyor; the tall right-hand block is a hanging chassis.
```

### RL4. The pattern loft

```text
A narrow storage loft hidden behind a foundry's pattern store. Shelves on both sides from floor to roof, crammed with small wooden patterns: cogs, handles, valve bodies, pipe bends, hundreds of them, pale laminated timber with brown varnish, each on its peg, dust and frost on the upper shelves. At the far end a pattern maker's bench fills the end wall: a vice, chisels in a rack, a half-carved shape under a clamp, curled shavings, and a single caged amber lamp left burning over it. Its light runs down the aisle and picks out every rounded edge. In the middle of the bench, right under the lamp, is a small empty steel card holder.

It should feel like finding someone's private place. The aisle floor is clear steel plate and leads straight to the bench. Overrule: bring the roof down to about 4 metres above the floor, in dark ribbed steel with a rail and a small hoist.
```

### RL5. The amber door

```text
The end of a foundry's repair line. A tall curved hall narrows to a heavy pressure door in the end wall: two steel leaves in worn amber-yellow enamel in a thick pale frame with a black rubber seal, amber lamps either side and a small card reader at hand height on the right. Shut. Amber light lies on the floor in front. The walls are pale heat-shield tile between blue-black frames; the end of the overhead conveyor turns back on itself above, with one empty hook hanging still. On the right a long low window is cut through the inside of the bend, deep dark beyond it.

A cart with a stripped machine joint under a sheet stands against the left wall. The floor is worn bright up to the door and stops there. Overrule: the flat ceiling becomes trusses and the conveyor's return loop; the plain orange panel is the door.
```

### LB1. The last bay

```text
A round, quiet inspection room, 21 metres across and 10 high, unlike anything else in the foundry: clean, white and still. In the middle on a low round turntable, in a padded service cradle, lies a satellite the size of a small van, half taken apart. A boxy body wrapped in crinkled silver-gold foil with two panels off, showing neat trays of electronics; at its left end a small rocket motor with a bell nozzle; one dark-blue solar wing folded in a stack on top, the other taken off and standing on a trestle behind; a shallow white dish antenna; at its right end a plain flat square sensor window under a dust cover. Over it hangs an inspection hood, a wide shallow white dome with a ring of soft white lights, the brightest thing in the level. Beside the cradle a bench screen on an arm and, in front, the plate's sign, copied exactly: its place, its size and its two lines of lettering, WEATHER SAT · UNIT 0412 and RETURNED FOR SERVICE.

Around the walls: smooth pale panels between slim frames, tool trolleys squared away, folded clean covers, coiled test leads, one lead running across to the cradle. On the right a shut hatch in worn orange. Pale resin floor with a faint ring of tyre marks. It should feel like an operating theatre for one patient. No eye, no camera lens, no face: it must read at once as an ordinary weather satellite.
```

### LB1, corrected

Attach the first LB1, then its plate.

```text
Edit the first attached picture, keeping the satellite, its cradle, the round white inspection hood, the camera, the shape of the room and the photorealistic finish. The second attached picture is the plate: a plain checkerboard model of the same room. Its colours are only a code. The room looks like the rest of the foundry, and it must not: after dark, dirty halls this is a clean, white, silent room, like an operating theatre for one patient. Correct these things and nothing else.

1. Walls: tall, smooth, softly satin white panels two metres wide with rounded edges and thin dark rubber joints, between slim pale grey frames. No small tiles, no studs, no scorching, no dirt.
2. Floor: seamless pale grey-white resin, clean, softly reflecting the ring of light, with one thin dark guide circle round the turntable and faint tyre marks. No steel plates.
3. Roof: a shallow white dome of smooth panels rising to the hood, with the ducts and cables hidden behind it. The hood hangs from one clean white column.
4. Light: the hood is the only strong light, soft and white, pooling on the satellite and the floor round it and fading to a quiet pale grey-blue at the walls. Remove both wall floodlights and their beams.
5. The satellite is the only thing with rich colour and detail: gold and silver foil, blue solar cells. The dish sits low, and at its right end is a plain flat square sensor window half under a white cloth cover. No round lens.
6. The bench screen on its arm shows the plate's heat picture: a cold dark grey room with one small bright warm standing human figure.
7. The sign stands where the plate has it, with exactly two lines, spelled correctly: WEATHER SAT · UNIT 0412 and below it RETURNED FOR SERVICE.
8. Keep only two tool trolleys, squared away against the wall, and the solar wing on its trestle. The opening on the right is a shut, low hatch in worn orange.

Photorealistic, the finished quality of a shipped AAA game. 16:9, highest resolution, crisp near to far. No people, robots or checkerboard.
```

### LB1 and LB2, corrected again

Chris after playing: "The sign about the satellite is unrealistic. And I have no idea what the little person picture is for." Attach the approved LB1, then the same for LB2.

```text
Edit the attached picture, keeping everything about it: the room, the satellite, cradle, hood, trolleys, light, camera and photorealistic finish. Change only these two things.

1. Remove the big black and yellow sign in front of the satellite completely. Nothing stands on the turntable but the cradle. In its place, a real workshop's paperwork: an ordinary clipboard with a creased white work order hangs by its clip from the near side of the cradle, and a small red cloth service tag is tied to the open panel. The paper's print is too small to read.
2. The monitor on the arm no longer shows a person. It is an ordinary, slightly scuffed service terminal, showing a plain work order: a pale grey page with a heading bar, a small line drawing of the satellite, and a short column of tick boxes, most of them ticked. Muted, dim, nothing glowing or dramatic, and no picture of a person or heat.

Photorealistic, the finished quality of a shipped AAA game. 16:9, highest resolution, crisp near to far. No people, robots, signs, or large lettering.
```

### LB2. The satellite, close

Attach LB1.

```text
Close to a satellite on its service cradle, under a wide white inspection hood. Every part is real: foil blankets of crinkled silver-gold film taped at the seams, one corner peeled back; an open bay with circuit trays, white cable looms tied every few centimetres, a red-tagged connector hanging loose; a small rocket motor with a scorched bell nozzle at the left; blue-black solar cells folded in a neat stack on top; a white dish on a short mast; at the right end a plain flat square sensor window, dark glass in a machined ring with a cloth cover half drawn off. The cradle holds it on two padded orange saddles over a pale round turntable.

Copy two screens exactly from the plate, same place and size: the sign in front with its two lines, WEATHER SAT · UNIT 0412 and RETURNED FOR SERVICE, and the bench screen on its arm at the right, which shows a heat picture: a cold grey room with one bright warm standing human figure in it. The room round it is smooth white panels and pale resin floor, exactly as in the attached picture of the room, with none of the foundry's tiles, dark steel plates or dirt. Soft white light from the hood, quiet pale shade on the walls beyond. No eye, no round camera lens, no weapon.
```

### TN1. The tunnel under the loader's bay

```text
A low service tunnel under a foundry hall, 4 metres high, curving away to the right. It runs beneath the parking bay of a giant walking machine, and you can tell: the roof is thick steel plate on deep ribs, dented downwards in the pattern of huge feet, with rubber dampers and coil springs between plate and wall, and dust and frost shaken loose along the seams. Pipes, cable trays and a drain run along the left wall; on the right, pale panels with a handrail. Short white tube lights are set inside every second rib; the nearest is out. Ahead the floor starts to rise into brighter light.

Narrow, cold and close, but wide enough to run. Blue-black, bone-white and one small amber lamp at the bend. Overrule: the flat ceiling becomes the ribbed plate.
```

### TN2. The way back up

```text
Looking up a steep steel ramp to the open mouth of a service tunnel where it comes out into the foundry's great casting hall. The ribs of the tunnel frame the view like a throat, their white lights dying one by one towards the top. Beyond the mouth, hard white light and cold haze, a slice of pale curved wall and the dark underside of a high steel deck. The floor of the ramp is ribbed steel, scuffed and dented, with frost in the corners. The light comes from outside and above, so everything inside is a black outline with a bright edge.

Leave the bright opening completely empty: this is where something will step into the light. Overrule: the flat ceiling becomes ribbed plate.
```

### FL1. The freight lift

```text
The open gate of a foundry's freight lift, seen from the hall. The gateway is a massive pale steel frame with a worn orange lintel and thick guide shoes, two small amber lamps, the two heavy leaves slid back into the walls. Inside is a round shaft, 20 metres across, rising out of sight. A round steel platform fills its floor, ribbed deck and orange rim, inside an open cage of slim uprights. Behind the platform, between two tall guide rails, hangs a counterweight: a stack of battered cast-iron slabs, each as big as a car and dented at the corners, on eight wire ropes that go straight up into the dark. On the left of the platform stands a tall brake lever in a worn orange housing.

Lamps climb the shaft wall in a rising line, each lighting a ring of pale tile and a hull frame, getting smaller and smaller. It should look slow, simple and enormously strong, and it goes up. Overrule: the orange tubes of the plate are the frame and lintel; the thin posts are the counterweight's guide rails.
```

### FL2. From the platform, looking back

Attach CF1.

```text
Standing on a foundry's round freight lift platform and looking back out through its tall open gate. The gate frames one last view like a picture in a dark room: the tipped burnt-orange ladle, the frozen fall of silver metal, the ring of black moulds, in hard white light and cold haze. Inside, the shaft wall curves away on both sides in pale scorched tile between blue-black frames, in deep shade, with cable runs, a ladder and one white lamp low on the left. The platform's ribbed steel deck fills the foreground with its worn orange rim.

Overrule: nothing else; keep the gate's opening and the view through it exactly as in the plate.
```

### CB1. The crane cab

```text
Inside the cab of a foundry's overhead crane, 16 metres above the hall: a secret place, small, square and open at the far side. A worn seat with a folded blanket, two banks of brass-tipped levers, a row of enamel mugs on hooks, a pencil sketch of the crane taped to the panel with no writing on it, frost on the inside of the side windows. Walls of dented orange plate with rivet lines and padded corners. Ahead, past the open edge, the hall's pale tiled wall curves by, and overhead passes the crane's great box girder.

One small white lamp over the levers and cold light from the hall outside. Overrule: the plate's plain side walls become the cab's steel walls with narrow frosted windows that you can't see down through; the floor stays clear.
```

---

## Model sheets

### FM1. The ladle and the frozen pour

```text
A foundry ladle, stopped in the middle of a pour and frozen solid. The ladle: a riveted steel bucket 3.8 metres across and 6 metres tall in dull burnt-orange enamel, scorched black round the lip, lined with pale ceramic block 20 cm thick, tipped forward in a forged steel yoke with trunnion bearings and a big enclosed tilting gearbox with a handwheel on one side, two thick hanger links up to a crane hook block. Slag hangs in frozen drips under the lip, soot runs down the side. The pour: a sheet of metal 2 metres wide and a few centimetres thin at the lip, folding and narrowing like a bolt of heavy cloth as it falls 9 metres, twisted once, with a torn hole, ragged edges, and bright silver cracks in a dull dark skin. At the bottom a low uneven crown of splash and a tongue of metal that ran over a black mould's edge. White frost lies along the folds. Close-ups: the lip and the start of the sheet; the middle of the sheet with its folds and tear; the splash and overrun. A plain human figure in grey beside it for scale.
```

### FM2. The casting wheel and its moulds

```text
A foundry casting wheel: a slow steel turntable 18 metres across and 2.6 metres high, on a riveted drum with bearing pads, coarse gear teeth round the rim, driven by an orange motor and gearbox. On its deck twelve moulds in a ring, each a soot-black graphite flask 2.6 metres across and 1.3 metres high in two halves, clamped by hinged steel bolts with bright locating pins, a pouring cup on top, and a number stamped as notches. One mould open, showing a grey casting inside; one with metal run down its side. Cooling pipes and spray bars on pale brackets beneath. Close-ups: gear teeth and drive pinion; a mould's clamp and pouring cup; the drum's inspection hatch and grease lines. A plain grey human figure for scale.
```

### FM3. The satellite on its cradle

```text
A weather satellite in for service, 4 metres long. A boxy body wrapped in crinkled silver-gold insulating foil, taped at the seams; one side panel off, showing circuit trays and tied white cable looms; a small rocket motor with a bell nozzle at one end and four tiny thrusters; at the other end a plain flat square sensor window of dark glass in a machined ring, half under a cloth cover; one blue-black solar wing folded in a stack on top, the other removed and standing on a trestle; a shallow white dish on a short mast; two whip antennas folded down. It lies on two padded, worn orange saddles on a low round pale turntable. No eye, no spherical lens, no weapon. Close-ups: the open electronics bay; the foil seam and motor mount; the sensor window with its cover.
```

### FM4. Hanging loader chassis and hook carrier

```text
Parts of a foundry's repair conveyor. First: the stripped body of a heavy walking loader, 4.6 metres long, hanging from an overhead rail: a burnt-orange welded frame with rounded armour mounts, open belly with bundled hoses, bright hydraulic rods, empty shoulder sockets with rag stuffed in, one new bare-steel plate clamped on. Second: the hook carrier that holds it: a four-wheeled trolley on a curved I-beam rail with a chain drive, a swivel, and a blackened forged double hook. Third: an empty carrier. Close-ups: trolley wheels on the rail; the empty shoulder socket; the forged hook, its throat polished by use.
```

### FM5. The wooden patterns

```text
Five giant wooden foundry patterns, the master shapes for making moulds, on steel stands: a pair of curved machine fingers 2.6 metres tall on a wooden base; a gear wheel 2 metres across; a segmented pipe elbow; a loader's shoulder housing in two halves with dowel pins; a tall turbine blade. Laminated honey-pale timber in clearly visible layers, worn amber-brown varnish, blackened edges, dowels, glue lines, plane and chisel marks, hand-carved fillets, a lifting eye on each. Also a shelf unit crammed with thirty small wooden patterns, and a pattern maker's bench with a vice, chisels and a small empty steel card holder under a caged amber lamp. Close-ups: laminations and dowels; the fingertip; the bench.
```

### FM6. The building kit

```text
The repeating construction parts of an orbital foundry, laid out as separate modules: a curved hull ring frame in blue-black steel, 50 cm deep, with round lightening holes and bolted splice plates; a wall bay 4 metres wide and 4 high of bone-pale 60 cm ceramic heat-shield blocks in slim steel channels, a stud in each, with a 1.2 metre dark steel kick plate; the same bay scorched smoky brown; a corner piece; a dark steel deck plate section with flush bolts and a drain slot; a ribbed ramp section; a deck edge with worn orange lip; a length of rail in pale galvanised tube with a dark rubber grip; a guarded square white floodlight on a yoke bracket; a small caged amber lamp; a cable tray with pipes on brackets; a ceiling truss bay with a duct. All the same family and scale. Close-ups: ceramic block, stud and channel; frame splice; rail joint.
```

### FM7. The doors

```text
Five doors of one family from an orbital foundry, each in a thick pale steel frame with a black rubber seal and rounded corners, shown shut and half open. One: a 5 metre wide sliding pressure door in worn deep-blue enamel with two blue lamps. Two: the same in worn amber-yellow enamel with two amber lamps and a small card reader. Three: a freight gate 8 metres wide and 12 high, two dark steel leaves with heavy ribs, guide shoes, a worn orange lintel. Four: a low armoured service hatch 4 metres high in worn orange, lifting upwards. Five: an open doorway with seal and amber lamp. Close-ups: seal and corner; card reader; guide shoe and roller.
```

### FM8. The crane and its cab

```text
A foundry's overhead travelling crane: a riveted box girder in dull burnt orange, 4 metres wide, with end trucks on rails, a crab trolley with two rope drums, wire ropes, a hook block as big as a person. Under it hangs the driver's cab, 6 metres square, dented orange plate with rounded corners, small frosted windows, a back wall open to the air, a ladder hatch; inside, a worn seat, two banks of brass-tipped levers, mugs on hooks. Guarded white floodlights under the girder. Close-ups: rope drum and sheaves; the levers and seat; the end truck wheel on its rail.
```

### FM9. The ingot rack and the crane booth

```text
Two pieces. First, a storage rack 7 metres tall, 2.4 wide and 1.6 deep: blue-black uprights with orange cantilever arms and rubber pads, packed with sawn metal bars stacked end-on, round, square and hexagonal, each cut face bright with fine curved saw rings and a dab of old paint; shown full, half empty with slipped bars, and holding a single huge billet. Second, a crane operator's booth, 12 metres wide and 3 high, open at the front, with a worn orange beam across it, a curved console, a stool, cool blue light inside and an empty card reader cradle on the console. Close-ups: the cut ends; an arm and pad; the console and cradle.
```

### FM10. The quench line

```text
Parts of a foundry's quench channel. One: a wire basket 3 metres long on chains, tipped, holding five rough grey castings, with a sheet of frozen spray hanging from it to the ground, like a waterfall stopped in one instant, clear ice over white. Two: a coolant pipe 1 metre thick in dented silver lagging with a bolted orange collar joint, a ring of bright nuts, a frosted gauge, a thin line of cyan light at the seal and short icicles. Three: a section of heavy steel floor grating on beams, frosted beneath. Four: the overhead rail and trolley that carry the baskets. Close-ups: the collar; the edge of the frozen spray; a chain and hook with frost.
```

### FM11. The tool crib

```text
Furniture of a foundry's tool crib. One: an issue arch, two worn orange posts 3.5 metres tall and a curved steel head, with an empty padded tool cradle hanging from its middle, brass fittings, a coiled frosted hose and a ring of small nozzles. Two: a curved tool board of dark perforated steel with tools in fitted pockets, each with a white painted outline: wrenches, calipers, tongs, reamers, steel dies in matched pairs, some outlines empty. Three: a bank of deep drawers with brass handles and blank label holders. Four: a rack of long-handled hand ladles and tongs. Five: a folding workbench. Close-ups: the cradle; dies in their pockets; drawer handles.
```

### FM12. The control room

```text
Furniture of a foundry control room. One: a curved console 5 metres long in pale chipped enamel with an orange edge: rows of real toggle switches, two big levers, round analogue gauges at rest, small dark screens, a worn wrist rest. Two: a high-backed chair on a rail. Three: a planning table with a waist-high steel scale model of a casting wheel, its twelve moulds and a tiny ladle, under scratched glass. Four: a section of deep window frame with thick curved glass, dark rubber edge and an enamel sill. Five: a padded ceiling panel with a small round downlight. Close-ups: switches and gauges; the model; the window's edge.
```

### FM13. The freight lift

```text
A foundry's freight lift, shown whole and in parts: a round platform 11 metres across with a ribbed steel deck and a worn orange rim on guide shoes; an open cage of slim uprights; a tall brake lever in an orange housing with a toothed quadrant and a brass grip; a counterweight 7 metres wide made of six battered cast-iron slabs stacked in a steel yoke; two guide rails; eight wire ropes on a sheave. Simple, slow and enormously strong. Close-ups: the brake lever; the corner of the slabs, chipped and dented; a guide shoe on its rail.
```

### FM14. What the last shift left behind

```text
Twelve pieces of foundry equipment, each separate: a steel cart of black mould halves; a cart with three grey billets; a rack of long-handled tongs and hand ladles; a hose reel with coiled hose; a slag bin with frozen silver spill down its side; a guarded floodlight on a wheeled stand; a tool trolley; a stack of ceramic wall blocks on a pallet; a chain hoist with its hook; a heavy apron, gloves and face shield on a peg; a bench grinder on a post; a tray of finished bright steel gears in cloth. The same worn burnt orange, dark steel and bone-pale ceramic throughout. Close-ups: the spill on the slag bin; the gears; the apron and gloves.
```

---

## Surfaces

Joints, studs, plate edges and bolts are built by the kit, never painted into a surface: the first FS1 and FS7 had them, and a 3 x 3 pattern of tinted tiles would have shown across the whole hall.

### FS1. Ceramic heat shield, plain

```text
One continuous sheet of bone-white ceramic heat-shield material, like the skin of a spacecraft seen from 30 cm: smooth, matte and flat, with an extremely fine even grain, a few hairline cracks thinner than a hair, tiny pinholes, and very faint warm and cool clouding. No joints, no tiles, no blocks, no seams, no studs, no channels, no rough stone or plaster relief.
```

### FS2. Ceramic heat shield, scorched

```text
One continuous sheet of the same smooth, flat, matte bone-white ceramic heat-shield material after years beside hot metal: soft clouds of smoky brown and grey scorching with pale areas between, a few tiny glassy specks and pinhead silver splashes frozen on. No joints, no tiles, no blocks, no seams, no studs, no rough stone or plaster relief.
```

### FS3. Burnt-orange enamel

```text
Old burnt-orange machine enamel on steel plate, dull and slightly uneven like thick brushed paint, with fine scratches, a few chips down to dark red primer and grey steel, thin oil film gathered in shallow dents, a faint greasy sheen.
```

### FS4. Soot-black graphite

```text
Machined graphite used for casting moulds: soft soot-black with a faint grey metallic sheen, fine parallel tool marks, rubbed shiny patches, tiny pits, powdery smears of white release coating.
```

### FS5. Bright machined steel

```text
Freshly cut steel: bright, cold silver with fine curved milling marks in overlapping arcs, slight variation in brightness between passes, a few fine scratches and a trace of old oil.
```

### FS6. Skin of the frozen metal

```text
The surface of molten metal that froze as it moved: a dull, dark pewter skin in soft folds and drawn-out ripples like stretched cloth, split here and there by narrow bright silver cracks, dusted with fine white frost in the hollows. Cold, no colour, no glow.
```

### FS7. Foundry deck steel, plain

```text
One continuous sheet of dark blue-grey steel deck with a small, shallow raised lozenge grip pattern, worn almost smooth in broad soft patches where boots and wheels have passed, fine scratches in all directions, thin black oil in the hollows, dull polished high points. No plate edges, no seams, no bolts, no rust.
```

### FS8. Hull frame steel

```text
Structural steel in thick blue-black satin paint: slight orange-peel texture, rows of soft weld lines painted over, a few scratches to grey primer, faint dust.
```

### FS9. Pattern-maker's timber

```text
Laminated pattern timber: honey-pale wood in layers 3 cm thick with thin dark glue lines, straight fine grain, worn amber-brown varnish, plane marks, small filled dowel heads, soft dents and grey hand-worn areas.
```

### FS10. Sand-cast iron

```text
Rough sand-cast iron as it leaves the mould: mid-grey, fine sandy grain, soft low bumps, small pits, a faint parting line rubbed smooth, light brown bloom in places, no heavy rust.
```

### FS11. Satellite foil

```text
Satellite insulating film: thin silver-gold metallic foil, crinkled into many small soft facets, tiny regular stitch holes in a grid, a strip of matching tape along one seam, gentle sheen, no reflections of a room.
```

### FS12. Hoarfrost on steel

```text
Dark steel under eleven years of hoarfrost: feathery white crystals growing in patches from seams and scratches, thin enough to show the metal between, denser along lines, tiny clear ice beads.
```

### LB3 and LB4 · inspection dolly

The [Homing Overlay array](https://upload.wikimedia.org/wikipedia/commons/5/5d/SO4_Hoe_open_Web.jpg), [LEAP](https://www.flickr.com/photos/rocbolt/49331904816/), [EKV](https://www.flickr.com/photos/rocbolt/albums/72157631456203958/) and [Brilliant Pebbles illustrations](https://sdiguy.blog/tag/brilliant-pebbles/) give the hardware a compact centre surrounded by exposed, repeating parts. Their small scale comes through in the brackets and fasteners. Use the seams and creases of [NASA’s Aquarius blanket](https://science.nasa.gov/photojournal/gold-foil-on-aquarius-reflector/) and keep the harnesses tied to the structure. LB3 governs the open side and red cover. LB4 is a rear silhouette study and incorrectly repeats the opening. FG1 gives the steelwork only. Keep the built gate width.

## Second set of room targets

These eight [pictures](../../reference-images/foundry-refit/) have the suffix `-v2.jpeg`. The original views stay in place. For this set use the built-in image generator with two attachments per edit, the matching clean plate first and the **live TL1 plate** second. Capture both with the same settings.

```sh
npm run -s playtest -- foundry-refit --out playtest-out/targets29 --size 1920x1080 --png -e 'globalThis.ONLY=["tl1","tl2","cr1","cr2","ig1","ig2","rl1","rl2","tn1","tn2"]' --run scripts/playtests/reference.js
```

Join the common paragraph, the room paragraph and the camera paragraph below with one newline each. These prompts stand alone. The plates govern geometry. In particular, keep the gallery rails flush, preserve the repair ladders and follow RL2 for the order of wash and welding. The raised lane appears on the left in these cameras.

### Common paragraph

Edit image 1 directly as one edge-to-edge 16:9 photographic environment target. Trace its architecture EXACTLY. Keep the identical floor plan, camera, FOV, perspective, wall lines, window outline and view, door openings, ramps and all grade changes. No reframing or moving walls. Replace the emptiness. Image 2 (Tool Crib) sets the minimum richness, wear and lighting only, copy none of its objects or layout. A real working foundry in space that went cold years ago, arrested mid-shift. Bone ceramic cladding, worn dark steel, sparing burnt orange paint. Cold white work light raking across surfaces, a few small warm practical lamps, bounce bright enough to read every corner. Deep focus, crisp real photographs of materials, contact shadows, sharp fasteners and cable terminations, wear precisely where hands, boots and loads touch. No cloned bays, no generic sci-fi filler. No people, blood, company names, HALCYON, years or invented words. Labels only short plain words and numbers or too small to read. No HUD or gun.

### CR room paragraph

CONTROL ROOM. The shift ran the pour watching the hall through the long window. At the glass a sunken-looking horseshoe of low consoles, each different, worn lever grips in slotted quadrants, a paper chart recorder with the ink trace running off the end of curling perforated paper, a row of Bakelite phones with coiled cords, a hooded furnace temperature scope. Torn vinyl chairs. Preserve the view of the frozen silver pour. Where visible, the central box becomes a big illuminated plotting table with a physical scale model casting wheel, miniature orange bridge crane and little numbered blocks standing where loads were. Along back wall a tall black mechanical flip-number pour board, pigeonholes with rolled drawings and a tea corner with dented urn, mismatched mugs and pipe drying rail. Heavy aluminized silver heat coats sag from thick hooks above boots and smoked face shields, photographed cloth, deep gravity folds, buckled stitched seams, scorched cuffs. Low overhead cable trays, ducts and hooded lamps. Worn footpath across deck.

#### CR1-v2

Wide view. Keep open doorway left, plotting table centred under a pool of light, glass on right. Use the full left wall for board, drawings, urn and coats. Preserve the open walk around table. Strictly digits ONLY on board (037, 214, 006) and blocks. No letters anywhere. Vary coat lengths, show drying rail.

#### CR2-v2

Close view. Preserve curved header and open view through glass to crane ladle and frozen silver pour left, wheel and gate. Focus on foreground instrument differences, chart trailing to floor, amber scope trace, battered phones and lever details. Coats on right wall. Table out of frame. Digits only. The entire back wall with board, tea and drawings is out of frame behind camera. NO flip board, no numbers or text anywhere. Protect every detail through the glass especially the big black steel double lift doors in orange frame at image centre. On console from left to right: levers, recorder, three black rotary phones, hooded scope. Natural heavy folds in singed silver coats and smoked visors on hooks right.

### IG room paragraph

INGOT GALLERY. Stockyard where steel arrives by rail, is marked, stored and sent on. Preserve open trench profile exactly. Flush embedded narrow gauge rails emerge from trench, curve along rack fronts. On storage side twin sidings meet through a real turnout with point blades, frog, throw rod and weighted switch lever, two additional low orange flatcars, one half unloaded, one empty draped with slack chains. Differentiate every sagging rack with rust-scaled billets, wire-bound bar, chalk numbered bright saw-cut round ends, offcuts, one cleared bay and one collapsed bundle. Saw bench with silver curls of swarf, floor scale, heavy disc lifting magnet suspended from trolley, checker's hut with lit window. Ladders both sides. Vary walls by bay with hung slings, bolted repair patch, duct, huge painted bay numeral. Only digits for markings. Remove glowing game pickups.

#### IG1-v2

Keep the full height black jamb at 54–71 percent across frame and glimpse of control room consoles and black phones to right. Fit stockyard entirely LEFT of jamb. Show switch in foreground. Keep trench cutout open and far blue light visible. The trench is a deep OPEN VOID from 23% to 43% of frame width at 60% height, curving towards the blue light. Trace both edges. Do not narrow, cover, bridge or fill it. Keep both cars entirely LEFT of trench, tight against the racks even if one is cropped by left edge. Turnout curves hard LEFT across foreground. Right lip of trench is bare walking path. Preserve clean view down trench.

#### IG2-v2

Trench bottom. Prioritize the exact loaded flatcar cropped lower left, uninterrupted rails climbing ramp to lit booth, rich trench walls and both ladders. Sidings and saw are above eye level, show only what this angle permits. Tangled chains, oiled tensioners, welded repairs.

### RL room paragraph

REPAIR LINE. Machines hang from the overhead hooks, stripped, mended, tested, sent back. Vary every overhead carrier with different hardware and suspended machine components. Along low lane edges show successive work stations: a loader's leg dismantled on a strip-down stand, oil wash with greasy mesh basket and drain, welding bay behind scorched parted curtains, hydraulic test rig with distinct pressure, stroke and load instruments, different diameters, needles and scales. Change wall treatment by station. Keep travel lane open. On raised deck only, PATTERN STORE: unmistakable giant wooden casting forms taller than a man, for the loader's hooked claw and splayed industrial foot. Layered pale timber with exposed end grain, red and black varnished edges, registration pins, ropes and chocks on cradles. One finished steel claw beside its exact wooden twin. Remove glowing pickups.

#### RL1-v2

Follow plate orientation absolutely. Here we look in the direction with raised ramp on image LEFT, descending low lane at right. Put pattern store above left ramp crest. Show strip-down first to right with oil wash further round bend. Preserve ladders and curve. Only text PATTERN STORE. Use both walls. On the close right wall mount a dense illuminated tool board of different giant worn spanners, chain pullers, hose reels, parts trays, rag and oily bench lamp; run a patched extraction trunk along this wall. Down the left retaining wall show the leg dismantled on a stand, wash and welding. Keep upper deck tall timber C-shaped claw beside its cast steel twin and splayed timber foot clearly lit, separate and unmistakable, set back to leave ramp open.

#### RL2-v2

Down in low lane. Keep left ladder and long curved LOAD TEST window on right with rig behind glass, control pedestal outside. Strip and wash and welding along left wall between ladders. Only tips of wooden patterns visible over upper left railing. Only text LOAD TEST.

### TN room paragraph

DISPATCH TUNNEL. Where finished work was weighed, crated and sent out. Narrow ribbed tunnel, different activity in each interval between ribs. Preserve the three flanged pipes at left, height and width, route and view ahead exactly. Rubber wheel wear, knocked corners, distinct pipe repairs, service wiring and frozen condensation. Signs ONLY "DISPATCH", "WEIGHBRIDGE", "WEATHER", "SURVEY", "RELAY" and cradle numbers. Keep centre passable.

#### TN1-v2

Show a flush weighbridge loaded with a strapped steel part on one side and large analog dial. Partial pine crate around machinery, loose straw, banding and short roller line along left. Clerk's wire cage with lit pigeonholes and hatch fitted between right ribs. Bend and rising ramp lit from ahead. Limit signs to WEIGHBRIDGE and cradle 07.

#### TN2-v2

Uphill exit ramp looking into hall. Keep ramp clear. Collapsed overhead duct torn open leaking frost, rime and icicles on left pipes. Park compact worn electric tug and coupled low trailers carrying cradles just beyond crest to side, light from ahead. Route signs on right DISPATCH, WEATHER, SURVEY, RELAY with arrows.

## The crane walk

Seven views for [the crane walk](../level-3/crane-walk.md). Plates: `npm run -s playtest -- foundry-refit --run scripts/playtests/crane-plates.js --size 1600x900 --out playtest-out/plates-crane`. Attach the plate, `CF1.jpeg` and `CF4.jpeg`. **Paint only over plates taken after the route is built,** with the round track and the bridge in them. The first set was painted before that, and Chris turned down its crane: a climbing track, a bridge off the middle, and ends like carts. My prompt had asked for "a very big end truck". Say what a part is and what it rests on, not only its name.

### CW1. The stair head

```text
Standing 18 metres above the deck of a vast oval casting hall, on a small open steel platform at the top of a stair, the whole room suddenly in view below. THE CRANE KEEPS THE PLATE'S SHAPE EXACTLY: one flat, level, perfectly round rail at a single height all round the hall, and one straight orange bridge right across the middle of that circle from side to side. Each end of the bridge is a heavy end beam carried by two hanging bogies, each with two separate flanged wheels standing on the rail. The rail never climbs or dips. The platform's edge and a dark tube handrail run close by along the bottom of the picture. The rail stands on deep steel brackets, with a railed grating walkway beside it on the left. In the middle, small and brilliant, the frozen silver pour hangs between the tipped orange ladle and the wheel of black moulds, the brightest thing in the room. Hard white pools of light on the dark deck with real darkness between them. On the deck worn traffic lanes, faint painted rings round the wheel, and a plain bare steel roller door in the far wall. A thin cold haze lies low over the deck and fine dust hangs in the lamp beams, so the far wall is paler and softer than the near one. No hanging cable glows. Overrule: the flat ceiling becomes the ribbed vault of the master, its frames and ducts close overhead. Feeling: height, cold, silence, awe.
```

### CW2. Round the track

```text
Eighteen metres up the wall of a vast oval casting hall, on a crane maintenance catwalk nobody was meant to hurry along: a strip of open steel grating less than a metre wide, hung on light brackets from the side of the crane's track, the lit deck far below plainly visible through its bars. On the drop side a single thin slack cable through bent posts; on the other side only the greasy crane rail at knee height. Further on, several panels are missing and torn clips hang over empty air. It must feel dangerous and off the normal path. THE CRANE KEEPS THE PLATE'S SHAPE EXACTLY: one flat, level, perfectly round rail at a single height all round the hall, and one straight orange bridge right across the middle of that circle from side to side. Each end of the bridge is a heavy end beam carried by two hanging bogies, each with two separate flanged wheels standing on the rail. The rail never climbs or dips. The catwalk curves away ahead, level and narrow, from the bottom of the picture, and beside it the rail: massive, forged, with a polished top, bolted clips, a copper power rail in a guard, deep brackets on the hull frames. It leads the eye to the end of the bridge, close by overhead, its wheels resting on the rail, thick with old grease. On the wall within reach: bolted plates, cable trays, a stencilled bay number, a caged amber lamp. Far below on the left the wheel, the ladle and the bright frozen pour, and pools of white light on a dark worn deck. Remove the glowing vertical cable. Thin cold haze below, clear air at eye level.
```

### CW7. The gap

```text
Standing on the bare top of a crane track's steel girder, 70 centimetres wide, 18 metres up the inside wall of a vast oval casting hall, looking along it and steeply down. The girder curves away level ahead, with the crane's thick polished rail bolted along it on the right. On the left, where a narrow grating catwalk should hang, there are only empty brackets, torn clips, one panel dangling by a corner, and nothing: a sheer drop to a dark lit deck, small carts and painted lines far below. No handrail, the broken end of a thin cable hanging from the last bent post. Beyond the gap the catwalk's grating begins again and leads to the end of the orange bridge crane. Frost on the steel, old black grease, scraped paint, bolts and welds sharp at arm's length. A caged amber lamp marks the far side. THE PLATE'S SHAPES WIN: the track is flat, level and round. Feeling: do not look down.
```

### CW3. Out along the crane

```text
Standing on top of an orange bridge crane 23 metres above a dark hall, looking dead straight along it, one-point perspective. Between the two riveted box girders is a strip of open steel grating less than a metre wide, with open air on both sides of it down to the deck and one thin cable each side, and through its bars you see the lit floor and the wheel far below. Past the middle a big winch drum wound with greased cable sits between orange gearboxes, and the strip goes round it on the left, hanging out over the drop. At the far end, small and warm, the crane's cab glows amber through clean windows, the only warm light in the picture. Black drop on both sides. Overhead and close, the ribbed vault of the master with frames, bolts, ducts and frost along the edges. No lamp rod passes through the walkway. White work lamps stand along the rail, the nearest lit, the far ones dark. Chipped paint over dark primer on every edge, never wood.
```

### CW4. Over the ladle

```text
Leaning over a rail on a crane 23 metres up, looking steeply down. Overrule the plate: under you a giant tipped ladle, burnt orange outside, its thick soot-black ceramic lining broken at the lip, full of metal that froze as it was pouring: a dull silver surface, wrinkled like cooled skin, cracked, with frost feathers growing in from the rim. Over the lip it falls nine metres in one solid silver rope of folds and drips to the black mould below, lit by one hard white lamp so that every fold has a bright edge. Under it the wheel of twelve black moulds, and far below the dark deck with pools of light. Beside you a handrail with worn paint, a grating edge, a taut steel cable furred with frost. Nothing glows, nothing is liquid. Feeling: vertigo.
```

### CW5. The door opens

```text
Inside a crane driver's cab hung 16 metres up in a dark hall, looking down through clean glass that runs to the floor. Overrule the plate: slim steel window frames in chipped orange, a grated floor with a glass panel in it, and in the foreground a sturdy steel box on a stand with one big worn push button and a small plate engraved with a simple picture of a roller door. Below, on the far wall, a wide bare steel roller door is halfway up, and strong white light from the room behind it spreads across the dark deck in a long wedge toward us, catching drag scars, floor rails and a flattened post beside the door. The light just reaches the underside of the cab. Frost only at the corners of the glass. No blue, no card reader, no lettering.
```

### CW6. The driver's seat

```text
Inside a crane driver's cab hung 16 metres up in a vast casting hall, looking out past the driver's place. Overrule the plate: big clear windows on slim chipped orange frames and glass in the floor. A torn, taped, deeply worn driver's seat between two joystick pedestals with rubber gaiters and grips polished by hands, a round load gauge with its needle still raised, a small shaded amber lamp, a windscreen wiper, a dented thermos, one leather glove, a rag. Close outside on the left, filling a third of the view, the tipped orange ladle in every detail with the bright frozen pour below its lip. To the right the whole hall opens out: dark deck with white pools of light, the wheel of black moulds, orange stairs on the far wall. Clear glass, no blue tint, frost only at its edges. No lettering except numerals on the gauge.
```

## The crane, as Chris wants it

Chris turned the built crane down on 2026-12-30 (decision 293). These six replace every earlier word about its stairs, wheels, girders and cab: CW1 to CW7 hold for light and air only. Plates: `crane-plates.js`, poses KR1 to KR6. Attach the plate, `CF1.jpeg` and a frame of the finished Tool Crib (`tl1`), which sets how much there is to look at. **The old prompt asked for wheels "set into its underside, half hidden", and that is what we got.** Describe how a thing works, then how it looks.

### KR1. The stairs to the crane

```text
From the deck of a vast oval casting hall, looking up at an open steel stair tower that climbs sixteen metres up a tall recess in the far wall, all of it in plain sight. Real industrial stairwork, bolted together from parts: deep channel stringers in chipped burnt-orange enamel over dark primer, treads of open galvanised bar grating with worn bright nosings, landings you can see up through, tube handrails with a knee rail and a toe board, slim columns with diagonal cross-bracing and gusset plates, brackets tying it back to the hull frames. The flights cross each other and throw a clean lattice of shadow on the wall behind, which is a real wall of bone-pale heat-shield blocks and steel frames, scorched low down, streaked where water ran. Caged amber lamps at each landing, not all of them working, lead the eye up to a narrow catwalk that follows the crane's round track. Things people left: a coil of rope on a landing, a grease drum and gun chained to the rail, a safety harness on a hook, a hose reel. A barred steel gate closes the foot. Frost on the upper flights, icicles under one landing, grease and boot wear on the lower ones. One hard white floodlight rakes it from the left. No two landings alike.
```

### KR2. The end of the crane

```text
Three metres from the end of a giant bridge crane, on the narrow grating catwalk that runs beside its round track, 18 metres up. This is how the machine works, and all of it is visible: the two girders sit on a massive end beam. Under the end beam, on forged pins as thick as a leg, hang two separate equalising bogies like rocking arms. Each carries two steel wheels nearly a metre across, with a flange on both sides, standing clear of each other with air between them. Every wheel turns on an axle held in heavy cast bearing housings bolted to the bogie's open side plates, so you see wheel, axle, housing and bolts as separate parts. The wheels stand on top of a massive forged rail, its head polished like a mirror by their treads, and touch nothing else. One bogie is driven: an electric motor with cooling fins, a drum brake and a gearbox drive its axle through an exposed shaft. Rail sweeps ride just above the rail, a rubber bumper sticks out at the end, grease has been thrown up the side plates and has frozen in ropes. A steel ladder with worn rungs is bolted to the end beam and hangs down to just above the catwalk: it belongs to the crane and would turn with it. Burnt-orange enamel chipped to primer and bare steel, stencilled wheel numbers 1 to 4, inspection covers, a chain of cable to the motor. No wheel overlaps another or sinks into the frame.
```

### KR3. The bridge from below

```text
From the deck of a vast oval casting hall, looking up along a giant bridge crane that crosses the whole room overhead. It is not a solid box. Two deep riveted lattice girders, built the way great steelworks cranes were: top and bottom chords of stacked plates and angles with rows of rivets, verticals and crossing diagonals of paired angles, big gusset plates at every joint, deeper in the middle than at the ends, solid plate only in the last panels. Between them cross-frames and flat bracing, and a narrow walkway of see-through grating. The dark ribbed roof and its lamps show through the steel, and the lattice throws a web of shadow. Hanging from its joints: a cable festoon in loops on small trolleys, a power conduit with junction boxes, floodlights on brackets, the winch frame, the giant tipped ladle with its frozen silver pour. At the far end a small warm lit cab. Burnt-orange enamel, chipped to primer along every edge, dark grease under the winch, frost along the top chord, the painted number 07. Heavy, intricate, believable, a machine that lifted sixty tonnes.
```

### KR4. The cab from outside

```text
A real overhead-crane operator's cab, close, hung under the lattice girder of a giant bridge crane 16 metres above a dark hall. A compact steel cabin about 3.6 metres long, 3 wide and 2.5 high, on a proper hanger frame of four braced posts with bolted plates. Solid riveted lower panels in chipped burnt orange, big raked front windows leaning out over the drop in black rubber seals with slim steel frames, a glass panel low down by the driver's feet, side windows, a roof with a lamp, a horn, a ventilator and conduit, a wiper parked on the glass. At its near end a small railed landing of open grating, a ladder coming down to it from the bridge above, and a narrow steel door standing open with warm amber light inside. Through the windows the high back of the driver's seat and the glow of a small lamp. Frost in the corners of the glass, dirt washed into runs below the seals, a dented corner that was hammered straight. It looks like somewhere one person worked for years. No lettering but the number 07.
```

### KR5. Inside the cab

```text
Standing in the door of a crane operator's cab, a snug steel cabin 3.6 metres long and 3 metres wide, 16 metres above a vast dark casting hall. It is full of the job. In front, a big worn high-back operator's seat at true human size, its headrest at chest height to us, cracked black vinyl mended with tape, a sheepskin over it, a thick armrest console on each side with a joystick in a rubber gaiter, a row of worn push buttons and a key switch, foot pedals below. Beyond it raked front windows down to knee height and a glass panel in the floor, and through them the giant tipped orange ladle and the bright frozen pour, close. Left, an electrics cabinet with breakers and one door ajar, a fire extinguisher, a coat on a hook. Right, a narrow shelf with a dented flask, a mug frozen to it, a radio handset on a coiled cord, one leather glove, and a taped-up card of hand signals drawn as simple pictures. Overhead a sun visor, a small fan in a wire cage, conduits clipped in rows, one caged amber lamp that lights it all warm against the cold blue-black hall. By the near window a solid grey control box bolted to the wall with one big round push button and an engraved picture of a roller door, conduit running from it into the wall. A free strip of worn rubber matting to walk on. Four round gauges, each different. No lettering except numerals.
```

### KR6. The smashed button

```text
Overrule the shared text: here a few small electric sparks are flying. At the foot of a wide bare steel roller door in a dark casting hall, a control pedestal that something enormous has stamped on. Its thick steel post is folded over and crushed flat at the knee, the control box has burst open and hangs by a hinge with torn copper wires, a big round button dangles on its cable, cracked, its lens dead, the cover plate lies bent on the floor with the engraved picture of a roller door across a crease. The steel deck round it is dished and split along a weld. The conduit up the wall has been ripped from its clips. A short bright burst of blue-white sparks spits from the open box and lights the wall, the door's edge and the deck for an instant, with a scorched fan of soot where it has done so for eleven years. Unmistakably broken from across the room. No footprint.
```

## Pattern store paintovers

Built-in ImageGen edits at the RL4, small and RL3 cameras. Append this finish to each first pass.

Photographic industrial realism, sharp deep focus. Most working faces painted worn iron oxide red or dull mustard, black core prints. Exposed joints and backs hand-darkened shellac, pale limewood, pink brown mahogany, honey pine, layered ply. True circles, soft wax fillets, grain follows each individual segment, plugged screws, patchy chips to pale wood at grips, black sand caught in creases, dusty tops, soft dark contact shadows. Small numbered brass job tags. No glow on paint, no toys, no plastic, no words or letters, digits only. No people, HUD, hands or weapon. Output 16:9.

### [PM1. Card aisle](../../reference-images/foundry-refit/PM1.jpeg)

Plate `foundry-refit-rl4.jpg`

Edit the supplied 1600×900 game plate in place, photographic foundry pattern loft. Lock 16:9 camera, shelf uprights, openings, lighting, clear steel floor, ceiling beams, distant workbench with tiny glowing amber triangle key card dead centre exactly in place. Erase gun and reconstruct floor and shelving behind it. Change only the stock on the shelves. Replace EVERY tan primitive with authentic working wooden sand casting pattern sets. Strong distinct silhouettes. Foreground left eye level a beautiful worn oxide red spiral pump volute with tangential flanged outlet, black core print, turned rim, loose cheek hanging by flax twine on a nail. Below it open split pipe tee halves showing matching dowels and sockets, hollow core box beside. Right near bay one leaning dull mustard spoked handwheel, below a red curved vane impeller with loose vanes, down low a heavy crane hook block on battens. Further down distribute a valve body, bearing pedestal, gear blank, turbine shroud segments. No repeated silhouettes or identical bays. Big low, small high. A few related parts per job, stacked and leaning, one half pulled out, conspicuous empty spot in dust. Keep gaps.

### [PM2. One metre from job 427](../../reference-images/foundry-refit/PM2.jpeg)

Plate `foundry-refit-small.jpg`

Edit this 1600×900 game plate in place, one metre from a foundry pattern shelf. Lock straight-on camera, framing, openings and steel shelf edges exactly. Remove gun and restore stock behind. Replace all tan blocks. Centre shelf is ONE working set for casting a flanged pipe tee, job 427. Three parts side by side. Left a solid wooden T-shaped half pattern, laid on its flat cut face and tipped toward us to show its convex oxide red half-round exterior, flowing curved fillets where branches meet, three turned half-flanges and projecting black half-round core prints. Centre its EXACT mating T shaped half split lengthwise through all axes, propped up with flat unpainted T-shaped mahogany joint face toward camera and two projecting locating dowels, sockets visible on mate. Right a separate thick honey pine core box propped on edge, a deeply recessed concave T-shaped half-round channel carved into it plainly visible, matte mustard inside. Tie a loose semicircular flange cheek to it with flax string. Small flush brass tags all stamped 427. Cropped shelf below has a tipped red impeller with loose curved vanes and a mustard bearing pedestal. Upper shelf glimpses small different jobs. Some empty space.

Second pass on PM2, retaining the upper shelf from the first pass.

Precision correction to this closeup. Keep the camera and the shelf and the warm worn materials, lighting, loose pieces, twine, background, all three 427 tags in the middle row. The central flat T shaped piece with dowels should match the red tee exactly in size and profile. Replace the three concave black notches in the flat T with solid black rectangular projecting wood tabs, one extending out from each flange like the projecting ends on the red example. Correct the bearing pedestal tag at bottom right to 518. Change the little bare blocks along the very top to a few different small worn painted patterns with gaps. No letters. Same 16:9 crop.

Use a genuinely flat parting face with matching sockets on the mate. The painting rounds the face behind the dowels.

### [PM3. Giant patterns](../../reference-images/foundry-refit/PM3.png)

Plate `foundry-refit-rl3.jpg`

Precisely edit ONLY the wood props along the LEFT wall of this 1600×900 game plate. Freeze composition, camera, openings, entire right side, overhead rail line, hanging equipment, railing, floor, pickup, ceiling and reflections exactly as supplied. No gun. Replace the crude wooden silhouettes on their existing footprints with giant working sand casting patterns, each different. At extreme left edge nearest camera retain two tall curved Titan grab fingers as complementary halves of one enormous split wooden pattern on low braced trestles. One shows its worn oxide red curved shell with narrow timber lagging strips and dark forged iron lifting straps with bright worn bolt heads, recessed threaded draw plate and small brass number 613. Leave the other half OPEN toward us revealing spaced curved plywood ribs, internal battens, cut ends of the staves, dowels and sockets. Rake existing cool work light across this wood so we see how it's built. On next stand a monumental circular turbine shroud ring with broad open centre, staggered joints between layers of glued wooden arcs, mustard paint, wedged feet. Beyond it a flanged elbow, then a spoked gear blank then a volute. Leave clear wall between. Nothing extends into the walk.

Only the left wall and stands were composited onto RL3. The PNG keeps the untouched plate pixels.

## Arm’s-length studies

Attach the matching lowercase player plate from `/tmp/level-3-build/closeups/`, the room view named below and TL2, in that order. Use the shared paragraph followed by the individual direction. Plates use the Pulse Repeater and cleared robots (`scripts/playtests/level-card.js`, 1600 × 900, HUD on).

Paint over attachment 1 as a 1600 × 900 documentary photograph of a working orbital foundry left cold for eleven years. Lock its player camera 1.62 m above deck, framing, every opening at full size and position, wall boundaries, floor lines and levels. Keep the same gun drawn at lower right. Override all HUD, crosshair, words, pickups, placeholder colours and simple geometry. Attachment 2 sets this room's style only. Attachment 3, Tool Crib, sets photographic quality and density only. Hard white task light raking across dark bolted steel, ivory ceramic tiles, rubbed burnt-orange enamel, fine frost in sheltered seams. Age follows use. Deep focus, readable shadows. No people, robots, signage, brands, years or words. Digits only except specified instrument units.

### [IG4](../../reference-images/foundry-refit/IG4.jpeg) with IG1-v2

One rack at 1.5 m. Keep the exact foreground uprights and shelf lines. Replace identical blocks above the orange beam with a chocked, tightly wire-bound bundle of round rolled billets, bright parallel saw marks across ends, punched heat number 57826 and greasy chalk ticks. Below it thick square cast ingots with rough flame-cut striations, black-blue mill scale, rust concentrated at contacts. Load crushes two transverse dunnage timbers visibly into splinters. Scatter fine sand and thin curled scale flakes directly below. Empty the neighbouring lower shelf at right, exposing long parallel rust ghosts where bars lay and one unloaded bent shelf arm. Anchor feet to deck.

### [IG5](../../reference-images/foundry-refit/IG5.jpeg) with IG1-v2

Override the empty tiled bay between the two black ribs with the stockyard's cold saw bench at 2 m, waist high. Centre-left a pivoting industrial circular cold saw with chipped orange upper blade guard, retracting lower guard, gearbox, feed handle and coolant nozzle. Blade seen obliquely, stopped halfway through a horizontal solid steel billet running left to right, perpendicular to blade, clamped hard in screw vice immediately left of kerf. Support long end on level feed rollers. Sliding length stop on rod to right. Bright oily swarf curls heaped in a lipped catch tray around the jaws with chalky dried coolant tide lines. Bin of short offcuts under left end, tired perforated stand-mat below. Leave calipers, deburring file and chip brush within right hand reach clear of blade. White strip task lamp with conduit, splatter fan on ceramic behind cut.

Correction with first take, plate, room and TL2 attached in order. Correct the engineering of this idle workshop display in image 1. Keep the bench, lamp, swarf, tools, bin, worn mat. 1. Turn the machine head a quarter turn about vertical. Narrow orange housing seen end-on. The circular disc must be edge-on, appearing as a fine vertical silver line meeting the top of the single continuous horizontal steel cylinder halfway down its diameter. Motor axis parallel to stock. 2. Vice handwheel faces viewer with jaws in front and behind cylinder. Wall column stays behind roller table. 3. Match reference 2 exactly for framing, deck seams and the foreground game model in lower right. Omit UI and all text. Unoccupied, no activity. Last two images set surface quality. 1600x900.

### [IG6](../../reference-images/foundry-refit/IG6.jpeg) with IG1-v2

Override bare foreground floor and floating health pack with a working narrow gauge left-hand turnout. Preserve the exact open trench top centre and BOTH edges. A single pair of parallel shiny rails enters from bottom centre and runs down existing trench ramp. A second pair branches LEFT toward racks on solid deck BEFORE trench. Trace an authentic railroad switch: two tapered movable points inside the stock rails, one flush against stock and one open, tied together by a single transverse stretcher bar in a recessed slot. Bar links to weighted orange hand throw lever bolted outside left rail, clear of wheels. Inner rails cross with a V frog and continuous flange channels. Constant gauge. Override attachment 2's raised ties: entire turnout embedded level with steel plates, flush slots, absolutely no sleepers or raised rails. Polished running faces, rust in grooves, black grease under blades and curved bright wheel scuffs. Rack lights reflect off rail crowns.

Rejected correction (lost one rail of the siding) with first take, plate, room and TL2 attached in order. Correct photograph 1 in place. 1. DELETE THE MIDDLE RAIL at bottom. Exactly TWO rails enter bottom, x=40% and 60%. Plain uninterrupted floor between them all the way up to throw rod. Make the two inner rails CROSS at an X with flangeway gaps near centre of image ABOVE lever, then spread out below crossing to touch inside edges of outside rails at tie bar. Two wheels on a fixed axle must follow either route. Maintain constant gauge throughout. Preserve flush grooves, no sleepers, weighted lever and lengthen its tie rod under BOTH rails. 2. Main rails descend on the steel ramp down to the trench floor at the near lip. No floating rails. Match opening exactly to attachment 2. Keep rest including game foreground unchanged. 3 and 4 are finish references. No words, people, names or years. 1600x900.

Use the first take for materials only. Its third approach rail is spurious. Both point blades should taper into the two stock rails at the throw rod, with the crossing further up the track.

### [RL6](../../reference-images/foundry-refit/RL6.jpeg) with RL2-v2

At 1 m from test station. Preserve angled desk edge and full glass opening with hydraulic test press behind. Delete background dial and override four identical flat decals with EXACTLY FIVE separate physical instruments raised on an open orange mounting rail. Left to right: huge oil pressure dial, yellowed ivory face black pointer near zero, bar 0 50 100 150 200 250, pitted black cast foot with copper feed. Smaller black dial with two independent white and orange needles on one hub, two brass supply lines, MPa. Narrow vertical glass liquid column in slotted brass guard with blue meniscus, mm and graduated ticks, bottom elbow. Small stainless temperature dial °C with coiled armoured capillary to tank. Higher on right, flanged load dial kN with black reading pointer and red limit hand. Keep all five visible above foreground model. Each a different diameter, case, mount, face, scratches and reflection. Trace visible lines through sill fittings to rig. Only digits, graduations and specified unit symbols. No labels.

Correction with first take, plate, room and TL2 attached in order. Retouch the five instruments of image 1. Preserve all five shapes, sizes, units, colours, glass, first person foreground, lighting and machine. 1. Correct ONLY numerals of small black MPa dial: clockwise 0 5 10 15 20 25 30. Swap misplaced 25 and 20. 2. Small °C dial clockwise 0 50 100 150 200 250 300. Replace duplicated upper left 150 with 100. 3. Give every gauge independent plumbing. Six separate lines, each turns DOWN through its own hex compression fitting in desk then back to press via visible pipe loom. Two copper feeds for black dial. Braided signal cable from kN base. Preserve coiled temperature capillary, liquid tube, red rim marker and all else. Plate 2 defines opening and framing, 3 and 4 finish only. Units and digits only, no people, names, years or words. 1600x900.

### [RL7](../../reference-images/foundry-refit/RL7.jpeg) with RL1-v2

Override blank wall with the strip-down station against that wall. Keep bolted upright at 59% width. At 1.5 m one heavy stripped orange loader linkage hangs diagonally across centre-left, taut chain entering frame from above, forged safety hook actually through lifting eye over centre of mass, lower end steadied in a V stand. Open pivot joint facing camera with pin removed, bronze bush, empty seal groove and greasy bolt circle. On its cheek a bright freshly ground V bevel following a split weld with parallel grinding scratches and white chalk ticks. Cut hydraulic hose plugged and tied back with wire. Dark oil trail from drain hole into shallow black catch pan below. Left foreground separate stainless tray on cart displaying removed wiper, circlip, O-rings and bronze thrust washers laid flat in disassembly order, gritty fingerprints. Raking inspection lamp. No helper drone or green glow. Retain foreground game weapon.

### [RL8](../../reference-images/foundry-refit/RL8.jpeg) with RL2-v2

One unmistakable OIL WASH bay at 3 m. Override empty black wall, floating green drone and title. Keep centre bolted rib visible above tank and deck boundary low across frame. Against wall a deep stainless parts washer with splash shields and old brown tide lines. Signature silhouette: overhead taut chain block and four-leg sling from a common ring holding a greasy rectangular wire mesh basket of loader gears and bushings just above the open bath. Oil streaks directly under mesh. A patched bell mouth extraction hood behind, duct rising to top left. Trace real closed plumbing: low tank drain into strainer, bolted pump beside left leg, return up through twin replaceable filters to curved wash nozzle over bath. One weeping union streaks old oil down ivory tiles into a shallow bund. Right wall yellow retracting reel carries black rinse hose to clipped wand. Raking strip lamp, oily brush, drying pegs with cleaned bright steel pinions. Floor grate flush under tank. Only a cropped scorched curtain at far right. Keep foreground player model.

Correction with first take, plate, room and TL2 attached in order. Edit image 1 in place. 1. Remove the vertical black bolted post bisecting the wash tank. It belongs flush against the BACK wall BEHIND the tank, basket and hood. Uninterrupted stainless tank lip across the entire front. Basket must be free to lower into bath. 2. Show suction pipe from tank bottom left into strainer beside pump. Pump motor gets electrical conduit only. Keep every other detail unchanged including foreground equipment, oil-stained tiles, gears and yellow reel. Attachment 2 locks floor seams and camera, last two are finish references only. 1600x900, digits only, no words, people, names or years.

## Dispatch and freight close-ups

Built-in ImageGen edits of player-height plates from the gallery worktree. Reproduce with `npm run -s playtest -- foundry-refit --out playtest-out/dispatch-paint --size 1600x900 --png -e 'globalThis.ONLY=["tn4","fl3","tn5","tn6","fl4","tl1"]' --run scripts/playtests/reference.js`. Use the matching screenshot first, the reference named below second and the tl1 screenshot third. For corrections attach the first painting then the original plate. The pictures stage loose cargo and tools and show proposed controls. The running lift still takes one tap on green. All fixed construction and colliders stay in place.

Paint over image 1, today's 1600×900 game screenshot. Edge-to-edge 16:9 documentary photograph, same player eye, lens and crop. Lock all construction, silhouettes of fixed equipment, supports, floor seams, openings, clearances and collision envelopes. Change only the specified detail and finish. Image 2 sets material realism, image 3 the Tool Crib's density and industrial language only. No borrowed objects. Hard white task light across rubbed gunmetal and chipped burnt orange, bright contact edges, legible darks, precise fasteners, wear from use, deep focus. Eleven years cold, dry settled dust, no liquid, drips or flow. No HUD, weapon, people except specified hand, logos or lettering except specified words, cradle numbers and instrument graduations.

### [TN4](../../reference-images/foundry-refit/TN4.jpeg) with IG4

Set cradle 07 entirely on the plate, withdraw the forks and chalk the check once the needle settles at ten tonnes.

The dispatch weighbridge. Preserve that yellow diagonal and the exact steel corner socket. Make the flush plate edge bright and battered with parallel fork scars. Keep the left jib pillar, give it a fluted cast iron foot and its large glass dial with tarnished bezel, WEIGHBRIDGE below. Change zero to a settled red needle straight UP at 10 on a 0–20 tonne scale. Keep the two stacked racks behind. Stage ONE temporary dense load in the right foreground ON the plate, wholly on camera side of the yellow line, partly cropped at right. A stout low pine crate on steel fork cradle 07, tensioned dark steel straps with crimp seals over corner shoes, a single white chalk check mark. Show the gap between cradle and plate edge.

### [FL3](../../reference-images/foundry-refit/FL3.jpeg) with IG4

Turn the key, check deck and load, then keep the dead-man lever engaged while holding the raise button.

Freight lift control station from one metre. Keep curved double rail, deck ribs, orange perimeter, shaft, pedestal size and angle EXACTLY. Dress this same orange cast-iron pillar. Replace green light in place with a prominent unlit worn vermilion red mushroom pushbutton on short spring stem above low polished steel guard ring on TOP, room for an open palm. Beside it to left a short black handled pivoting dead-man lever in a slot within footprint, to right recessed key switch with key. On the upper front a greasy brass instruction plate reading precisely HOLD TO RAISE. Beneath, a narrow vertical graduated deck position gauge with pointer at bottom and a round ivory analog load dial near zero, both inset. Preserve five lower louvres on a dented hinged access cover with latch. Short armoured steel flex from lower left through gland into moving deck by foot. No other text. Focus on real thickness and chipped foundry enamel, dry grease in corners and hand polished metal.

Precisely edit image 1, image 2 is the underlying layout. 1. Sink the entire exposed spring down inside the column so NONE of it shows and the same big chipped red mushroom cap sits directly nested INSIDE its circular steel guard, only its rounded top 15 mm proud of rim. 2. Match pedestal footprint and floor at bottom of frame to image 2, leave visible deck below base. Keep every other detail of image 1 including HOLD TO RAISE, key, lever, instruments and conduit. 16:9.

### [TN5](../../reference-images/foundry-refit/TN5.jpeg) with TN4

Finish the boards, tension steel bands around the crate, crimp the seals and stencil 33 through the card.

Crating bay. Keep exact steel rack rails and braces, grey ribbed cargo and red tag 33. Half-build a raw pine shipping crate around this lower cradle within frame, side battens and lower three planks nailed on, upper half still open exposing grey ribs. Keep yellow stripe across floor. On floor at right a portable steel strapping reel on axle between two cheeks with flat black band paying out, at centre heavy two-hand compound crimping tool with long chipped orange handles and short square jaws next to loose folded seals, left a paint-stained cut-out 33 stencil card and stubby round stencil brush. A few splintered pine offcuts and curled plane shavings by the rail. Individual objects grounded, no other writing. Match image 2 timber, strapping, scratches and floor.

### [TN6](../../reference-images/foundry-refit/TN6.jpeg) with IG4

The duct carries ventilation air along the ramp and the bracket lamp lets a fitter inspect the split seam.

Dispatch tunnel at foot of ramp. Keep exact three horizontal runs, their diameters, brackets, black arched wall ribs, orange wheels and ramp on right. Change ONLY uppermost overhead round galvanized ventilation duct at middle flange just left of centre: rolled sheet seam ripped open on underside, lip peeled outward, dark hollow within, still supported both sides. One small warm caged work lamp behind the rip shines through an uneven cluster of translucent sharp icicles of different lengths hanging vertically from torn metal. Distant overhead strips dim. Beautiful highly resolved branching white fern hoarfrost fans out from the tear down dark wall, catches on pipes and pools as a low wind-shaped drift of very fine dry ice crystals at foot of SAME rib with a few broken translucent tips. Cold blue-grey shadows, almost black bare steel on either side. Still dry air, no airborne particles, no falling ice, water or steam. No words.

Local correction to image 1. Image 2 is geometry reference. 1. Remove the lamp from inside the duct, leave the whole torn opening black and hollow. Mount that one caged lamp on a visible short bracket on the wall BELOW the duct, behind the lower tips of the right icicles, halfway between top and middle pipes. Leave a clear air gap between lamp and duct. 2. Enrich fine crystalline white rime on the torn edges and make the low drift slightly fuller. Keep all other details including the dry feather frost and exact ramp, framing and valves. No water. 16:9.

### [FL4](../../reference-images/foundry-refit/FL4.jpeg) with FL3

Press the cap flush with the heel of the palm and maintain pressure until the deck reaches the landing.

First-person close view at impact. Use EXACT camera and rail, floor and post positions of image 1. Image 2 is also the exact identity of this lift station. Apply all its details faithfully to image 1: replace green with worn red pushbutton inside steel ring at screen centre, black lever to left, key right, HOLD TO RAISE brass plate, gauges, vents, conduit. One human right hand reaching from bottom right in dark fitted stitched industrial protective glove and ribbed work suit cuff. See BACK of hand. Heel of palm planted FLAT pressing that red button all the way flush with its metal ring. Red crescent clearly visible under glove at near left. Thumb to viewer left, four separate fingers spread in a relaxed fan toward far edge, middle longest, joints giving slightly, leather bunching with pressure. Hand fits between lever and key. Tight contact shadow. Freeze a small spray of individual dry dust grains jumping a centimetre off the ring in raking light. No smoke, sparks, glow or other hand.

## Polish pictures · 31 December

The rooms are built now, so these are painted over **frames of the finished game**, not over the checkerboard. Attach, in this order: the frame (`foundry-refit-<code>.jpg`, the plate), then any picture the entry names. Join each entry's text to POLISHED, TRUE and STYLE.

### POLISHED

```text
Edit the first attached picture. It is a frame from a finished video game, and it is the true shape of the room. Keep exactly: the camera, lens and horizon, the outline and height of every floor, ramp, wall, ledge, rail and opening, and the place and size of every object. Keep its materials: burnt-orange enamel, blue-black steel, bone-pale ceramic tile, dark steel floor. Repaint it as the same room built with ten times the care: real thickness and depth in every part, structure that carries its load to the floor, different work and wear in each bay, hard white side light with deep but readable shade. Change only what the text asks for and what is needed to make every surface real. Leave out any glowing pickup, ring of light, coloured orb or game marker. People work here: the floor that loads and people cross is bare, everything heavy hangs from a beam or stands on a foot, and every pipe and cable runs to something at both ends. The power has been off for eleven years: nothing drips, ripples or steams.
```

### IG2-v4

Second picture: `IG3.jpeg`, for its arched roof only.

```text
Looking along a sunken loading trench, 6 metres wide and 5 deep, in a foundry's metal store. Four things are poor in the frame; make them the best things in the picture.
1. The roof is a flat black void. Give it deep arched hull frames like those in the second picture, one every 4 metres, springing from the wall posts on both sides, about 40 cm deep with round lightening holes, bolted splice plates and pale ceramic panels between them that catch enough light to read.
2. The overhead rail is a bare orange tube. Make it a heavy riveted I-beam that follows the same curve, hung from every arch on a forged clamp. An 8-tonne chain hoist is parked on it above the ramp, well over head height: two flanged wheels each side, motor and gearbox, chain bag, a big hook with a safety latch. It is the hero of the view.
3. Both trench walls are one blank sheet with thin rulers on it. Build them from overlapping rolled plates 1.5 metres wide between deep channel stiffeners bolted to a heavy sill, with scarred timber rubbing strakes at cart height. Give each bay its own story: a big worn stencilled numeral, a riveted repair patch, chain slings on two hooks, a junction box with its conduit, a drain slot with a frozen white fan of ice below it. Nothing sticks out more than a hand's breadth.
4. The light is flat. One hard white floodlight high behind the racks on the left shines between their uprights, and throws slanting bars of light and rack shadow across the right-hand wall and over the floor.
Hoarfrost lies along the top lip of both walls. There are no handrails along the trench: people jump in and out. Keep both ladders, the cart with its billets, the curved track and the crane booth at the end.
```

### TL3

```text
Looking up into the low vaulted roof of a foundry's tool crib. The roof in the frame is thin strips on a sheet that looks like leather. Rebuild it as the inside of a pressure hull: deep pressed-steel ribs, 25 cm deep, each with a web, two flanges, a row of round lightening holes and a bolted splice in the middle, standing on cast shoes on the wall beam. Between the ribs, slightly dished dark steel panels about 1.3 metres wide with rolled edges, countersunk bolts at even spacing and faint soot toward the middle, smooth and metallic, never leathery, mottled or creased. Two longitudinal stringers pass through the ribs. A tidy bundle of three pipes and a cable tray runs along one side on proper clips. The warm strip lamps above the tool boards rake up along the ribs, so each one has a bright edge and a dark side. Keep the orange issue arch, the round lamp ring, the tool boards and the doorway as they are.
```

### IG1-v4

Second picture: the approved `IG2-v4`.

```text
Standing in the doorway of a long, curving metal store. The second picture is the same room from inside the trench: use its arched roof frames, its riveted overhead beam and its chain hoist. The frame is too dark and empty on the left: the arches march away round the bend, each with a bright edge, and light rakes across the sawn bar ends on every rack, so they glitter one after another. The far crane booth glows cool blue. Keep the black door post, and the control room to its right, as they are.
```

### IG3-v4

Second picture: the approved `IG2-v4`.

```text
Walking the upper aisle beside the racks. The second picture is the same room from the trench: use its arched roof frames, riveted overhead beam, chain hoist and trench walls. Racks filled with real stock, each different: sawn round bars with bright faces, square billets, plate on edge, one bay cleared. Hard light comes between the racks from the left and lays bars of light across the floor, the parked car and the trench wall beyond.
```

### IG7

Second picture: the approved `IG2-v4`.

```text
Looking up out of the trench at the roof of the same metal store as the second picture. Show how the arches are really built: rib, web with round holes, bolted splice at the crown, cast shoe on the wall post, purlins between them, pale ceramic panels, one silver extraction duct in jointed lengths on hangers, a neat run of conduits. The riveted overhead beam curves away with its clamps, its end stop and its power cable hung in loops on small trolleys. In front, the haulage cable and its roller stay as they are.
```

### IG8

Second picture: the approved `IG2-v4`.

```text
The trench's outer wall seen square on. Seven bays between deep channel stiffeners, each different and each with a reason: a stencilled 3 a metre and a half tall; a riveted repair patch over an old gash; chain slings on two forged hooks; a flush steel locker with its door dented; a drain slot with a frozen fan of ice; fresh plate, cleaner than the rest; the scrape of a derailed cart ending in a dent. Scarred timber rubbing strakes at cart height, a heavy sill, hoarfrost along the lip. Conduits and hose stay where they are, on real clips.
```

### IG9

Second picture: the approved `IG2-v4`.

```text
The trench's inner wall, opposite the racks, seen square on. Slanting bars of hard light and rack shadow cross it. Overlapping rolled plates, deep channel stiffeners, scarred timber strakes. Bays from left to right: a call-point box with its conduit; a faded hazard panel worn away by carts; three wheel chocks and a drag chain hung on pegs; a welded seam ground smooth; a plate with a tide mark and rust below its bolts; a number 7 half scraped off. Hoarfrost along the lip.
```

### TL1-v2

Second picture: the approved `TL3`.

```text
The entrance to a foundry's tool crib. The second picture is the same room's roof: use its deep holed ribs and dished panels. The cradle under the round lamp hangs empty: no gun and no ring on the floor. The tool boards on both sides are lit by warm strips tucked under their hoods. The door frame we look through is blue-black steel with worn edges, a thick rubber seal and a real lock, not bright blue.
```

### TL2-v2

Second picture: the approved `TL3`.

```text
Looking up the broad ramp into the tool crib. The second picture is the same room's roof: use it. The ramp's cleats are broken dashes in the frame. Make it one honest construction: chequered steel plates bolted down in three lanes, with solid square cleats 4 cm wide every 30 cm, each a continuous unbroken line from kerb to kerb, rubbed to bright metal in one smooth patch up the middle where everyone walks, still dark at the sides. Keep the steps, benches and tool boards on both sides.
```

### TL4

Second picture: the approved `TL2-v2`.

```text
The foot of the same ramp, close. Chequered plate, solid square cleats with rounded, polished crowns, countersunk bolts in pairs, grit and swarf packed against the upper side of each cleat, a worn kerb, and a bevelled steel toe plate where the ramp meets the floor.
```

### FM15

Model sheet, on SHEET. Attach the approved `IG2-v4`.

```text
An 8-tonne electric chain hoist on a curved riveted overhead beam, from an old foundry. A low trolley with two pairs of flanged wheels on the beam's lower flange, a side plate with hex bolts, a finned motor at one end, a worm gearbox at the other, a canvas chain bag, a sheave block with a guard and a forged hook with a sprung safety latch, a pendant control on a strain-relieved cable. Burnt-orange enamel chipped to dark primer, bright steel only where the chain and wheels run. A blank rating plate.
```

### FM16

Model sheet, on SHEET. Attach the approved `IG2-v4`.

```text
One arched roof frame from the inside of a space station's hull, 12 metres across and 4 high: a built-up steel rib 40 cm deep with a web, angle flanges, round lightening holes with rolled lips, riveted stiffeners, a bolted splice at the crown, a cast shoe at each end on a wall post, a forged clamp under the crown carrying a short length of riveted overhead beam, and two pale ceramic panels with their channels. Blue-black paint, worn at the edges, a little hoarfrost on the lower flange.
```

### Batch 3 · the weakest view of each other room

Second picture for each: the older target named beside its code, for its mood and materials only. Where the two disagree, the frame of the game wins.

### FL1-v2

Second picture: `FL1.jpeg`.

```text
The freight gate, from the casting floor. The frame's shapes are right, but the right-hand wall is a blank tile sheet and the lift beyond is a black hole. Give the wall on the right the lift's own working gear, kept flat to it: a gate-drive cabinet with a heavy conduit to the winch, a load plate, a rubber-edged corner guard, tyre scuffs at bumper height. Show the gate as a machine: counterweights on real roller chain, guide channels bright where the rollers run, greased sprockets, a hinged guard. The shaft beyond is lit from its own lamps so its ribs, guide rails and far wall read. A grey fan of frost lies on the sill.
```

### FL2-v2

Second picture: `FL2.jpeg`.

```text
Standing on a round freight platform at the foot of a tall round shaft, looking back out through its gate at the foundry hall. The shaft wall in the frame is blank tile between thin posts. Rebuild it as a hoistway: two pairs of heavy guide rails on cast brackets with bright running faces and grease in the corners, rack teeth up one of them, an armoured cable tray and a trailing cable in a loop, level marks stencilled at each metre, a recessed maintenance ladder in a hooped cage, a shut inspection door with a number, patched tile and long soot streaks. Leave calm wall between these. The platform is chequer plate in wedge-shaped sections with tie-down rings and a worn track where loads roll on. Keep the rails, the gate opening and what shows through it exactly.
```

### TN2-v3

Second picture: `TN2-v2.jpeg`.

```text
The last climb of a haulage tunnel, up a steep ramp to the foundry hall. In the frame the left wall is smooth flat card and the frames are plain orange boxes. Make the frames built-up steel portals with webs, flanges, bolted knee gussets and cast feet, their orange enamel scraped at cart height. The left wall is thick pale tile, some cracked, two replaced in another shade, with cart scars and a kick rail on brackets. The dark right wall is riveted plate with a rust run below a pipe joint. The haulage cable runs over real grooved sheaves on bearing blocks. The strip lights at the foot of the wall have guards and light the floor in pools. Ramp cleats are solid bars, worn in the middle.
```

### CF5-v2

Second picture: `CF5.jpeg`.

```text
Along the wall of a huge round casting hall. The floor in the frame is empty and burnt out by a white glare on the right: replace the glare with soft light, and give the floor its history: big steel plates with lifting eyes, a wide burnished lane where ladles were hauled, old splashes of frozen metal in small flat scabs, a ring of soot round the mould table, painted keep-clear lines worn nearly away. Nothing new stands on the floor. The big orange shutter is ribbed roller plate with a bottom seal, dents and a guide channel each side. The black perforated post in front has real thickness, bolts and wear. The long wall behind keeps its bays, each with a different job.
```

### CR1-v3

Second picture: `CR1-v2.jpeg`.

```text
A long, low dispatch and control room. In the frame its roof is a flat black board with round spots and the left half is empty. Make the roof a proper dropped ceiling: steel tees, pressed acoustic tiles, a few missing or sagging with cable trays above, prismatic lamps in frames, soot at the grilles. Keep the floor bare on the left but give it wear: a trodden path to the desks, chair-castor scuffs, floor boxes with brass lids. On the left wall, map drawers, a shift board, a row of coat hooks with coats, a clock stopped, a fire hose cabinet. Keep the round plotting table with its orange ring lamp as the hero, and every desk, chair, telephone and window where they are.
```

### LB1-v2

Second picture: `LB1.jpeg`.

```text
A round, white, clean test laboratory for a small spacecraft. The walls in the frame are blank white sheets. Make them satin enamel panels with gaskets and quarter-turn fasteners, each bay with one job: a glove-box window, a rack of gas regulators, a pass-through hatch, a whiteboard with faint wiped marks, a cable feed-through panel with capped connectors, a tall air-return grille. One panel is off and leans beside its ribs and foam. The ring lamp has segmented diffusers, one of them dead. The floor is pale seamless vinyl with a coved edge, tyre marks and a taped keep-out circle. Cool, quiet and exact, a complete contrast with the foundry outside.
```

### RL2-v3

Second picture: `RL2-v2.jpeg`.

```text
A curving repair line for heavy robots, seen along its lower floor. The frame is too dark on the left and at the end, and its floor is empty and glossy. Light each work station on the left from its own shaded strip, so that they step away round the bend as separate warm-white pools: a gauge board, a leg on a stand, a press, a row of hydraulic hoses. Give the floor worn yellow bay lines, an inset drag chain in a slot under the hanging frames, oil stains that stop at drip trays, and grating over a drain along the wall. The hanging orange frames and hooks keep their places. The test cell on the right keeps its window and its machine.
```

### RL3-v2

Second picture: `RL3.jpeg`.

```text
The upper walkway of the same repair line, wide and bare. The floor in the frame is one dull sheet. Make it a real mezzanine: chequer plate and grating in bays between flush girders, an edge channel, a worn path down the middle, painted pick-up squares with numbers beside the wall where parts are set down. Along the left wall the big red casting patterns stand on numbered bases with chocks and chalk marks. The dark roof gets light: lattice trusses with the hoist rails hung from them, each lamp lighting the steel round it. Keep the rail, the hooks and the hanging gripper.
```

### CF3-v2

Second picture: `CF3.jpeg`.

```text
In the pit beside a giant round mould table, looking along its curved flank. In the frame the flank is flat dark paint with spots. Make it a cast and riveted machine: thick plate in overlapping segments, a deep rack of gear teeth under the rim with old grease between them, bearing housings, grease nipples with lines, a hinged inspection door with dogs, heat colours and flaking scale near the top. The pit wall on the right is refractory brick and tile with a splash apron, drain slots, iron rungs, tide marks and scabs of frozen metal. Hard light comes down over the hall's edge and rakes along both.
```

### TN1-v3

Second picture: `TN1-v2.jpeg`.

```text
The first stretch of a service tunnel: battery chargers on the right, blue portal frames, pipes on the left. The charger cabinets in the frame are plain boxes. Make each a real old charging rectifier: folded steel doors with hinges and a lock, louvres, two inset gauges, an isolator handle, copper lugs under a flap, a thick cable that hangs in a coil on a cast bracket and ends in a finger-safe plug. Their colours differ because they were bought years apart. Walls have cart scars, a dented duct in jointed lengths, pipe flanges with bolts, frost where a joint leaked. The floor has battery-acid etching under the chargers and yellow bay lines.
```

### RL1-v3

Second picture: `RL1-v2.jpeg`.

```text
The way in to the repair line, from its entry floor over a ramp and a drop. In the frame the near floor and the ramp are empty grey and the right wall is blank tile. Give the ramp cleats and a worn track; give the floor edge a proper kerb channel, bolted. On the right wall the three coloured pipes run on brackets through valves with tags, and beside them stand a hose reel, an eyewash with its sign, and a slung rack of chains, kept flat to the wall. The frames hang along the line in different states of repair: one stripped to its spine, one half clad, one finished.
```

### QC1-v2

Second picture: `QC1.jpeg`.

```text
A frozen quench channel: a deep steel trough where the water has drained away and its ice has broken. The frame's shapes are right. Improve the ice and metal only: ledges of thick clear ice with trapped bubbles, milky fracture planes and undersides that glow blue-green, frosted dark plate walls with scale and rivets, a tide line of mineral crust, broken slabs that lie as they fell with clean edges and snow in the joints. The quench basket is woven bar with cast corners, rimed on one side. The floor grating is wet-looking black ice with frost at the edges. Keep the overhead rail, pipes and gate valve.
```

### Batch 4 · the other nine views, and eleven model sheets

Views are painted over the plate, with the older target named beside the code as second picture, for mood and materials only. The frame of the game wins. Model sheets go on SHEET, with the approved picture named beside the code attached.

### CF1-v2

Second picture: `CF1.jpeg`.

```text
The first sight of a huge round casting hall from the tool crib's door. The mould table and the frozen ladle over it are the heroes: keep their shapes and give them truth. The ladle's shell is thick riveted plate with a lip, trunnions and a lifting bail, heat-blued and scaled; the frozen spill of metal has ropes and drips. Moulds are two-part iron flasks with pins, clamps and sand at the seam. The floor has a burnished haulage lane round the table, plate joints, tie-down eyes and small flat splashes. Every bay of the long wall has its own job. One hard white shaft from the crane bay rakes the table from the left; the wall behind is dim but readable.
```

### CF2-v2

Second picture: `CF2.jpeg`.

```text
The same hall from the control room's balcony side, over a rail. Keep the rail, the table, the ladle and the crane. Make the crane bridge real: laced box girders, end carriages with flanged wheels on a rail, a walkway with a handrail, festoon cable, a glazed cab. The roof is a shallow dome of radial trusses with a centre ring and a few lamps that light the steel beside them. The far wall reads bay by bay: rammed-sand bench, slag hoist, mould stove, tool rack, extraction hood with its duct.
```

### CF4-v2

Second picture: `CF4.jpeg`.

```text
The same hall seen from the repair line's door, low. The table's flank is thick riveted plate with a ring gear, inspection doors and grease lines. The orange shutters are ribbed roller plate with dents. Walls: tile with soot tongues over every hot place, conduits that lead to boxes, a stair frame on the right with real stringers, treads and bracing. The floor carries the wear of loads dragged from each door toward the table.
```

### CF6-v2

Second picture: `CF6.jpeg`.

```text
The same hall from the freight gate, looking up at the hanging ladle against the lit wall. The ladle hangs on a real laminated hook with a sheave block and eight rope falls. The crane's girder shows its lacing and rail. Shadow side of the ladle is deep but the rivets still read; a rim of cold light follows its edge. Frost on every upper edge.
```

### CR2-v3

Second picture: `CR2-v2.jpeg`.

```text
A curved bank of control desks at a long window over the casting hall. The desks are good: give them life at arm's length. Folded steel cases with hinges and quarter-turn locks, bakelite knobs with pointers, enamel dials with fine scales and thin red needles, engraved label strips left blank, worn paint where hands rested, a paper chart that has spilled to the floor, a mug ring, a pencil on a string. The window has thick mullions, rubber gaskets, one cracked pane with tape, frost in the corners. The ceiling is steel tees and pinholed tiles with prismatic lamps. Keep the machine standing outside the glass exactly as it is.
```

### LB2-v2

Second picture: `LB2.jpeg`.

```text
A small half-built spacecraft on its work stand in a round white test lab, close. It is the hero: crumpled gold foil with stitched seams and tape, honeycomb panels with inserts, a truss of thin struts, titanium tanks, cable looms tied with lacing cord, red covers with ribbons marked blank, connectors capped in blue. The stand has jacks, castors and a turning ring. Behind it, white enamel wall panels with gaskets and fasteners, a glove-box, gas regulators and a tool trolley with foam cut-outs. The floor is pale grey vinyl, light, not dark or glossy.
```

### RL4-v2

Second picture: `RL4.jpeg`.

```text
The aisle of a pattern store: tall steel shelving full of varnished wooden casting patterns. Make the patterns the best woodwork in the game: built-up laminated pine with visible glue lines, fillets of leather, brass dowels, red and yellow shellac worn through on corners, stencilled job numbers left blank, core boxes in two halves with dogs. Shelves are bolted angle with sagging boards, card holders, chocks and rope. Dust lies on every upper face, with clean shapes where something was taken. A warm lamp over the clerk's desk closes the aisle.
```

### QC2-v2

Second picture: `QC2.jpeg`.

```text
The middle of a frozen quench channel, looking up at a burst pipe collar. The collar is the hero: a bolted flange pair with a torn gasket, an orange repair clamp, frost feathers growing out of the split, a frozen fan of clear ice down the wall. The ice shelves have thickness, fracture planes, trapped bubbles and blue-green depth; the plate wall behind them has rivets, scale and a mineral tide line. The overhead rail and its clamp are real rolled steel.
```

### QC3-v2

Second picture: `QC3.jpeg`.

```text
The climb out of the same channel. The grated ramp is black ice between its bars with frost at the edges and one worn track. Hanging baskets of woven bar, rimed on the windward side. The doorway at the top glows warm. Ice sheets lean on the walls where they broke, each with a clean snapped edge and snow packed behind it.
```

### FM17

Model sheet, on SHEET. Attach the approved `CR1-v3`.

```text
A piece of dropped ceiling from an old control room, four tiles by three, seen from below, from the side and from above: pressed steel tees and cross tees with clips, hanger wires, pinholed fibre tiles, one stained and bellied, one missing, a square diffuser with nested cones, a surface lamp with a ribbed prismatic pan and its two tubes.
```

### FM18

Model sheet, on SHEET. Attach the approved `FL2-v2`.

```text
The guide of a 40-tonne freight platform: a T-section rail with bright running faces on cast wall brackets, forged rail clips, a bolted fishplate joint, a gear rack bolted beside it, and the platform's roller guide shoe that runs on it with six rollers, a grease cup and a spring.
```

### FM19

Model sheet, on SHEET. Attach the approved `FL1-v2`.

```text
The drive of a tall freight gate: a wall cabinet with louvres, hinges and a latch, armoured conduit with glands, a motor and worm gearbox, a sprocket under a hinged guard, roller chain with a stack of cast counterweights in a guide.
```

### FM20

Model sheet, on SHEET. Attach the approved `TN1-v3`.

```text
An old battery-charging rectifier for electric tugs: a folded steel cabinet about 1.3 metres tall on feet, with lifting eyes, piano hinge, two inset gauges, a red isolator handle, pressed louvres, copper lugs under a flap, a thick cable in a coil on a cast bracket ending in a two-pole plug.
```

### FM21

Model sheet, on SHEET. Attach the approved `TN2-v3`.

```text
One portal frame from a haulage tunnel, 4.5 metres wide and 4 high: built-up orange posts and beam with webs, flanges, stiffeners, bolted knee gussets, cast feet on anchor bolts, and on one foot a haulage sheave in a pedestal bearing with its grease cap, with the wire rope passing over it.
```

### FM22

Model sheet, on SHEET. Attach the approved `LB1-v2`.

```text
Six wall panels of a clean laboratory, each 1.6 metres wide and 2.6 tall, satin white enamel on a steel frame with gaskets and quarter-turn fasteners: a glove-box window with two ports, a rack of gas regulators, a round-cornered pass-through hatch, a whiteboard, a feed-through panel with capped round connectors, and a panel taken off to show ribs, foam and cable behind it.
```

### FM23

Model sheet, on SHEET. Attach the approved `RL1-v3`.

```text
Wall services for a workshop landing, all on brackets: three pipes with gate valves, handwheels and blank tags; a fire hose on a cast reel with its brass nozzle; a steel eyewash basin with two yellow spray heads and a foot treadle; a board of chain slings with rings and shackles.
```

### FM24

Model sheet, on SHEET. Attach the approved `RL2-v3`.

```text
One repair bay for robot legs: a riveted green gauge board with four different gauges and a brass manifold, a shaded strip lamp on a conduit, a steel bench with a vice, a leg actuator in V-blocks, a drip tray, a rack of hydraulic hoses with capped ends.
```

### FM25

Model sheet, on SHEET. Attach the approved `RL3-v2`.

```text
Three metres of steel mezzanine floor from above and in section: chequer plate and bar grating between flush channels, a kerb channel with a slotted drain, countersunk bolts, a lifting ring in a cup, a worn yellow corner mark, and the girders and brackets that carry it.
```

### FM26

Model sheet, on SHEET. Attach the approved `CF3-v2`.

```text
The flank of a giant casting turntable, three metres of it: overlapping riveted plate, a ring gear with thick old grease between the teeth, a roller bearing housing, a grease block with four thin pipes and a brass oiler, and a heavy inspection door on cast hinges with four swing bolts.
```

### FM27

Model sheet, on SHEET. Attach the approved `IG9`.

```text
Things that hang on a loading trench's wall: a two-leg chain sling on two hooks, a pair of yellow wheel chocks in a holder, a junction box with a red push button and its conduit, a riveted repair patch, a drain slot with a frozen fan of ice, a scarred timber rubbing strake with washers and coach bolts, a channel post on its cast foot.
```

### Batch 5 · views nobody had framed, and nine model sheets

New cameras, in the level's `playtest.json`. Views are painted over the plate; the picture named beside the code is for mood and materials only. Model sheets go on SHEET.

### TL5

Second picture: `TL1-v2.jpeg`.

```text
The far end of the ingot gallery, where the trolley rails stop under a low loft and the way on leads to the tool crib. The loft is now a bare slab: give it honest structure at the same height and size. A riveted plate girder in burnt orange across the front, its web stiffened and holed, seated on the steel posts by gusseted brackets; under it cross beams at a regular pitch with a pressed-steel deck between them, a cable tray, a duct and the drain from above. The long white strip lamp hangs from the girder in a guarded steel trough. The bay beneath is a small bait room for the shift: coat hooks, a bench, a tin locker, a wash trough against the wall, never on the floor people cross. Keep the cable winch, the buffers, the rails, the switch box and the two wall plates, and give the plates a job as access covers with hinges and catches.
```

### TL6

Second picture: `TL2-v2.jpeg`.

```text
The way out of the tool crib toward the casting hall, seen from the ramp. The rounded pale frame is a pressure-door ring: forged, bolted, with its rubber seal, the slot its door slides in and a small hand pump beside it. Tool boards either side are worn where hands reach. Through the opening the casting hall reads deeper and colder, with the mould table lit from the left.
```

### CF7

Second picture: `CF5-v2.jpeg`.

```text
Down in the ring trench beside the great mould table. On the left the table's flank: riveted segments, a ring gear under an orange rim, rollers behind it, an inspection hatch, grease pipes. On the right the trench's curved wall in heavy plates with ribs, a tide mark, rungs set in, a kick rail, drain gullies, cable along the top in clips and two low guarded lamps that throw light along the floor. The floor is scraped steel with a gutter. Above the lip, the lit tile wall of the hall.
```

### CB2

Second picture: `CF2-v2.jpeg`.

```text
Looking up from the stair landing at the overhead crane under the hall's domed roof. The bridge is two laced girders with gussets, tied at the ends by carriages whose flanged wheels sit on the ring rail; the rail stands on a riveted ring girder held by a bracket at every wall post. A glazed cab hangs under one girder with a ladder and a caged walkway. The hoist's drums, brakes and rope falls carry the ladle by a laminated hook. The roof has radial trusses that meet in a centre ring with a vent. A square flood on the right is a real housing with cooling fins, a yoke and barn doors.
```

### RL9

Second picture: `RL1-v3.jpeg`.

```text
The lower lane of the long repair hall. On the right a lit loft front with steel windows over a tiled plinth: glazing bars, putty, two cracked panes, wire glass, a gutter, a row of brass name plates left blank, dark racks and one work lamp behind the glass. A row of hooks and a crane frame hang from curved overhead tracks into the distance. On the left, work bays, each with one warm lamp over one job. The wet floor holds long pale reflections and is bare.
```

### QC4

Second picture: `QC3-v2.jpeg`.

```text
Looking back down a drained quench channel from the top of its ramp. The water froze and then dropped away, so thick broken shelves of ice still hang from both walls at the old water line, joined across the channel in one place, with icicles under them, clear at the edges and pale in the body. Fallen plates lie along the foot of each wall. The walls below the line are dark wet tile with lime runs and rust at each steel post. The floor between is black, bare and shining. White lamps behind the shelf light it from within.
```

### CR3

Second picture: `CR1-v3.jpeg`.

```text
The other end of the control room: lockers, a fire point and the wall plan on the left, and in the middle the big planning table with a scale model of the casting hall on it, a ring of moulds and a small orange crane, lit by one enamel lamp. Model makers built it: turned brass moulds, a printed ring, wires for the crane, tiny blank number plates, two pieces moved out of place. The table has deep plan drawers, one open with drawings. Round it, where people stood: two stools, a floor worn through its paint. The far wall needs a purpose: a rack of rolled drawings, a clock, a duty board with hooks, all blank. Dark duct and cable drop to the lamp.
```

### TN7

Second picture: `TN3.jpeg`.

```text
The dispatch hall under the works, looking to its far end where the way climbs out left of centre toward a pale clean laboratory passage. The cheek wall on the right of that passage is blank: make it the end of a thick wall, faced in ceramic tile with a steel corner guard, a crash rail and a hand lamp. Satellites wait in braced steel crates on both sides. In the middle a weighbridge plate in its frame, a slewing jib crane with a chain hoist beside it, a big spring dial. Low ceiling of beams with cable tray, red sprinkler pipe and guarded strip lamps.
```

### CB1-v2

Second picture: `CB1.jpeg`.

```text
Inside the overhead crane's cab, looking down past the driver's seat to the floor and the way out along the girder. A worn sheepskin over the seat, armrest consoles with sticks, mushroom buttons and guarded switches, a foot pedal, a rubber mat with a hole where the heel rested, a coat on a hook, a fire bottle in its clip, a thermos in a bracket. Orange window frames with bolts, seals and frost at the corners. Through the glass, the hall far below.
```

### RL5-v2

Second picture: `RL5.jpeg`.

```text
The far bend of the repair hall's lower lane, with a pair of amber steel doors as the way on. The doors are heavy ribbed leaves in a steel frame with hinges, a lock case and a wash of warm light from a lamp above the lintel. A curved orange crane track with one empty hook follows the bend. Left wall: pipe rack with valves, two orange extinguisher boxes, a trolley under a dust sheet tied down with cord. Right: the glazed loft front over its plinth. The floor is bare, worn in a curve toward the doors.
```

### TN3-v2

Second picture: `TN3.jpeg`.

```text
The dispatch hall under the works, from its far end. Two rows of braced steel crates hold small satellites in gold foil, each different and each tied down. The weighbridge plate sits in a steel frame with four corner jacks. A slewing jib crane with a chain hoist stands at the left with a big spring dial. The blank-lettered board on the right is enamel with sliding tags. The ceiling is low and heavy: beams, joists, a cable tray full of tied cable, a red sprinkler main with heads, strip lamps in wire guards. A warm light at the far end shows the way up.
```

### FM28

Model sheet, on SHEET. No picture attached.

```text
The front girder of a low steel loft, four metres long, in burnt orange: riveted web with stiffeners and lightening holes, bracket seats on two blue-black posts, three cross beams behind it with a pressed-steel deck between, and a guarded strip lamp in a trough hung under it. Seen from below at three-quarters, from the front, from the side, and close-ups of the seat, the lamp and the deck's underside.
```

### FM29

Model sheet, on SHEET. Attach the approved `TL5`.

```text
A shift workers' wash place against a tiled wall: a long enamel trough on cast brackets with three push taps, a pipe above it with one valve, a soap tray, a roller towel, a mirror of polished steel, a row of coat hooks with one oilskin, a slatted bench under them and a two-door tin locker.
```

### FM30

Model sheet, on SHEET. Attach the approved `CF1-v2`.

```text
A sand moulder's bench for a foundry wall, three metres wide: a deep steel hopper of black sand with a chute, a plank bench with two half-finished moulding boxes, rammers, trowels, a riddle, a bellows, a shelf of cores under it, and one enamel lamp on a swing arm from the wall.
```

### FM31

Model sheet, on SHEET. Attach the approved `CF4-v2`.

```text
A mould-drying stove for a foundry wall: a squat firebrick-lined steel box with two counterweighted doors, one half up with racks of moulds inside, a gas ring and its pilot valves, a flue with a damper, a temperature dial, heat-blued plate round the doors, a long rake on hooks.
```

### FM32

Model sheet, on SHEET. Attach the approved `CF2-v2`.

```text
A wall lamp for a high foundry hall, two sizes: a deep enamel reflector on a cast swivel bracket with a cage and a conduit entry, and a square flood housing with cooling fins, a yoke, hinged barn doors and a ribbed glass. Show each lit and unlit, and the bracket's bolts close up.
```

### FM33

Model sheet, on SHEET. Attach the approved `CR3`.

```text
A planning table with a scale model of a round foundry hall: a low cabinet of plan drawers, a dark top with an inlaid brass ring, twelve turned moulds, a little orange bridge crane on two posts, blank brass tags, a pair of dividers and a stub of pencil. Close-ups of the crane, one mould and one open drawer.
```

### FM34

Model sheet, on SHEET. Attach the approved `TN7`.

```text
A slewing jib crane for a loading hall, three metres high: a pillar on a bolted cast base, a tapered orange jib with a tie rod, a trolley with a small chain hoist and its chain bag, a pendant control on a cable, a spring dial that hangs on the hook, and a stop bracket on the floor.
```

### FM35

Model sheet, on SHEET. Attach the approved `RL9`.

```text
A length of loft front from a factory, two bays: a tiled plinth with a steel sill, steel windows with thin glazing bars, one pane cracked, one replaced with sheet metal, one a hinged vent held by a stay, a gutter and downpipe above, a blank enamel sign on a bracket and a guarded lamp.
```

### FM36

Model sheet, on SHEET. Attach the approved `TL6`.

```text
A pressure-door ring between two rooms of a space station, three metres wide with rounded corners: a forged pale frame in four bolted pieces, a rubber seal, the door leaf half out of its slot in the wall, a ribbed threshold, a hand pump with a lever to open it when the power is off, and a small pressure gauge with an equalising valve.
```

### Batch 6 · the hall's work stations, and eight model sheets

Views are painted over the plate; the picture named beside the code is for mood and materials only. In every WS view: the wall, posts, floor and lamp stay where they are, and the job looks left half done eleven years ago, under dust and a little frost. Model sheets go on SHEET.

### WS1

Second picture: `CF5-v2.jpeg`.

```text
A moulder's place against the tiled wall of a casting hall. A sheet-steel sand hopper on four angle legs with cross bracing, riveted seams, a slide gate with a pull rod and a heap of black sand under it with a shovel standing in it. Beside it a heavy timber-topped bench: one moulding box rammed and struck off flat with a wooden pattern half drawn from it, one still open with loose sand, two rammers, a riddle, trowels and a bellows on a wall rail. Sand is trodden into the floor where the moulder stood. One enamel lamp on a swan neck.
```

### WS2

Second picture: `CF5-v2.jpeg`.

```text
A core-drying stove against the tiled wall: two tall narrow chambers of riveted plate on an angle frame, each with a lifting door on wire ropes over cast pulleys to a counterweight, a brick hearth, a flue going up the wall, a dial thermometer. One door is raised on a rack of pale sand cores. A yellow fuel pipe with two valves runs along the front to burners low down. Beside it an open steel rack with finished cores in different shapes, each lying in a tray, one broken.
```

### WS3

Second picture: `CF5-v2.jpeg`.

```text
Empty moulding boxes stacked by size on timber bearers against the tiled wall: cast-iron frames with ribs, lugs with pin holes, trunnions and cross bars inside, some in old red paint, most bare and grey. The stacks are not quite square. Above, a rail with clamps, box pins and gaggers on hooks. A crowbar leans where it was last used. Scrape marks in the floor lead away from the stacks.
```

### WS4

Second picture: `CF4-v2.jpeg`.

```text
Slag pots by the wall of a casting hall. Two thick cast bowls on steel trunnion stands, one empty with a grey glaze inside, one with a cracked crust of slag and a cold skin. Beside them leans a whole skull: a dish of iron and slag that froze in a ladle and was knocked out in one piece, rough and layered with drips, a lifting eye cast in it. Skimmer rods hang from a rail above, their ends burnt. A yellow gas lance stands in a clip. Splashes of metal have frozen on the floor.
```

### WS5

Second picture: `CF5-v2.jpeg`.

```text
Scrap going back to the melt: an orange and a blue tipping skip, ribbed and battered, full of runners, risers and spoiled castings, with a platform scale between them: a chequer-plate platform let into a ramped frame, a pillar and a big round spring dial. A lifting magnet hangs over it from a wall jib with its cable looped back. The tile behind the skips is chipped at skip height.
```

### WS6

Second picture: `RL1-v3.jpeg`.

```text
The fettling bench at the foot of a ramp: a double-ended pedestal grinder with guards, spark screens and a duct from each wheel joining into one pipe up the wall; a steel bench with a vice holding a pipe elbow, a hand grinder, files, a valve body half cleaned so that one side is bright and the other still black, welding masks and gauntlets on a rail. Grit lies in a fan behind the wheels.
```

### WS7

Second picture: `RL1-v3.jpeg`.

```text
The inspector's table: a cast surface plate on four heavy legs, a height gauge, a dial indicator on a magnetic stand, a flanged valve body chalked with a ring round a flaw. A drawing in a wood frame on the wall. An open rack with castings that passed, each with a blank tag on wire, and spray cans of dye on the top shelf. A red skip at the left for what failed, one casting in it with a painted cross. One enamel lamp hangs low over the plate.
```

### WS8

Second picture: `TN3.jpeg`.

```text
Finished castings waiting for the freight lift: folding wire-mesh stillages in blue and orange, two stacked, each with a layer of flanges, rings or valve bodies packed on timber, a blank card in each holder. A big bell-shaped housing stands on two timbers with webbing straps over it. A round loudspeaker on the tiled wall with its cable. Strap offcuts and a tin of strapping seals on the floor against the wall.
```

### TL7

Second picture: `TL5.jpeg`.

```text
The wash corner under a low loft: a long enamel trough on brackets with a brass pipe and taps, one tap with an icicle, a splash-back of small tiles, a strip of steel mirror, a roller towel. In the corner a peg rail with silver heat coats, one helmet and a bench with boots under it. One enamel lamp. The floor by the trough is stained and has a drain grating.
```

### TL8

Second picture: `TL5.jpeg`.

```text
Under the loft, looking from the wash corner to the opening into the tool crib. A deep deck of pressed steel on beams overhead. A time clock between two racks of green cards on the tiled wall, worn floor in front of it. The orange post of the crib's door frame on the right with its pressure ring beyond, and the casting hall's cold light through it. Give the bare tile to the right of the clock an honest use for a shift changing over: a notice board with blank sheets and a row of hooks for lamps.
```

### TN8

Second picture: `LB1-v2.jpeg`.

```text
A dust lock between a haulage tunnel and a clean laboratory: white enamelled wall panels with gaskets, rounded portal frames with air nozzles along their inside, a blue band at hip height with floor-level return grilles under it, a sticky blue mat, a suction wand on a coiled hose, a panel with three blank indicator lamps. The dark shutter at the far end. The floor changes from oily chequer at the near end to clean grey past the mat.
```

### CF8

Second picture: `CF1-v3.jpeg`.

```text
Along the wall of a round casting hall, under the crane walk. A line of work stations each with its own warm enamel lamp, leading the eye round the curve: a red skip and the inspector's table near, blue stillages, then racks, further off a stove and boxes. Heavy dark posts with round lightening holes every few metres. Above them the walkway on raking brackets with its cable tray. The open floor to the right is bare worn steel with scraped tracks. Orange stair towers and the glazed front beyond.
```

### FM37

Model sheet, on SHEET. Attach the approved `CF5-v2`.

```text
Eight raw grey-iron castings with their runners and risers still on: a flanged valve body, a pipe elbow, a gear blank, a bearing housing, a pump volute, a bracket, a ring, a wheel hub. Each beside itself after fettling, with bright ground patches where the risers were cut off, a parting line and a sand-cast skin.
```

### FM38

Model sheet, on SHEET. Attach the approved `CF5-v2`.

```text
A two-chamber core-drying stove: riveted plate on an angle frame, lifting doors with wire ropes, cast pulleys and stacked counterweights, burner pipe with cocks, flue with damper, dial thermometer. From the front, the side and the back, one door raised, and close-ups of a pulley, a burner and the rack inside.
```

### FM39

Model sheet, on SHEET. Attach the approved `CF4-v2`.

```text
A cast slag pot on its trunnion stand with a tipping wheel and worm box, and the skull that comes out of it: a thick dish of frozen iron and slag with layers, drips along its rim and a lifting eye. From the front, the side and above, with a close-up of the skull's broken edge.
```

### FM40

Model sheet, on SHEET. Attach the approved `CF7`.

```text
Four metres of curved trench wall for a casting pit: heavy plates on riveted channel ribs, a capping angle, a pair of armoured cables in clips with a junction box, two guarded bulkhead lamps under the cable, a set of recessed rungs, a tubular kick rail on brackets, a cast gutter grating along the foot. From the front, in section, and close-ups of the lamp, a rung and the gutter.
```

### FM41

Model sheet, on SHEET. Attach the approved `CR3`.

```text
Furniture of a planning room: a screw-height stool with a worn wooden seat and a foot ring, a steel rack of rolled drawings in three tiers with end caps, a wall clock, a black duty board with five hooks, a deep plan drawer pulled out on its runners, a table lamp's enamel shade on its drop rod.
```

### FM42

Model sheet, on SHEET. Attach the approved `RL9`.

```text
Three bays of an old steel-framed workshop window over a tiled plinth: slender glazing bars with putty, wired glass, one pane cracked and taped, one replaced by painted board, a hopper light open on a stay, a gutter along the sill, a row of blank brass plates. From outside, from inside, in section.
```

### FM43

Model sheet, on SHEET. Attach the approved `QC4`.

```text
What a quench channel leaves when it freezes and drains: a wall section three metres long with a thick ice shelf still hanging from it at the old water line, clear and blue-black in the body with white fractures, icicles under it, its broken outer edge, two fallen plates leaning at its foot, and the wet dark tile with lime runs below. From the front, the end and above, with a close-up of the fracture.
```

### FM44

Model sheet, on SHEET. Attach the approved `CB2`.

```text
The end carriage of an old polar crane: a box carriage between two laced orange girders, two flanged wheels in pinned bogies on a ring rail, a geared motor with brake drum, rail sweeps, spring buffers, a lubricator, on a riveted ring girder held by a cast wall bracket. From the front, the side, below, and close-ups of a wheel and the brake.
```

### Batch 7 · what was built last

Views over the plate; the picture named beside the code is for mood and materials only.

### CR4

Second picture: `CR3.jpeg`.

```text
The planning wall of a foundry's control room. A big slate-green pour board with eight steel ledges: rows of small blank cards in cream, orange and red, the lower rows nearly empty, because the work stopped part-way. A ledge under it with chalk, a rag and spare cards. Left, a chest of shallow plan drawers with brass handles, one open, drawings and a reading lamp on it. Right, a small steel counter with a sink, a dented tea urn, mugs on a shelf, a tap with an icicle. One guarded enamel lamp over each. Tile wall over a dark steel dado, worn rubber floor.
```

### CR5

Second picture: `CR3.jpeg`.

```text
The corner of a foundry's control room where drawings are kept: a steel rack of rolled drawings in four tiers, tied with cord, two long rolls standing beside it; a black duty board with six hooks, two brass tallies and a torch still hanging; a chest of plan drawers round the corner. Guarded enamel lamps on swan necks, fed by conduit. A dropped ceiling of pinholed tiles, a cable tray, and an empty worn floor.
```

### QC5

Second picture: `QC4.jpeg`.

```text
The dark wet tile wall of a drained quench channel, below a broken shelf of thick ice. A cast junction box with three conduits rising from it into the ice, two armoured leads to brass-headed probes, rust below it. In the next bays a sealed strip lamp and a cold pipe with a red valve wheel. Fallen plates of clear ice along the foot. The black floor is bare and shining.
```

### RL10

Second picture: `RL9.jpeg`.

```text
The glazed front of a loft in a robot repair hall, square on. Steel windows over a riveted plinth: slender bars, a row of small upper lights, one starred, one boarded with ply. Behind the right-hand panes a store: racks of boxes, drums, coils and castings, a bench with a lamp still on, a valve body half cleaned. Behind the middle panes an orange robot arm in a load-test frame with gauges and iron weights, frost on its hose. A strip lamp and a blank sign board above.
```

### CF9

Second picture: `CF7.jpeg`.

```text
Down in the ring trench round a foundry's mould table, looking along its curved outer wall: dark plates on riveted ribs, a pale tide mark at chest height, two armoured cables clipped under the coping, a guarded lamp to every fourth plate throwing light down the steel and on to the floor, sets of rungs, a tube rail and a drain grating along the foot. Above the lip, the lit hall with orange stairs and steel cladding.
```

### TL9

Second picture: `TL6.jpeg`.

```text
The jamb of a pressure door between a tool crib and a casting hall. The ring is pale forged steel with bolts and a rubber seal. Beside it on the floor a hand pump with a long lever, its pipe climbing the jamb in clips past a small gauge and a cock with an orange lever. A rack of long skimmers and a board of iron ladles beyond, grated steps, a shelf of bushes and an orange toolbox. Through the opening, the hall with the frozen ladle.
```

### Batch 8 · Chris's notes of 31 December

Views over the plate (POLISHED); the picture named beside the code is for mood and materials only. FM codes go on SHEET. One loader's arm goes through all eight RS stations: two burnt-orange side plates 1.5 m long with oval lightening holes, a round steel boss at one end and a two-jawed steel gripper at the other. Draw it the same every time.

**For whoever builds from them.** RL11 and RL12-v2 first. Not to be copied:
- **RL12-v2:** give the sand and the pattern the flanges that the casting has.
- **RL11:** leave out the lettering on the sill.
- **The arm** differs from station to station: build it once, from FM46, and use it at all eight.
- **RS3:** hoist and sink as in RS3, pump and wheel valve as in `RS3-pump`. The plate fixes which neighbour stands on which side.
- **RS1, RS7:** the desk and the small shelf stand in front of a ladder. Move them clear of it. **RS8:** the crate's lid needs something to lean on.
- **FM45:** the pattern needs flanges, and the sand a pouring channel.
- **RS5:** each gauge has a feed of its own. **RS4:** the torch lead runs under the table, not over the floor people cross.
- **Test cell:** FM48's jointed arm says "robot arm" sooner than RL11's box frame does. Build that arm in RL11's cell, with seven weights and RL11's burst hose.
- **CB4:** the step lies over the walkway. Keep it beside it, 5 cm clear, or the crane can't turn. **CB5:** three gaps, and the side beams run on across each.
- **FL6:** the stencil belongs at shoulder height.
- **IG10, IG11:** flat rungs, not pegs, and the chained opening on the same side in both. The kettle's ring and the lamp each have a cable.
- **RL14:** the bend joins the rail that comes in, level; the buffer faces the trolley.
- **TN9:** the lower main and the hand rail are two things, apart. Hoar grows on pipes, not in lines on the bare tile.
- **Sunlight:** several have bright slanting patches as if from a window. There is none: light only from the lamps.

### RL11

Second picture: `RL10.jpeg`.

```text
Close to the glass of a load-test cell in a robot repair hall. It must be plain at one glance what it is for: a mended robot arm proves behind glass that it can still lift. The orange frame is bolted to a cast bed plate with T-slots. Its arm reaches over to the right and holds a stack of seven slotted iron weights clear of the floor on a hook and shackle; beside the stack stands a tall steel scale with a sliding pointer, and a tell-tale chain hangs slack under it. The three gauges on the left have thin hoses to the arm's cylinders; one hose has burst, its braid splayed and frosted, which is why the test stopped. A trolley of spare weights, a second arm waiting on the wall with a tag, a safety net behind, a caged lamp over the load. On our side, on the sill below the glass: a small sloping control desk with two levers, a red stop knob, a clipboard and a grease pencil. The room behind goes back into shelves of labelled parts.
```

### RL12

Second picture: `PM1.jpeg`.

```text
Add one thing to the empty wall on the left, between the steel post and the red wooden pipe elbow on its stand: a display that shows how such an elbow was cast. A low steel stand at knee height, under the hanging hook. On it, left to right: half of a red-painted wooden elbow pattern lying flat side up, pale laminated timber and two brass dowels in its joint; a heavy cast-iron moulding box split open like a book, the lower half flat, the upper half propped upright behind it on a steel strut, packed with black sand, and in both faces the clean smooth hollow of the same elbow with its pouring channel; then the elbow itself in raw grey steel, flanges at both ends, one flange cut bright, the stub of its feeder still on. All three are plainly the same shape and size, 60 cm long. A trowel and a brush lie in the spilled sand. A guarded lamp on the post lights it from the side.
```

### RL12-v2

Edit `RL12.jpeg`. Keep everything but what is listed.

```text
Keep the whole picture exactly as it is and correct two objects on the low stand. 1. The wooden pattern on the left is not a shell: it is solid. Show half an elbow cut along its middle, lying on its round red-painted back with the flat cut face up, and that face is filled from edge to edge with pale laminated timber, glue lines and grain, with two brass dowel pins standing in it. No hollow anywhere. 2. The black box is not a carrying case: no hinges, latches, handle or foam. It is two separate heavy moulding frames of thick, rusty-brown cast iron, open at top and bottom, with outside ribs, a lug with a round pin hole at each end and a stub trunnion on each side. The lower one lies flat; the upper one stands on its edge behind it, held by the steel strut. Each is rammed full of coarse black moulding sand, slightly crumbled at the rim, with the smooth hollow of the elbow and its flanges and pouring channel pressed into it.
```

### RS1

Second picture: `TL1-v2.jpeg`.

```text
Goods-in of a robot repair line. A heavy blue-and-orange pallet rack, bolted to the floor and the wall, with worn beam faces: stamped steel bins of joints and seals, a new ram in end caps and greased paper, three grippers wired to a board, and on the lowest shelf, on two timber cradles, a loader's orange arm just arrived, scraped, dirty, one plate bent, a card tied to it. Beside the rack a platform scale with a sprung dial, a steel stand-up desk with a ledger, a spike of dockets and an enamel lamp, a sack truck against the wall.
```

### RS2

Second picture: `TL1-v2.jpeg`.

```text
The stripping stand. The orange arm hangs level in two web slings from two chain blocks on a yellow wall beam, its weight half on two adjustable steel stands with vee tops. One side plate is off and leans in a padded rack; inside, the ram, hoses and gear sector are in view, one pin half drawn by a screw puller. A steel drip tray with old frozen oil beneath. A red tool cabinet with one drawer open on fitted sockets, a magnetic dish of bolts laid out in order, a wall board of pullers and drifts with worn outlines, hoses capped and hooked up by length, a rag bin.
```

### RS3

Second picture: `TL1-v2.jpeg`.

```text
The wash. A deep green enamelled tank of welded plate with a rolled rim, chipped, on box feet: a lifting basket of black gripper jaws and links hangs half out of it from a small hand hoist, over dull frozen fluid. A steel splash back, a fume hood with a lip, filter panels and a riveted duct going up; a pump and filter pot at the end with pipe and a wheel valve; a scrubbing sink with a gooseneck and brushes, a rail with a rubber apron and long gloves, a slatted duckboard on the floor, a drain.
```

### RS4

Second picture: `TL1-v2.jpeg`.

```text
The welding bay. A thick steel table with a grid of holes, spattered and scorched, the orange side plate clamped to it with three screw clamps and an angle block, a bright new seam half way along a crack, chalk marks where it goes on. An old blue wheeled welding set with louvres, dials and coiled leads, the torch in its holder, the earth clamp on the table. A jointed extraction arm with a round hood, drawn down over the work. A red strip curtain on a rail to the left, a helmet on a peg, gas bottles chained in a two-wheel cart, a rod oven, a stool. No arc, no sparks: long cold.
```

### RS5

Second picture: `TL1-v2.jpeg`.

```text
The hydraulics bench. A steel-topped bench with a raised lip and a drain: the arm's ram lies in two vee clamps, the polished rod drawn half out, its gland, seals and wipers laid in order on a cloth. Above it a panel of four brass-rimmed gauges with block valves and neat bent steel pipe between them, a hand pump with a long lever at the right end. Hoses on a wall rail by length with brass ends, a rack of fittings in small steel drawers, a hose press with dies, a green waste-oil can under the bench, a jointed lamp pulled low.
```

### RS6

Second picture: `TL1-v2.jpeg`.

```text
The fitting stand. The arm stands upright, bolted by its boss to a cast pedestal with a worm-gear turning head and a crank, both side plates on again, one row of bolts home and one with the bolts only started, a long torque wrench left on the last. A step stool. Behind, a wall board of graded spanners with worn outlines, one missing; a shelf of shims in labelled tins; a stout bench with a leg vice, a surface plate with a dial gauge on its stand, a drawing held by two magnets, a jointed lamp.
```

### RS7

Second picture: `TL1-v2.jpeg`.

```text
The paint shop. Orange side plates, one in red primer, one masked with paper and tape, one finished, hang from hooks on an overhead rail against a stained steel back wall with filter panels at the foot, layers of overspray ghosting the shapes of older parts. A spray gun on its hook with a red hose, a pressure pot, a regulator with a gauge; a wheeled steel bench with strained tins, a mixing stick, stencil plates and a brush jar; a respirator and overalls on pegs; folded paper on the floor under the parts.
```

### RS8

Second picture: `TL1-v2.jpeg`.

```text
Goods-out. The finished orange arm, clean and bright, lies strapped in a timber and steel cradle on a pallet, plastic caps on its hoses, a wax seal and a tag. Beside it a half-built crate with its lid leaning on the wall, a strapping machine on a post with a coil of steel band, a nail box and hammer, a roll of wrapping paper on a bench cutter, a stencil and ink pad, a wall rack of flat boards and corner pieces, a low hand-pallet truck with its handle up, an enamel lamp on a bracket.
```

### RL13

Second picture: `TL1-v2.jpeg`.

```text
A pattern maker's bench at the end of a store of wooden patterns, the place of one careful person. A thick laminated hardwood top, dark with use, with a wooden front vice and a tail vice, planed hollows and glue drips, on a riveted steel frame with banks of real drawers with cup handles, one open on gouges in felt. On the bench a half-made pattern for a pump wheel, pale and crisp, its blades pencilled and three of them carved, curls of shavings round it, a brass-backed plane, a mallet, dividers, a glue pot. On the wall a fitted rack of chisels and gouges of different widths with worn handles, two empty places; a full-size drawing pinned under a steel rule; French curves and templates on nails; bow saws; a jar of red varnish. A jointed enamel lamp pulled low, a round stool with a dished seat, an apron on a hook. Warm lamplight, deep shade under the bench.
```

### TN9

Second picture: `TN7.jpeg`.

```text
A burst water main in a service tunnel, and now there is a pipe to burst. Add it along this wall in front of the ribs: two dark steel mains, one above the other, 25 cm and 15 cm across, on cast wall brackets at every rib, with bolted flanges and a red wheel valve, running out of the picture to the left and turning into the wall through a flanged collar on the right. Where the ice is now, the upper main has split along its seam between two ribs: a mouth of torn steel 80 cm long, the edges peeled outward. The ice comes out of that mouth and from nowhere else: a thick tongue, a frozen curtain over the lower main and the hand rail, icicles, mounds at the foot, the sheet on the floor. Hoar on both mains fades away from the break. A repair clamp and a spanner lie unused beside the ice.
```

### FL6

Second picture: `CF1-v2.jpeg`.

```text
The freight lift's gate in a casting hall, marked by the people who work there and for nobody else. Take away the big black sign board above the gate and everything that carried it, and leave the plain riveted steel lintel and the small orange warning lamp. In its place, the words FREIGHT 1 sprayed once through a cut stencil straight on to the left leaf at shoulder height, letters 25 cm tall, dull off-white, with the stencil's bridges, soft overspray, one letter doubled, half worn off by loads. Below it a small riveted enamel load plate, chipped, too small to read. Chalk marks, a paper tag on a wire, scrapes at the height of a cart. The orange frame is chipped where loads have struck it.
```

### CB4

Second picture: `CB2.jpeg`.

```text
How people board an old polar crane from the fixed walkway round the hall. The square platform under the ladder now belongs to the crane and goes round with it: a small grated step 1 m by 2 m, in the crane's own burnt orange, hung from the orange girder above by four flat steel hangers with diagonal braces and bolted gussets, the ladder's feet fixed to it. It touches the walkway nowhere: a clear dark gap of 5 cm between its edge, with a chequered lip, and the walkway's edge. The walkway's rail has no fixed opening here, only two sagging safety cables unhooked and hung on a post, because the crane can stop anywhere. The fixed walkway stays grey steel, so that the two colours tell what moves.
```

### CB5

Second picture: `CB2.jpeg`.

```text
A narrow grated walkway round a hall, 18 metres up, that has lost some of its floor. In three places along the curve ahead one or two floor panels are gone and the way is open to the hall far below: the nearest gap 8 m ahead and 2.5 m long, the others further round. The curved side beams run on across each gap, bare, with empty clips and one or two bent hold-down bolts. At one gap a panel hangs down by a corner. The orange edge cable goes on past, sagging where a post has gone. The edges before and after each gap are whole, square and lit by a small guarded lamp, so that a runner can see where to jump and where to land.
```

### IG11

Second picture: `IG2-v4.jpeg`.

```text
The top of a storage loft in an ingot store, seen from just outside its rail. Somebody on the night shift made a hiding place of it. Behind the front row of crates, in a gap that can't be seen from the floor: a bed roll on two pallets, a crate for a table with a hand of playing cards laid down as they were eleven years ago, an enamel kettle on a small electric ring with its cable run along the wall, two mugs with ice in them, a caged hand lamp on a hook, a coat on a nail, tally marks chalked on the wall. At the back an open steel locker with a heavy tool case in it. In front, only dusty crates, drums and a tarpaulin, as before. The rail, the orange girder and the brace stay.
```

### IG10

Second picture: `IG2-v4.jpeg`.

```text
The same loft from the floor of the store, with a way up that you only find by looking. Nothing leads to it openly: no stair, no ladder on the loft, no sign. On the hidden, far side of the tall steel stock rack at the left, flat rungs are welded between its uprights from knee height to the top, worn bright in the middle; from here you see only their ends. A grated board lies across the top of the rack as if it were stored there, and points at the loft, a jump away, where one length of its rail is a chain, unhooked at one end. A thin line of warm light shows under the crates on top of the loft.
```

### RL14

Second picture: `RL9.jpeg`.

```text
The end of the overhead hook rail in a repair hall, near the yellow door of the last bay. The orange rail no longer runs into the wall. It comes round its bend well clear of the glazed wall and the tiles, by 80 cm or more, and ends in the open in front of the door with a bolted end stop, a rubber buffer and a red-painted tip. Every 3 m it hangs from the roof beams on a pair of steel rods with a cross piece, two of them close to the end. An empty trolley with its chain and hook is parked against the stop.
```

### FM45

Model sheet, on SHEET. Attach the approved `PM1`.

```text
How a pipe elbow is cast, in three pieces of the same shape and size, 60 cm long: a red-painted wooden half pattern with dowels, its flat joint showing laminated timber; an iron moulding box in two halves with lugs, pins and trunnions, packed with black sand, the smooth hollow of the elbow and its pouring channel in both faces; the raw grey steel casting with a flange at each end, the feeder stub and a thin seam along the joint. Each alone, then the three together.
```

### FM46

Model sheet, on SHEET. Attach the approved `RL6`.

```text
The upper arm of a loader robot: two burnt-orange plates 1.5 m long with oval lightening holes and folded edges, spacers and through bolts, a round steel boss with a bolted bearing cap at one end, a hydraulic ram with hoses between the plates, a gear sector, a two-jawed steel gripper with serrated faces at the other end. Complete, then with one side plate off.
```

### FM47

Model sheet, on SHEET. Attach the approved `TL1-v2`.

```text
Workshop furniture of one maker: a steel bench with a lipped top, riveted legs and a bank of drawers with cup handles; a leg vice; a red wheeled tool cabinet with one drawer open on fitted sockets; a wall board of spanners with worn outlines; a jointed enamel lamp on a clamp; a round stool; a chain block with its hook; a vee-topped stand.
```

### FM48

Model sheet, on SHEET. Attach the approved `RL10`.

```text
A load-test rig: a cast bed plate with T-slots, an orange robot arm bolted to a welded frame, a stack of slotted iron weights on a hook and shackle, a tall steel scale with a sliding pointer, a panel of three gauges with thin hoses, a trolley of spare weights, and a small sloping control desk with two levers and a red stop knob.
```

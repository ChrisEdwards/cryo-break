# Level 3: rooms still to finish

What the lead and Chris want of each room, kept until its turn. The lead moves **one** into [handoff.md](handoff.md) at a time and deletes it here. Scores are the first pass of December 28.

## What the casting floor taught

It took five rounds. Get these right in round one.

- Haze lifts blacks. Start clear and dark, add a beam only near its lamp, and match the picture's 10th/50th/90th percentiles.
- Bay pitch and block size follow the viewing distance. A passage 8 to 14 m wide: frames about every 4 m, 0.6 m blocks, studs only low down.
- Floors: near-black neutral steel (red over blue 0.98 to 1.08; brown read as mahogany), broken gloss, joints and bolts you can read at 10 m.
- A level service run at one height gives scale for almost nothing.
- Clean paint is plastic. Chips, rust below bolts, frost on top edges.

## Skills by room

Every room: `room-finish`, `level-design`, `playtest`. Over budget, or before changing a shader: `gpu-cost`.

| Room | Also load |
|---|---|
| Quench channel | ice-and-water (frosted basket, icicles, frost line, pipe, wet floor), volumetric-mist (the wisp of cold at the collar), unique-skin (basket and collar) |
| Control room | unique-skin (consoles), ice-and-water (gasket frost at the glass ends) |
| Ingot gallery | gpu-cost (instanced stock), unique-skin (hoist and trolley), ice-and-water (frost on racks and rails) |
| Tool Crib | unique-skin (the gun's cradle), ice-and-water (frosted sleeve), volumetric-mist (cold falling from the cradle) |
| Repair line and loft | unique-skin (stripped chassis from the Titan's parts), gpu-cost |
| Last bay | unique-skin (the satellite) |
| Return tunnel | unique-skin (expansion joints, pressed footprints) |
| Freight lift | unique-skin (counterweight slabs), ice-and-water (iced slabs and shaft) |
| Anything that moves like a machine | robot-animation |

## In this order

The satellite (1) is in the handoff now.

2. **Freight gate** from FG1 (shutter-art.ts, 'freight').
3. **Casting floor walls:** Chris finds them too uniform and plain. room-finish: "two rich clusters beat an even spread, and they can stand behind the collider". Break the ring into five or six different bays with a reason each: a fume hood and 1.2 m duct up to the roof, a gas and air main station with valves, a stair tower with a landing, a mould store behind a mesh, a patched and scorched wall under the ladle, the gate's own machinery. Vary depth by at least 1.5 m, vary height, leave quiet wall between and behind the deck guns. No collider change.
4. **Dispatch tunnel:** now one rib repeated. It is where finished work leaves for the lift: a tug road. Three different stretches: (a) at the foot of the bay's ramp, a parked battery tug with a flat trailer and a strapped load; (b) in the middle, widen it into a loading bay with a weighbridge set in the floor, a jib hoist, stacked shipping cradles, some with a foil-wrapped satellite in them, tags and a dispatch board; (c) at the climb, bent ribs and deck plates pressed down by the loader's feet, its light through the gaps. Light differs in each. The lead adds a small ambush in (b): leave cover, 9 by 9 m clear, and three hiding places in the cradles.
5. **Ingot gallery** (the cart in the trench: real bogies, axles, coupling, load, wear; then IG1 to IG3), 6. **Tool Crib** (chests sunk in the wall, all tools identical), 7. **control room**, 8. **freight lift** with the hand on the green button: a real slap with weight, wind-up, contact, recoil (robot-animation; climb-hands.ts).

## The first pass, room by room

**3. Control room (5/10; the consoles are good).** Floor to dark studded rubber. The ceiling's many small dots become a few real downlights over the desks. Long bars of window light across the floor are the picture: a cold flood through the glass from the hall. The plan table gets its glass lid and a small model of the wheel. Seat pads are cracked leather, not metal. Frost at the ends of the glass.
**4. Ingot gallery (4/10).** Sawn ends are blank white: give them saw arcs, a darker rim, steel, copper and bronze lots. Racks in dark steel with orange beams. Trench walls: scraped dark plate, stiffeners in the same dark steel (the pale strips are the first thing you see), hoses and conduits. Rails lie in the floor between plates and stay straight on the ramp. Trolley with wheels and straps. One monorail hoist, no crane.
**5. Tool Crib (4/10).** Blue light has flooded the doorway: it should be dark steel, warm bench lamps and one cold pool on the gun. The arch is chipped orange steel, not wood. The gun is blown out: it must read as a gun. Tools hang on dark mesh boards with outlines, benches and drawers run on without gaps. Ceiling ribs are steel sections, not fat pipes. Ramp with cleats.
**6. Return tunnel (4/10).** The Titan's hall is ABOVE: its footprints are pressed down into the ROOF plates as dark dents, with no light in them (yours read as lamps; my brief said "floor", sorry). Rails 5 cm thick on brackets: these look like clay. Services on the left wall, frost at both edges, cleats on the ramp. TN2: the mouth is the brightest thing, cold haze beyond, frame black against it.
**7. Freight lift (4/10).** Dark ribbed shaft with lamps climbing out of sight. The gate's chipped orange header with two amber lamps is what you walk toward. Counterweights: thick rusty cast-iron slabs with frost on top edges, no fine white lines. Keep the green button clear and lit.
**8. Quench channel (7/10).** The basket is right for Chris. Left: it is too white, so show rust and dark steel through the frost; QC3's warm lamp floods the whole end orange, so make it a small lamp with a small pool; the ramp there is too dark to read.

## For the end

- Let nothing solid through: casting sling rack, parts cart, trench cart, sheeted trolley, tool chests (colliders to match, routes clear).
- Load test: the stand is lost in the dark. A cold work lamp on the frame and weights, LOAD TEST a lit sign, gauge column in painted steel. Hard shadows of the frames on the lower lane, as in RL1. Trolley cloth reads as clear plastic: matt canvas. Bench lamp throws a big blot on the wall: stop it casting.
- The amber door is still flat: chipped edges, raised panels, deeper amber (kit/foundry-door.ts).

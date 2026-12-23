# Level 1 rooms: the refit

**The source of truth for what each room of WAKE CYCLE is and looks like.** Read *Story facts*, *The deck*, *What must not change*, then the one room you're working on. Story and lines: [STORY.md](../STORY.md) Part 7, which outranks everything here. Pictures: [image prompts](../prompts/wake-cycle-images.md). Method: skills `level-refit`, `room-finish`, `level-design`.

Coordinates are the game's: x east, z south, so the lift end of the level is north (−z). Codes such as `at1` are cameras in [`playtest.json`](../../src/levels/wake-cycle/playtest.json). Nothing here is built yet.

---

## Story facts this level must show

| Fact | How it shows | STORY.md |
|---|---|---|
| Aegis-9 is a genuine civilian cryo-research station. The vault was built for long sleep trials, which gives this deck its **hospital feel** | Every room is a clinic, a laboratory or a cold store. Nothing hints at the military half | Part 3, *Why a military station…*; Part 7, *Dropped* |
| **HALCYON's core lives in the vault with the sleepers**; the core array over the pods is her body | The atrium is the middle of the vault: pods on nine sides, her core hanging among them | Part 3, *Two halves* |
| **About eleven years** (cycle 0447). A wake was due at cycle 12 and never came. HALCYON cut the station to minimum heat and made it look dead | Clean, dry, cold, dim, everything on standby. Not rusted, not wet, not wrecked | Parts 2.9, 3 *Time* |
| The sleep was a **planned shelter**: people left the place in order | Things are put away. The only disorder is the corridor barricade, from cycle 0014, when the wake didn't come | Parts 2.8, 9 |
| Your pod, 2-07, with your wife (2-08, right) and daughter (2-09, left) beside it, **frosted over and unlabelled** | You can see that they're occupied, and nothing tells you who. No name, no emphasis | Parts 4, 8, 9 |
| **2,184 residents, 1 awake.** After the strike **1,472**: 712 lost | The board, and the pods round the atrium, driven by the same count | Part 7, *The count* |
| Propellant is stored in Cold Storage, and Crane 2 is **frozen to its rail** with the amber card in its cab | Orange tanks are the only warm colour in a white room; the card's glow in the iced cab | Part 7, beat 4 |
| The fight heats the hull, and the hull is watched | HULL ΔT screens in six places, climbing. Scenery: no one explains them | Part 6 |
| The strike comes **from outside**, minutes after the fireball | No hole, no fire, no torn wall in this level. Power, light and pods are what is lost | Part 7, beat 6 |
| The purge is HALCYON **cooling the station**, not gas to kill you | It pours from the coolant manifolds you have seen on the walls since you first came in | Part 7, beat 6 |
| **No Earth, no planet, in any view.** Every window faces away; the lift shaft has none | One window: the atrium's oculus. Stars only | Part 5 |
| One reveal per level, seen or heard, **never read**. HALCYON never lies. "No one reads the monitors" | Screens and notes may be true and detailed; no beat depends on one, except the board's two big numbers, which SPARK reads aloud | Parts 4, 5 |

SPARK caused your pod's fault and hides it until Level 2. **Don't hint at it:** no cut hose, no tool by your pod, no guilty pose.

### What today's level gets wrong

1. **No sleepers in the atrium.** HALCYON says *"Every one of them is sleeping peacefully"* there, to a room with no one in it, and her core hangs over an empty well (Part 3 has it over the pods).
2. **Living plants under magenta lamps** in the atrium, at (±10, −62.1). Eleven years at minimum heat, and they spoil Level 2, where the garden is the only living place. Remove them.
3. **Rust, leaks and stains everywhere.** It reads as a derelict ship left in the rain, not a clinic kept cold and dry by robots.
4. **Bay 2 shows nine pods.** The count gives every bay 182, and the sign says *2-01 — 2-20*. Show the rest below the floor, and let the sign say *2-01 — 2-182*.
5. **2-08 and 2-09 wear printed numbers.** Part 9 says unlabelled. Let frost cover both plates.
6. **The lift car and shaft are not the ones Level 2 opens in**: rust-brown here, black steel and pale panels there, a minute later.
7. Wording only: comments call the core's well a *reactor well*. The reactor is at the far end of the station.

The screens, signs, hologram and oculus were checked: no planet, no military half, right counts.

---

## The deck

**A white cathedral where two thousand people are asleep, and the thing that watches them is made of gold.**

It's the vault of a sleep-research hospital: pearl-white enamel ribs and panels standing out of ink-blue dark, one thin line of lavender light running through every room, and rows of frosted faces of glass. Level 2 is a farm: sage, jade, wet ice, silver. This is a clinic: pearl, ink, lavender, gold, dry frost. Same builders, so the same bolts, door frames, railings, labels and cable trays, from the same kit.

**The first ten seconds are the pitch.** You lie on your back under frost. SPARK's light is at the glass. Behind him a ribbed white vault, higher than you'd believe, breathes with lavender light. The capsule tips you upright, and your view rides down the ribs to an avenue of sleepers and out through glass, on both sides, to hundreds more.

### Palette

| Part | Colour (sRGB) | Where |
|---|---|---|
| **Pearl** | `0xc6c8cf`, satin enamel | ribs, door frames, pods, clinic panels |
| **Ink** | `0x232a45` | the wall behind the ribs, acoustic quilting, ceilings between ribs |
| **Plum-grey** | `0x4a4560` | wainscots, consoles, upholstery |
| **Chalk blue** | `0x8fa3ba` | Med-Deck curtains, bands, floors' inlays |
| **Gold** | `0xc99a4a`, metal, satin | **only what is colder than ice:** HALCYON's core, coolant manifolds, transfer lines, bayonet joints |
| **Dark floor** | `0x2b2f3a` rubber, `0x3a3f4c` resin with pale flecks | everywhere but the theatre |

### Colours that mean something

- **Lavender light `0xc3b5ff` is HALCYON.** One recessed line, 4 cm wide, runs along a cornice in every room, unbroken from your pod to the lift. It swells and fades by about 15% every five seconds, like someone asleep. When she looks at you it warms with her panels; at the strike it goes red, then dark along the side that was hit. She never explains it.
- **Amber `0xffb673` is the way on**: exit lamps, the amber card, the amber door. Nothing else.
- **Orange paint is propellant.** Only in Cold Storage.
- **Pale cyan is coolant**: canisters you can burst, and the purge. Keep it off trim and doors, so the thing to shoot stands out. The blue-card door keeps its blue.
- **Gold is metal, never a lamp.** Amber lights, gold shines. That keeps it apart from the way on, and from Level 2's golden garden.
- **Frosted canopy light** is a cold blue-white, brightest where a sleeper is alive.

### Light

Mostly dark, from fixtures you can see. Pearl catches it, ink swallows it: contrast comes from the paint, so rooms need fewer lamps. One key light a room, on its hero. Low ambient (0.45–0.6). Greyscale test: exits must still read.

### Surfaces

No rust, streaks, mould, flaking paint, puddles or scorch (one exception: Cold Storage after the fireball). Wear is what robots and eleven years of cold do: polished tracks where units have rolled, faint wheel arcs, yellowed sealant, a panel swapped for a slightly different white. Frost only on what is really cold: transfer-line joints, valve stems, canopies, Cold Storage. Boil-off lies on the floor by pods, never as haze at eye height.

### How neighbours differ

| | Feeling | Shape | Light | Hero |
|---|---|---|---|---|
| Cryo-Bay 2 | awe, alone | long, high, ribbed nave | from the pods, both sides | the avenue of sleepers |
| Thaw Corridor | promise, then unease | tight tube that swells and splits | warm lamps gone dark, then cold from below | the Break |
| Grand Atrium | being watched | ten-sided drum and dome | the core, the sleepers | HALCYON's gold core |
| Med-Deck | too clean | low and bright, then a round theatre | white, even, shadowless | the Hands |
| Cold Storage | exposed, −60 °C | shed, open on a rack canyon | hard cold floods, orange tanks | Crane 2 in ice |
| Spire Lift | leaving | small box, tall shaft | lavender falls away, jade arrives | the shaft |

---

## What must not change

**The sleeper board (Chris, 2026-12-22): "The sign with all the sleepers on it has to stay... and how it gets bled with red when it gets hit. Dont change that."** Its place, size, look, the fall from 2,184 to 1,472 and the red bleeding across it stay exactly as built. Nothing may cover it, outshine it or draw the eye away while it falls.

**Better rooms, not new story (Chris, 2026-12-22): "The board looked perfect as it was. No change to it. I just wanted the rooms to look much better."** So the refit changes architecture, materials, light, dressing and props. What the story already put here stays what it is, only better made. That overrules these parts of the design below:

- **No sleepers round the atrium.** Its arches hold ink quilting, pearl ribs and coolant pipes. The board alone shows the count and the loss.
- **HALCYON's core stays what it is:** her floating vital-sign screens round a column of light. Make the glass, the light and the ring beautiful. No gold machine.
- **No wake kits, no unfolding surgical arms, no shadow over the window.**

**Everywhere**
- **Collision inside the play space**: floors, ramps, stairs, cover, rails, doorways. Wrap the old build in `collidersOnly` and dress over it. Dressing stands no more than 0.15 m into a lane and never narrows one under 1.8 m. Walls and roofs may move out and up.
- **Every line, trigger, wave, flag, pickup, canister, checkpoint and door**, by id and position. [`script.ts`](../../src/levels/wake-cycle/script.ts) finds doors, canisters and waves by id.
- **Every route, vault and old spot** in `playtest.json`. Add to them; all must pass.
- **The four secrets** and how they open. A sharp eye can still find each one; the refit neither hides them nor points at them.

| Room | Keep |
|---|---|
| **A** | Your pod at (0, 0.35, −1.6) and the capsule's ride; 2-08 at x +2.55, 2-09 at −2.55; six side pods; the wrench at (3.4, 1.25, −13), first thing on your right; the Wasp asleep at (0, 5.5, −19) over the exit; the opening's timing; S1's hatch at (−8, −20) and hideout; the ranks tied to bays 1 and 3 |
| **B** | The pit at z −36 to −44 (you must jump it, −3.5 deep, respawn before it); the barricade crates at (±1.95, −32) and the toppled chair; the Pulse Repeater alcove at (4, −30); *ACCESS DENIED · LAST ATTEMPT: CYCLE 0014* at (−2.48, −49.5); the shutter at z −50.4 with the HULL ΔT over it; two docked Wasps, each by its canister; S4 at (2.5, −52); the vision panel in the atrium door |
| **C** | The well, bridges, dais and its stairs, pylons, catwalk at +6, ramps, four grav-lifts, crates, canisters; the array's centre (0, 8, −81), its 260 panels and how they move; the board at `VAULT_BOARD`; four purge manifolds; Prime's entry at (0, 0, −65.5); every door |
| **D** | Ward bays, portals, theatre, gallery, ramp and stairs; panes that break; the card in the scanner's cradle; S2 |
| **E** | **The ice stays open floor** (decision 192). The ramp along the z −68 wall, the four wall pylons, tanks, valve, canisters, console, crane states and path, six cassettes, S3's ice wall |
| **G** | Car, gate, ride, fade; the landing sign *DECK 3 · HYDROPONICS*; no window |

---

## The beats, and what must be in sight

Each beat has a camera. A room isn't done until its beat reads from there.

| Beat | Where you are | You must see | Camera |
|---|---|---|---|
| Waking | lying in 2-07, held | the pod screen at your right shoulder, SPARK's lens at the glass (0.4, 2.4, −3), the vault behind him | `ac1` |
| The capsule rises | same, about 5 s | ribs → lavender line → stacks both sides → the avenue → the exit, in that order | `ac1` to `ac2` |
| *"Hold still, Engineer"* | at the bench (3.4, −13) | the Wasp unfolding over the lit exit, against pale ribs | `ac2` |
| Someone tried to get out | corridor | the barricade, before the locked shutter | `tc1` |
| *"Every one of them is sleeping peacefully"* | atrium door | **the sleepers she means**, above and all round, and her in the middle | `at1` |
| Which way first | same | Med-Deck's lit door left; blue door right; amber door dead ahead on the dais, shut | `at1` |
| *"You are the warmest thing aboard"* | anywhere in the hall | every panel turned to you, amber. No new dressing above head height round the well, so nothing comes between you and the array | `at2` |
| *"Please lie on the table"* | theatre | the table in the only pool of light, the arms above it | `md2` |
| The card, out of reach | Cold Storage floor or gantry | the amber glow inside the iced cab at (33.8, 6.2, −82.4) | `cs1`, `cs2` |
| The crane fails (guided) | console (46.15, 5, −82.12) | cab, rail and ice in one view, straight down the rail | `cs3` |
| Vent, cloud, fireball | the floor | the tank under the crane is the one with the valve towards you; vapour spreading under the rail | `cs2` |
| The dock (guided), *"Good boy, Spark!"* | console | the cab arriving, card lit | `cs3`, `cs4` |
| *"Brace for impact"* (guided) | just inside the blue door, x 14 | the array snapping round, red | `at5` |
| **The board falls** (guided) | same | 2,184 → 1,472 in full, unobstructed, **with bays 11, 12 and 4 going dark either side of it** | `at5` |
| The purge | dais, facing the well | gold manifolds opening, white pouring over the floor, Prime's way in | `at6` |
| *"The lift — go!"* | on the bridge | amber door, green lamp, stairs clear, board reading 1,472 | `at7` |
| *"There is no one to call"* | in the car | shaft wall sliding down, then the first jade light | `sl2`, `sl3` |

**The screens that matter:** the pod unit (arm's length, read lying down) and the sleeper board (big figures legible at 30 m). Keep frost, reflections, beams and mist off both.

**Order of discovery:** sleepers as individuals (bay) → someone tried to leave (corridor) → how many, and who watches them (atrium) → what she does to people who wake (Med-Deck) → fire in the coldest room (Cold Storage) → what that cost (atrium again).

---

## A. Cryo-Bay 2

**Story:** beat 1. You wake among sleepers, held still by a machine. The room says: this was built with care, for a very large number of people, and you're the only thing moving in it.

**Feeling:** waking in a cathedral at night. **Remember:** the avenue.

- **Shape.** The nave keeps its 16 × 25 m floor and gains height: pearl ribs every 2.5 m spring from floor sockets, curve in over the glazing and meet at a spine 15 m up (12 today). Ink quilting between them. The spine is a slot with HALCYON's line in it, right over your face as you lie there. The end walls are apses: a shallow half-dome behind your three pods, a deep pearl reveal round the exit.
- **Heights:** dais +0.35, floor 0, trench grating 0. **Below the grating the bay goes on down:** five lit decks of pods to about −10, under the 1.8 m slot. Look down once and Bay 2 stops being nine pods and becomes 182.
- **The pods** stay the hero model (`cryopod.ts`), refinished: pearl shell, plum seals, gold bayonet at the coolant port. The canopies are the change: today they are blank white panes. They need frost thick at the edges and thin at the middle, lit from inside behind the head, with a suited sleeper's dark outline.
- **Bays 1 and 3** through full-height glass: six ranks a side now fading into blue fog. Give them their own strip of light at each rank so they read as rows of people, 30 m deep, with the gantry crane passing slowly behind.
- **Light:** key = the lit canopies, from both sides. Lavender spine. A small amber lamp over the exit. Your own pod's unit red-orange behind you.
- **Life:** boil-off sliding off the daises, the crane's slow trip, the line breathing, status beads out of step.
- **Objects:** the wrench on a service bench under a task lamp; the tool cart (robots' own, squared up); a night-watch desk with its chair pushed in; the *residents are sleeping* sign. Frost has covered the number plates on 2-08 and 2-09.
- **The bridge to S1** and the hideout keep their bedroll and lamp: the only untidy metre in the bay.

**Cameras:** `ac1` opening, `ac2` the avenue, `ac3` back to the three pods, `ac4` Bay 1 through glass.

## B. Thaw Corridor

**Story:** the way people were meant to walk out, at cycle 12. The barricade is from cycle 14, when they hadn't been woken and a few had got up anyway. Then nobody, until you.

**Feeling:** promise, then unease. **Remember:** the Break.

Three parts in 35 m, each a different section of tube:

1. **The rewarming walk** (z −25 to −35). A clinic passage: pearl coves, a padded handrail, a bench ledge, rounded lockers. Overhead, a run of warming lamps shaped like long petals, all cold but one pilot glow. Warm wood-pale padding is the only soft thing on the deck. The decontamination arch is the first ring of it. The Pulse Repeater's alcove is a security locker, open, amber-lit.
2. **The Break** (z −35 to −45). The vault sits on its own thermal mounts, so here the station is cut in two. The white lining stops at a clean edge; the tube swells, roof up to 7 m; a pleated silver bellows, 60 cm folds, wraps the gap like the inside of a lung. The pit is the joint itself: gold transfer lines as thick as your leg cross it below, one weeping frost, lit cold from underneath with slow vapour. You jump it.
3. **The dock end** (z −45 to −60). Pressure-hull steel and ink panels, a heavy ring shutter, two white-and-blue Wasps folded in ceiling cradles like surgical tools, each beside a canister. Through the door's window: a gold gleam.

- **Not a repeated wall:** lockers and handrail, then bellows, then ribs and cradles. The pulse line runs through all three and jumps the gap on a flexible loop.
- **Light:** one warm pilot; cold from the pit; one hard white over the shutter.
- **Objects:** the crates and chair dragged across the walkway, scuffs behind them; behind the barricade the floor is unmarked.

**Cameras:** `tc1` in, `tc2` the Break, `tc3` the dock, `tc4` back.

## C. Grand Atrium

**Story:** beats 2, 3, 5, 6, 7. The middle of the vault. HALCYON's body, among the people she keeps. Everything she says here is about them, so they are here.

**Feeling:** walking into someone's bedroom and finding two thousand people in it, and a mind looking down. **Remember:** the gold core in a ring of sleepers.

### Space
- **Below the catwalk, nothing moves.** Octagon floor, well, bridges, dais, ramps, lifts.
- **Above it (y 12.6), the hall opens into a ten-sided drum**, apothem 21 m, under a dome springing at 22 and closing at 30 on the oculus. Ten pearl ribs run from the floor to the oculus collar. **One side is the lift wall:** the Spire's white shaft climbing it, the board on its front. **The other nine are tall arches, and behind each is a bay of sleepers.** Med-Deck's roof (6.7) and Cold Storage's (11.8) pass beneath.
- **Bays 4 to 12, one an arch,** 10 m wide and 8.5 m high: tiers of pods raked back and up like an opera house, 13 to a tier. About seven tiers show; the rest go up out of sight. Instanced, each tied to its pod in `game.sleepers`, exactly as `stacks.ts` does for bays 1 and 3. Bay 2 is the one you woke in, with 1 and 3 beside it. All twelve are now real places.
- **Order**, anticlockwise from the left of the lift wall: **12, 4, 5, 6, 7** (over the door you came in by)**, 8, 9, 10, 11** (right of the lift wall). With the count's real losses (12: 135; 4: 60; 5: 113; 6: 29; 9: 11; 10 and 11: all 182; 7 and 8: none) the dead side is one arc centred on where the satellite hits.

### HALCYON's core
Replace the blue tube and wire ball with an object. **A gold cryostat, 9 m long (y 3.5 to 12.5) and 3 m across at the top, on a tapered pearl stem that drops 17 m from the oculus collar**: seven round gold plates, each smaller and colder than the one above, joined by gold rods and hundreds of fine looped lines, ending in a dark glass lens the size of a head. No collider, and from the entrance you still see the amber door beneath it. Modelled on the dilution refrigerators that quantum computers hang in: each tier colder, gold so it can't tarnish. A warm glint in a cold room. The 260 vital-sign panels orbit it as now, thin glass with a real edge.
It must be beautiful, and clearly a machine that can't come down to you.

### Floor and edges
- Well terraces in dark resin with pearl nosings; the well's floor a gold coolant ring round the pedestal, frosted. Dark rubber walks to each door.
- The four purge manifolds at (±19.65, −72.7 / −89.3): gold, tall, plainly valves on a wall, frost on their lips. Two more dry skids replace the planters, same footprint.
- The dais is a watch-keeper's bridge: curved plum consoles, chairs pushed in, the planning table, amber door dead centre.
- Catwalk underside pale and ribbed: you spend a third of the fight below it.

### Its states

| State | Core and panels | Bays | Line and lamps | Air |
|---|---|---|---|---|
| **1. Before** (`at1`–`at4`) | slow orbit, lavender-white; gold lit from the oculus | nine banks glowing blue-white, dim at the top | lavender, breathing | clear; a cool shaft from the oculus |
| **2. The gaze** | panels stop, turn to you, warm to amber; the lens follows you | dip a little: she's attending to you | warms with her | still |
| **3. Alarm** | snap toward the hit, red | unchanged, which is the dread | red beacons, one door at a time | dust shaken from the ribs |
| **4. The hit** | a third of the panels die in a ragged flicker, on that side; the core swings on its stem and settles | all lights out for a breath; most come back | out, then back weaker | haze from the dome |
| **5. The count** (`at5`) | hangs dim | **white-hot, red, black, pod by pod, as the board falls** | only the board and the banks | clear, so the board reads |
| **6. Purge and Prime** (`at6`) | orbit fast, coolant blue; frost climbs the gold | survivors bright, in front of you; the dead arc is behind you and to both sides | cold blue from below; red over sealed doors | manifolds pour; the well fills to its rim |
| **7. After** (`at7`) | standby: half-lit, gutter, almost still | as they are now, for good | lavender gone from the struck side; **amber door and green lamp** are the brightest things | mist thinning at your knees |

Nothing breaks open. The damage is that lights are out and stay out.

**Cameras:** `at1` first sight (**master picture**), `at2` the hall from the side, `at3` from the catwalk, `at4` looking back, `at5` the count, `at6` the purge, `at7` the way out.

## D. Med-Deck

**Story:** the place HALCYON sends people who wake. *"Please lie on the table."* The sedation order on Dr. Halversen is on a screen, for those who look. The beds are made.

**Feeling:** too clean, too ready. **Remember:** the Hands.

- **Ward** (ceiling 4.6–5.2). Six recovery bays as rounded pearl alcoves, not boxes against a wall: each with a curved headwall, a chalk-blue curtain on a curved track, a made-up bed. Soft even light from a floating ceiling with coved edges. Dark blue resin floor with a chalk inlay leading to the theatre. A frosted-glass screen turns the partition into a silhouette of what's beyond.
- **Theatre.** An ellipse drawn in the roof, the light and the floor, since the walls stay put: a shallow coved dome (up to 8 m from 6.7), a round laminar-flow ceiling 5 m wide, and under it the only pale floor on the deck. The scanner ring stands at its focus.
- **The Hands:** a hub over the table with six slim pearl arms, folded up against the dome like a resting spider, gold at the wrists, their tips capped. They are what you see first through the portal, and nothing says what they are for. (They stay folded unless Chris approves item 2 below.)
- **Gallery** (+2.4): a dark, comfortable viewing room, low plum seats and desks at the glass (inside today's desk footprints), looking down at a bright table. People watched this.
- **Light:** white and shadowless in the ward, one hard pool in the theatre, violet sterilising strips in the scrub room, the gallery dark. Drop the teal and green: too near Level 2.
- **Objects:** instruments under sealed film; a wheeled stand on the wrong side of the table; the blue card in the cradle; under the ward floor, S2.

**Cameras:** `md1` ward, `md2` theatre, `md3` from the gallery, `md4` ward, looking back.

## E. Cold Storage

**Story:** beat 4. The coldest room aboard holds the most violent heat source. You learn it by looking: white everywhere, and four things that are orange.

**Feeling:** stepping outside in winter. **Remember:** the crane in its ice.

- **Shape.** The ice, ramp, gantry and pylons stay. **The z −94 wall opens, behind a mesh guard, onto a rack canyon**: two rack faces 12 m high, 4 m apart, running 35 m back into frost and dark, with a stacker crane stopped in the aisle. It's what the room was for, and what Crane 2 served. The sawtooth roof keeps its height, 10 to 11.8 m, because the atrium's sleepers lie right above it: deep pearl trusses with finned coolers hung between them.
- **Walls** of padded freezer panel, quilted by frost at every joint: hoarfrost feathers thickest at the door seals and the ceiling, where warm air got in, and thins toward the floor. No pale grids.
- **Crane 2:** cab, trolley and rail swallowed in clear ice, icicles a metre long, the amber card glowing through the cab's frosted glass like a lantern. The hero, and the only thing lit from inside.
- **The ice floor** is a pale, scraped sheet with depth, wheel tracks frozen into it, blue where it's thick (`ice-and-water`). It must read as slippery and stay easy to see robots against.
- **Tanks:** thick-walled, bright orange, banded in steel, frost line at the liquid level. No rust. The one with the valve has the clearest floor round it.
- **The six hanging cassettes:** pearl sample drums in cages, on the same overhead line.
- **Light:** four hard cold floods with visible cones, blue-black canyon behind, amber at the console.
- **After the fireball** (`cs4`): rail and cab bare, black, dripping; the frost gone from everything above the tank in one clean circle; a soot bloom on the roof; ice wet and mirror-bright below; steam. The far corners are still white. The warm patch is the crime.

**Cameras:** `cs1` in, `cs2` crane from the floor, `cs3` from the console, `cs4` after the fire.

## G. Spire Lift

**Story:** beat 8. SPARK's hope, HALCYON's answer, and no window.

**Feeling:** leaving, too easily. **Remember:** the light changing colour.

- **It's Level 2's car and shaft, before the frost.** Use [`shaft-dress.ts`](../../src/levels/hydroponics/shaft-dress.ts) and [`car-dress.ts`](../../src/levels/hydroponics/car-dress.ts) without their frost, so the car you leave in is the car you wake up stuck in: riveted black plate, planed rails, painted panels, coved ribs, its green ceiling vent.
- **The approach** from the dais is a pearl reveal two metres deep, in the atrium's ribs. The threshold is where white ends and black steel starts.
- **The ride:** HALCYON's line runs up the shaft wall for eight metres and stops. A stretch of dark, lit only by the car. Then, from above, jade edges down the plates: the *DECK 3 · HYDROPONICS* landing, the first of Level 2's colour. Fade before you reach it.
- **Life:** counterweight passing, cables running, the gate's shadow sliding over the wall.

**Cameras:** `sl1` from the dais, `sl2` climbing, `sl3` the first jade.

---

## Proposed layout changes

None touches a place you can stand. For the lead to decide before building.

| | Change | Why | Touches | Risk | Advice |
|---|---|---|---|---|---|
| 1 | **Atrium: ten-sided drum above y 12.6, dome to 30** (19.5 today), nine arches of pods, oculus up from 23 to 32 | The room's idea, and it puts HALCYON's core back with the sleepers | `b.shell` roof and walls, oculus, its spot (22 m long today), dome lamps, rain of dust at the hit, reverb | Pods' cost. The banks reach 14 m out, over Cold Storage and Med-Deck, so no roof beside the atrium may pass 12.2 m. The drum is outside zone C's box, so it needs `b.claim('C')` | **Do it** |
| 2 | **Planters out, dry coolant skids in,** same footprint | Contradicts the story; explains the purge | (±10, −62.1) and its lamps | None: same colliders | **Do it** |
| 3 | **Cryo-Bay 2: ribs and roof to 15 m; five decks of pods below the trench grating** | Bay 2 has 182 pods; the opening shot needs height | roof, trench floor (drawn only; the grating's collider stays) | Something dropped through the grating must still land: keep the −0.7 collider | **Do it** |
| 4 | **Corridor: tube swells to 7 m high and 1 m wider behind the colliders at the Break** | Three spaces instead of one | walls and roof, z −35 to −45 | A wall seen 1 m behind its collider: put a rail or pipe on the collider's line | **Do it** |
| 5 | **Cold Storage: rack canyon beyond the z −94 wall,** no higher than 12 m | Depth, purpose | wall panels; `mesh` guard on the old wall's line | Shots: the guard must stop them, or canisters and bolts sail off for 35 m | **Do it** |
| 6 | **Theatre roof to 8 m, domed** | Makes the Hands | roof only; the gallery's `vaults` get more headroom | None | **Do it** |
| 7 | Cut the four 4 m pylons by the bridges to 1.1 m | They stand in the view of the core and the lift door from the dais | cover in the Prime fight, bolts, robot paths | Changes the best fight in the level | **Don't.** Dress them as slim lamp standards inside the same collider |

## Needs Chris's approval

**Closed 2026-12-22: none of these is built.** Chris wants better-looking rooms, not new story elements. Kept as a record.

New story facts. Each is left out until he says yes, and the rooms work without it.

1. **Wake kits laid out for cycle 12.** Behind the corridor lockers' glass: rows of numbered trays, folded foil blankets, water, never touched. Says without words that someone meant to wake them. Canon says only that a wake was set. *Without it:* the lockers are shut.
2. **The Hands unfold.** On *"Please lie on the table"* the six arms open over the table, and fold again when the fight is won. Scenery: they never reach you. *Without it:* they stay folded.
3. **HALCYON's body is itself deep-frozen, and gold.** Canon gives her a glowing core array; this says what is inside it. It would also be what you see in the ending's vault.
4. **The oculus dims as a shadow crosses the stars** just before the alarm. I advise against it: Chris cut a glint on the lift for good reasons, and it risks giving orbit away.

---

## Build plan

### What today's level costs

1600×900, robots cleared, from `reference.js`:

| Camera | Draws | Triangles | | Camera | Draws | Triangles |
|---|---|---|---|---|---|---|
| `ac1` | 926 | 1,037k | | `at6` | 724 | 998k |
| `ac2` | 997 | 1,042k | | `at7` | 335 | 157k |
| `ac3` | 256 | 606k | | `md1` | 188 | 161k |
| `ac4` | 234 | 596k | | `md2` | 163 | 130k |
| `tc1` | 880 | 859k | | `md3` | 691 | 429k |
| `tc2` | 695 | 780k | | `md4` | 718 | 998k |
| `tc3` | 730 | 457k | | `cs1` | 325 | 280k |
| `tc4` | 370 | 649k | | `cs2` | 290 | 285k |
| `at1` | 501 | 336k | | `cs3` | 713 | 461k |
| `at2` | 594 | 373k | | `cs4` | 323 | 278k |
| `at3` | 637 | 849k | | `sl1` | 209 | 114k |
| `at4` | 592 | 841k | | `sl2` | 733 | 860k |
| `at5` | 420 | 224k | | `sl3` | 695 | 855k |

**Where it goes** (`cost.js`): no zone here has `sees`, no door has `sight`, and nothing is claimed, so every room in the view's direction is drawn through its walls. Waking in the pod bay (`ac2`) draws the crane's icicles in Cold Storage, 127,000 triangles, four walls away. The pod bay alone stands about 600,000 (`ac3`, `ac4` face away from everything else).

### Targets

| Room | Any view, neighbours in | Room alone | Standing |
|---|---|---|---|
| A | 300 draws, 700k | 150, 450k | 350k plus instances |
| B | 250, 500k | 120, 250k | 200k |
| C | 300, 800k; 1.1M with the purge's robots | 150, 600k | 450k plus instances |
| D | 250, 500k | 130, 300k | 300k |
| E | 250, 500k | 130, 350k | 300k |
| G | 150, 250k | 80, 200k | Level 2's own |

Textures: 16 MB a room. HALCYON's core may have the level's one 2048 skin. Ten point lamps and four spots in view; the level has 115 lamps today.

### Order

**1. One agent, first, alone: cheap, then shared.** Land each by itself.
1. **Culling, no change to the picture.** `b.claim` per zone, `sees: ['X@door']`, `sight: true` on the doors, except those with a window (`dB`, `dCD`): you can see through them shut. Expect `ac2`, `tc1`, `at6`, `md4`, `cs3` and `sl2` to fall by more than half. Prove with `cost.js` and a before-and-after picture of each camera.
2. **Move the ring kit** from `src/levels/hydroponics/kit/` to `src/levels/kit/`. It imports nothing of Hydroponics' (only `render/`, `game/`, `levels/shared/`), so it's a move and an import change. Move `portal` and `sheetRoof` out of `opening-parts.ts`, `round-kit.ts`, `shaft-dress.ts` and `car-dress.ts` with it (the last two to `levels/shared/`). Hydroponics' pictures must not change.
3. **Shared parts for this deck,** each with a look in the kit lab: paints `pearl`, `ink`, `plum`, `chalk`, `gold`, `goldDull` in `ring-paints.ts`; wall styles `CLINIC_WALL` (pearl panel, plum base, chalk line) and `VAULT_WALL` (ink quilt between pearl ribs); `rib` (a curved vault rib with socket and cap); `pulseLine` (HALCYON's line, one driver for the whole level so it changes everywhere at once); `goldLine` (transfer line with bayonets and frosted joints); deck doors in pearl.
4. **`pod-bank.ts`:** the instanced sleepers of `stacks.ts` made general: any slots, any bays, driven by `game.sleepers`; three versions of the pod (hero; 1,500 triangles inside 15 m; 120 beyond). 819 pods round the atrium at 120 are 98,000 triangles in about 6 draws. New canopies: frost, inner light, a sleeper's outline.

**2. Two agents.**
- **Atrium:** C with its seven states. The master picture, so it sets the deck. The biggest job.
- **Pod bay:** A, then B. Starts on A because it shares `pod-bank` and the ribs.

**3. Two agents.**
- **Cold Storage:** E. Needs `ice-and-water` more than the shared parts, so it can start as soon as one of the two above is done.
- **Med-Deck:** D, then G.

**4. One agent, last:** the doorways between rooms from both sides, `leaks.js`, one walk of the whole level with every line, then load time (a deterministic build and a place in `crewed.ts`).

Never more than three at once, counting the lead's reviewer. `corearray.ts` and `atrium-lockdown.ts` belong to the atrium's agent; `cryopod.ts` to the shared-parts agent, then the pod bay's.

---

## Where the ideas come from

| Source | What I took |
|---|---|
| [Dilution refrigerators](https://www.quera.com/glossary/dilution-refrigerator) and [their hardware](https://www.hubs.com/blog/creating-hardware-for-quantum-engineers/): tiers colder from top to bottom, gold plate against corrosion | HALCYON's core: real cold hardware already looks like a chandelier and a shrine |
| [Vacuum-jacketed line patents](https://patents.google.com/patent/US6533334) and [CERN's cryogenic line](https://indico.cern.ch/event/244641/contributions/1563395/contribution.pdf): bayonet joints, and thousands of bellows to take up shrinkage | The Break, and gold lines whose joints and bellows are where the frost and the detail go |
| [Freezer warehouses](https://www.interlakemecalux.com/blog/freezer-warehouse): sandwich panels, coolers in the roof, one stacker crane an aisle, airlocks against ice | Cold Storage's canyon, roof and padded walls. Frost builds [where damp air leaks in](https://www.searshomeservices.com/blog/why-your-freezer-is-starting-to-frost-over): door seals and ceiling first |
| [Laminar-flow theatres](https://www.studiomatrx.org/guides/operation-theatre-suite-design-india): one clean column of air over table, team and trays, everything else kept out of it | The theatre's round ceiling and single pool |
| [Halley VI](https://www.architecturalrecord.com/articles/2789-halley-vi-antarctic-research-station-by-hugh-broughton-architects): one tall shared room, and one warm scented material (cedar) in a white winter | One soft, warm material on the deck, in the rewarming walk only |
| [Prey's opening](https://www.pcgamer.com/prey-vs-deus-ex-mankind-divided-why-one-intro-works-and-the-other-doesnt): the player looks round at once, clues are in the room, questions are left open | The waking: nothing explained, everything visible |
| [Control's Oldest House](https://gamedeveloper.com/design/how-remedy-harnessed-the-ethereal-beauty-of-brutalism-to-shape-i-control-i-): few materials, bare surfaces, [light doing the work](https://gamedeveloper.com/art/the-real-buildings-that-inspired-i-control-i-s-oldest-house); an ordinary place made strange by scale | Two paints and a line of light instead of stains and cables |
| [Portal's commentary](https://theportalwiki.com/wiki/Portal_developer_commentary): one warm light in a cool room draws the eye; a path that circles its goal | Amber only for the way on; every trip through the level crosses the core's hall |

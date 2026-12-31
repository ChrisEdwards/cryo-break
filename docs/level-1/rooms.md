# Level 1 rooms: the refit

**The source of truth for what each room of WAKE CYCLE is and looks like.** Read *Story facts*, *The deck*, *What must not change*, then the one room you're working on. Story and lines: [STORY.md](../STORY.md) Part 7, which outranks everything here. Pictures: [image prompts](../prompts/wake-cycle-images.md). Method: skills `level-refit`, `room-finish`, `level-design`.

Coordinates are the game's: x east, z south, so the lift end of the level is north (−z). Codes such as `at1` are cameras in [`playtest.json`](../../src/levels/wake-cycle/playtest.json). Nothing here is built yet.

---

## Story facts this level must show

| Fact | How it shows | STORY.md |
|---|---|---|
| Aegis-9 is a genuine civilian cryo-research station. The vault was built for long sleep trials, which gives this deck its **hospital feel** | Every room is a clinic, a laboratory or a cold store. Nothing hints at the military half | Part 3, *Why a military station…*; Part 7, *Dropped* |
| **HALCYON's core lives in the cryo vault**; the core array is her body | The atrium, as today: her floating vital-sign screens round a column of light, one bay from the pods, under the board that counts everyone | Part 3, *Two halves* |
| **About eleven years** (cycle 0447). A wake was due at cycle 12 and never came. HALCYON cut the station to minimum heat and made it look dead | Clean, dry, cold, dim, everything on standby. Not rusted, not wet, not wrecked | Parts 2.9, 3 *Time* |
| The sleep was a **planned shelter**: people left the place in order | Things are put away. The only disorder is the corridor barricade, from cycle 0014, when the wake didn't come | Parts 2.8, 9 |
| Your pod, 2-07, with your wife (2-08, right) and daughter (2-09, left) beside it, **frosted over and unlabelled** | You can see that they're occupied, and nothing tells you who. No name, no emphasis | Parts 4, 8, 9 |
| **2,184 residents, 1 awake.** After the strike **1,472**: 712 lost | The sleeper board, exactly as built, and the pods of bays 1 to 3 | Part 7, *The count* |
| Propellant is stored in Cold Storage, and Crane 2 is **frozen to its rail** with the amber card in its cab | Orange tanks are the only warm colour in a white room; the card's glow in the iced cab | Part 7, beat 4 |
| The fight heats the hull, and the hull is watched | HULL ΔT screens in six places, climbing. Scenery: no one explains them | Part 6 |
| The strike comes **from outside**, minutes after the fireball | No hole, no fire, no torn wall in this level. Power, light and pods are what is lost | Part 7, beat 6 |
| The purge is HALCYON **cooling the station**, not gas to kill you | It pours from the four coolant manifolds on the atrium's walls | Part 7, beat 6 |
| **No Earth, no planet, in any view.** Every window faces away; the lift shaft has none | One window: the atrium's oculus. Stars only | Part 5 |
| One reveal per level, seen or heard, **never read**. HALCYON never lies. "No one reads the monitors" | Screens and notes may be true and detailed; no beat depends on one, except the board's two big numbers, which SPARK reads aloud | Parts 4, 5 |

SPARK caused your pod's fault and hides it until Level 2. **Don't hint at it:** no cut hose, no tool by your pod, no guilty pose.

### What the refit corrects

The story, the lines and the screens are right and stay. Only the look contradicts them:

1. **Living plants under magenta lamps** in the atrium, at (±10, −62.1). Eleven years at minimum heat, and they spoil Level 2, where the garden is the only living place. They go.
2. **Rust, leaks and stains everywhere.** It reads as a derelict ship left in the rain, not a clinic kept cold and dry by robots.
3. **The lift car and shaft are not the ones Level 2 opens in**: rust-brown here, black steel and pale panels there, a minute later.
4. **2-08 and 2-09 wear clear printed numbers.** Part 9 says frosted over and unlabelled: let frost lie over both plates, never over their screens.

Every screen, sign and window was checked too, and is right.

---

## The deck

**A cathedral of a sleep hospital: pearl ribs, ink-blue dark, and one line of lavender light breathing.**

It's the vault of a sleep-research hospital: pearl-white enamel ribs and panels standing out of ink-blue dark, one thin line of lavender light running through every room, and rows of frosted canopies. Level 2 is a farm: sage, jade, wet ice, silver. This is a clinic: pearl, ink, lavender, dry frost, with thin gold lines where the coolant runs. Same builders, so the same bolts, door frames, railings, labels and cable trays, from the same kit.

**The first ten seconds are the pitch.** You lie on your back under frost. SPARK's light is at the glass. Behind him a ribbed white vault, higher than you'd believe, breathes with lavender light. The capsule tips you upright, and your view rides down the ribs to an avenue of sleepers and out through glass, on both sides, to hundreds more.

### Palette

| Part | Colour (sRGB) | Where |
|---|---|---|
| **Pearl** | `0xd6d3d0`, satin enamel, a little warm | ribs, door frames, pods, clinic panels |
| **Ink** | `0x232a45` | the wall behind the ribs, acoustic quilting, ceilings between ribs |
| **Plum-grey** | `0x4a4560` | wainscots, consoles, upholstery |
| **Chalk blue** | `0x8fa3ba` | Med-Deck curtains, bands, floors' inlays |
| **Gold** | `0xc99a4a`, metal, cold and satin | **only thin coolant plumbing:** transfer lines, their joints, the purge manifolds' throats. Laboratory cryogenics, never ornament, never a big shape. The pipes round it are white |
| **Dark floor** | `0x2b2f3a` rubber, `0x3a3f4c` resin with pale flecks | everywhere but the theatre |

### Colours that mean something

- **Lavender light `0xc3b5ff`** is one recessed line, 4 cm wide, along a cornice in every room from your pod to the lift. It's a light fitting: HALCYON's own column and screens stay the pale blue they are. The line swells and fades by about 15% every five seconds, like someone asleep. It runs off the mains, so it dips and comes back with the other lamps. It does nothing else.
- **Amber `0xffb673` is the way on**: exit lamps, the amber card, the amber door. Nothing else.
- **Orange paint is propellant.** Only in Cold Storage.
- **Pale cyan is coolant**: canisters you can burst, and the purge. Keep it off trim and doors, so the thing to shoot stands out. The blue-card door keeps its blue.
- **Gold is metal, never a lamp.** Amber lights, gold shines.
- **Red is the board's**, and the alarm's as built. Add no other red, so nothing dilutes it.
- **Frosted canopy light** is a cold blue-white, brightest where a sleeper is alive.

### Light

Mostly dark, from fixtures you can see. Pearl catches it, ink swallows it: contrast comes from the paint, so rooms need fewer lamps. One key light a room, on its hero. Low ambient (0.45–0.6). Greyscale test: exits must still read.

**Screens keep their contrast.** HALCYON's column and screens add their light to whatever is behind them, so a pale or bright wall there washes them out: keep it ink-dark. Point no lamp at a display, and let no beam, mist or bright rib cross one.

### Surfaces

No rust, streaks, mould, flaking paint, puddles or scorch (one exception: Cold Storage after the fireball). Wear is what robots and eleven years of cold do: polished tracks where units have rolled, faint wheel arcs, yellowed sealant, a panel swapped for a slightly different white. Frost only on what is really cold: transfer-line joints, valve stems, canopies, Cold Storage. Boil-off lies on the floor by pods, never as haze at eye height.

### How neighbours differ

| | Feeling | Shape | Light | Hero |
|---|---|---|---|---|
| Cryo-Bay 2 | awe, alone | long, high, ribbed nave | from the pods, both sides | the avenue of sleepers |
| Thaw Corridor | promise, then unease | tight tube that swells and splits | warm lamps gone dark, then cold from below | the Break |
| Grand Atrium | being watched | ten-sided drum and dome | her blue column as built; pools between deep shade | HALCYON's screens, then the sleeper board, both as built |
| Med-Deck | too clean | low and bright, then a domed theatre | white, even, shadowless | the operating table in its pool of light |
| Cold Storage | exposed, −60 °C | shed, open on a rack canyon | hard cold floods, orange tanks | Crane 2 in ice |
| Spire Lift | leaving | small box, tall shaft | lavender falls away, jade arrives | the shaft |

---

## What must not change

**This refit is room decor and models: walls, roofs, floors, light fittings, props.** Chris, 2026-12-22: *"The screens with the heat monitor should not change. Just the room decor and models. The game works well with the story and dialog."* And: *"The board looked perfect as it was. No change to it. I just wanted the rooms to look much better."* So it adds no story, and changes no screen.

### Screens: leave them alone

Every live display keeps its place, size, picture, colour, brightness and behaviour. A new wall may go behind one; its glass stays where it is, in clear view, with nothing in front.

**The sleeper board.** Chris: *"The sign with all the sleepers on it has to stay... and how it gets bled with red when it gets hit. Dont change that."* At (0, 10.15, −100.48), 11.6 × 4.1 m, with the fall from 2,184 to 1,472 and the red bleeding across it. Nothing may outshine it or draw the eye away while it falls. Leave `sleeperboard.ts`, `VAULT_BOARD` and its call in `atrium-ops.ts` alone.

**HALCYON.** Her 260 floating screens, the blue column, its white ring at y 13.15, the wire sphere, and how they orbit, look, brace, die and gutter. Leave `corearray.ts` alone.

**HULL ΔT, the heat monitor.** Seven screens in six places. Positions are the glass's centre; it's 0.94 as tall as it is wide:

| Room | Position | Width | Where |
|---|---|---|---|
| A | (3.45, 1.95, −24) | 1.0 m | end wall, right of the exit |
| B | (0, 4.31, −49.94) | 1.0 m | over the shutter |
| C | (±3.45, 3.35, −101) | 1.5 m each | dais, either side of the amber door |
| D | (−21.04, 2.85, −83.47) | 0.88 m | ward, beside the atrium door |
| E | (21, 5.7, −84.6) | 2.0 m | high on the west wall, by the blue door |
| E | (47, 6.75, −75.5) | 1.0 m | gantry, east wall |

**The others:**

| Room | Displays |
|---|---|
| **A** | your pod's unit screen and the tablet on every pod; crew log (3.99, 1.85, −12.6); desk terminal (−3.8, −22.6) |
| **B** | *ACCESS DENIED* (−2.48, 1.7, −49.5) |
| **C** | two vault maps, 3.4 m wide, over the catwalk at (±19.49, 7.77, −81); entrance terminal (−4.6, −64.2); dais terminals (±8.15, −100.29); planning table's hologram (0, 2.45, −97.8) |
| **D** | bed headwalls; the scanner's screen; triage terminal (−27.4, −70.85); two gallery terminals; the note in S2 |
| **E** | inventory (46.98, 6.4, −86); Crane 2's console |
| **G** | the car's control post |

A desk, headwall or post may be remodelled round its screens; the screens don't move.

**Everywhere**
- **Collision inside the play space**: floors, ramps, stairs, cover, rails, doorways. Wrap the old build in `collidersOnly` and dress over it. Dressing stands no more than 0.15 m into a lane and never narrows one under 1.8 m. Walls and roofs may move out and up.
- **Every line, trigger, wave, flag, pickup, canister, checkpoint and door**, by id and position. [`script.ts`](../../src/levels/wake-cycle/script.ts) finds doors, canisters and waves by id.
- **Every sign and note**: what it says and where it hangs, *BAY 2* on the wall included.
- **Every route, vault and old spot** in `playtest.json`. Add to them; all must pass.
- **The four secrets** and how they open. The refit neither hides them nor points at them.

### What already works, by room

*Keep* means the same thing in the same place doing the same job. A model's finish may improve; screens are as above.

| Room | Keep |
|---|---|
| **A** | **The sleep pods** (`cryopod.ts`, the best model in the level) and their two rows; your pod at (0, 0.35, −1.6) and the capsule's ride; 2-08 at x +2.55, 2-09 at −2.55; **the frost on your canopy** and the pod screen; the glass walls onto bays 1 and 3, their ranks and gantry cranes; boil-off on the floor; the wrench at (3.4, 1.25, −13), first thing on your right; the Wasp asleep at (0, 5.5, −19); the opening's timing; S1's hatch at (−8, −20) and hideout |
| **B** | The pit at z −36 to −44 (you must jump it, −3.5 deep, respawn before it); the decontamination arch; the barricade crates at (±1.95, −32) and the toppled chair; the Pulse Repeater alcove at (4, −30); *ACCESS DENIED* at (−2.48, −49.5); the shutter at z −50.4 with the HULL ΔT over it; two docked Wasps, each by its canister; S4 at (2.5, −52); the window in the atrium door |
| **C** | **The board, HALCYON's core and every display, untouched**; the round well, bridges and pedestal; the dais and its table; pylons, catwalk at +6, ramps, four grav-lifts, crates, canisters; **the purge's mist** and its four manifolds; Prime's entry at (0, 0, −65.5); every door |
| **D** | **The operating table, scanner ring and surgical lamps**; the glazed gallery over them, its ramp and stairs; panes that break; six ward bays with their beds, headwalls and curtains; the triage desk; the card in the scanner's cradle; S2 |
| **E** | **Crane 2 in its ice**, its stall, thaw and dock; the orange tanks and valve; the six hanging cassettes; **the ice as open floor** (decision 192); the ramp along the z −68 wall, the four wall pylons, canisters, console, gantry; S3's ice wall |
| **G** | Car, gate, ride, counterweight, fade; the landing sign *DECK 3 · HYDROPONICS* and its jade light; no window |

---

## The beats, and what must be in sight

These are the beats as built. Each has a camera, and a room isn't done until its beat still reads from there.

| Beat | Where you are | You must see | Camera |
|---|---|---|---|
| Waking | lying in 2-07, held | the pod screen at your right shoulder, SPARK's lens at the glass (0.4, 2.4, −3), the vault behind him | `ac1` |
| The capsule rises | same, about 5 s | ribs → lavender line → stacks both sides → the avenue → the exit, in that order | `ac1` to `ac2` |
| *"Hold still, Engineer"* | at the bench (3.4, −13) | the Wasp unfolding over the lit exit, against pale ribs | `ac2` |
| Someone tried to get out | corridor | the barricade, before the locked shutter | `tc1` |
| *"Every one of them is sleeping peacefully"* | atrium door | HALCYON's column and screens; the board behind them, half hidden by the screens as today | `at1` |
| Which way first | same | Med-Deck's lit door left; blue door right; amber door dead ahead on the dais, shut | `at1` |
| *"You are the warmest thing aboard"* | anywhere in the hall | every panel turned to you, amber. No new dressing above head height round the well, so nothing comes between you and the array | `at2` |
| *"Please lie on the table"* | theatre | the table in the only pool of light | `md2` |
| The card, out of reach | Cold Storage floor or gantry | the amber glow inside the iced cab at (33.8, 6.2, −82.4) | `cs1`, `cs2` |
| The crane fails (guided) | console (46.15, 5, −82.12) | cab, rail and ice in one view, straight down the rail | `cs3` |
| Vent, cloud, fireball | the floor | the tank under the crane is the one with the valve towards you; vapour spreading under the rail | `cs2` |
| The dock (guided), *"Good boy, Spark!"* | console | the cab arriving, card lit | `cs3`, `cs4` |
| *"Brace for impact"* (guided) | just inside the blue door, x 14; at a sprint, as far as the well or the core | the array snapping round, red | `at5` |
| **The board falls** (guided) | the board's own camera: close on 2,184, along the dying bays, back to the whole board | **the board, and nothing else**: 2,184 → 1,472, the red bleeding across it, unobstructed. The room goes dim round it | `at5` |
| The purge | dais, facing the well | manifolds opening, white pouring over the floor, Prime's way in | `at6` |
| *"The lift — go!"* | on the bridge | amber door, green lamp, stairs clear, board reading 1,472 | `at7` |
| *"There is no one to call"* | in the car | shaft wall sliding down, then the first jade light | `sl2`, `sl3` |

**The screens that matter:** the pod unit (arm's length, read lying down) and the sleeper board (big figures legible at 30 m). Keep frost, reflections, beams and mist off both: the only frost near the pod's is the canopy's, as built.

**Order of discovery:** sleepers as individuals (bay) → someone tried to leave (corridor) → how many, and who watches them (atrium) → where she wants you (Med-Deck) → fire in the coldest room (Cold Storage) → what that cost (atrium again).

---

## A. Cryo-Bay 2

**Story:** beat 1. You wake among sleepers, held still by a machine.

**Feeling:** waking in a cathedral at night. **Remember:** the avenue of pods. **Keep:** the pods, the glass, the boil-off, the frosted canopy. **What looks bad today:** black rusty plate, a black roof, flat blue fog behind the glass, canopies like blank white cards.

- **Shape.** The nave keeps its 16 × 25 m floor and gains height: pearl ribs every 2.5 m spring from floor sockets, curve in over the glazing and meet at a keel 15 m up. Ink quilting between them. HALCYON's lavender line runs in the cornice, all the way round the bay, never down the roof. The end walls are apses: a shallow half-dome behind your three pods, a deep pearl reveal round the exit.
- **Heights:** dais +0.35, floor 0, trench grating 0. **Below the grating the bay goes on down:** five lit decks of the same pods to −13.3 (a pod is 2.5 m tall, so five need it), under the 1.8 m slot. **Built:** staggered on open rails, so the first deck doesn't hide the four below (`DECKS` in `podbay.ts`).
- **The pods: built.** Today's shape, screens and arms, in a better finish: pearl shell, plum seals, a gold coupling and a braided hose at the coolant port. Canopies have frost thick at the edges and thin at the middle, lit from inside behind the head, so the suited sleeper shows as a soft dark outline with no face. 2-08 and 2-09 carry the heaviest frost, and rime over their number plates. The frost on your own canopy is as it was.
- **Bays 1 and 3:** clear dark air instead of fog, and a strip of light along each rank, so the rows read 30 m deep.
- **Light:** key = the lit canopies, from both sides. The lavender cornice. A small amber lamp over the exit. A clean white task lamp on the wrench.
- **Life:** boil-off sliding off the daises, the gantry cranes' slow trips, status beads out of step.
- **Dressing:** today's bench, tool cart, desk and lockers, remade from the kit and stood where they are. The exit's deep reveal stops short of the HULL ΔT beside it, and *BAY 2* stays on the half-dome's wall.

**Cameras:** `ac1` opening, `ac2` the avenue, `ac3` back to the three pods, `ac4` Bay 1 through glass.

### As built (Cryo-Bay 2)
`podbay.ts` keeps the colliders, screens and signs and calls the rest: `podbay-shell.ts` (vault, ribs, cornice, portal, hatch), `podbay-floor.ts` (deck, daises, grating, decks below), `podbay-gear.ts` (bench, cart, desk, lockers), `stacks-hall.ts` (bays 1 and 3), `podbay-light.ts`, `bay-mist.ts`. The pane of your own pod is `src/render/podwindow.ts`, the frame round it `inside` in `cryopod.ts`.

- **Everything of the bay's is built inside `inBay(b, …)`**, which draws it in the bay's own light. Live things (your pod, the ranks, the cranes) take it from `inBayLight(mats)`.
- **Real lamps:** four floods on the ribs, the amber one over the exit, the bench's, two in each bay, and one that keeps *BAY 2*, *LN2 SUPPLY* and *QUIET PLEASE* as bright as they were.
- **The first frame:** `coldopen.ts` fills the bay with cold haze while you lie there, so that the ribs go away into it, and clears it as the capsule lifts.
- **Bays 1 and 3 run on to z = -48**, past the end of the nave, behind the corridor. Only the first 11 columns can be reached or fallen among.
- **The wall behind your pod leans in** to the cornice from 8.1 m up (`COVE`), clear above *BAY 2*.
- **The hatch to S1** is six loose panels that fall one by one (`hatchPanels`).
- **Cost** (draws, triangles with shadows apart): the four cameras 90 to 116, 266k to 393k. The room's own textures: 16 MB, of which 3 are your pane's frost, given back when it breaks.

## B. Thaw Corridor

**Story:** the way out of the bay, and the old barricade across it.

**Feeling:** promise, then unease. **Remember:** the Break. **Keep:** the pit and its jump, the barricade, the shutter, the docked Wasps and canisters. **What looks bad today:** one dark rusty tube from end to end, boxy bulges, a bare pit.

Three parts in 35 m, each a different section of tube:

1. **The thaw walk** (z −25 to −35). A clinic passage: pearl coves, a padded handrail in a warm pale tone, a bench ledge, rounded closed lockers, a run of petal-shaped warming lamps overhead on standby. The decontamination arch is its first ring. The Pulse Repeater's alcove is an open security locker, amber-lit.
2. **The Break** (z −35 to −45). The vault rides on its own thermal mounts, so here the deck has a joint. The white lining stops at a clean edge; the tube swells, roof up to 7 m; a pleated silver bellows, 60 cm folds, wraps the gap. The pit is the joint itself: white coolant mains and thin gold lines cross it below, one joint furred with frost, lit cold from underneath with slow vapour. You jump it.
3. **The dock end** (z −45 to −60). Pressure-hull steel and ink panels, a heavy ring shutter, ceiling cradles for the two docked Wasps, each beside its canister. The ring shutter's frame leaves the HULL ΔT over it clear.

- **Not a repeated wall:** lockers and handrail, then bellows, then ribs and cradles. The lavender line jumps the gap on a flexible loop.
- **Light:** one warm pilot; cold from the pit; one hard white over the shutter.

**Cameras:** `tc1` in, `tc2` the Break, `tc3` the dock, `tc4` back.

### As built (Thaw Corridor)
`thaw.ts` keeps what stops you, the fight, pickups, screens and signs. How it looks: `thaw-plan.ts` (every measurement and roof line), `thaw-walk.ts`, `thaw-break.ts`, `thaw-dock.ts`, `thaw-light.ts`.

- **The roof goes low, then high:** a lobby at 3.8 m, the walk's vault at 4.6, the bellows at 7, the dock at 5.1.
- **At the Break bodies stop at the old line and shots go on to the bellows,** up to a metre behind it. The kerb and the coolant mains stand on the line.
- **The pit is drawn to −11 m.** Its solid floor is still at −3.5 and its trigger at −1.2, so nobody gets that far. The vapour is in the material of whatever is under the deck: no pass, no draw.
- **The shutter is the palest thing at the end,** so the first Wasps cross it dark. Its white bar hangs under the heat monitor's glass, and the lamp's reach stops short of it.
- **Cost** (draws, triangles with shadows apart): `tc1` 111, 243k; `tc2` 83, 215k; `tc3` 221, 208k; `tc4` 65, 177k; the fight's peak 246, 257k. `tc3` is mostly the atrium, seen through its door's window.

## C. Grand Atrium

**Story:** beats 2, 3, 5, 6, 7. HALCYON's hall, and the board.

**Feeling:** being watched by something beautiful. **Remember:** her screens, wheeling round a column of light; and then the board. **Keep:** both, exactly as they are. **What looks bad today:** the hall round them. It's nearly black, the walls are flat plate, the roof is a tangle of girders, the light cones are grey-green.

### Space
- **Below the catwalk, nothing moves.** Octagon floor, well, bridges, dais, ramps, lifts.
- **Above it (y 12.6), the hall opens into a ten-sided drum**, apothem 21 m, under a dome that closes at 22.8 on a round window 12 m across. (30 was the plan: from the door the window was out of sight.) Ten pearl ribs, plain and modern, run up to the oculus collar: eight from the floor, and the east and west pair from the drum's foot, because a door and a vault map stand under each.
- **One side is the lift wall:** the Spire's shaft climbing it, the board on its front, where it hangs today.
- **The other nine sides are tall arches,** 10 m wide and 8.5 m high, 1.5 m deep: deep ink-blue quilted padding between slim pearl ribs, with white coolant pipes and thin gold lines climbing them to the dome. Vary them: a pipe riser here, a cable tray and ladder there, one with a service hatch. Calm walls, so her screens and the board carry the room.
- **A place on standby for eleven years:** pools of light, deep shade between them, the dome mostly in shadow, cool starlight falling through the round window.

### HALCYON
**Not touched** (see [screens](#screens-leave-them-alone)). The refit makes the hall worthy of her: ink-dark padding behind the screens so they stand out, pearl ribs framing them. The black girders and hub that hold her white ring are room: replace them with slim pearl stays to the ribs, and leave the ring itself where it hangs, y 13.15. From the entrance the screens cross in front of the board, as today.

### Floor and edges
- Well terraces in dark resin with pearl nosings; the pedestal's body pearl, its lit rings as they are. Dark rubber walks to each door, their edge lines pearl, not neon.
- **Pylons:** plain modern pillars with a frosted lantern top. No rivets, no brass boxes.
- The four purge manifolds at (±19.65, −72.7 / −89.3): tall white valve bodies with gold throats, frost on their lips. Two more dry skids stand where the planters were.
- The dais is a watch-keeper's bridge: plum consoles built round today's terminals, the planning table, amber door dead centre. The two HULL ΔT screens by the door stay in clear view.
- The two vault maps over the catwalk keep a plain dark wall behind them: no rib, pipe or arch crosses one.
- Catwalk underside pale and ribbed: you spend a third of the fight below it.

### Its states

The sequence is `atrium-lockdown.ts` as it stands. This is what the *room* does round it.

| State | HALCYON and the board, already built | The room |
|---|---|---|
| **1. Before** (`at1`–`at4`) | slow orbit, pale blue. Board calm, 2,184 | standby pools, starlight, clear air |
| **2. The gaze** | screens stop, turn to you, warm to amber | still |
| **3. Alarm** | screens snap toward the hit, red | red beacons, one door at a time |
| **4. The hit** | a third of the screens die | lamps out, then back weaker, and dust from the roof, as built |
| **5. The count** (`at5`) | **the board falls to 1,472 and bleeds red.** It is the whole picture | every lamp dim, so its red reaches the lift wall, the catwalk and the floor |
| **6. Purge and Prime** (`at6`) | orbit fast, coolant blue, as built | manifolds pour and the well fills, as built; red over sealed doors |
| **7. After** (`at7`) | standby. Board steady at 1,472 | **amber door and green lamp** are the brightest things; mist thinning at your knees |

Nothing breaks open: no holes, fire or wreckage.

**Cameras:** `at1` first sight (**master picture**), `at2` the hall from the side, `at3` from the catwalk, `at4` looking back, `at5` the board, `at6` the purge, `at7` the way out.

### As built
`atrium.ts` calls the rest: `atrium-drum.ts` (shell, ribs, arches), `atrium-deck.ts` (floors, dais, walk, ramps), `atrium-fittings.ts` and `atrium-ops.ts` (skids, manifolds, consoles), `atrium-light.ts` (bounced light and the board's red).

- **One light level for the room.** What is built inside `inHall(b, …)` follows `hall.level`, set per phase in `atrium-lockdown.ts`: 1 before, 0.24 from the hit to the verdict, 0.72 in the purge, 0.85 after.
- **The board's red** is `boardGlow`: its alarm times its power, as its own shader has it. It drives the walk's edge, the wall below, the floor's streaks and one red lamp at (0, 5.2, −95), low enough that its reflection stays out of the glass.
- **Machinery under the walk** (`atrium-plant.ts`): the four cut corners are plant bays behind the old colliders, pumps in the south pair and surge vessels in the north; switchgear stands in a bay of each side wall; the two skids by the entrance carry mains 30 cm across.
- **Screens keep their own materials.** The board, its racks, the vault maps and the heat monitors are built outside `inHall`, which would repaint them.
- **Cost** (draws, triangles with shadows apart): `at1` 223, 470k; `at2` 177, 269k; `at3` 179, 545k; `at4` 192, 483k; `at5` 194, 373k; `at6` 215, 476k; `at7` 156, 166k. The heaviest look back through door windows: 281 from the spire door. The scripted fight peaked at 281 to 295 over nine runs with different luck. HALCYON's hologram is 38 of the draws.
- `tests/atrium.test.ts` checks that a floor is drawn wherever you can stand.

## D. Med-Deck

**Story:** beat 2. *"Please lie on the table."*

**Feeling:** too clean, too ready. **Remember:** the table in its pool of light. **Keep:** table, scanner ring, surgical lamps, gallery, beds and curtains. **Built.**

- **Ward** (ceiling 4.6–5.2). Six bays are rounded pearl arches round ink padding, a white main and a gold line running over each, with the headwall, a chalk-blue curtain on a curved track and the bed. The barrel roof is one soft lamp between ribs. Dark blue resin floor with chalk lines leading to the theatre. Ink padding at both ends keeps a white room from going flat. A frosted pane in the partition shows the scanner ring as a shadow.
- **Theatre** (15.7 m from the partition to the back wall, x −33.3 to −49). An ellipse drawn in the roof, the light and the floor: a coved dome to 7.9 m, a round clean-air window 5 m wide, and under it the only pale floor on the deck. Under its middle stand the table (padded plum, white shell) and the scanner's open ring with a lit inner edge. Two surgical lamps hang over them on pearl arms. Gas mains run round three walls.
- **Gallery** (+2.4): dark and quiet, low plum desks and seats at the glass, slim pearl rails, looking down at a bright table.
- **The stair** is 2.8 m wide, with 5.3 m of clear floor between its foot and the partition: nothing solid stands there. A lamp overhead, a sign, a rubber mat and the chalk lines from the door lead to it; the only thing on the wall is a shallow rack of lead aprons, for staff who stay while the scanner's ring turns.
- **Light:** white and shadowless in the ward, one hard pool in the theatre, violet sterilising strip over the scrub trough, the gallery dark. The ward's ceiling stays dimmer than the pool.
- **Dressing:** cabinets, a draped trolley against the north wall (no collider), instruments under sealed film.
- **As built** (`med-*.ts` and `meddeck.ts`): what a room lamp should light goes through `inMed` (`med-light.ts`); screens and signs are built outside it. Beds 0, 3 and 4 are made up and monitored, with nobody in them. The theatre's flat roof is level at 5.98 m, so that the dome's rim is.
- **Costs** (1600×900, neighbours in): `md1` 77 draws and 206k triangles, `md2` 62 and 168k, `md3` 156 and 337k, `md4` 131 and 307k. The fight's dearest view, the ward looking back at the door, is 192 and 340k.

**Cameras:** `md1` ward, `md2` theatre, `md3` from the gallery, `md4` ward, looking back.

## E. Cold Storage

**Story:** beat 4. The coldest room aboard holds the most violent heat source.

**Feeling:** stepping outside in winter. **Remember:** the crane in its ice. **Keep:** crane, tanks, cassettes, open ice, gantry. **Built** (`cold-*.ts` in `src/levels/wake-cycle/`).

- **Shape.** The ice, ramp, gantry and pylons stay. **The z −94 wall opens, behind a mesh guard, onto a rack canyon**: two rack faces 12 m high, 4 m apart, running 35 m back into frost and dark, with a stacker crane stopped in the aisle. The sawtooth roof keeps its height, 10 to 11.8 m: deep pearl trusses with finned coolers hung between them.
- **Walls** of padded freezer panel, quilted by frost at every joint: hoarfrost feathers thickest at the door seals and the ceiling, where warm air got in, and thins toward the floor. None on the screens: the big HULL ΔT on the west wall reads from the ice.
- **Crane 2:** cab, trolley and rail in clear, layered ice, icicles a metre long, the amber card glowing through the cab's frosted glass. The hero, and the only thing lit from inside.
- **The ice floor** is a pale, scraped sheet with depth, wheel tracks frozen into it, blue where it's thick (`ice-and-water`). It must read as slippery and stay easy to see robots against.
- **Tanks:** thick-walled, clean bright orange, banded in steel, a frost line at the liquid level. The one with the valve has the clearest floor round it.
- **The six cassettes:** pearl sample drums in cages, on the same overhead line.
- **Light:** four hard cold floods with visible cones, blue-black canyon behind, amber at the console. Clear air between.
- **After the fireball** (`cs4`): the thaw as built, seen in the room too. Rail and cab bare and dripping, the frost gone in one round patch above and below them, the ice there wet and mirror-bright, steam. The far corners are still white.

- **As built:** the east wall under the gantry holds caged stores; steel shelving stands by the blue door; the closet behind the ice wall has the burst main that froze it shut. Everything with frost on it goes through `inCold` (`cold-light.ts`), which is what the fireball's melt front clears. The −60 °C sign moved 1.7 m along its wall, out from behind the door's arch.
- **Costs** (1600×900, neighbours in): `cs1` 228 draws and 460k triangles, `cs2` 198 and 458k, `cs3` 176 and 493k, `cs4` 231 and 457k. The fight's dearest view, from the door, is 287 and 491k.

**Cameras:** `cs1` in, `cs2` crane from the floor, `cs3` from the console, `cs4` after the fire.

## G. Spire Lift

**Story:** beat 8. SPARK's hope, HALCYON's answer, and no window.

**Feeling:** leaving. **Remember:** the light changing colour. **Keep:** the car, the ride, the landing's jade. **What looks bad today:** blotched rust-brown everywhere, bare concrete outside the gate.

- **It's Level 2's car and shaft, before the frost** ([`spire-room.ts`](../../src/levels/wake-cycle/spire-room.ts) over [`shaft-dress.ts`](../../src/levels/shared/shaft-dress.ts) and [`car-dress.ts`](../../src/levels/shared/car-dress.ts), weather 0, 0, 0), so the car you leave in is the car you wake up stuck in: riveted black plate, planed rails, painted panels, coved ribs, its ceiling vent, dim here. Its lamp is paler than halogen and hangs 24 cm lower than Level 2's, so black steel stays black.
- **The approach:** collars on the dais door's lining, then a pearl throat to 8 cm short of the car, with the lavender line in a groove all the way round. The threshold is where white ends and black steel starts.
- **The ride:** the line climbs out of the arch in a white channel and stops at a blank cap eight metres up. With it on the wall that slides past the gate: a cable ladder with three gold cores, governor ropes, a planed track, and the metres above Deck 2 in stencil, which are what tell your eye you're climbing. Then a stretch lit only by the car. Then approach lamps, each brighter than the last, and the jade landing. Fade as before; every sound and the end come at the same tick.
- **Life:** Level 2's counterweight, 4 200 KG, passes the rear panes at the same moment as the old one did.
- **The landing's jade lamp hangs behind the gate line,** or the car swallows it and it burns out the sign.
- **Costs (draws/triangles):** `sl1` 119/107k with the atrium behind you, `sl2` 87/102k, `sl3` 84/95k, the ride's peak 74/78k. Looking back into the atrium from the car 213/359k, nearly all atrium.

**Cameras:** `sl1` from the dais, `sl2` climbing, `sl3` the first jade.

---

## Layout changes

Approved 2026-12-22, except the last. None touches a place you can stand.

| | Change | Touches | Risk |
|---|---|---|---|
| 1 | **Atrium: ten-sided drum above y 12.6, dome to 30** (19.5 today; built to 22.8), nine arches of quilting and pipes, oculus up from 23 to 32 | `b.shell` roof and walls, oculus, its spot (22 m long today), dome lamps, the girders round HALCYON's ring (the ring stays at y 13.15), where the hit's dust falls from, reverb | The drum is outside zone C's box, so it needs `b.claim('C')`. The arches overhang Med-Deck and Cold Storage by up to 3 m: keep both roofs under 12.2 m |
| 2 | **Planters out, dry coolant skids in,** same footprint | (±10, −62.1) and their lamps | None: same colliders |
| 3 | **Cryo-Bay 2: ribs and roof to 15 m; five decks of pods below the trench grating** | roof; trench floor (drawn only) | Something dropped through the grating must still land: keep the −0.7 collider |
| 4 | **Corridor: the tube swells to 7 m high and 1 m wider behind the colliders at the Break** | walls and roof, z −33 to −47 | A wall seen 1 m behind its collider: put a rail or pipe on the collider's line |
| 5 | **Cold Storage: rack canyon beyond the z −94 wall,** no higher than 12 m | wall panels; a mesh guard on the old wall's line | The guard must stop shots, or canisters and bolts sail off for 35 m |
| 6 | **Theatre roof to 8 m, domed** | roof only; the gallery's `vaults` get more headroom | None |
| ✗ | Cut the four 4 m pylons by the bridges to 1.1 m. **Rejected:** they're cover in the Prime fight | | |

## Build plan

### What today's level costs

1600×900, robots cleared, from `reference.js`:

| Camera | Draws, before | now | Triangles, before | now | | Camera | Draws, before | now | Triangles, before | now |
|---|---|---|---|---|---|---|---|---|---|---|
| `ac1` | 926 | 327 | 1,037k | 583k | | `at6` | 724 | 429 | 998k | 215k |
| `ac2` | 997 | 323 | 1,042k | 580k | | `at7` | 335 | 233 | 157k | 81k |
| `ac3` | 256 | 205 | 606k | 578k | | `md1` | 188 | 142 | 161k | 141k |
| `ac4` | 234 | 181 | 596k | 567k | | `md2` | 163 | 115 | 130k | 119k |
| `tc1` | 880 | 297 | 859k | 412k | | `md3` | 691 | 387 | 429k | 170k |
| `tc2` | 695 | 227 | 780k | 24k | | `md4` | 718 | 339 | 998k | 179k |
| `tc3` | 730 | 417 | 457k | 120k | | `cs1` | 325 | 272 | 280k | 221k |
| `tc4` | 370 | 178 | 649k | 20k | | `cs2` | 290 | 235 | 285k | 218k |
| `at1` | 501 | 379 | 336k | 185k | | `cs3` | 713 | 293 | 461k | 216k |
| `at2` | 594 | 297 | 373k | 98k | | `cs4` | 323 | 270 | 278k | 219k |
| `at3` | 637 | 393 | 849k | 215k | | `sl1` | 209 | 181 | 114k | 81k |
| `at4` | 592 | 392 | 841k | 212k | | `sl2` | 733 | 172 | 860k | 11k |
| `at5` | 420 | 288 | 224k | 165k | | `sl3` | 695 | 174 | 855k | 11k |

*Before* is without culling: every room in the view's direction was drawn through its walls, so waking in the pod bay (`ac2`) drew Cold Storage's icicles, four walls away. *Now* a room is drawn only when a line of sight reaches its door ([how](../building-blocks.md#detail-that-goes-with-distance)). Nine views are still over 300. In seven the atrium is in sight, with 135 to 170 draws of small loose parts of its own (`at3`, `at6`, `tc3`); in `ac1` and `ac2` it is the pod bay. The kit merges those. The pod bay alone stands about 570,000 triangles, nearly all of it pods.

### Targets

| Room | Any view, neighbours in | Room alone | Standing |
|---|---|---|---|
| A | 300 draws, 700k | 150, 450k | 350k plus instances |
| B | 250, 500k | 120, 250k | 200k |
| C | 250, 600k; 900k with the purge's robots | 130, 400k | 350k |
| D | 250, 500k | 130, 300k | 300k |
| E | 250, 500k | 130, 350k | 300k |
| G | 150, 250k | 80, 200k | Level 2's own |

Textures: 16 MB a room. No 2048 skins. Ten point lamps and four spots in view; the level has 115 lamps today.

### Order

**1. One agent, first, alone: cheap, then shared.** Land each by itself.
1. **Culling, no change to the picture: done.** Give a door `sight: true` by building it with `door()` in `doors.ts`. After changing a wall or a doorway, run `scripts/playtests/culling.js`, standing and with `MOVE=1`; it must find no differences.
2. **The ring kit is in `src/levels/kit/`: done,** with `portal.ts` and `round.ts`; the shaft and the car are in `src/levels/shared/`.
3. **Shared parts for this deck: done.** `vaultWalls` with `VAULT_WALL` and `CLINIC_WALL`, `vaultRib`, `pulseLine`, `goldLine`, `coolantMain`, `deckDoor`, `CRYO_FLOOR`; paints `pearl`, `pearlWarm`, `pearlCool`, `ink`, `inkPad`, `plum`, `plumPad`, `chalk`, `gold`, `goldDull`. See them at `?level=kit-lab`, beside [WM4](../../reference-images/wake-cycle/WM4.jpeg); calls are in [building-blocks](../building-blocks.md#ring-kit). List every screen on a wall in `screens`, and it stays where it is. A bay costs 600 to 2,200 triangles, a riser with its pipes 12,000 near and 3,300 far, a rib 1,300, a door 11,000. They add no texture; the level loads only the shared surfaces its paints use (7 of 18 now, 75 MB on the GPU; [how](../building-blocks.md#ring-kit)), which the old materials give back as they go.
4. **`pod-bank.ts`, for the pod bay only: done.** `PodBank` draws bays 1 and 3 and the decks under the grating in two draws, each pod in one of three versions: 17,900 triangles inside 7 m, 1,400 inside 15 m, 100 beyond. The canopy is one opaque material (`canopy.ts`) with the frost, the light and the sleeper worked out in it. With the old walls and roof still up, draws and triangles went: `ac1` 327, 583k to 278, 202k; `ac2` 323, 580k to 277, 233k; `ac3` 205, 578k to 147, 204k; `ac4` 181, 567k to 140, 223k. New textures: 5.8 MB.

**2. Two agents.**
- **Atrium:** C with its seven states. The master picture, so it sets the deck. The biggest job. Shoot `at1`, `at2`, `at5` and `at7` before and after: the board and HALCYON must look the same in both.
- **Pod bay:** A, then B. Starts on A because it shares `pod-bank` and the ribs.

**3. Two agents.**
- **Cold Storage:** E. Needs `ice-and-water` more than the shared parts, so it can start as soon as one of the two above is done.
- **Med-Deck:** D, then G.

**4. One agent, last: done.** The doorways from both sides, `leaks.js`, `culling.js` and one play-through of the whole level. `node scripts/level-1-run.ts` plays it from the title into Level 2 and writes down every line, trigger, pickup, door and stage in order; run it with `--root` on an older checkout and `diff` the two lists.

**Every agent** shoots each screen in its rooms head-on before and after, from the same pose: same place, same picture.

Never more than three at once, counting the lead's reviewer. `atrium-lockdown.ts` belongs to the atrium's agent; nobody edits `corearray.ts`, `sleeperboard.ts`, `hullscreen.ts`, `podscreen.ts` or `panelfx.ts`; `cryopod.ts` to the shared-parts agent, then the pod bay's.

---

## Where the ideas come from

| Source | What I took |
|---|---|
| [Vacuum-jacketed line patents](https://patents.google.com/patent/US6533334) and [CERN's cryogenic line](https://indico.cern.ch/event/244641/contributions/1563395/contribution.pdf): bayonet joints, and thousands of bellows to take up shrinkage | The Break, and coolant lines whose joints and bellows are where the frost and the detail go |
| [Freezer warehouses](https://www.interlakemecalux.com/blog/freezer-warehouse): sandwich panels, coolers in the roof, one stacker crane an aisle, airlocks against ice | Cold Storage's canyon, roof and padded walls. Frost builds [where damp air leaks in](https://www.searshomeservices.com/blog/why-your-freezer-is-starting-to-frost-over): door seals and ceiling first |
| [Laminar-flow theatres](https://www.studiomatrx.org/guides/operation-theatre-suite-design-india): one clean column of air over table, team and trays, everything else kept out of it | The theatre's round ceiling and single pool |
| [Halley VI](https://www.architecturalrecord.com/articles/2789-halley-vi-antarctic-research-station-by-hugh-broughton-architects): one tall shared room, and one warm scented material (cedar) in a white winter | One soft, warm material on the deck, in the thaw walk only |
| [Prey's opening](https://www.pcgamer.com/prey-vs-deus-ex-mankind-divided-why-one-intro-works-and-the-other-doesnt): the player looks round at once, clues are in the room, questions are left open | The waking: nothing explained, everything visible |
| [Control's Oldest House](https://gamedeveloper.com/design/how-remedy-harnessed-the-ethereal-beauty-of-brutalism-to-shape-i-control-i-): few materials, bare surfaces, [light doing the work](https://gamedeveloper.com/art/the-real-buildings-that-inspired-i-control-i-s-oldest-house); an ordinary place made strange by scale | Two paints and a line of light instead of stains and cables |
| [Portal's commentary](https://theportalwiki.com/wiki/Portal_developer_commentary): one warm light in a cool room draws the eye; a path that circles its goal | Amber only for the way on; every trip through the level crosses HALCYON's hall |

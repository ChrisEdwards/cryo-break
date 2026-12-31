# Level 2 rooms

**The source of truth for what each room is, how it plays and how it looks.** Read *The deck*, *The look* and the one room you're working on.

- **Shapes and coordinates:** [the map](../../public/level-2-redesign.html), to scale, in the game's coordinates (x east, z south). A blockout can start from them. Once a room is built, its code wins.
- **Lines and triggers:** [script.md](script.md). **Robots:** [robots.md](robots.md).
- **Method:** the `level-design` skill.

Heights are above the Deck 3 landing. Codes such as TH1 are pictures from the [image prompts](../prompts/hydroponics-images.md).

---

## The deck

**A frozen vertical farm, with one warm garden hidden in the middle.** Grow towers, pumps and water tanks, in many compartments of different sizes and shapes, with an interesting path through them **[locked]**. Chris: not three rooms with a green one in the middle.

- **The ring and the Heart [locked].** One compartment is warm, lush and green, in the middle. The frozen rooms form a ring around the garden, and you can walk it either way. Every room except the garden is shut off to save energy.
- **The cold ring hides the garden's heat from the satellites.** That's the whole reason, and the architecture shows it: insulated walls, the garden's glow contained, dark compartments outside. One warm room is enough, because sleepers in cryo barely breathe.
- **The garden is a silver insulated drum** that shows in or beside every room of the ring.
- **The garden stays a promise:** you see only its door and its outside wall before you enter. No glimpses. That keeps it a payoff and keeps the expensive garden out of view.
- **Landmarks:** pump headers, and the riser's pipe markings, all the way through.

### The way out

**Turn two valves, win the fight, climb the pipe** (decision 147). If a detail doesn't serve that, cut it.

- **The irrigation main** rises through the garden to the Foundry, full of water. Drain it, then climb it.
- **The main itself is in the middle of the garden, out of sight.** So its supply pipe climbs the drum's outside wall beside the garden door, with a tall sight gauge that reads full. That is the pipe SPARK points at.
- **Two hand valves, either order:** shut the supply in the Pump Hall, open the drain in the Coil Vault. No motors, so HALCYON can't stop you. The main empties only when both are done.
- **It drains like ordinary plumbing** (decision 154). The supply wheel clanks shut; opening the drain, you hear water start to run out through the pipes. What you hear and see after that depends on both valves: [the drain line](#the-drain-line).
- **With both done,** the water drains out through the Tower Hall's return channel into its basin, and freezes there. The fight drives it, not a clock: when the last robot falls, the main is empty.
- **SPARK opens the garden door when the fight is won,** and only once: it's warm inside, and the heat gets out.

### Pacing

The route, pumps first. Coils first runs 08, 07, 06, 05 and the header stair instead.

| Room | Type | Intensity | New | Size (m) | Floors |
|---|---|---|---|---|---|
| 01 Spire shaft | quiet | 1 | climbing, heat readout | built, 6 × 6 | −2.8 to +4.5 |
| 02 Quarantine | quiet | 1 | Scatter-Blaster, caged Eel | built, about 36 long | +4.5 to 0 |
| 03 Nursery | teaching arena | 2 | cold kills; one Pollinator clump | built, 29 × 34, 7 high | −1.9, −0.4, +0.2, +0.3 |
| 04 Tower Hall | arena | 3 | the Harvester, the full main | 84 × 56, 34 high | −8, −3, 0, +5 |
| Header stair | passage | 1 | nothing: a lull | 5 wide | +5 |
| 05 Pump Hall | arena | 4 | Eels, the ice floor breaks | 50 × 65, 18 high | −3, 0, +5 |
| 06 Brine Gallery | choke point, then quiet | 1 | frost curtain | 80 long, 7–18 wide, 4 high | −3 |
| 07 Coil Vault | climb | 2 | the drain valve, lit amber at the bottom of the pit | 41 × 43, 24 high | −3 to +5 |
| 08 Jacket Lane | quiet passage | 1 | way into the Seed Archive | 55 long, 6 wide | +5 |
| 10 Seed Archive | hidden area, optional | 0 | climb secret | 23 × 25, 7 high | +5 |
| 04 Tower Hall, again | stronghold | 5 | the same room icing over; all three lessons at once | as above | +5, 0, −5 |
| 09 The Heart | quiet | 0 | warmth | 72 × 54, 24 high | +5 to 0 |
| 11 Riser, out of the garden | climb | 1 | the longest climb | 26 up | 0 to +26 |
| 12 Water tank | small arena, then quiet | 2 | Eels in the open, with a ring to circle | 26 across, 8 high | +26 to +32 |
| 11 Riser, the last climb | climb | 1 | nothing | 12 up | +32 to +44 |

A player who stays cold sees fewer squads. The Scatter-Blaster against the Pulse Repeater in the same fight makes the heat difference plain on the meter.

### In every big room

- [ ] A live HULL ΔT monitor (`F.hullMonitor`, *DECK 3*), on the shared panel canvas.
- [ ] Its own lighting identity, ambience and reverb.
- **The bar:** no square rooms, no flat ceilings, no blanket textures, no pop-in. Every route flows at combat pace in both directions.

---

## The look

**A bright green farm that froze in one instant, inside a real space station** (decision 151). Each level should be recognisable from one screenshot:

| Level | What you remember |
|---|---|
| 1 Wake Cycle | Clinical white, lavender and blue. A hospital. |
| **2 Hydroponics** | **Frozen green leaves, clear ice and frosted light panels. Then one warm, golden garden.** |
| 3 Foundry | Iron, soot and orange. Heavy industry, [frozen mid-shift](../level-3/README.md#the-look). |

- **Plants froze while healthy.** They are upright and still green, sealed in clear ice. The cold came so fast that nothing had time to die back.
- **Two greens, never mixed up.** Frozen green is dark, bluish and glassy. The garden's green is warm, yellowish and moving. That keeps the garden a surprise.
- **Colours mean things.** Amber lamp: the way on. Rose strip: a grow light. Red wheel: a valve you turn. Teal pipe: the water you have to drain.
- **Not HALCYON's white.** Chris: "The white is too boring."
- **It is a space station.** Curved hull frames, panels that come off for repair, equipment bolted to skids. Nothing that couldn't be launched, cleaned or fixed.

**The frozen ring:**
- **Materials:** sage-green enamelled panels, pale anodised aluminium, frosted polycarbonate, stainless steel, matt white and teal plastic water pipes, black rubber. Copper only on cooling lines, dulled green at the joints.
- **No concrete.** Use plated decks, insulation and formed metal for the hall and return channel.
- **Vines** hang from the Tower Hall's grow towers in long frozen curtains: beans, peas, cucumbers and sweet potato (decision 164).
  - They hang only from the trays, never on walls, bridges or pipes. They leave the Harvester's grips clear and end above head height.
  - No red or amber fruit, because those colours mean something.
  - The other frozen rooms have none: the nursery grows seedlings, and the Pump Hall grows lettuces on rafts.
- **Ice:** clear ice and white frost where water and cold air would really leave them. Breath fogs the visor (the zone's `cold` value).
- **Light:** mostly dark, from fixtures you can see. Frosted panels on low standby glow pale jade through the ice, with a few rose-pink grow strips and an occasional amber work lamp marking the way on.
- **Avoid** the usual dark corridor with blue-teal light.

**The Heart:**
- Warm golden light from grow panels with a faint rose tint, fading into soft green shade.
- Humid haze, wet surfaces, and lush yellow-green plants of many kinds.
- Living vines spill from terrace to terrace and hang from the service rails (decision 164). They never hide the main from the entrance, or cover its rungs.
- Still clearly inside a machine, not a jungle or a park.

**To do**
- [x] **The shaft, quarantine and nursery match this look** (pictures EL1 and NU1, for materials, light and density, not layout).

---

## 01 Spire shaft — built

The stranded lift car hangs below the sealed *DECK 3 · HYDROPONICS* landing (decision 140). Follow SPARK through the roof hatch, across the car roof and up the iced east-wall rungs past the sealed landing, its shutter iced shut. SPARK lights each stretch. The upper maintenance door leads onto the lobby's freight mezzanine.

- **No window:** frost grows over the car's glass in real time, in the scene and after it. No stars.
- **The elevator scene** opens the level here ([script.md](script.md) §1).
- **What you see:** riveted black plate, frosted between the sill and a storey above it; planed guide rails on bolted brackets; the counterweight hung in its recess with icicles under it; the travelling cables; the sheave overhead; and the landing's pressed leaves behind a curtain of ice. Jade strips either side say the deck still has power, a red one over it that it's shut. [`shaft-dress.ts`](../../src/levels/shared/shaft-dress.ts) draws it over the well Level 1 shares.
- **The car is Level 1's, repainted** ([`car-dress.ts`](../../src/levels/shared/car-dress.ts)): painted panels, coved ribs, lines along the cove, and a green ceiling vent that dims with the lift's power. Its steel whitens with the scene's frost.
- **The lamps here are pale amber.** True amber made the steel look like wood and rust.
- **Cost:** 59 to 168 draws and 35,000 to 241,000 triangles a view, the passage into the lobby being the dearest.

## 02 Quarantine — built

The freight ramp brings you down to the lobby side of the sealed lift shutter, beside a live *DECK 3* HULL ΔT monitor. Follow the floor markers past the security rack (Scatter-Blaster and cells) to the staggered plant-transfer shutters.

- **The caged Eel:** an inspection Eel moves from behind frosted polycarbonate into the caged section of the pass-through, then retreats down a dry main that runs from the end of the cage into the wall. It's a safe first look at something you fight later. Its motion is described in [robots.md](robots.md).
- **The hand release:** hold **E** on the amber lever to swing the trolley gate. It's the one hand-worked bypass the route depends on, and the two water valves use the same interaction, so nothing new has to be taught. The way on is the nursery's isolation shutter.
- **What you see:** a white-panelled lobby on slotted steel columns, with the frozen shutter burning red at one end and the green *PLANT TRANSFER* sign at the other; an iced freight ramp on trestles; an amber security rack. Then a washdown lock: spray arch, floor drains, hose reels, a frosted polycarbonate inspection case along one wall and a yellow trolley gate at the end. The intake turns sage, for the Nursery beyond. [`quarantine-dress.ts`](../../src/levels/hydroponics/quarantine-dress.ts).
- **Cost:** 73 to 176 draws and 42,000 to 258,000 triangles a view. The intake looks into the Nursery: 348,000.
- **Before the lobby,** on the climb out of the car, SPARK says why the way out is up: the Foundry's freight lift ([script.md](script.md) §2).

## 03 Nursery — built

```text
north deck (0), the pair ───────────┐
↑ gallery   ↑ west ramp  ↑ east     ↓ freight lane (+0.6)
gallery (+0.7) → drained bay (−1.5) ↓
IN                                  OUT
```

Heights here are from the nursery's own north deck, which is 0.4 m below the rest of the deck's 0.

The isolation shutter lifts on a raised gallery. Straight across the room you see the *TOWER BAYS* shutter, lit, but the way there goes round: down a ramp into the drained germination bay, or along the gallery, up to the north deck, and back down the freight lane. About 55 m door to door, against 19 in a straight line. The overhead tray line runs the same way. Heights and routes are in [`nursery-layout.ts`](../../src/levels/hydroponics/nursery-layout.ts).

- **The lesson, then the test:** one crawler sits close behind its canister at the foot of the entry ramp, in view from the landing, so one scatter blast at the canister catches both. A pair waits in the north-east bay behind the chiller, where nothing on the gallery or in the bay can see them (rails don't hide anything: sight and shots pass their bars), with one canister that freezes both. They stay asleep until you are 6 m away, so you get the shot.
- **The size buys time for the talk.** You run 11 m every second. SPARK's two lines have to fit before the room is over, even when you arrive with the Scatter-Blaster line still playing.
- **What you see:** two barrel vaults of frosted sheet between bent ribs, a daylight panel in the gable, seedling benches under cold strips, a three-tier rack of trays down the bay's east wall, lit cold cabinets, and the tray line's amber beam pointing the way. The sage is the walls'; blue belongs to the coolant alone, so the thing to shoot is the only blue in the room. [`nursery-dress.ts`](../../src/levels/hydroponics/nursery-dress.ts); the seedlings are [`frozen-seedlings.ts`](../../src/render/frozen-seedlings.ts).
- **Cost:** 62 to 183 draws and 164,000 to 550,000 triangles a view, looking up the bay being the dearest.
- **It works with nothing:** both canisters can be reached and the frozen crawlers shattered with zero cells, and ordinary kills also clear the room.
- **Checkpoint:** the loading landing is the safe return. A restart keeps the shutter, spent canisters and kills, and returns surviving crawlers to their berths.
- **Replays:** [`nursery.js`](../../scripts/playtests/nursery.js) plays the lesson with real shots. To time the lines from the lift to the Tower Hall, run [`full-run.js`](../../scripts/playtests/full-run.js) with `to: 'In the hall'`.
- [x] **One clump of Pollinators** (decision 150): ten of them sleep on the north deck's seed tray from the moment you enter. Once the crawlers are down they lift off, one after another. The bay stays shut until they are gone. You learn the swarm while it's small.
- **No view ahead:** nothing in here shows the Tower Hall, so its first view stays a surprise (decision 162).

## 04 Tower Hall

**Feel:** awe, then exposure. You step out from under a low deck and have to look up. A frozen forest of crop towers climbs into mist, with a deep pit below it, and it's completely silent. Pale jade light through hundreds of frozen green leaves, and through long vines that hang like glass curtains. Pictures TH1–TH8.

**The centrepiece arena, visited twice,** and the Harvester's home. It starts and finishes the ring.

**Space** (84 × 56 m, 34 m high; 42 m from the basin floor to the roof)
- **The roof** is a vault of huge curved hull ribs, about 22 m up at the walls and 34 m over the middle. You can follow every rib all the way up.
- **Twelve grow towers,** 3.5 m thick and 12 to 26 m tall at mixed heights, the tallest round the bridge. Their tops fade into mist. They're packed with crops frozen while still green, with icicles and grow-light rigs on standby.
- **The farm goes on.** Behind the north deck, a deep bay holds two more rows of towers you can't reach, behind clear partition panels. The fighting space stays open.
- **The basin** is a deep pit under the bridge, about 26 × 24 m, with its bottom at −8. Four of the towers stand in it, so from the bridge they drop away below you as well as rising above you. It was the return sump: nutrient water ran down the channel and collected here.
- **The return channel,** 4 m wide at −3, runs east to west under gratings where you see robots' feet, and opens into the basin's north side.
- **The floor** at 0 runs all the way round the basin.
- **The tending deck** runs round the hall at +5.
- **The bridge is fixed** (Chris: for height and depth). It runs from the tending deck over the basin to the garden door, 13 m above the bottom. It's the only way to the door: no stairs to it. It's also the best view in the hall.
- **The drum's quilted silver wall** curves into the south side, with the garden door, the supply pipe and the sight gauge.
- **Overhead harvest rails** link the towers (decision 160). They carried crop trays to and from the towers. They're how the Harvester crosses the hall, and they put it above you.
- **Ways up:** two stairs from the floor to the deck, one at each end of the hall. Both have a flat landing with at least 3.6 m of clear floor before a guardrail at the return channel. Three ramps lead out of the basin: one along its west side and one along its east side, both up to the floor, and one up to the channel. It's never a trap.
- **A secret** on the east side, off the return channel.

**The first view**
1. The passage from the nursery is low, dim and quiet (liner panels, a cart rail, pipes leading in), and turns, so you see nothing of the hall early.
2. You come out under the tending deck. Its dark underside still hides the height.
3. A few steps on, the deck ends and the whole hall opens, up and down at once. **Near:** a tower at your side and the basin's edge ahead. **Middle:** the bridge crossing over the pit. **Far:** the lit garden door, 35 m away in the silver wall.
4. High across the hall, a Harvester swings from tower to tower, tending dead-still plants. It hasn't noticed you. SPARK's *"Look up"* line plays here.

**First visit (intensity 3)**
- The Harvester notices you once you're out in the open, or when you shoot. Then it hunts you between the towers while crawlers work the floor.
- Both ways out are up on the tending deck, so you fight your way upward.
- **When the hall is clear, SPARK shows you the pipe and why it matters** ([script](script.md#2-through-the-level)), then the keycard. Both deck doors are painted in its colour and stay locked until you have it.
- **The keycard is in the pit, under the high side of the west ramp** (Chris). It gives the pit a job before it freezes over. SPARK hovers over the pit with his light on the card until you take it, and after 45 s it gets a marker.
- **Taking it springs an ambush:** four crawlers come down from the heads of the ramps, spawned out of your sight. When they're dead the card opens both doors, so you choose your way round.
- You can take the card during the first fight. The ambush then joins that fight.
- **Why not fight from the door:** you enter under the tending deck, which hides the upper level, and the towers block the far half.

**Second visit (intensity 5): the hardest fight**
- HALCYON now knows what you want. You come back on the deck. Frost has climbed the towers and fog covers the floor. The main is draining through the return channel into the basin. Water has been collecting and freezing there since you opened the drain: **the pit is now a rink of clear ice at about −5,** with the towers frozen into it and the last of the water still spreading across the top. The ramps still reach it. The ice doesn't move while you fight.
- **HALCYON shuts every way out** (decision 163): the header stair, the Jacket Lane and the nursery. Otherwise the best tactic is to back into the lane and shoot from there.
  - They shut when both valves are done and you're well onto the deck, so you can't be caught on the wrong side.
  - No robots arrive through those doors while they're shut to you.
  - If you die, you restart inside the hall with the doors still shut.
  - They open again when the last robot falls, so you can still go back for the Seed Archive.
- Two Harvesters and the Pollinator swarm come while the main empties.
- Fight from the bridge, or drop to the ice or the floor at any point and run back up, so it stays a loop.
- The garden door opens only when every robot is down.

**Prove in the blockout**
- [ ] Does 84 × 56 feel big or empty at 11 m/s? It has more floor than the Foundry's casting floor, and is half as high again.
- [ ] Is the return fight good on and around the bridge, and can you always circle away from the garden door?
- [ ] **Does it make you stop and look up,** even in grey? And look down from the bridge?
- [ ] Is the basin a good place to fight, with no one ever stuck in it? Robots have to be able to follow you in and out.
- [ ] Can the Harvester follow you anywhere in the hall by rail and tower, and is it readable from the floor, the deck and the bridge?
- [ ] Draw calls from the bridge, against the 300 budget.

### Blockout brief

**Build** a full-size hall you can walk and fight in, with a rough Harvester that really swings (decision 159). Surfaces are plain, but **the big shapes, the first view, the light and the mist are part of this step** (decision 161). Height and depth don't show in flat light, and they're hard to change later. No crops, props, story lines or recorded sound yet.

**It isn't a grey box.** The roof ribs, the towers' height and outline, the basin, the silver curve of the drum and the far rows of towers all have to be there. Build each as a simple version of its real shape.

**The hall**
- **Heights:** the map's 0 is y = 14.8 in the game (`LOBBY_FLOOR`). So the basin floor is at 6.8, the channel at 11.8, the deck and bridge at 19.8, and the roof tops out at 48.8. Map x and z are already the game's.
- **The way in** is the nursery's Tower Hall shutter: centre x 52.7, z −87.22, sill y 14.98, opening 3.22 m wide and 2.77 m high. Today it's only scenery in front of a solid wall (the end of `buildNursery`). Cut the opening and add a real door that waits for `NURSERY_CLEAR`, then a short passage, 4 m wide and about 3 m high, with a turn in it, to the hall's west side.
- **The floor needs holes** for the basin and the return channel. `b.shell` makes one solid floor, so use `noFloor` and lay the slabs yourself.
- **The basin** runs from x 87 to 113 and z −119 to −94.5, with its corners cut off. The towers at x 94 and 106, z −111 and −101, stand on its floor. The floor all round it is at least 2 m wide between the edge and the nearest tower.
- **Basin ramps:** 3.5 m wide, 20 m long, about 22°. The west one climbs north and the east one climbs south, so a chase can go down one and up the other. The third, 4 m wide, climbs north between the towers to the channel. There's no fall damage, so jumping in from the bridge is fine.
- **Stairs:** both rise 5 m. The west flight runs 12.5 m in plan and the east flight runs 10.3 m. The lower treads and landing rails are marked on the map.
- **Tower heights** are on the map, as each tower's number. *Starting point, to tune by eye.*
- **The back bay** is behind the north wall, x 76–120, z −139 to −152. Use cheap copies of the towers with no collision.
- **Seal the ways on:** the garden door, the east door to the header stair and the south-west door to the Jacket Lane lead nowhere yet. Make them look like doors.

**The rails**
- The map's twelve towers stand 5.5–8.5 m apart, edge to edge, along their rows, and 6.5–11 m between rows. Rails have to close every gap.
- *Starting point, to tune by playing:* rails about 9 m above the floor, with a grip every 1.5 m or so. The Harvester then hangs about level with the tending deck, in reach from the floor, the deck and the bridge. Keep it clear of heads on the bridge. A second, smaller set at about 16 m lets it cross high overhead, as it does in the first view, and drop down to you.
- It needs a way back up after it drops: the tower frames.

**The rough Harvester** (since replaced; what's built is in [robots.md](robots.md#the-harvester))
- **In:** four long arms on a simple body, hands locked to real grips, a swing that carries its momentum, choosing a route toward you, the drop with its shadow and sound, one wind-up and lunge, climbing back up, and freezing mid-swing so it falls and shatters.
- **Out, for now:** the finished model and skin, per-part damage, recorded sounds, and the one ballistic leap.

**Rough light and mist**
- Mostly dark. Pale jade light from panels high on the towers, so it falls through mist and shows how tall they are.
- Mist in two places: round the tower tops, and lying in the basin.
- Enough light on the roof ribs to see the vault.
- One warm amber lamp at the garden door. It's the brightest thing in the first view.

**The fights**
- **First visit:** one Harvester and the crawlers marked on the map, in place before you enter. The Harvester starts high and far off, going about its work.
- **Second visit:** two Harvesters, four clumps of Pollinators and six Crawlers. See the [Unit 5 handoff](blockout.md#unit-5).

**Code to know** (checked 2026-12-16)
- A new enemy needs its name in `EnemyType` (`src/game/enemies.ts`) and its maker in `ENEMY_TYPES` (`src/game/game.ts`).
- `Enemy.move()` is a ground character controller. The swing needs its own motion.
- A frozen robot sinks at a steady 8 m/s, loses its momentum and doesn't shatter when it lands (`Enemy.update`). The Harvester needs its own fall.
- `src/game/crawler.ts` is the nearest example of a robot that hangs, drops and leaps.

**Done when** you can reach the hall from the nursery in `?level=hydroponics`; both stairs, all three basin ramps, the floor loop round the basin, the deck loop, the bridge and the channel are routes in `playtest.json` and pass `walk`; the Harvester has tests; typecheck and tests pass; and every question in *Prove in the blockout* has an answer, or a note that only Chris can judge it.

**Show Chris these views before any dressing starts,** as photo spots: the first view, the middle of the bridge looking down, the middle of the bridge toward the door, the basin floor looking up, and the hall from the far east end of the deck.


### Blockout review

- Enter through the nursery in `?level=hydroponics`. Clear the nursery to lift the shutter. From the west passage, the path opens under the tending deck before the floor, bridge and vault come into view together.
- The [photo spots and walk routes](../../src/levels/hydroponics/playtest.json) cover the reveal, the depth from both levels, and the circuit through both stairs. The tending deck follows the map as a horseshoe. The walk closes the circuit through the floor under it, leaving the garden approach on the bridge.
- The floor circuit took 13.4 seconds at run speed. All three escape routes passed with the basin both dry and iced. Scripted pursuit took the crawlers into the basin and back to the floor, and took the Harvester from the high rail through a drop, a freeze and a landing Cryo-Break. The return script exercised the lockdown, respawn and release.
- The two bridge views took 91 and 102 draw calls in headless playtest. The east end was the heaviest review view at 262. Scale, the impact of the reveal, fight feel, audio and live frame rate still need a human pass.

### Finish brief

| Picture | Direction |
| --- | --- |
| [TH1](../../reference-images/hydroponics/TH1.jpeg) | Compose the first view with the deck overhead, the bridge across the middle and the towers continuing into the distance. |
| [TH2](../../reference-images/hydroponics/TH2.jpeg) | Primary target for healthy frozen crops, thick hanging vines, pale grey trays, jade cores and the cold light in the hall. |
| [TH3](../../reference-images/hydroponics/TH3.jpeg) | The return channel, with light and movement visible through the grating, frosted pipework and a clear ramp out. |
| [TH4](../../reference-images/hydroponics/TH4.jpeg) | The last fight and its sightline toward the garden door. Keep room for attacks to read against the ice and mist. |
| [TH5](../../reference-images/hydroponics/TH5.jpeg) | Build the tower from this construction study: center riser, socketed trays, open hoops, straight outer cage uprights and spokes. Tie the Harvester's rails and climb into the cage. Use TH2 for palette and glow. |
| [TH6](../../reference-images/hydroponics/TH6.jpeg) | The sealed garden airlock, teal supply pipe and full sight gauge. |
| [TH7](../../reference-images/hydroponics/TH7.jpeg) | Fitted grating, trussed edges, two rail heights and plated stair landings. |
| [TH8](../../reference-images/hydroponics/TH8.jpeg) | Look up from the basin at the repeating trays, overhead bridge and lit vault. Follow the map and the dimensions above, including the 34 m roof, overhead harvest rails and basin ramps. |

- [x] **Crops:** thousands of frozen plants, upright and green under clear glaze. The towers vary crop mixes, vine drops, ice and fixture brightness. The distant bay has the same towers in plainer parts.
- [x] **Ice:** long icicles under trays, rails and the bridge, clear sheets down the towers, and frost where water and cold air would leave it. Preserve walking and grip clearance.
- [x] **Deck and bridge:** grating, framed edges and fitted safety rails. Keep the openings, ramp landings and combat routes clear.
- [x] **The silver wall:** quilted insulation that catches the light as it curves away.
- [x] **The garden approach:** a readable amber-lit airlock, teal supply pipe and full sight gauge. Keep the garden out of view.
- [x] **The roof:** ribs, panels, ducts and cable runs, with real detail where the light reaches.
- [x] **The return channel:** sage metal access panels, cold pipe runs, drains and views up through grating.
- [x] **The basin:** tide marks, drain grilles, pipe mouths and a skin of ice.
- [x] **Light:** shafts through the leaves, long reflections in ice, and fixtures you can see.
- [x] **Life in the stillness:** drifting mist, falling frost, one swaying cable, a tray rail still creaking where the Harvester passed.
- [x] **Sound:** a huge, dead-quiet room. Long echoes, ticking ice, and the Harvester's hands on steel somewhere above you.
- [x] **The second visit:** climbing frost, floor fog, running water and the ice floor.
- [x] **Review:** compare TH1, TH2, TH3, TH4 and TH8, with the return active for TH4. See [cost and checks](#cost-and-checks).

#### Architecture and surfaces

The [quilted foil](../../reference-images/hydroponics/MT1.jpeg), [sage enamel](../../reference-images/hydroponics/MT2.jpeg), [ribbed diffuser](../../reference-images/hydroponics/MT3.jpeg) and [studded floor](../../reference-images/hydroponics/MT4.jpeg) each share one material across several production lots and wear patterns. The drum's quilt is the kit's (`quilt`), laid on one grid of welded hems, 36 cells round the curve and 16 up, so both ends and the top finish on a hem. Between the straps the pads change size, and frost lies in the seams and hangs under the belts. Every strap, belt and plate lands on a hem, and the quilt stops wherever something has to pass through it (decision 168):

- **Steel plates** take over from the foil. The deck landing meets the drum on a kick band. The airlock and its service port sit in a collar. Each rib that comes down on the drum stands on a pilaster two cells wide.
- **The supply pipe** rides a strut on seam 12, held by three clevis clamps. At the top it bends back and enters the drum through a flanged sleeve on its own plate.

The hull is sage: pressed sheets from three production lots on the walls and across the vault, between sage frames with pale, frosted faces. Decks, stairs and rails are dark steel, so that the green belongs to the walls and the crops. The airlock and its plumbing share a separate skin that paints the hatch, service port, pipe and gauge at their own sizes.

**The walls** (`tower-walls.ts`) carry the same working layers all the way round: a kick plinth, sage access panels, a band of feed, return and cable tray, a ledger, then the hull's own sage sheets between pale girts, up to the vault. Every vault rib comes down to the floor as a frame. At the panels are 21 stations (dosing, power, washdown, air return), and a stopped air handler sits high on each gable; these share one unique skin. The basin's north face, under the channel mouth, is panelled like its other sides.

**The floor** (`tower-floor-plan.ts`) is one material with six finishes, laid where the work calls for them:

- **Tread plate** is the open deck, the passage from the nursery, and the edge of every drop, stair landing and tower foot. It is dark and wet all over: the towers lie in it as long jade streaks, with frost speckled loosely on its crowns.
- **Ribbed plank** runs along the cart aisles and round the basin.
- **Trowelled epoxy** covers what got wet: the wall apron, the channel and the basin. **Composite tile** (MT4) is the crate-wash bay by the east aisle.
- **Rubber** lies where people stood: at each station, and in the potting lanes by the entry.
- **Slotted drain** takes the runoff along the walls, down the channel and round each tower.

Steel trim closes every joint between finishes. Wear follows the cart routes, and stencils name the towers, the deck and the keep-clear edge.

**What the last crew left** (`tower-dress.ts`): harvest carts with their crop still in the trays, lidded bins, crates and a hose reel, all against the drum and clear of the fighting lanes. Frost banks along the foot of the hull all the way round.

**The passage from the nursery** (`tower-passage.ts`, HW1–HW3): sage panels over a rubber cart rail over cream pads, under a low ribbed ceiling. Two lagged mains, a copper line and a cable tray lead round both corners, and a cart track runs between slot drains out into the hall. Everything takes its frost from one `cold(x, z)`: bare metal at the shutter, rime and icicles at the hall. The lamp in the middle is dead, so jade light round the last corner is what you walk towards. `b.shell` leaves half a metre of wall sticking out at each outside corner, and players bump into it, so both are dressed as bolted piers.

**The channel** gets the towers' light through its gratings as broken bars (`channelBars` in `hall-ring.ts`), painted on the walls, pipes and floor by the materials. Its gratings are an open mesh of shallow bars, so from below you see the towers through them. At the ramps, the secret and the basin's mouth, each of its pipes turns on an elbow into the wall through a gland.

**No pipe stops in the open.** In the hall, the channel, the passage and the header stair every run ends in another run, a wall, a column or a flashed box; `tests/pipe-ends.test.ts` checks it. The wall stations' lines reach the feed main and the cable tray above them.

**The second visit** adds what the cold would, all of it below the height the frost has climbed to:
- **Ice** (`tower-late-ice.ts`): rime along every rail and tray rim, and white icicles under them. It is built with the level and discarded above that height, so it costs nothing to bring in.
- **Fog** (`tower-fog.ts`): a real volume, in a bank along the rink's sides and the hall's walls, and thin over the ice and the open floor so that robots stay readable. Movers stir it.
- **Leaves** stay green, with white edges. **Tops** go white; upright steel stays dark. **The rink** mirrors the towers.

**The towers** (`grow-tower.ts`): a lit drum of frosted jade panels, brightest under a thin strip of light at the top of each tier, a dished white tray every 2.2 m with a black band round it and ribs, a feed ring and drips beneath, a foot that stands on cast ribs over a dark well, eight slim dark uprights clamped to the rims, icicles where each tray overflowed, and a dark crown with rose lamps. Each tower has its own crops, light and frost (`STOCK`).

**The crops** are one [frozen garden](../building-blocks.md#foliage) of about 5,350 plants, the distant bay included. Vines hang outside the cage in bunches, with the drum glowing between them. Each tray has a low row at its rim and a tall row of romaine and kale behind it. The vines stop short of the Harvester's grips and above head height, over the ice in the basin; a test holds both.

**The steel** is all in the hall's own ring material (`hall-ring.ts`), which adds the light the towers throw and the frost that climbs on the second visit. `hallSkin` also repaints whatever still asks for one of the hall's first materials.

Both stairs arrive through plated landings that leave the flight open to the last tread, which keeps the upper landing clear on off-centre approaches. Each flight's rail stops at the lip and hands over to the deck's, so none stands in the walkway. A deck rail guards each opening where the flight has dropped half a metre below the deck. Every light in the hall is a recessed fixture: the lens and emitter sit behind the rim, and the lamp sits at the lens.

The architecture review covered the reveal (TH1), bridge (TH2), return channel (TH3), basin (TH8) and airlock (TH6). The hall framing follows the map dimensions. The airlock uses the east-side pipe position, and the basin view shows the channel ramp.

#### Cost and checks

**Cost:** about 190,000 to 880,000 triangles and 84 to 195 draws a view, and up to 1,000,000 from the ice on the return, looking across the hall from the deck being the dearest. The return fight peaks at about 1,210,000 and 215 draws played through, and 1,140,000 and 214 in the [encounter replay](../../scripts/playtests/tower-hall.js), which stacks Scatter-Blaster fire and Cryo-Breaks in nine places. A scripted return fight takes 30 to 100 s: the long ones are the last crawler trailing a player who never stops. A Pollinator follows the player's trail, and one that hasn't found them for 14 s comes back closer by.

- `npm run playtest -- hydroponics --run scripts/playtests/tower-hall.js`: both visits from the dev shortcut. `tower-return.js` and `tower-keycard.js` play their fights through, and `tower-hall-photos.js` takes both visits' pictures.
- The dev shortcut to the return is `__cryo.emit('tower-hall-return')` from the deck. The [Unit 5 handoff](blockout.md#unit-5) has the fight as built.
- The second visit's gauge and channel follow the encounter. The last kill empties the gauge, stops the runoff and releases all three exits. The ice keeps the same height throughout.

## Header stair

A 5 m wide lull between the Tower Hall's deck and the Pump Hall, at +5. Ammo and a breath, and a hull monitor that shows what your last fight cost. Picture HS1.

**Built** (`header-stair.ts`): a white brine main at elbow height and a teal feed at your shin, both sides, on cast stands. Every third joint is a gate valve with its wheel at eye height; between them are risers, gauges and level glasses. Sage panels arch over behind the pipes. At the corner the outer bank goes round on flanged elbows and the inner one ends in the corner post; there, at the hall and at the Pump Hall every line passes through a bolted plate with a gland. The mains' front face is the collision, so the whole 5 m is clear. The turn to the hall is the only amber light in it.

**Cost per view:** 0.18–0.65 M triangles and 75–125 draws.

## 05 Pump Hall

**Feel:** a frozen lake in a machine room. Wide open, with nowhere to hide. Deep bottle-green ice and massive pale pumps. Pictures PH1–PH5.

**The supply valve, and the Eels' home.**

**Space** (50 × 65 m, 18 m high, floors at −3, 0 and +5)
- A frozen basin of grow rafts fills the middle, with the valve on a pump island in the centre and a wide rim all the way round.
- Tall pumps line the east wall.
- A maintenance shelf runs under the ice, with a ramp back up. Its whole ceiling is glowing ice, with the rafts as dark shapes.
- **A secret** near the north-west rim.

**Built**
- **The pumps** (`pump-machines.ts`): teal volute, pale finned motor, so they stand off the sage wall. A spot from over the landing lights the motor heads as you walk in. P-1's riser stands behind it, out of that view.
- **The shell** (`pump-architecture.ts`, `pump-works.ts`): ribs curve through true mitres into a compression ring, a sealed roof and a travelling crane. Lettuce racks with white and rose strips ring the wall.
- **The ice** (`pump-ice.ts`): the section that gives way is paler, with white cracks along the slabs' own edges, an overcharge pickup in the middle, and the shelf's struts showing below. It breaks once ([the fight](#05-pump-hall)): cracks run out from whoever is crossing (`ice-cracks.ts`), the slabs sag, then tilt and go down into the slush (`ice-break.ts`). `ice-fall.ts` decides when, `T.iceFall` how fast.
- **The shelf** (`pump-shelf.ts`): a strut grid under the glowing ice. Raft shadows let a fifth of the green through.
- **Wet decks** mirror every lantern and strip (`reflectLamps`).

**Cost per view:** 0.39–0.62 M triangles and 100–200 draws. With the lake broken and six robots out: 0.77 M from the landing, and at most 256 draws from the east rim looking west (spot `pump-east-rim-west`).

**The fight (intensity 4)**
- Crawlers hold the rim when you arrive.
- You work the valve from the north, facing the ice. Turning it is loud: the first Eel bursts from the pipe across the lake, rears at the ice's edge until you are looking, then comes at you over it. The ice gives way under it (decision 254). It lies stunned on the shelf for `T.iceFall.stunned` seconds: free shots from the edge. The other two pipes follow.
- **Cross the ice first** for the overcharge and it is you who falls: about half a second of cracks, no damage, a ramp out at either end. The Eel then comes round another way.
- Now there's a hole in the arena and a lower level to use. It is the level's one breakable ice section.
- **Coming the other way,** from the gallery, you walk in below the ice and see the robots' shapes moving on top of it.
- **Why not fight from the door:** the valve is on the island in the middle, and turning it starts the main fight. Pump casings screen the high entrance.

**From the older design, not reviewed:** the ramp should be reachable from both the hole and the rim.

**Prove in the blockout:** entering from below, as well as from the stair.

## 06 Brine Gallery

**Feel:** close, low and quiet after two enormous rooms. One soft silver wall and one hard wall of pipes. Pictures BG1–BG4.

**Space** (about 80 m long, 7 m wide, 18 m at the dosing bay, 4 m high, at −3)
- A low lane curving under the drum's belly, between the two valve rooms. Pipes on one side; quilted insulation on the other, faintly warm to look at.
- Halfway along it opens into the dosing bay: metering pumps, day tanks, and a brine joint overhead.
- **A 1,472 screen at each end,** so SPARK's moment always plays after the bay fight, whichever way you come. Set the count: a fresh `Game.sleepers` starts at 2,184. It must read 712 lost, 1,472 residents, 1 awake.

**The fight (intensity 1):** two crawlers in the bay. One blow on the brine joint over their heads drops a frost curtain across them. Then nothing. The quiet is the point.

**Keep:** the 3.5 m dry bypass, and pump handles out of the through-lane.

**Built** (`gallery-*.ts`, laid out by `gallery-lane.ts`: 28 frames, each placed by metres along both walls)
- **The drum's side** is dark quilted foil leaning out overhead (`quiltBelly`, deep creases), over a sage plinth with a rimed, icicled ledge. It is solid from head height up, so a jump meets foil.
- **The pipe side** is a rack let into the hull: brine feed and main white with frost, teal return, drain, copper lines and a cable tray. Every bay carries something different: a stop valve, control boxes, risers, gauges. Jade panels at its foot, a third of them on standby. Rose strips between.
- **The dosing bay:** four stations, each a metering skid, a green day tank and an amber one, feeding colour-coded rows on a gantry. The mixing set is the cover block.
- **The brine joint** is the warmest thing in the bay: lantern, yellow coupling, hazard bands, hoar and icicles. It shudders every three seconds. Broken, it drops the curtain in 0.24 s, runs dry in about two, and leaves ice and frost in the trench (`gallery-brinefall.ts`). What reaches the floor spreads once, whitens from the joint outward, and has set for good after nine seconds.
- **The two screens** sit in instrument cases on a flat, cold wall with an empty bracket beside each. Frost has started in at the corners and stays off the figures. The pump end has a mug, frozen full.

**Cost per view:** 0.1–0.45 M triangles and 70–145 draws, neighbours and both sills included; the fight peaks at 140 draws and 0.37 M. In memory the gallery is about 790,000 triangles, near and far versions together.

## 07 Coil Vault

**Feel:** a tall, white, hushed shaft of old ice. Nearly all white and silver, the palest room in the level. Pictures CV1–CV3.

**The drain valve.** The garden's moisture is wrung out here, on coil racks hung with eleven years of ice.

**Space** (41 × 43 m, 24 m high, floors from −3 to +5)
- A walkway climbs 8 m round the walls.
- The valve is at the bottom of the pit, at −7, on the foot of the irrigation main, under an amber flood. From either door you see its amber light; the wheel itself comes into view at the rail, a few steps in. Take the ramp by the gallery door, or jump the rail.
- **The way on is up,** and the pit doesn't say so: its near ramp comes out beside the gallery door. From the valve, the Tower Hall is about 180 m by the top door and 230 m back through the gallery. SPARK's line and a marker send you up ([script](script.md)).
- The middle landing, at +2, is the way to the Jacket Lane and a place to shoot from, with cells at its end.

**The fight (intensity 2):** three crawlers cling to the ice, up high. The one by your door drops as you come in. Turning the wheel sends the water roaring up the glass beside you and wakes the other two, so you fight your way up and out. Freeze the one over the pit from the landing first and it falls and shatters.

**Built** (`coil-vault.ts` calls the `coil-*.ts` files)
- **The hero** is three hanging racks (`src/render/coil-ice.ts`): fat bars of frost with dark coil between, bare copper headers at the corners, icicles. Hard white projectors in the crown rake down them. Someone left a lead lamp inside the middle one, so its icicles glow amber.
- **Shell** (`coil-shell.ts`): pale wall in stages, sage only at the service level; a dome of quilted foil on pale ribs; two ducts bringing the garden's wet air, one taking it out dry.
- **Plant** (`coil-plant.ts`): ring main under the dome → racks → gutters → sump → irrigation main → drain, with the refrigerant skid at the north wall and brine and drain mains round the pit. The drain leaves the valve by a length of glass (`coil-drain.ts`) that fills as you turn the wheel. Two bursts have frozen down the wall.
- **Colour is a guide.** Amber: the drain valve, the doors, and the two ramps out of the pit. Jade: panels on standby. Rose: the three lamps that kept the ducts clean.
- **Rails** stop you and the robots, and let shots through. You can vault all of them into the pit.
- **Cost at high quality, shadows apart:** `cv1` 490,000 triangles and 206 draws, `cv2` 475,000 and 141. The dearest view, west across the pit (spot `coil-west-turn`), is 656,000 and 220. Racks are 60,000 to 160,000 of that.

## 08 Jacket Lane

**Feel:** a breath between fights. Bare silver curves. Picture JL1.

The curved service lane between the garden's wall and the outer hull (about 55 m long, 6 m wide, at +5). No fight, no lines. It curves, so you never see the end. The drain line runs beside you, and its sound leads you back to the hall. The Seed Archive is off to one side.

**Built** (`jacket-shell.ts`, `jacket-pipe.ts`, `jacket-gantry.ts`; colliders in `jacket-lane.ts`). One unbroken curve of quilted silver leans over you, with nothing on it but two thin straps and the lamps' light. Facing it, the hull's frames are carried up and over as whole arches, with darker foil behind them and sage sheet below. Four deep portals cut the view along the bend, and one has the lane's only rose light. Jade panels light the roof; low amber marks the way round.

The lane meets the Tower Hall through a short enclosed gantry across the pocket beside the drum, because the deck door stands clear of the hull. From the hall it is ribbed sheet on a steel cradle, with its name over the door. It widens to 7 m at the archive's mouth.

**Cost:** 287,000 triangles standing. Its reference view draws 294,000 triangles in 95 draws, the rooms seen through its doors included. The gantry added about 16,000 triangles to the hall's views of it and no draws.

### The drain line

**In the lane you can see what it carries.** Dry, the pipe is furred with frost, hung with icicles and still. Fed, it thaws to wet green enamel, sweats, drips and trembles by a millimetre. A glass length opposite the archive's mouth has a red and white rotor against a lit panel, and a gauge above: full and racing, half full and surging as slugs of water pass, or down to a trickle with the frost coming back. `showDrain` in `jacket-pipe.ts` holds each state's look; `jacket-script.ts` calls it with the state it is sounding.

It carries the main's water from the Coil Vault, along the lane, to the Tower Hall's return channel (decision 181). The drain valve lets the water out; the supply valve decides whether the pumps keep refilling the main. `drainLine()` in `ring-valves.ts` gives the state, and `T.drainLine` the tuning.

| Supply | Drain | The pipe in the lane | Coil Vault drain | Tower Hall |
|---|---|---|---|---|
| Open or shut | Shut | Silent | Silent | Dry |
| Open | Open | Full: a strong, steady rush, dulled by the steel | Keeps pouring | A modest stream runs down the channel and its ramp into the basin's floor drain. The gauge stays full, and nothing has frozen. |
| Shut | Open | Emptying under its own weight: thinner and uneven, with hollow gurgles that overtake you toward the hall | Drops to runoff | The frozen return |
| Return fight won | | Seven slow drips on your first walk past, then silence | Silent | The channel is dry |

## 10 Seed Archive — optional

**Feel:** a small treasure room. Rows of dark green drawers. Pictures SA1–SA2.

A cold, dry horseshoe vault off the Jacket Lane (23 × 25 m, 7 m high, at +5): thousands of gasketed drawers, all labelled, all kept.

- **A breather,** with ammo and lance charges, and a secret reached by climbing the racks.
- **A first hint that HALCYON is planning for a morning.** The same accession tags appear here and on one living tray at SPARK's dock.
- It can be skipped without losing any plot.
- **Lance charges only for a player who already has the Volt-Lance.** Anyone else finds cells there.

**Built** (`archive-room.ts`, `archive-racks.ts`, `archive-island.ts`, `archive-nook.ts`, `archive-props.ts`, `seed-drawers.ts`; colliders in `seed-archive.ts`). A ring of racks 3 to 4.5 m high stands under a foil dome, round a sorting island. The climb starts at a run of open drawers and crosses the rack tops to a nook on the north side.

- **2,554 drawers, no two alike:** each has its own species card, accession number, tags, wear and set. Some are ajar, with packets inside. Within 5 m they are full models; beyond that, one instanced mesh of about 18 triangles each.
- **The island is the only warm place.** Under the lens lamp: a counting mat with beans on it, a ledger, a mug, a carrying case. Somebody meant to come back.
- **The nook was slept in:** a bed roll, a blanket, a lantern, books.
- **One place is empty.** The first seed HALCYON picked, `FIRST_SEED`, has left its tag. SPARK's dock should hang the same one: `accessionTag(b, at, FIRST_SEED)`.

**Cost:** 401,000 triangles standing, over the 300,000 allowance because of the racks and dome. Views run 53–139 draws and 0.23–0.50 M triangles, the lane beyond its door included.

## 09 The Heart

**Feel:** relief. The only warm, living place on the station, hidden inside all that ice. Golden light and moving green. Pictures GH1–GH6.

**The welcome, then the confession.**

**Space** (72 × 54 m, 24 m high, terraces from +5 down to 0)
- The entry is a dogleg, then everything opens at once, seen from the upper terrace. The Tower Hall is bigger, but this is the only warm room you see.
- Terraced beds wind down round a pond. In the middle, the main rises through the canopy like a trunk: your way up, visible from the first second.
- You spiral down past the WAKE + 0 beds to SPARK's dock on the far side, then cross to the main. The walk to the dock is about 107 m; dock to pipe is 46 m.
- **A secret** in the garden's north-east.

**Arriving** [x]
- The visor fogs, then clears. The sound opens up: fans, water, leaves. Colour floods back.
- **HALCYON's robots don't follow you in.**

**What it shows, without text** [x]
- seed stock: nine green drawers from the archive's cabinets, with its cards, beside the dock;
- a living crop cycle at the dock: sown trays, seedlings, a grown tray, a harvest crate;
- the *WAKE + 0* plan on the south-west terrace: four empty beds with strings and blank markers, and a PLANTING PLAN that ends 110 days after waking.

**SPARK's dock** [x] (`heart-dock.ts`)
- His charging cradle under a grow lamp, and his tool rack: pruning shears, a mister, a soil probe, a patched hose.
- A coffee mug that isn't his: Chief Briggs's, kept understated.
- Chief Briggs's expired badge on a lanyard. He tried it 31 times on the day he broke your pod (STORY.md Part 2, point 11).
- No line needed for either; these are for a replay (decision 150).

**The room** [x]
- **Drum and dome** (`heart-shell.ts`): twelve dark frames from wall to collar, regular ribs and ring joints, stitched grey-brown padding between them, a band of coloured mains round it, pipes in their colours, slow fans, banks of grow panels.
- **Gallery** (`heart-gallery.ts`): a planted trough hung under the dome round all but the way in, 13 m up: lamps in its face, pipes slung beneath, a yellow rail, struts from the frames, vines off its edge, two stretches of wheat and small citrus. Out of reach.
- **Ground** (`heart-ground.ts`): slotted decking along the whole walk, three panels wide from the balcony to the causeway: it turns to meet each ramp, the dock and the causeway square, so every joint carries on (`PATHS` holds the seams, `tests/heart.test.ts` checks them), kerbs with low lamps, yellow rails you can shoot through and vault, yellow hoops along the wall beds (they draw the terraces' lines from across the pond), a pale coping round the pond. The dock and shore decking is dark and damp, with the lamps smeared over it. Under the balcony (`heart-undercroft.ts`) are the store with its secret, and at the west end the garden's irrigation set: the soffit's mains come down through valves to a blue header, with a riser for each terrace. That end is walled up to the soffit, so nobody sees the beds from below. The dogleg, cold and plain on purpose, is `garden-airlock.ts`.
- **Light** (`heart.ts`, `heart-bounce.ts`): seven warm lamps under the panels, and a bounce volume that makes the wall, the terraces and the foot of the dome the bright ground everything stands against. The leaves take only a third of it, so warm highlights sit on dark green. `rich` puts back the colour the film curve takes. `heart-script.ts` lets all of it sink during the confession.
- **The pond** is near-black teal and mirrors the garden and its lamps.
- **The walk is always drawn.** `tests/heart.test.ts` samples both walks every 0.3 m, 2 m to each side, and wants an upward face within a few centimetres of the collider. The blockout failed it wherever a ramp was drawn from below.

**Plants** [x]
- About 12,000 plants of 36 kinds, cut from pictures LF2, LF5 and LF6: `garden.ts` plants them and `heart-layout.ts` places them.
- **Cost, four draw calls:** at most 420,000 triangles in any view from the routes and the ladders, and as many again for the cover that saves lighting hidden leaves, plus up to 370,000 for the frame in which a lamp over the garden redraws its shadows (8 draw calls). Past 15 m each plant is a baked card of two triangles, all of them in one instanced draw. `scripts/playtests/garden.js` measures it.
- **The harvest shows from the door:** tomatoes in a trough at your left hand, trusses on the vines over the balcony, squash flowers and lavender in bands across the terraces, oranges over the dock. Wheat stands in two fields stepped up the wall, west and east (`WALL_STEPS`), and in smaller arcs. Lavender and marigold line both sides of the walk, up to its edge and no further: no leaf stands over the walk, a ramp or the dock's deck below 2.2 m (`HEART_WAYS`, held by a test). Vines hang from the gallery, and from rails either side of the main.
- The vines stay clear of the rungs, and of the line from the door to the main and the dock lamp.

**Cost of the room:** 1,070,000 triangles and 124 draws at GH1, 780,000 and 126 at GH2, plants included; at most 1,130,000 and 144 anywhere (the west terrace). A frame takes 15 ms at GH1 and on the west terrace, at 2268 × 1290 on a rested M4 Max. All of the level's 176 views are under 16.7 ms, the median 9.2. In a frame that redraws the shadows, the dearest views reach 1.21 M and 176 draws (the way in) and 1.20 M and 230 (the west terrace). No textures of its own.

**From the blockout:** pursuit and robot fire end at the hatch, and nothing outside has a line to the garden. Measurements are in [the handoff](blockout.md#unit-6).

## 11 Riser

**Feel:** the garden's light falls away below and the Foundry's cold waits above. Inside the pipe: dark, wet and echoing. Pictures GH3, GH4, IP1.

**The longest climb in the level,** in two parts, with the water tank between them.
- **Out of the garden, in silence (0 to +26).** The first 17.6 m winds up the outside of the main (decision 171): three ladders a quarter turn apart, joined by curved decks, so the garden turns below you and shrinks as you go. The last deck looks down on SPARK's dock. A hatch beside it leads inside the drained main for 8.4 m more, through the garden's ceiling and into the tank.
- **The last climb (+32 to +44).** 12 m up the inside of the main, from the tank's top hatch to the Foundry's quench channel. Dark at the top, with the Foundry's steel showing in cold light. It waits for SPARK's last line. Then a fade and the report.
- SPARK lights the way.

**What was built** (`main-pipe.ts`, `riser-decks.ts`, `riser-bore.ts`)
- **Outside:** rolled teal plate with weld beads, five bolted joints, conduits, a sight glass, inspection marks, chips through to primer and cold sweat, drawn for a face 40 cm away. The decks are framed perforated plate, solid from below.
- **Inside:** the same pipe lined, with lime lines, rivulets, instrument lines and machined joint rings. Cold lamps on the first climb. On the last climb the ring lamps stay amber under cold white light from the quench channel.
- **Over the last climb** (`riser-view.ts`) is the Foundry's own quench channel, dark, seen through the throat: roof steel, crane rail, the grate thrown open. It uses the Foundry's functions, so change the look there.
- **Cost, whole view:** at most 1.18 M triangles and 153 draws with the garden behind the hatch; 81 draws and 465,000 on the last climb.

## 12 Water tank

**Feel:** a steel drum that was full of water a few minutes ago. Dripping, echoing, shining wet, and nothing in it is comfortable after the garden. Picture WT1.

**One short fight, then the plan** (decision 158). It breaks up the talk at the end of the level.

**What it's for:** the main's header tank. It sits above the garden and steadies the pressure on the way up to the Foundry's quench tanks. You drained it along with the main.

**Space** (a drum 26 m across and 8 m high at the wall, under a stepped dome that rises to 11 m at the main, floor at +26)
- **A ring you can circle.** The main runs up through the middle like a column, 4 m thick, with about 11 m of open floor all round it. No dead end.
- **Why you can't just climb on inside it:** the stretch of main in the tank is packed with filter screens. They let water through, but not you. So you step out at the bottom and back in at the top.
- **The floor is a shallow dish** that slopes to a drain, with the last of the water still running to it. It is the fight's clock: it rises with each burst and drains as the robots die.
- **Curved slosh baffles** stand out from the wall, as in a real spacecraft tank. They are the only cover, and they're sparse.
- **Two ring shelves,** at +3 and +6 above the floor, joined by ramps. They were for inspecting the lining.
- **The way out** is in sight from the moment you arrive: a gangway from the top shelf to a hatch in the main, under an amber lamp.

**The fight (intensity 2)**
- You come up through a hatch in the main at floor level. SPARK shuts it behind you to keep the garden's heat in.
- A rattle in the walls, the same one as in the Pump Hall. **Two Eels** burst from two side pipes on opposite sides of the drum. They followed the water.
- The Pump Hall gave them ice and a hole to use. Here it's just you, them and a ring: the fight is about circling, and using the shelves.
- Aim for about 30 seconds. It's a release after a minute of being held, not another peak.
- **Why not fight from the door:** there isn't one. You start in the middle of the floor.

**Then the plan.** Health and cells on the floor and the lower shelf draw you round and up once the letterboxed part is over. Turn the wheel on the top hatch, with the same **E** hold as the two valves: it draws six bolts out of the frame, and the hatch rolls aside round the main.

**Rules**
- A checkpoint on entering.
- No heat squads here, and none of HALCYON's lines.

**Prove in the blockout**
- [ ] Can an Eel corner you on a shelf or the gangway? The real Eel uses the crawlers' routes, which reach every shelf, the gangway and the landing, and it spits at anyone it can't climb to. Nobody has tried to hide from it there yet.
- [x] How long does a player who runs straight for the hatch have to wait? Not at all. The first three lines are letterboxed, and the wheel turns freely. See [the handoff](blockout.md#unit-7).

**What was built** (`tank-shell.ts`, `tank-core.ts`, `tank-ways.ts`)
- **The hero** is the filter column: eight bands of wedge-wire screen between steel hoops, lit from inside. The slots are a shader (`wedge-screen.ts`).
- **Around it:** lined plate with lime at four heights and tees every 15°, quilted foil lagging between ribs, bar-grating shelves, slosh baffles with real holes, a ribbed oxide-red shutter, and a dogged round hatch under the amber lamp.
- **The floor** carries long broken smears of every lamp, and threads of water running to the drain (`wet-streaks.ts`).
- **Cost, whole view:** 170 draws and 548,000 triangles standing at the door. The fight peaks at 202 draws and 616,000, with 619 draws and 1.85 M triangles of shadows on top.

Shortcuts and the fight's measurements are in [the handoff](blockout.md#unit-7).

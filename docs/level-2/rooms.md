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
| 07 Coil Vault | climb | 2 | the drain valve, in plain sight on the landing | 41 × 43, 24 high | −3 to +5 |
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
| 3 Foundry | Iron, soot and orange. Heavy industry. |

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
- **What you see:** riveted black plate, frosted between the sill and a storey above it; planed guide rails on bolted brackets; the counterweight hung in its recess with icicles under it; the travelling cables; the sheave overhead; and the landing's pressed leaves behind a curtain of ice. Jade strips either side say the deck still has power, a red one over it that it's shut. [`shaft-dress.ts`](../../src/levels/hydroponics/shaft-dress.ts) draws it over the well Level 1 shares.
- **The car is Level 1's, repainted** ([`car-dress.ts`](../../src/levels/hydroponics/car-dress.ts)): painted panels, coved ribs, lines along the cove, and a green ceiling vent that dims with the lift's power. Its steel whitens with the scene's frost.
- **The lamps here are pale amber.** True amber made the steel look like wood and rust.
- **Cost:** 59 to 168 draws and 35,000 to 241,000 triangles a view, the passage into the lobby being the dearest.

## 02 Quarantine — built

The freight ramp brings you down to the lobby side of the sealed lift shutter, beside a live *DECK 3* HULL ΔT monitor. Follow the floor markers past the security rack (Scatter-Blaster and cells) to the staggered plant-transfer shutters.

- **The caged Eel:** an inspection Eel moves from behind frosted polycarbonate into the caged section of the pass-through, then retreats down a dry irrigation main. It's a safe first look at something you fight later. Its motion is described in [robots.md](robots.md).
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

- **The lesson, then the test:** one crawler and its canister sit at the foot of the entry ramp, in view from the landing. A pair waits in the north-east bay behind the chiller, where nothing on the gallery or in the bay can see them (rails don't hide anything: sight and shots pass their bars), with one canister that freezes both. They stay asleep until you are 6 m away, so you get the shot.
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

**The rough Harvester** (the full design is in [robots.md](robots.md#the-harvester))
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

Chris approved the blockout and [pilot tower](#pilot-tower). The [twelve-tower rollout](#twelve-tower-rollout) covers the grow towers and the distant bay.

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

- [x] **Crops:** thousands of frozen plants, upright and green under clear glaze. The towers vary crop mixes, vine drops, ice and fixture brightness. The [foliage system](../building-blocks.md#foliage) supplies crop and vine batches. The distant bay uses simplified trays and crop silhouettes in the same palette.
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
- [x] **Review:** compare TH1, TH2, TH3, TH4 and TH8, with the return active for TH4. See the [finish review](#finish-review) for the comparisons, both visits, the Harvester fight, the routes and the [render budget](todo.md#performance).

#### Architecture and surfaces

The [quilted foil](../../reference-images/hydroponics/MT1.jpeg), [sage enamel](../../reference-images/hydroponics/MT2.jpeg), [ribbed diffuser](../../reference-images/hydroponics/MT3.jpeg) and [studded floor](../../reference-images/hydroponics/MT4.jpeg) each share one material across several production lots and wear patterns. The drum's foil is laid on one grid of welded hems, 36 cells round the curve and 16 up, so both ends and the top finish on a hem. Each cell is a raised silver face with small puckers at its hems. Every strap, belt and plate lands on a hem, and the foil stops wherever something has to pass through it (decision 168):

- **Steel plates** take over from the foil. The deck landing meets the drum on a kick band. The airlock and its service port sit in a collar. Each rib that comes down on the drum stands on a pilaster two cells wide.
- **The supply pipe** rides a strut on seam 12, held by three clevis clamps. At the top it bends back and enters the drum through a flanged sleeve on its own plate.

The hall's deck, vault, steelwork and haze use cool grays, with green concentrated in the crops and a pale jade tint in their fixtures. The airlock and its plumbing share a separate skin that paints the hatch, service port, pipe and gauge at their own sizes.

**The walls** (`tower-walls.ts`) carry the same working layers all the way round: a kick plinth, sage access panels, a band of feed, return and cable tray, a ledger, then frosted standing-seam cladding on girts up to the vault. Every vault rib comes down to the floor as a frame. At the panels are 21 stations (dosing, power, washdown, air return), and a stopped air handler sits high on each gable; these share one unique skin. The basin's north face, under the channel mouth, is panelled like its other sides.

**The floor** (`tower-floor-plan.ts`) is one material with six finishes, laid where the work calls for them:

- **Composite tile** (MT4) is the open deck, kept under 60% of it by a test.
- **Ribbed plank** runs along the cart aisles, round the basin and through the passage.
- **Trowelled epoxy** covers what got wet: the wall apron, the first rank of towers, the crate-wash bay by the east aisle, the channel and the basin.
- **Rubber** lies where people stood: at each station, and in the potting lanes by the entry.
- **Tread plate** edges every drop, stair landing and tower foot.
- **Slotted drain** takes the runoff along the walls, down the channel and round each tower.

Steel trim closes every joint between finishes. Wear follows the cart routes, and stencils name the towers, the deck and the keep-clear edge.

**The crops** stream in full detail within 7 m of the player ([how](../building-blocks.md#foliage)), from the bridge, the deck and the basin alike.

Both stairs arrive through plated landings that leave the flight open to the last tread, which keeps the upper landing clear on off-centre approaches. Each flight's rail stops at the lip and hands over to the deck's, so none stands in the walkway. A deck rail guards each opening where the flight has dropped half a metre below the deck. Every light in the hall is a recessed fixture: the lens and emitter sit behind the rim, and the lamp sits at the lens.

The architecture review covered the reveal (TH1), bridge (TH2), return channel (TH3), basin (TH8) and airlock (TH6). The hall framing follows the map dimensions. The airlock uses the east-side pipe position, and the basin view shows the channel ramp.

| High-quality replay | Peak draw calls | Headroom to 300 |
| --- | ---: | ---: |
| East return fight before batching | 297 | 3 |
| Same replay after culling the remote door trim and gate, before dressing | 266 | 34 |
| Finished first and return visit camera sweep, 1,402 frames | 260 | 40 |
| Finished east return fight with weapon fire | 287 | 13 |
| Finished east deck with Scatter-Blaster and stacked Cryo-Breaks | 287 | 13 |

The 1,531-frame encounter replay sweeps nine positions during Scatter-Blaster and Cryo-Break overlap. The entry, bridge and ice peaked at 198, 257 and 258 calls, respectively. The highest sampled triangle count was 1,137,627 against 1.5 million. All eighteen walk routes and the three iced ramps passed forward, backward, off-centre and strafing checks. The Harvester warned, dropped and lunged on entry. On the return it climbed nine grips from the ice to the rail, fell when frozen and scored a Cryo-Break. The shutter held through respawn and opened on clear.

Run the routes with `npm run playtest -- hydroponics walk` and the [encounter replay](../../scripts/playtests/tower-hall.js) with `npm run playtest -- hydroponics --run scripts/playtests/tower-hall.js`. The first visit plays through the nursery in the Hydroponics blockout. The return still uses `__cryo.emit('tower-hall-return')` from the deck. Audio, hands-on feel and live frame rate need a human pass.

#### Pilot tower

The 26 m tower west of the bridge stands at x 94, z −111 on the basin floor. Eleven socketed trays carry 165 upright crops and 51 hanging vines. The tower has an eight-post cage and collector foot, jade-lit diffusers, rose fixtures under the crown, and glazed runoff and icicles where the trays spill. The grip cleats stand clear of the canopy. The lowest vines clear both basin floor heights, and the Harvester has a mount at each waterline.

The [review poses](../../src/levels/hydroponics/playtest.json) are `grow-tower-bridge`, `grow-tower-floor` and `grow-tower-basin`. Review them against TH2 and TH5 before duplicating the tower.

| Playtest view | Draw calls | Triangles |
| --- | ---: | ---: |
| Pilot from the bridge | 229 | 246,435 |
| Pilot from the floor | 143 | 237,953 |
| Pilot from the basin | 197 | 247,349 |
| First view | 146 | 238,037 |
| East deck | 261 | 223,291 |
| East deck during the scripted last fight | 293 | 233,439 |

The repeatable east-deck run measured 250 calls on the blockout. The last-fight sample fell from 513 to 293 after the 220 reusable scorch marks became one instanced mesh. The Harvester took 19 grips from the ice to the upper course on the pilot tower. The 13 Hall routes and all three iced ramps passed both directions, off-centre and strafing.

**Budget for the twelve towers**

- **Merge the hardware by material and hall cell.** Share tray, diffuser, jade and rose emitter, and ice materials across all towers. Reuse the existing frame and fastener materials for the cage. Apply seeded geometry and colour variation within those batches. Budget 10 new static calls over the blockout for the five new materials in two cells. Count light shafts and transparent passes separately.
- **Instance the living shapes by hall sector.** The pilot uses three batches for 216 specimens: stems, base leaves and detail leaves. Use west, basin and east sectors so the bridge does not submit the entire hall's crops. Budget up to 12 foliage calls across the sectors, including detail during transitions. Keep the full silhouette at distance with coarser sleeves, rings and crop clusters, and reserve socket bevels, thicker vine geometry and longer ice clusters for the nearest towers.
- **Cap triangle submission.** A pilot view adds about 200,000 triangles over the blockout. Target 210,000 for a close tower, 62,000 for a distant one, and four close towers at once including fades. That gives 1.40M triangles with a 60,000-triangle room allowance. The distant bay stays on cheaper stand-ins and is counted with the room.
- **Make room for the fight.** The recorded blockout east-end view used 262 calls. The scripted return has seven calls of headroom with the pilot. Keep the finished tower layer's net increase over the pilot to 22 calls at most, and recover at least 24 from the return for a projected east-end peak of 291. Share the tower light shafts in a batch and profile the mist passes. Then capture from the east, entry, bridge and ice at peak overlap and bring any view above 300 down before adding more detail.

#### Twelve-tower rollout

The play space has three crop sectors. Two hardware cells share the tray, diffuser, jade and rose emitters, and ice materials. At most four towers submit socket bevels, fasteners, extra icicles and finer foliage at once. The two rows behind the partition use folded crop silhouettes and coarse trays and sleeves. The tower shafts share one instanced mesh, and the crown and basin mist use one batch each.

| Reference | Gap in the first capture | Tower revision |
| --- | --- | --- |
| TH1 | The reveal compressed the rows, and the green towers read as one repeating profile. | Moved the camera under the west deck, strengthened the cold haze at the crowns, and varied crop silhouettes and standby light across the main hall and the deep bay. |
| TH2 | The foreground cropped out most of the trays, with thin vine drops and dim tray edges. | Moved the pose back along the bridge, thickened the nearest vine curtains, and widened the pale tray shoulders and their jade light strips. |
| TH8 | The steep pose lost the tower feet, and near-camera glow competed with the repeating tiers. | Lowered the aim to frame the collector feet under the bridge and filled the low basin trays with upright crops above the ice. Longer frozen runoff follows the cage uprights. |

The finished reference views also depend on the deck grating and railings, the quilted drum and fitted airlock, and the vault and basin finishes listed above.

The high-quality playtest sweep covered 1,402 frames in both visits, including the entry, bridge, basin, floor, ramps and east deck. The sweep peaked at 271 draw calls and 853,201 triangles. The east deck reached 297 calls while firing through the return fight. With the Scatter-Blaster and stacked Cryo-Breaks, the east deck, entry, bridge and ice peaked at 295, 168, 170 and 181 calls respectively. The 16 walk routes and all three iced ramps passed all six directional and offset passes. The first Harvester swung, warned, dropped, and lunged. On the return a Harvester took nine grips from the ice back to the rail, then fell and shattered when frozen. The preview shutter stayed locked through respawn and reopened on clear.

#### Finish review

The [photo replay](../../scripts/playtests/tower-hall-photos.js) uses the fixed [photo spots](../../src/levels/hydroponics/playtest.json) in both visits. It captures TH4 during lockdown and adds views of the ice and live runoff from below the bridge. Run it with `npm run playtest -- hydroponics --run scripts/playtests/tower-hall-photos.js --size 960x540`.

| View | Gap in the first comparison | Result after two lighting revisions | Draw calls |
| --- | --- | --- | ---: |
| TH1 | The vault read as a dim backdrop, with weak separation between the rows. | High-bay shafts and bounced light reveal the ribs behind the shaded entry. The west stair occupies more foreground than in the reference. | 142 |
| TH2 | The grate was a dark strip, and the airlock light disappeared at bridge distance. | Rail markers wash across the grate and the hatch reads amber at the end of the bridge. The approved east-side pipe appears on the left when facing the hatch. | 131 |
| TH3 | One bright fixture dominated the grating, and the floor had little reflected light. | Softened the fixture, added drifting frost below the grates and tapered the wet reflections toward the ramp. The return replay shows the stronger moving film from the same pose. | 123 |
| TH4 | The iced return looked much like the first visit from the bridge, and a close attacker obscured the airlock in the first return capture. | The return has whitening trays, low fog and a fixed ice floor below the clear line to the door. The bridge frame has the active fight, and the basin frame shows the ice and attackers together. | 138 |
| TH8 | The roof and underside of the bridge disappeared above the tower bases, and pools read as flat patches. | Cool bounce separates the ribs, bridge and successive tray tiers. The ramps and the nearest towers occupy more of the frame than in the reference. | 148 |

The second visit's gauge and channel flow follow the encounter. The last kill empties the gauge, stops the runoff and releases all three exits, then the garden door opens. The ice keeps the same height throughout. The reveal uses a quiet score lead-in, positional ice ticks and the Harvester's grip sounds in the hall's long reverb. Its pass makes the tray-rail keeper oscillate and ring.

The final high-quality [encounter replay](../../scripts/playtests/tower-hall.js) sampled 3,475 frames, including Scatter-Blaster fire and stacked Cryo-Breaks in nine areas. Its peak is the east return fight:

| Replay of 2026-12-17 | Peak draw calls | Headroom to 300 | Peak triangles | Headroom to 1.5 M |
| --- | ---: | ---: | ---: | ---: |
| Before the walls, floor and hero crops | 237 | 63 | 1,114,467 | 385,533 |
| After them | **253** | **47** | **1,399,409** | **100,591** |

Triangles are now the tighter limit: the hero crops cost up to about 240,000. Their pool sizes in `foliage.ts` are the first thing to cut if the hall needs room. The remote lift car now follows the shaft's visibility zone, and the Harvesters each render in three material batches.

All 20 walk routes and the three ramps with the basin iced passed all six directional and offset checks. A flood probe from every floor, the deck, the channel and the iced basin finds no gap to fall through. The `fix-*` [photo spots](../../src/levels/hydroponics/playtest.json) frame each punch-list fix. The opening Harvester swung, warned, dropped and lunged before it went down to the Pulse Repeater. On the return a Harvester climbed nine grips from the ice and scored one landing Cryo-Break. The shutter held through respawn and reopened on clear. Typecheck, all 357 tests and the production build passed.

Reach the first visit through the nursery in `?level=hydroponics`, and the return by turning both valves. The [Unit 5 handoff](blockout.md#unit-5) has the fight as built and its dev shortcut. In-room audio, hands-on combat feel and live frame rate need a human pass.

## Header stair

A 5 m wide lull between the Tower Hall's deck and the Pump Hall, at +5. Ammo and a breath, and a hull monitor that shows what your last fight cost. Picture HS1.

**Built** (`header-stair.ts`): a white brine main at elbow height and a teal feed at your shin, both sides, on cast stands. Every third joint is a gate valve with its wheel at eye height; between them are risers, gauges and level glasses. Sage panels arch over behind the pipes. The mains' front face is the collision, so the whole 5 m is clear. The turn to the hall is the only amber light in it.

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
- **The ice** (`pump-ice.ts`): the section that gives way is paler, with white cracks along the slabs' own edges and the shelf's struts showing below.
- **The shelf** (`pump-shelf.ts`): a strut grid under the glowing ice. Raft shadows let a fifth of the green through.
- **Wet decks** mirror every lantern and strip (`reflectLamps`).

**Cost per view:** 0.39–0.62 M triangles and 100–200 draws. With the lake broken and six robots out: 0.77 M from the landing, and at most 256 draws from the east rim looking west (spot `pump-east-rim-west`).

**The fight (intensity 4)**
- Crawlers hold the rim when you arrive.
- Turning the valve is loud: Eels burst from three pipes, and a marked section of ice gives way onto the shelf below. Now there's a hole in the arena and a lower level to use. It is the level's one breakable ice section, with pooled debris.
- **Coming the other way,** from the gallery, you walk in below the ice and see the robots' shapes moving on top of it.
- **Why not fight from the door:** the valve is on the island in the middle, and turning it starts the main fight. Pump casings screen the high entrance.

**From the older design, not reviewed:** keep the first Eel outlet across the basin, clear of the entry lane and of the ice that falls. The ramp should be reachable from both the hole and the rim.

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
- **The brine joint** is the warmest thing in the bay: lantern, yellow coupling, hazard bands, hoar and icicles. It shudders every three seconds. Broken, it drops the curtain in 0.24 s, runs dry in about two, and leaves ice and frost in the trench (`gallery-brinefall.ts`).
- **The two screens** sit in instrument cases on a flat, cold wall with an empty bracket beside each. Frost has started in at the corners and stays off the figures. The pump end has a mug, frozen full.

**Cost per view:** 0.1–0.45 M triangles and 70–145 draws, neighbours and both sills included; the fight peaks at 140 draws and 0.37 M. In memory the gallery is about 790,000 triangles, near and far versions together.

## 07 Coil Vault

**Feel:** a tall, white, hushed shaft of old ice. Nearly all white and silver, the palest room in the level. Pictures CV1–CV3.

**The drain valve.** The garden's moisture is wrung out here, on coil racks hung with eleven years of ice.

**Space** (41 × 43 m, 24 m high, floors from −3 to +5)
- A walkway climbs 8 m round the walls.
- The valve is in plain sight on the middle landing, at +2. You can reach it from the top or the bottom.

**The fight (intensity 2):** a few crawlers clinging to the ice, up high, are in the way. Freeze the one over the pit and it drops.

**Built** (`coil-vault.ts` calls the `coil-*.ts` files)
- **The hero** is three hanging racks (`src/render/coil-ice.ts`): fat bars of frost with dark coil between, bare copper headers at the corners, icicles. Hard white projectors in the crown rake down them. Someone left a lead lamp inside the middle one, so its icicles glow amber.
- **Shell** (`coil-shell.ts`): pale wall in stages, sage only at the service level; a dome of quilted foil on pale ribs; two ducts bringing the garden's wet air, one taking it out dry.
- **Plant** (`coil-plant.ts`): ring main under the dome → racks → gutters → sump → irrigation main → drain, with the refrigerant skid at the north wall and brine and drain mains round the pit. Two bursts have frozen down the wall.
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
- **Drum and dome** (`heart-shell.ts`): twelve dark frames from wall to collar, regular ribs and ring joints, plain grey-brown padding between them, pipes in their colours, slow fans, banks of grow panels.
- **Ground** (`heart-ground.ts`): perforated decking along the whole walk, kerbs with low lamps, yellow rails you can shoot through and vault, yellow hoops along the wall beds (they draw the terraces' lines from across the pond), a pale coping round the pond. The dock and shore decking is dark and damp, with the lamps smeared over it. The store and its secret under the balcony are in `heart-undercroft.ts`. The dogleg, cold and plain on purpose, is `garden-airlock.ts`.
- **Light** (`heart.ts`, `heart-bounce.ts`): seven warm lamps under the panels, and a bounce volume that makes the wall, the terraces and the foot of the dome the bright ground everything stands against. The leaves take only a third of it, so warm highlights sit on dark green. `rich` puts back the colour the film curve takes. `heart-script.ts` lets all of it sink during the confession.
- **The pond** is near-black teal and mirrors the garden and its lamps.
- **The walk is always drawn.** `tests/heart.test.ts` samples both walks every 0.3 m, 2 m to each side, and wants an upward face within a few centimetres of the collider. The blockout failed it wherever a ramp was drawn from below.

**Plants** [x]
- About 9,900 plants of 36 kinds, cut from pictures LF2, LF5 and LF6: `garden.ts` plants them and `heart-layout.ts` places them.
- **Cost, one draw call:** at most 434,000 triangles in any view from the routes and the ladders, plus up to 292,000 for the frame in which a lamp over the garden redraws its shadows (about 9 draw calls). Past 15 m each plant is a baked card of two triangles. `scripts/playtests/garden.js` measures it.
- **The harvest shows from the door:** tomatoes in a trough at your left hand, trusses on the vines over the balcony, squash flowers and lavender in bands across the terraces, oranges over the dock. Ripe wheat fills six arcs of the wall beds (`WHEAT` in `garden.ts`). Vines also hang from rails either side of the main and from hoops under the dome and round its foot.
- The vines stay clear of the rungs, and of the line from the door to the main and the dock lamp.

**Cost of the room:** 470,000 triangles and 108 draws at GH1, 300,000 and 138 at GH2, plants included. In a frame that redraws the shadows, the dearest views reach 1.13 M and 173 draws (the way in) and 0.98 M and 228 (the west terrace). It stands at about 440,000 triangles besides the main and the plants, over the usual 300,000, and takes 1.2 s of the load. No textures of its own.

**From the blockout:** pursuit and robot fire end at the hatch, and nothing outside has a line to the garden. Measurements are in [the handoff](blockout.md#unit-6).

## 11 Riser

**Feel:** the garden's light falls away below and the Foundry's cold waits above. Inside the pipe: dark, wet and echoing. Pictures GH3, GH4, IP1.

**The longest climb in the level,** in two parts, with the water tank between them.
- **Out of the garden, in silence (0 to +26).** The first 17.6 m winds up the outside of the main (decision 171): three ladders a quarter turn apart, joined by curved decks, so the garden turns below you and shrinks as you go. The last deck looks down on SPARK's dock. A hatch beside it leads inside the drained main for 8.4 m more, through the garden's ceiling and into the tank.
- **The last climb (+32 to +44).** 12 m up the inside of the main, from the tank's top hatch to the Foundry's quench channel. A small light at the top. It waits for SPARK's last line. Then a fade and the report.
- SPARK lights the way.

**What was built** (`main-pipe.ts`, `riser-decks.ts`, `riser-bore.ts`)
- **Outside:** rolled teal plate with weld beads, five bolted joints, conduits, a sight glass, inspection marks, chips through to primer and cold sweat, drawn for a face 40 cm away. The decks are framed perforated plate, solid from below.
- **Inside:** the same pipe lined, with lime lines, rivulets, instrument lines and machined joint rings. Cold lamps on the first climb; small warm ones and the Foundry's glow at the top on the last.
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

**Then the plan.** Health and cells on the floor and the lower shelf draw you round and up while the two of them talk. Crank the top hatch by hand, with the same **E** hold as the two valves.

**Rules**
- A checkpoint on entering.
- No heat squads here, and none of HALCYON's lines.

**Prove in the blockout**
- [ ] Can an Eel corner you on a shelf or the gangway? The real Eel uses the crawlers' routes, which reach every shelf, the gangway and the landing, and it spits at anyone it can't climb to. Nobody has tried to hide from it there yet.
- [x] How long does a player who runs straight for the hatch have to wait? About 23 s, working the crank while the plan plays. See [the handoff](blockout.md#unit-7).

**What was built** (`tank-shell.ts`, `tank-core.ts`, `tank-ways.ts`)
- **The hero** is the filter column: eight bands of wedge-wire screen between steel hoops, lit from inside. The slots are a shader (`wedge-screen.ts`).
- **Around it:** lined plate with lime at four heights and tees every 15°, quilted foil lagging between ribs, bar-grating shelves, slosh baffles with real holes, a ribbed oxide-red shutter, and a dogged round hatch under the amber lamp.
- **The floor** carries long broken smears of every lamp, and threads of water running to the drain (`wet-streaks.ts`).
- **Cost, whole view:** 170 draws and 548,000 triangles standing at the door. The fight peaks at 202 draws and 616,000, with 619 draws and 1.85 M triangles of shadows on top.

Shortcuts and the fight's measurements are in [the handoff](blockout.md#unit-7).

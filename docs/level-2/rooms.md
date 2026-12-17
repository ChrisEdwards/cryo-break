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
- **It drains like ordinary plumbing** (decision 154). The supply wheel clanks shut; opening the drain, you hear water start to run out through the pipes.
- **With both done,** the water drains out through the Tower Hall's return channel and freezes as it goes. The fight drives it, not a clock: when the last robot falls, the main is empty.
- **SPARK opens the garden door when the fight is won,** and only once: it's warm inside, and the heat gets out.

### Pacing

The route, pumps first. Coils first runs 08, 07, 06, 05 and the header stair instead.

| Room | Type | Intensity | New | Size (m) | Floors |
|---|---|---|---|---|---|
| 01 Spire shaft | quiet | 1 | climbing, heat readout | built, 6 × 6 | −2.8 to +4.5 |
| 02 Quarantine | quiet | 1 | Scatter-Blaster, caged Eel | built, about 36 long | +4.5 to 0 |
| 03 Nursery | teaching arena | 2 | cold kills; one Pollinator clump | built, 19 × 14 | 0 |
| 04 Tower Hall | arena | 3 | the Harvester, the full main | 84 × 56, 22 high | −3, 0, +5 |
| Header stair | passage | 1 | nothing: a lull | 5 wide | +5 |
| 05 Pump Hall | arena | 4 | Eels, the ice floor breaks | 50 × 65, 18 high | −3, 0, +5 |
| 06 Brine Gallery | choke point, then quiet | 1 | frost curtain | 80 long, 7–18 wide, 4 high | −3 |
| 07 Coil Vault | climb | 2 | the drain valve, in plain sight on the landing | 41 × 43, 24 high | −3 to +5 |
| 08 Jacket Lane | quiet passage | 1 | way into the Seed Archive | 55 long, 6 wide | +5 |
| 10 Seed Archive | hidden area, optional | 0 | climb secret | 23 × 25, 7 high | +5 |
| 04 Tower Hall, again | stronghold | 5 | the same room icing over; all three lessons at once | as above | +5, 0 |
| 09 The Heart | quiet | 0 | warmth | 72 × 54, 24 high | +5 to 0 |
| 11 Riser | climb | 2 | the longest climb | 32 up | 0 to +32 |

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
- **Ice:** clear ice and white frost where water and cold air would really leave them. Breath fogs the visor (the zone's `cold` value).
- **Light:** mostly dark, from fixtures you can see. Frosted panels on low standby glow pale jade through the ice, with a few rose-pink grow strips and an occasional amber work lamp marking the way on.
- **Avoid** the usual dark corridor with blue-teal light.

**The Heart:**
- Warm golden light from grow panels with a faint rose tint, fading into soft green shade.
- Humid haze, wet surfaces, and lush yellow-green plants of many kinds.
- Still clearly inside a machine, not a jungle or a park.

**To do**
- [ ] **The shaft, quarantine and nursery were built before this look** and need a pass to match (pictures EL1 and NU1).

---

## 01 Spire shaft — built

The stranded lift car hangs below the sealed *DECK 3 · HYDROPONICS* landing (decision 140). Follow SPARK through the roof hatch, across the car roof and up the iced east-wall rungs past the sealed landing, its shutter iced shut. SPARK lights each stretch. The upper maintenance door leads onto the lobby's freight mezzanine.

- **No window:** the car has frost on its glass, no stars.
- **To do:** stage the elevator scene here ([script.md](script.md) §1). Until then the hatch opens on a timer.

## 02 Quarantine — built

The freight ramp brings you down to the lobby side of the sealed lift shutter, beside a live *DECK 3* HULL ΔT monitor. Follow the floor markers past the security rack (Scatter-Blaster and cells) to the staggered plant-transfer shutters.

- **The caged Eel:** an inspection Eel moves from behind frosted polycarbonate into the caged section of the pass-through, then retreats down a dry irrigation main. It's a safe first look at something you fight later. Its motion is described in [robots.md](robots.md).
- **The hand release:** hold **E** on the amber lever to swing the trolley gate. It's the one hand-worked bypass the route depends on, and the two water valves use the same interaction, so nothing new has to be taught. The way on is the nursery's isolation shutter.
- **To do:** SPARK's freight lift line, on the landing above the ramp.

## 03 Nursery — built

The isolation shutter cycles after the trolley release. A loading ramp drops to a drained deck with frozen germination trays, two coolant stands and two pre-placed maintenance crawlers. The raised freight lane ends at the Tower Hall shutter, which is where the preview ends.

- **The lesson:** shoot or wrench a canister near a crawler and shatter it, or fire the Scatter-Blaster and watch HULL ΔT climb.
- **It works with nothing:** the first canister can be reached and the frozen crawler shattered with zero cells. The second canister leaves another opportunity, and ordinary kills also clear the room.
- **Checkpoint:** the loading landing is the safe return. A restart keeps the readout, shutter, spent canisters and kills, and returns surviving crawlers to their berths.
- [ ] **One clump of Pollinators** (decision 150): once the crawlers are down, it lifts off a seed tray. Freeze it with the second canister, or shoot it. You learn the swarm while it's small. It waits for the Pollinator itself.
- [ ] **The heat meter's reveal** happens in the intake while the shutter cycles, so this lesson works ahead of the lift scene. Move it to the car when that scene is built.
- [ ] **Open question:** a mesh window on the way out, looking into the Tower Hall, where a Harvester swings past tending frozen plants and ignores you. Only the old map had it; Chris hasn't confirmed it. See the [README](README.md).

## 04 Tower Hall — next to build

**Feel:** awe, then exposure. A huge, silent crop hall where every plant stopped at once. Pale jade light through hundreds of frozen green leaves. Pictures TH1–TH7.

**The centrepiece arena, visited twice,** and the Harvester's home. It starts and finishes the ring.

**Space** (84 × 56 m, 22 m high)
- Rows of 12 m aeroponic grow towers around a central aisle, packed with crops frozen while still green, with icicles and grow-light rigs on standby. The map has twelve towers, 3.5 m thick.
- The drum's quilted silver wall curves into the south side, with the garden door, the supply pipe and the sight gauge.
- **Three levels:** the floor; the tending deck round the hall at +5; the return channel under it at −3, where you see robots' feet through the grating and mantle out onto a flank.
- **Two stairs** join the floor to the deck, one at each end of the hall.
- **The bridge is fixed** (Chris: for height and depth). It runs from the tending deck high over the centre aisle to the garden door. It's the only way there: no stairs to the door. It's also the best view in the hall.
- **A secret** on the east side, off the return channel.

**First visit (intensity 3)**
- One Harvester hunts you between the towers while crawlers work the floor.
- Both ways out are up on the tending deck, so you fight your way upward.
- When the hall is clear, the garden door talk plays.
- **Why not fight from the door:** you enter under the tending deck, which hides the upper level, and the towers block the far half.

**Second visit (intensity 5): the hardest fight**
- HALCYON now knows what you want. You come back on the deck. Frost has climbed the towers and fog covers the floor. The main is draining through the return channel, freezing as it goes.
- Two Harvesters and the Pollinator swarm come while the main empties.
- Fight from the bridge, or drop to the floor at any point and run back up the stairs, so it stays a loop.
- The garden door opens only when every robot is down.

**From the older design, not reviewed:** leave 4–5 m clear between towers for strafing, and check the Harvester's swing room above them.

**Prove in the blockout**
- [ ] Does 84 × 56 feel big or empty at 11 m/s? It is about a tenth larger than the Foundry's casting floor.
- [ ] Is the return fight good on and around the bridge, and can you always circle away from the garden door?
- [ ] Do the towers work for a swinging Harvester? (See the [README](README.md)'s open questions.)
- [ ] Draw calls from the bridge, against the 300 budget.

## Header stair

A 5 m wide lull between the Tower Hall's deck and the Pump Hall, at +5. Ammo and a breath, and a hull monitor that shows what your last fight cost.

## 05 Pump Hall

**Feel:** a frozen lake in a machine room. Wide open, with nowhere to hide. Deep bottle-green ice and massive pale pumps. Pictures PH1–PH5.

**The supply valve, and the Eels' home.**

**Space** (50 × 65 m, 18 m high, floors at −3, 0 and +5)
- A frozen basin of grow rafts fills the middle, with the valve on a pump island in the centre and a wide rim all the way round.
- Tall pumps line the east wall.
- A maintenance shelf runs under the ice, with a ramp back up.
- **A secret** near the north-west rim.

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

**From the older design, not reviewed:** leave a 3.5 m dry bypass in the bay, and keep pump handles out of the through-lane.

## 07 Coil Vault

**Feel:** a tall, white, hushed shaft of old ice. Nearly all white and silver, the palest room in the level. Pictures CV1–CV3.

**The drain valve.** The garden's moisture is wrung out here, on coil racks hung with eleven years of ice.

**Space** (41 × 43 m, 24 m high, floors from −3 to +5)
- A walkway climbs 8 m round the walls.
- The valve is in plain sight on the middle landing, at +2. You can reach it from the top or the bottom.

**The fight (intensity 2):** a few crawlers clinging to the ice, up high, are in the way. Freeze the one over the pit and it drops.

## 08 Jacket Lane

**Feel:** a breath between fights. Bare silver curves. Picture JL1.

The curved service lane between the garden's wall and the outer hull (about 55 m long, 6 m wide, at +5). No fight, no lines. It curves, so you never see the end. The drain line runs beside you: once both valves are done, you hear water running down it, which leads you back to the hall. The Seed Archive is off to one side.

## 10 Seed Archive — optional

**Feel:** a small treasure room. Rows of dark green drawers. Pictures SA1–SA2.

A cold, dry horseshoe vault off the Jacket Lane (23 × 25 m, 7 m high, at +5): thousands of gasketed drawers, all labelled, all kept.

- **A breather,** with ammo and lance charges, and a secret reached by climbing the racks.
- **A first hint that HALCYON is planning for a morning.** The same accession tags appear here and on one living tray at SPARK's dock.
- It can be skipped without losing any plot.

## 09 The Heart

**Feel:** relief. The only warm, living place on the station, hidden inside all that ice. Golden light and moving green. Pictures GH1–GH6.

**The welcome, then the confession.**

**Space** (72 × 54 m, 24 m high, terraces from +5 down to 0)
- The entry is a dogleg, then everything opens at once, seen from the upper terrace. It's the largest open view in the level, and the only warm one.
- Terraced beds wind down round a pond. In the middle, the main rises through the canopy like a trunk: your way up, visible from the first second.
- You spiral down past the WAKE + 0 beds to SPARK's dock on the far side, then cross to the main. The walk to the dock is about 107 m; dock to pipe is 46 m.
- **A secret** in the garden's north-east.

**Arriving** [ ]
- The visor fogs, then clears. The sound opens up: fans, water, leaves. Colour floods back.
- **HALCYON's robots don't follow you in.**

**What it shows, without text** [ ]
- seed stock in labelled drawers, matching the archive;
- a living crop cycle that SPARK tends at his dock (sowing, a seedling tray, a harvest bin);
- a planting plan for *WAKE + 0*.

**SPARK's dock** [ ]
- His charging cradle under a grow lamp, and his tool rack: pruning shears, a mister, a soil probe, a patched hose.
- A coffee mug that isn't his: Chief Briggs's, kept understated.
- Chief Briggs's expired badge on a lanyard. He tried it 31 times on the day he broke your pod (STORY.md Part 2, point 11).
- No line needed for either; these are for a replay (decision 150).

**From the older design, not reviewed:** end any pursuit and settle squads already sent on the cold side of the door. Clear projectiles before the garden checkpoint, and make sure stray fire can't reach the dock.

**Prove in the blockout:** draw calls from the upper terrace, against the 300 budget.

## 11 Riser

**Feel:** the garden's light falls away below and the Foundry's cold waits above. Then inside the pipe: dark, wet and echoing, with a small light at the top. Pictures GH3, GH4, IP1.

**The longest climb in the level: 32 m.** The plan finishes here.
- **The first 20 m** is up the outside of the main, on rungs and catch decks, through the leaves and then above them. The garden shrinks to a green circle below.
- **A hatch above the canopy** leads inside the drained main for the last 12 m, up to the Foundry's quench channel.
- SPARK lights the way. The hatch at the top waits for the last line. Then a fade and the report.

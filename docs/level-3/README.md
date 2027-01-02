# Level 3: Foundry

**Start here.** Designed with Chris on 2026-12-26. **Playable in the campaign** after Hydroponics and from level select. The id is `foundry-refit`. Saves and preview links using `foundry` still work.

**Get the amber card, beat the Titan, ride the lift.** If a detail doesn't serve that, cut it. Chris cut a missing counterweight, a crane ride, the Titan's wreck as the counterweight and dropping a ladle on it, all for being too complicated or forced. Climbing is fine. Only going back into the Spire Lift's shaft is out (decision 227).

Quench channel → control room → ingot gallery → Tool Crib → casting floor → repair line → the satellite → tunnel → casting floor again (the Titan) → freight lift.

| Your job | Read |
|---|---|
| **Build the blockout** | [blockout.md](blockout.md): decisions, units, handoffs. Then the room below, its lines and its shape on the map. Skill `room-blockout` |
| **The crane, its stairs and cab, the freight door** | [crane-walk.md](crane-walk.md): built and finished |
| **Finish a room** | Its pictures in `reference-images/foundry-refit/` and [their prompts](../prompts/foundry-images.md), [what is wrong in them](picture-faults.md), then [dressing.md](dressing.md). Skill `room-finish` |
| Lines, triggers, a story scene | [script.md](script.md) |
| Shapes and coordinates | [the published map](https://chrisedwards.github.io/cryo-break/level-3-map.html) (`public/level-3-map.html`), to scale, every room clickable. Once a room is built, its code wins |
| Archived layout | [the as-built map](as-built-map.html). Its code was deleted on 2026-12-30 (decision 292); read it with `git show dd61f74:src/levels/foundry/hall.ts` |
| Music | skill `music` |
| Method | skills `level-design`, `room-blockout`, `level-refit`, `new-enemy` |

Items marked **[proposal]** are Claude's and need Chris's word before they are built.

## Joins

| | In, from Level 2 | Out, to Level 4 |
|---|---|---|
| **Way through** | The drained water main, up through the QUENCH FEED grate behind the start: [the quench channel](#the-quench-channel) | The freight lift: a round deck, 5.6 m in radius, in a shaft 10 m in radius, with rails, the control stand at the back rail and one flat side with the gate. Level 4 starts on this same deck. The roof is 54 m up. [The dock landing](../level-4/README.md#the-ride-past-the-docks) and receiving are on the gate side. |
| **State** | Drained by you, freezing now | The Titan is dead. The camera rises past the descending counterweight and turns towards the lit DOCKS sign. With the current recordings the fade starts about 11.4 m up, still climbing at 2.14 m/s |
| **Senses** | Cold white, wet walls, ice at the old waterline | Dim, cold tile and work lamps; the music after the fight (`aftermath`) |
| **Said last** | SPARK: *"This was all underwater until you pulled the plug."* | HALCYON: *"There is only one thing up there warm enough to matter. I will not let you near it."* Level 4 opens with her acting on it: *"I have sealed Habitation, Engineer. You may go home. You may not go further."* |

Checked 2026-12-30 against Level 4's script in [STORY.md](../STORY.md): they agree. Level 4 isn't built, so play across the join when it is.

## The rooms

**No boxes, and no room on one flat floor.** Chris found the first plan "too square and blocky" and asked for "varying levels of floor so it feels immersive". This plan combines Claude's and Codex's (decisions 235–237). About 9,500 m² of floor (Level 2 has about 16,000, Level 1 about 4,400). For measured times on both routes, see the [full runs](blockout.md#unit-7).

Heights are metres above the casting floor; x east, z south.

| | Room | Type | Intensity | Shape and heights | What happens |
|---|---|---|---|---|---|
| 1 | **Quench channel** | passage fight | 2 | An S-bend, uphill all the way: in at −3, the frozen trench at −2, up to +2. *The quench channel*, below | Out of the riser. The first robots stand under a coolant pipe you can shoot. After them, crawlers' feet cross a surviving ice span overhead |
| 2 | **Control room** | quiet, overlook | 1 | +2, low ceiling (3.6 m), one long window following the hall's curve | The Titan walks past, chest at your eye level, then the lift's gate behind it |
| 3 | **Ingot gallery** | gallery fight | 3 | A wide fan. In at +2, then the trench at −3 or the rack aisle at +2; both reach the booth at +2 | The checker's booth is in plain sight from the door. You walk through it to leave |
| 4 | **Tool Crib** | quiet | 0 | A fan-shaped vault at +2, low, then a ramp down to the hall | The only way on. The quench gun fills the entrance |
| 5 | **Casting floor, first visit** | arena | 4 | An oval, 74 × 66 m, very high. *The casting floor*, below | The first big fight. The freight door to the repair line has a crushed button. The other one is in the crane cab: [the crane walk](crane-walk.md). A second threat and a refill on the east side draw you all the way round |
| 6 | **Repair line** | gauntlet | 4 | A 90 m curve that splits round a hung chassis. In at 0; low lane −3, high lane +3; they rejoin at −3 | The freight door jams shut behind you. Robots drop off the overhead hooks into the low lane. The high lane is the **pattern store**: giant wooden forms for the Titan's own grabs, supplies, no extra fight. A window across the bend shows the last bay's light |
| 7 | **The last bay** | quiet, story | 0 | Round, −3, flat, under an inspection hood | Behind the amber door. The satellite in the middle, half taken apart |
| | **Dispatch tunnel** | short ambush | 1 | −3 down to −6, a 17 × 15 m loading bay, then under the Titan's bay and up to 0 over the last 17 m | You step on the weighbridge: the plate drops, crates bang, and three robots come out of the cradles one after another. Then the Titan's footsteps overhead |
| 8 | **Casting floor, second visit** | boss | 5 | As room 5 | The Titan, between you and the gate |
| 9 | **Freight lift** | ride | 1 | A round shaft with a flat-faced cage | Amber card. Up past the counterweight, looking towards the docks |

**Allowances for the blockout** (Codex worked these out from the map, for 11 m/s and well under the 50° climb limit):
- **Quench:** 6 m of ramp up 1, 12 m up 4. **Gallery trench:** 15 m down, 12 flat, 15 up. **Crib:** 6 m down, level again before the gate. **Repair:** 9 m for each first 3 m of change, 18 m from the store down to −3. **Tunnel:** down 3, level under the bay, then up 6 around a bend over about 19 m. The mouth flares after the turn.
- **The two views must stay clear:** window to lift gate (gate lamp at +4 or higher, no walkway rail in the way), and control room door to the booth (first jamb splayed 2 m, booth lit above +4).
- **Overhead:** a ramp never rises under a ceiling that a jump would hit. Hooks stay above +0.55 over the low lane.

## The quench channel

**A drained tank, and you climb out of its lowest point.** Agreed with Chris on 2026-12-28 (decisions 271–276). The [room measurements](rooms.md#quench-channel) include the broken lid and the walkable grate.

- **What it was for:** red-hot steel castings were lowered into water to harden them. The baskets ride the overhead rail, and a chain hoist on each carrier let them down. The coolant pipe kept the water cold. People walked here only when it was drained.
- **Where the water went:** Level 2's main fed the tank from below. Draining the main emptied it back down the pipe, so the pipe's mouth is the lowest point.
- **Why it wasn't frozen solid:** it was frozen over, like a lake (276). The lid of ice kept the water under it liquid, and fell in when the water ran out. A broken shelf of it still grips the walls at the old waterline, and tilted slabs lie along the sides, clear of the lane.
- **Heights:** start −3, trench −2, door +2. The water stood at +1.5: 4.5 m deep at the start, 3.5 m in the trench, 0.5 m below the door. The roof over the start stays at +8.
- **The opening:** you fade in on the ladder inside the pipe and climb out facing the channel, about 3 s, automatic and skippable. SPARK drops the grate shut behind you, so nobody backs into a hole in a fight.
- **It emptied minutes ago and is freezing:** beads run down the dark tile into shallow pools. Frost thickens above the line. Ribs, chains and the fractured lid drip slowly. The tipped basket stays dry and frosted (262).
- **Where the pictures are wrong:** QC1 slopes down from the start, and none of the three shows the pipe's mouth.

## The casting floor

**A casting wheel in the middle:** a giant turntable of moulds, 18 m across, a real foundry machine. The ladle hangs over it, its pour frozen solid as it fell.

- **0, the main floor:** a level ring round the wheel, for the Titan to walk and charge in.
- **−3, the pouring trench:** an open cut along the wheel's south side, a 9 m ramp at each end. You run through while the Titan comes round. It is open to the sky so that the Titan can reach in: a pit *under* the wheel would have been a place to hide.
- **+2, two walks along the wall,** each with a ramp at both ends.
- **+6, three short decks,** each reached by a jump pad, each with a second way off. Not above a +2 walk, and nothing at +6 over the Titan's path: it is 8 m tall.
- **+16, the crane cab.** Follow the [crane walk](crane-walk.md) to the freight door switch.

**North wall, west to east:** the tunnel's mouth (x = −74), the Titan's bay (−57), the lift's gate (−36). You come out about 18 m from the bay and 38 m from the gate, which stays locked until the Titan falls.

### The jump pads

Chris: "There are some jump pads that go nowhere... maybe they can be incorporated." One to each +6 deck, and one from the north-west deck to the crane cab. All work from the start.

- **Why today's pad fails** (ridden in the game, 2026-12-26): it aims at the crane cab at +16.3, and your head hits the roof's low point (17.5 m) on the way up.
- **Clear height:** a launch peaks 2.5 m above its landing (`Player.launch`). Allow 10.3 m for a pad to +6 and 20.3 m for the cab.
- **The arrow** points from the centre of each pad to its landing.
- **[Landing test](../../tests/grav-lift.test.ts)** checks each pad within 1 m of its target and half a second later.

## The quench gun

The level's one new weapon (decision 100). Foundries really use liquid nitrogen, to shrink steel parts before fitting them.

- **Nobody can miss it** (Chris: "it can't be hidden off to the side"). The Crib is the only way from the gallery to the casting floor, and an issue arch just inside its entrance puts the loaded gun in your hands as you pass, even at a dash. Nothing locks. Check for it again at the exit and on a checkpoint restart.
- **You use it at once.** SPARK's line starts at the arch. One crawler unfolds slowly 6 m beyond the exit ramp; as the line ends, two more come round a mould. Show the weapon-switch control on the first freeze. A refill stands by the first jump pad.
- **One canister at a time** (decision 249). It loads itself in 1.5 s: the breech drops and vents, the empty jumps out and clatters away, the left hand shoves a fresh one in, a flick of the wrist shuts it. The moments are in `T.quench.reload`; [the reload script](../../scripts/playtests/quench-reload.js) films and checks it.
- **What it must do:** freeze robots at a distance, make no station heat, and need another weapon to shatter what it froze.
- **How it handles** (Chris: "lob something… and when it hits the ground it freezes an AOE. Walls included"): it lobs canisters, ten to a full tank. One bursts on the first thing it meets, or passing within 1 m of a robot, and chills everything within 3.5 m. Ice spreads over the floor and up the walls there for 6 s, and a robot that treads on it chills too. One hit freezes a robot, two the Titan. Slot 5; the Nova Mortar moves to 6.
- **The Nova Mortar leaves this level** (Chris). Where it goes is settled with Level 5.

## The Titan

- **A straight fight.** Nothing has to be dropped on it and it doesn't have to die anywhere in particular (Chris: "Just let the fight happen").
- **Its armour must change.** Today it holds at half health until the satellite strike tears the chest plate off (`titanArmour`, `Titan.expose()`). There is no strike here: at half health the plate breaks off from damage, and the core is open.
- **It walks round the wheel,** as its old arena had one furnace in the middle (`Titan.obstacles`), and round the trench. It steps up at most 0.65 m, so its ring stays level.
- **No height may be a safe spot.** Today it only sweeps within 6.7 m, its stomp misses anyone at +2 or higher, and its charge misses +6. It needs:
  - a high swing that reaches +2 and +6, and a low one that reaches into the trench;
  - to come within reach of someone up high, instead of circling;
  - an answer when both grabs are broken: it runs at the walk or deck you are on and rams it, and the crash shakes you off. In the trench, a stomp on the lip sends its ring along the bottom.
- **Only what you see touch you may hurt you** (Chris, 2026-12-26: "it never runs to me. I just get hit with it across the room"). A charge hurts by its body, or by crashing into what you stand on. It leads you as you run and commits 0.2 s before it launches, so a change of direction beats it; a miss ends in a crash and 2 s of open shots. From too far away it closes in first.
- **Freeze it to stay cold, and to stay alive.** Three canisters freeze it for 4.5 s and stop whatever it was doing. Break the ice with the lance or a charged wrench for another 4.5% damage, hull cooling and a health drop. It reels up to 9 m along clear floor in 0.6 s, then counters as soon as it has a shot. Every canister in range adds a third of a freeze, and so does a charged wrench (decision 261); once it is frozen a canister adds 2 s. The bar shows both frost and time left. Hot guns alone also win, with the heat meter full.
- **Nothing in the arena comes back** (Chris: refilling supplies are "not realistic"). Four cells, eight racks of ten canisters and two health, once each. Out of canisters, three charged wrench blows still freeze it.
- **You can run between its legs** (Chris). They move you aside and never trap you. Under it, expect a stomp. Its legs, arms and hull are hit separately, so a wrench meets the nearest leg.
- **It is seen before it is fought:** in room 2 it walks past the window, inside the east deck, and into its bay.
- **You can't run past it:** its bay is between you and the gate.

## The look

**A foundry that froze mid-shift, inside a real space station.** Agreed with Chris on 2026-12-26; decision 144's line for this level is *iron, soot and orange, heavy industry*. Reference pictures come first, when the refit starts.

**Why it looks drab today,** beside Levels 1 and 2 from the same kind of camera:
- **Nothing catches the light.** Their structure is pale or coloured. Here it is dark metal in dark fog, under one cone lamp repeated.
- **No room has a star,** the one thing you see from the door and remember.
- **It isn't a space station.** Brick and concrete, which Level 2 ruled out: nothing that couldn't be launched, cleaned or fixed.

**What it is made of:**
- **Burnt-orange machines,** big ones, in worn enamel. **Soot-black moulds.** **Bright cut steel** wherever a tool or a casting has been machined. Bolted hull frames and overhead rails give the scale.
- **Hard white work lights from the side,** so edges shine and shapes throw long shadows. No row of identical cones.
- **Colours mean things.** Amber *light* is the way on; the orange is paint and never glows. Cyan is coolant. The one keycard is amber.
- **Nothing is hot.** No glowing metal, no lit furnace: HALCYON keeps the station cold (decision 194). The heat is all in the shapes it left.
- **The robots need their own colours** (decision 144) that stand out against orange machines. **[open]**

**[proposal]** [Room-by-room dressing direction](dressing.md) carries the agreed frozen pour and the proposed landmarks, materials, light and protected views for the rest of the plant. Chris plays the blockout first.

## Original Foundry and redesign plan

| Part of the build | Plan |
|---|---|
| Hoist house (A), at +8 | Goes: it was the Spire Lift's landing. Its window idea moves to the control room |
| Ingot gallery (B) | Opened out into a fan on the same curve, with the trench and rack aisle |
| Casting floor (C) | Rebuilt as the oval hall. The two pits, the mould line and the perimeter catwalk go |
| Repair line (D) | Rebuilt as the curve, with ordinary factory trusses (Chris: a cathedral "sounds odd in a foundry"). Its conveyor and hanging robots stay. No door to the furnace hall |
| Test bay (Q) | Goes, and the Nova Mortar with it. The amber card is in the pattern loft, off the repair line's high lane |
| Tool Crib (E) | Moves between the gallery and the casting floor |
| Quench channel (H) | New, on the east side, ending at the control room |
| Freight lift (I) | Moves to the casting floor's north wall, in a round shaft, and goes **up**. Today it sinks, and its sign says LOWER DECKS. It gets a counterweight you can see |
| Furnace hall (G), furnace control (F), the strike | Leave for Level 5, without the Titan |
| HALCYON's glowing crucible, on the casting floor | Goes cold. It isn't in the story, and she keeps the station cold |

The [heat squads](rooms.md#heat-squads) enter through six extract grilles and a service gate.

## Build order

1. **Blockout,** in the units of [blockout.md](blockout.md): the shell, the Titan, the quench gun, the fights, the story, full runs. Chris plays the Titan as soon as it works.
2. **Heat squads,** and the balance of hot against cold.
3. **Refit every room** to the standard of Levels 1 and 2 (skill `level-refit`). See *The look*.
4. **Music** (`TODO.md`, Level 3).

Par is eight minutes. The high and low routes reached the report in 481 and 458 seconds. The crane cab is on the required route and its shield is in plain sight. No secret triggers award credit.

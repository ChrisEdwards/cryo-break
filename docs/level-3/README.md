# Level 3: Foundry

**Start here.** Designed with Chris on 2026-12-26. **Not built:** the game still has the old Foundry (*What exists today*, below).

**Get the amber card, beat the Titan, ride the lift.** If a detail doesn't serve that, cut it. Chris cut a missing counterweight, a crane ride, the Titan's wreck as the counterweight, dropping a ladle on it, and a climb after arriving, all for being too complicated or forced.

Quench channel → control room → ingot gallery → casting floor (Tool Crib) → repair line → the satellite → casting floor again (the Titan) → freight lift.

| Your job | Read |
|---|---|
| Lines, triggers, a story scene | [script.md](script.md) |
| Shapes and coordinates | [map.html](map.html), to scale. Once a room is built, its code wins |
| What the game has now | [the as-built map](../../public/level-3-map.html), `src/levels/foundry/` |
| Method | skills `level-design`, `room-blockout`, `level-refit`, `new-enemy` |

Items marked **[proposal]** are Claude's and need Chris's word before they are built.

## The rooms

Everything is on one level, apart from pits, catwalks and the lift. Metres; x east, z south, the casting floor at 0.

| | Room | Type | Intensity | What happens | New |
|---|---|---|---|---|---|
| 1 | **Quench channel** | passage fight | 2 | Out of the riser. A long tunnel beside a frozen trench. First robots, under a coolant pipe you can shoot | coolant pipes |
| 2 | **Control room** | quiet, overlook | 1 | The window onto the casting floor: the lift's gate, then the Titan at ground level | the goal, the threat |
| 3 | **Ingot gallery** | gallery fight | 3 | The curved stock hall as built. The blue card is in the crane booth at its far end, lit from the start | |
| 4 | **Tool Crib** | quiet | 0 | The first door off the casting floor. The quench gun in the cradle | cold weapon |
| 5 | **Casting floor, first visit** | arena | 4 | The big fight, on the floor, the catwalks and the pads. The blue door stays locked until the room is clear, so nobody can slip past from the Crib. The lift's gate is across the hall and wants amber | jump pads |
| 6 | **Repair line** | gauntlet | 4 | Blue card. 88 m of assembly hall, robots dropping off the overhead hooks. One lit bay at the far end, seen from the door | |
| 7 | **The last bay** | quiet, story | 0 | The satellite. The amber card is in the side room, and a passage leads straight back | the reveal |
| 8 | **Casting floor, second visit** | boss | 5 | You come back in at the west end of the north wall. The Titan's bay is next, the lift beyond it. The gate stays locked until the Titan falls | the Titan |
| 9 | **Freight lift** | ride | 1 | Amber card. Up | |

## The jump pads

Chris: "There are some jump pads that go nowhere... maybe they can be incorporated." They are how you use the casting floor's height in both fights, and how you get clear of the Titan. All work from the start.

- **Why today's pad fails** (ridden in the game, 2026-12-26): the pad on the west catwalk aims at the crane cab at +16.3. Your head hits the roof's low point at z = −26 (17.5 m) on the way up, and you land on the floor.
- **The crane parks over the open pit,** 17 m north of today's place, because the frozen pour hangs from it (*The look*). Its cab and that pad move with it.
- **The fix is the roof.** A launch peaks 2.5 m above its landing (`Player.launch`), so the arc needs about 21 m clear. Raise the roof, which the hall wants anyway.
- **The arrow** that shows where a pad throws you is never on the pad: in `LevelBuilder.gravLift` a comment swallows the code that puts it there.
- **A test for every level:** each pad must land you within 1 m of where it points.
- **Pads [proposal]:** floor to north catwalk, floor to east catwalk, pit floor to west catwalk, and west catwalk to the crane cab, which holds the secret as today. On the [map](map.html).

## The quench gun

The cold weapon in the cradle (decision 100). Foundries really use liquid nitrogen, to shrink steel parts before fitting them.

- **What it must do:** freeze robots at a distance, make no station heat, and need another weapon to shatter what it froze.
- **How it handles** (Chris agreed): a short continuous spray, about 9 m, that fills the frost gauge. It refills from coolant canisters. On the Titan it slows a limb.
- **The Nova Mortar leaves this level** (Chris). Where it goes is settled with Level 5.

## The Titan

- **A straight fight.** Nothing has to be dropped on it and it doesn't have to die anywhere in particular (Chris: "Just let the fight happen").
- **Its armour must change.** Today it holds at half health until the satellite strike tears the chest plate off (`titanArmour`, `Titan.expose()`). There is no strike here: at half health the plate breaks off from damage, and the core is open.
- **It walks round the pits.** Its old arena had one furnace in the middle (`Titan.obstacles`); this one has two pits 14 m across. The east pit is plated over, to give it room to charge (Chris agreed).
- **It is seen before it is fought:** in room 2 it walks into its bay, and that is where it comes from.
- **You can't run past it** (Codex found this in the first plan, where the passage opened 17 m from the lift). Along the north wall, west to east: the passage at x = −71, the Titan's bay at −58, the lift's gate at −40. You come out 13 m from the bay and 31 m from the gate.
- **It needs an 8 m high lane** from the window to its bay. The mould line (x = −26) stands across that lane and across the view to the gate, so it moves. The north catwalk, at +6, ends west of the bay.

## The look

**A foundry that froze mid-shift, inside a real space station.** Agreed with Chris on 2026-12-26; decision 144's line for this level is *iron, soot and orange, heavy industry*. Reference pictures come first, when the refit starts.

**Why it looks drab today,** beside Levels 1 and 2 from the same kind of camera:
- **Nothing catches the light.** Their structure is pale or coloured. Here it is dark metal in dark fog, under one cone lamp repeated.
- **No room has a star,** the one thing you see from the door and remember.
- **It isn't a space station.** Brick and concrete, which Level 2 ruled out: nothing that couldn't be launched, cleaned or fixed.

**What it is made of:**
- **Burnt-orange machines,** big ones, in worn enamel. **Soot-black moulds.** **Bright cut steel** wherever a tool or a casting has been machined. Bolted hull frames and overhead rails give the scale.
- **Hard white work lights from the side,** so edges shine and shapes throw long shadows. No row of identical cones.
- **Colours mean things.** Amber *light* is the way on; the orange is paint and never glows. Cyan is coolant. Blue is the repair line's card.
- **Nothing is hot.** No glowing metal, no lit furnace: HALCYON keeps the station cold (decision 194). The heat is all in the shapes it left.
- **The robots need their own colours** (decision 144) that stand out against orange machines. **[open]**

**One thing to remember in each room.** Chris agreed the casting floor's; the rest are **[proposal]**.

| Room | Star |
|---|---|
| 1 Quench channel | A splash of coolant frozen in the air over the trench, under a tipped quench basket |
| 2 Control room | The window: the Titan passes and blots out the lit gate |
| 3 Ingot gallery | Racks fanned round the bend, hundreds of bright sawn ingot ends |
| 4 Tool Crib | One frosted gun in the last full slot of a fitted tool wall |
| 5 Casting floor | **A ladle stopped mid-pour, the metal frozen solid as it fell.** It hangs over the open west pit, out of the Titan's way |
| 6 Repair line | Rows of hanging robot feet, running away to one bright workbench |
| 7 The last bay | A black glass eye with a ring of inspection lamps reflected in it, following you |
| 8 The Titan | Its long shadow reaches you before it does |
| 9 Freight lift | A wall of scarred counterweight slabs falling past the cage |

## What exists today, and what happens to it

| Part of the build | Plan |
|---|---|
| Hoist house (A), at +8 | Goes: it was the Spire Lift's landing. Its window onto the casting floor moves down into the control room, on the same footprint |
| Ingot gallery (B) | Stays. The stair down from the hoist house becomes a level door |
| Casting floor (C) | Stays, with a higher roof, more pads, a shorter north catwalk, a new bay for the Titan (the old one at x = −30 is walled up), the lift's gate in the north wall and the Titan's arena |
| Repair line (D) | Stays. Ordinary factory trusses replace the pointed roof (Chris: a cathedral "sounds odd in a foundry"). The satellite goes in the last bay. Its north door, to the furnace hall, is walled up |
| Test bay (Q) | The Nova Mortar leaves. It holds the amber card and the passage back |
| Tool Crib (E) | Stays. The cradle gets its gun |
| Quench channel (H) | Moves to the east side, ending at the control room |
| Freight lift (I) | Moves to the casting floor's north wall, and goes **up**. Today it sinks, and its sign says LOWER DECKS. It gets a counterweight you can see |
| Furnace hall (G), furnace control (F), the strike | Leave for Level 5, without the Titan |
| HALCYON's glowing crucible, on the casting floor | Goes cold. It isn't in the story, and she keeps the station cold |

None of our levels has heat squads configured, so the *Whenever you run hot* lines need `b.reinforce()` here.

## Build order

1. **Blockout of the whole route:** the moved channel, control room, gate, lift and passage. Walk it.
2. **The Titan on the casting floor,** in blockout, because it decides that room's size, roof, pits and pads. Chris plays it.
3. **The story:** the window moment, the satellite, the lift. Lines recorded.
4. **The quench gun,** then heat squads and the balance of hot against cold.
5. **Refit every room** to the standard of Levels 1 and 2 (skill `level-refit`). See *The look*.
6. **Music** (`TODO.md`, Level 3).

Until this is built, Hydroponics leads into the old Foundry, arriving on its lift.

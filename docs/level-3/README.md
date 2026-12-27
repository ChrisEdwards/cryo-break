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
| 3 | **Ingot gallery** | gallery fight | 3 | The curved stock hall as built. The blue card is in the crane booth at its far end | |
| 4 | **Tool Crib** | quiet | 0 | The first door off the casting floor. The quench gun in the cradle | cold weapon |
| 5 | **Casting floor, first visit** | arena | 4 | The big fight, on the floor, the catwalks and the pads. You pass the lift's gate and can't open it | jump pads |
| 6 | **Repair line** | gauntlet | 4 | Blue card. 88 m of assembly hall, robots dropping off the overhead hooks. One lit bay at the far end, seen from the door | |
| 7 | **The last bay** | quiet, story | 0 | The satellite. The amber card is in the side room, and a passage leads straight back | the reveal |
| 8 | **Casting floor, second visit** | boss | 5 | The Titan, between you and the lift | the Titan |
| 9 | **Freight lift** | ride | 1 | Amber card. Up | |

## The jump pads

Chris: "There are some jump pads that go nowhere... maybe they can be incorporated." They are how you use the casting floor's height in both fights, and how you get clear of the Titan. All work from the start.

- **Why today's pad fails** (ridden in the game, 2026-12-26): the pad on the west catwalk aims at the crane cab at +16.3. Your head hits the roof's low point at z = −26 (17.5 m) on the way up, and you land on the floor.
- **The fix is the roof.** A launch peaks 2.5 m above its landing (`Player.launch`), so the arc needs about 21 m clear. Raise the roof, which the hall wants anyway.
- **The arrow** that shows where a pad throws you is never on the pad: in `LevelBuilder.gravLift` a comment swallows the code that puts it there.
- **A test for every level:** each pad must land you within 1 m of where it points.
- **Pads [proposal]:** floor to north catwalk, floor to east catwalk, pit floor to west catwalk, and west catwalk to the crane cab, which holds the secret as today. On the [map](map.html).

## The quench gun

The cold weapon in the cradle (decision 100). Foundries really use liquid nitrogen, to shrink steel parts before fitting them.

- **What it must do:** freeze robots at a distance, make no station heat, and need another weapon to shatter what it froze.
- **How it handles [proposal]:** a short continuous spray, about 9 m, that fills the frost gauge. It refills from coolant canisters. On the Titan it slows a limb.
- **The Nova Mortar leaves this level** (Chris). Where it goes is settled with Level 5.

## The Titan

- **A straight fight.** Nothing has to be dropped on it and it doesn't have to die anywhere in particular (Chris: "Just let the fight happen").
- **Its armour must change.** Today it holds at half health until the satellite strike tears the chest plate off (`titanArmour`, `Titan.expose()`). There is no strike here: at half health the plate breaks off from damage, and the core is open.
- **It walks round the pits.** Its old arena had one furnace in the middle (`Titan.obstacles`); this one has two pits 14 m across. **[proposal]** Plate over the east pit, to give it room to charge.
- **It is seen before it is fought:** in room 2 it walks into the bay beside the lift, and that is where it comes from.
- **It needs an 8 m high lane** from the window to its bay, clear of the mould line. The north catwalk, at +6, crosses its bay today, so it ends short of the lift's gate and the east catwalk ends short of the bay.

## What exists today, and what happens to it

| Part of the build | Plan |
|---|---|
| Hoist house (A), at +8 | Goes: it was the Spire Lift's landing. Its window onto the casting floor moves down into the control room, on the same footprint |
| Ingot gallery (B) | Stays. The stair down from the hoist house becomes a level door |
| Casting floor (C) | Stays, with a higher roof, more pads, a break in the north catwalk, the lift's gate in the north wall and the Titan's arena |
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
5. **Refit every room** to the standard of Levels 1 and 2 (skill `level-refit`). The rooms predate it and look flat and dark beside them. Its own palette (decision 144).
6. **Music** (`TODO.md`, Level 3).

Until this is built, Hydroponics leads into the old Foundry, arriving on its lift.

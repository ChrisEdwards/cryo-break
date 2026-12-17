# Level 2: Hydroponics

**Start here.** Updated 2026-12-16.

**Turn two valves, win the fight, climb the pipe.** If a detail doesn't serve that, cut it. Chris cut a lock that opens when frozen, a water-weight bridge, a falling ice sheet, garden glimpses and a timed drain, all for being too complicated.

Shaft → quarantine → nursery → Tower Hall → the ring, either way (Pump Hall, Brine Gallery, Coil Vault, Jacket Lane; optional Seed Archive) → Tower Hall again → the garden → the climb to the Foundry.

## What to read

Read this page, then only what your job needs.

| Your job | Read |
|---|---|
| Build or change a room | [rooms.md](rooms.md): *The deck*, *The look* and that room. Then its lines in [script.md](script.md), its shape on [the map](../../public/level-2-redesign.html), and the `level-design` skill |
| Dialogue, triggers or a story scene | [script.md](script.md), and [STORY.md](../STORY.md) Parts 4–6 for how the characters speak |
| A new robot | [robots.md](robots.md) |
| Ladders, plants, water, the heat meter or squads | [building-blocks.md](../building-blocks.md), that section only |
| Campaign wiring, sound, balance, performance, final checks | [todo.md](todo.md) |
| Propose a change to the design | [DECISIONS.md](../DECISIONS.md), so a rejected idea doesn't come back |
| Make reference pictures | [image prompts](../prompts/hydroponics-images.md). Chris generates them into `reference-images/hydroponics/`. Use them when dressing a room; a blockout doesn't need them |

## Where it stands

- **The design and dialogue review is finished:** every room and every line has been through Chris.
- **Playable:** `?level=hydroponics`, outside the campaign save. The stranded car and roof escape, quarantine, and the nursery, ending at the shutter to the Tower Hall.
- **Temporary:** the car's hatch opens on a timer, and the meter appears at the nursery entrance with an old line. Both go when the elevator scene is built.
- **Not built:** the elevator scene, the freight lift line on the landing, and everything after the nursery. None of the three new robots exists as an enemy. Hydroponics has no heat squads configured.
- **Not in the campaign yet:** Wake Cycle still continues into the old Foundry, which the code numbers Level 2.

**Next: the Tower Hall blockout.**

## Open questions for Chris

Raised 2026-12-16. None is decided.

1. **What goes in the first Tower Hall blockout?** The handoff said the hall is next; the build order says to prove each robot before fixing room sizes. Recommended: a plain hall with a rough Harvester that really swings.
2. **How does the Harvester cross the hall?** The map has twelve towers with gaps of roughly 7–12 m, too far for hand-over-hand swinging. Recommended: overhead harvest rails between them.
3. **Do you meet the Harvester safely first?** The old map had a mesh window in the nursery where one swings past and ignores you; no other document did. Recommended: keep it.
4. **Can you leave during the last fight?** If so, backing into the Jacket Lane may be the best tactic. Recommended: HALCYON shuts the deck doors behind you.
5. **What becomes of the return channel in that fight?** Water pours through it and freezes. Recommended: it becomes a raised ice floor.
6. **Which pipe is the way out?** SPARK points at a 1.5 m pipe outside the garden, but you climb a 4 m one inside. Recommended: show them joining above the door.
7. **Is every heat squad Eels,** or can other robots use the pipes too?
8. **Is there any concrete?** The to-do's material list asks for wet concrete, but the newer look has none. Recommended: drop it.
9. **How do we shorten the stop at SPARK's dock?** The confession and the first part of the plan hold you there for about 67 s, and Chris finds that too long. Recommended: keep only the confession at the dock, and move the plan to one new room, an empty water tank partway up the pipe, after a short Eel fight. This would replace decision 149.

## Scope and handoffs

- **Arriving:** HALCYON stops the Spire Lift car short of *DECK 3 · HYDROPONICS* (decision 140). The level starts cold: station heat at its baseline.
- **Leaving:** built as if the Foundry were already refit, so it ends climbing toward the Foundry's quench channel. Until then its report continues into the Foundry as it stands, arriving on its lift: temporary, and accepted. No throwaway bridge.
- **No other new weapon** besides the Scatter-Blaster, which moved here from Level 1. The cold weapon is the Foundry's.
- **Out of scope:** the Foundry's refit as Level 3, including its arrival out of the riser; pulling the furnace hall out of the Foundry into the Reactor level (Level 5); the station's exterior reference model (`TODO.md`).

## Keeping these files useful

- **Each fact has one home.** Change it there, and link to it from anywhere else.
- **When a decision changes,** rewrite the text in place and add one line to [DECISIONS.md](../DECISIONS.md) saying why.
- **When something is built,** update *Where it stands* and delete the finished to-do.

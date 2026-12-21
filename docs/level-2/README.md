# Level 2: Hydroponics

**Start here.** Updated 2026-12-21.

**Turn two valves, win the fight, climb the pipe.** If a detail doesn't serve that, cut it. Chris cut a lock that opens when frozen, a water-weight bridge, a falling ice sheet, garden glimpses and a timed drain, all for being too complicated.

Shaft → quarantine → nursery → Tower Hall → the ring, either way (Pump Hall, Brine Gallery, Coil Vault, Jacket Lane; optional Seed Archive) → Tower Hall again → the garden → up the pipe, through the water tank, to the Foundry.

## What to read

Read this page, then only what your job needs.

| Your job | Read |
|---|---|
| **Build the blockout** | Read [blockout.md](blockout.md) for the decisions, units, and handoffs. Then read that room in [rooms.md](rooms.md), its lines in [script.md](script.md), and its shape on [the map](../../public/level-2-redesign.html). Follow the [room-blockout skill](../../.claude/skills/room-blockout/SKILL.md). |
| Build or change a room | [rooms.md](rooms.md): *The deck*, *The look* and that room. Then its lines in [script.md](script.md), its shape on [the map](../../public/level-2-redesign.html), and the `level-design` skill |
| Dialogue, triggers or a story scene | [script.md](script.md), and [STORY.md](../STORY.md) Parts 4–6 for how the characters speak |
| A new robot | [robots.md](robots.md) |
| Ladders, plants, water, the heat meter or squads | [building-blocks.md](../building-blocks.md), that section only |
| Campaign wiring, sound, balance, performance, final checks | [todo.md](todo.md) |
| Propose a change to the design | [DECISIONS.md](../DECISIONS.md), so a rejected idea doesn't come back |
| Make reference pictures | [image prompts](../prompts/hydroponics-images.md). Chris generates them into `reference-images/hydroponics/`. Use them when dressing a room; a blockout doesn't need them |

## Where it stands

- **The design and dialogue review is finished:** every room and every line has been through Chris.
- **Playable in the campaign:** Wake Cycle → Hydroponics → Foundry, marked as a blockout in the menus (`rough` in `src/levels/hydroponics/index.ts`). `?level=hydroponics` still starts there without touching the campaign save. The stranded car and roof escape, quarantine, the nursery, the finished [Tower Hall](rooms.md#04-tower-hall), and the [checkerboard ring](blockout.md) all the way round, in either direction: Pump Hall, Brine Gallery, Coil Vault, Jacket Lane and the optional Seed Archive. The Tower Hall's first visit ends with the pipe scene, the keycard in the pit and its ambush, which unlock both doors to the ring. Turning both valves starts the return fight in the Tower Hall, and winning it opens the garden door. Behind it is [the Heart](blockout.md#unit-6) in blockout: the terraces and the confession at SPARK's dock. [The climb, the water tank and the plan](blockout.md#unit-7) follow, also in blockout, then the level report and the Foundry.
- **The [checkerboard blockout](blockout.md) is finished** and waiting for Chris to play it. A scripted player gets from the lift to the report both ways round, and through a death and a restart at every stage ([measurements](blockout.md#unit-8)).
- **The elevator scene is built and recorded** ([script.md](script.md) §1). It opens the level in a normal game.
- **The Eel and the Pollinators are prototyped** and fight in every room meant for them ([robots.md](robots.md)). They need Chris's hands and ears.
- **Not built:** heat squads. Hydroponics has none configured, so no Eel comes from the heat Director yet.

**Tower Hall:** the [finish review](rooms.md#finish-review) records the lighting and atmosphere, the frozen return encounter, the reference comparisons and the replay results.

## Open questions for Chris

Raised 2026-12-16. Not decided.

1. **Is every heat squad Eels,** or can other robots use the pipes too?

## Scope and handoffs

- **Arriving:** HALCYON stops the Spire Lift car short of *DECK 3 · HYDROPONICS* (decision 140). The level starts cold: station heat at its baseline.
- **Leaving:** built as if the Foundry were already refit, so it ends climbing toward the Foundry's quench channel. Until then its report continues into the Foundry as it stands, arriving on its lift: temporary, and accepted. No throwaway bridge.
- **No other new weapon** besides the Scatter-Blaster, which moved here from Level 1. The cold weapon is the Foundry's.
- **Out of scope:** the Foundry's refit as Level 3, including its arrival out of the riser; pulling the furnace hall out of the Foundry into the Reactor level (Level 5); the station's exterior reference model (`TODO.md`).

## Keeping these files useful

- **Each fact has one home.** Change it there, and link to it from anywhere else.
- **When a decision changes,** rewrite the text in place and add one line to [DECISIONS.md](../DECISIONS.md) saying why.
- **When something is built,** update *Where it stands* and delete the finished to-do.

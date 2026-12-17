# Hydroponics handoff

**Updated 2026-12-15.** The design and dialogue review is finished: every room and every line has been through Chris. **Next: the Tower Hall blockout.**

## Read first

1. **The script and decisions:** [STORY.md](STORY.md), *Level 2 script* (beats 1–5) and decisions 145–151. It is the source of truth.
2. **The build plan:** [level-2-todo.md](level-2-todo.md). §2R has the mission, sizes, heights and what to prove in the blockout.
3. **The map:** [level-2-redesign.html](../public/level-2-redesign.html), to scale, in the game's coordinates. The older `level-2-design.html` is out of date.
4. **The look:** [image prompts](prompts/hydroponics-images.md). Chris is generating the pictures into `reference-images/hydroponics/`. Use them when dressing a room; the blockout doesn't need them.
5. **Method:** [level design skill](../.claude/skills/level-design/SKILL.md) and [project guidance](../AGENTS.md).

## The level in one line

**Turn two valves, win the fight, climb the pipe.** If a detail doesn't serve that, cut it. Chris cut a lock that opens when frozen, a water-weight bridge, a falling ice sheet, garden glimpses and a timed drain, all for being too complicated.

Shaft → quarantine → nursery → Tower Hall → the ring, either way (Pump Hall, Brine Gallery, Coil Vault, Jacket Lane; optional Seed Archive) → Tower Hall again → the garden → the climb to the Foundry.

## What Chris settled

- **The HUD shows heat only,** at every point. No HALCYON mark, label or squad countdown. Squads come once it reads HIGH, announced by her voice and their doors.
- **The Engineer works out that something is watching for heat,** in the elevator, before the meter appears. What it is stays a secret until Level 3's repair line.
- **The player and SPARK must never look careless about the sleepers.** A HALCYON line about people needing the water was cut for this.
- **The bridge to the garden door is fixed** and is the only way there.
- **No extra room between the confession and the climb, for now.** That leaves about 93 s of talk at the end. Judge it in the first playthrough; the fallback is in decision 149.

## What is built

- **Playable:** `?level=hydroponics`, outside the campaign save. The stranded car and roof escape, quarantine, and the nursery, ending at the shutter to the Tower Hall.
- **Temporary:** the car's hatch opens on a timer, and the meter appears at the nursery entrance with an old line (*"I just put a readout on your HUD. See it?"*). Both go when the elevator scene is built. [Nursery script](../src/levels/hydroponics/nursery-script.ts) · [reveal helper](../src/levels/hydroponics/heat-readout.ts)
- **Not built:** the elevator scene, the freight lift line on the landing, and everything after the nursery. Their lines are not recorded. Hydroponics has no heat squads configured yet.
- **Campaign order:** Wake Cycle still continues into the old Foundry, which the code numbers Level 2. See level-2-todo.md §10.
- **To try the heat system:** `?level=heat-range`. For the meter's reveal alone: `?level=climb-course&heat-readout`.

## Timings to watch

At normal subtitle pace, before authored pauses: elevator about 45 s, confession about 59 s, plan about 34 s. The walk from the garden door to the dock is about 107 m (10 s at a full run); dock to the pipe is 46 m, then a 32 m climb. The elevator and confession both need their own `maxHold` (the default is 45 s). Voiced timing is unmeasured.

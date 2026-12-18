# Level 2 blockout

**The plan for building the rest of Hydroponics as a playable checkerboard blockout** (decision 170). It is built one unit at a time, each from a cleared context, so anything the next unit needs goes in *Handoff* below.

**What Chris will judge by playing it:** whether the route flows, the rooms are the right size, the pacing works, and the dialogue is fun or distracting.

## Decided

- **Scope:** header stair, Pump Hall, Brine Gallery, Coil Vault, Jacket Lane, Seed Archive, the Heart, the riser and the water tank. The elevator scene waits.
- **Built rooms keep their finished look.** In the Tower Hall, only open the three sealed doors and wire the return fight to the valves.
- **No dressing.** Build the real outlines, floor heights, ceilings, ramps, large cover and landmarks, with simple readable lighting. No props, plants, finished materials, new music or new sound effects. This overrides the AAA art standard in `AGENTS.md` for these rooms only. Put the ambition into flow, shape, sightlines, fights, staging and timing.
- **Checkerboard:** 1 m squares in world scale, on every blockout surface, with a separate colour for floors, walls, ceilings, ramps and stairs, and cover. Orange marks anything you interact with. Ice, water, the drum and the main each read as themselves in a flat tint. One shared kit, used by every room.
- **Stand-ins:** crawlers come out of marked pipe mouths for Eels, and wasps stand in for Pollinators. The Pump Hall and water tank sizes stay provisional until a real Eel has fought in them.
- **Progression is real:** two hand valves in either order, then the return fight, then the garden door, the confession, the climb, the tank fight, the plan and the last climb. The ring works in both directions. Checkpoints and restarts work throughout.
- **Dialogue is recorded,** with the `voice-dialogue` skill, word for word from [script.md](script.md), with its triggers and silences. Each unit records the lines for its own room.
- **The way out:** the supply pipe already enters the drum's wall beside the garden door. Inside, it runs on to join the main.
- **Heat squads stay off** in the new rooms.
- **The end:** the level report, then the Foundry as it stands. The level stays a blockout at `?level=hydroponics`, outside the campaign.

Where the docs leave a detail open (door openings, cover, the breakable ice, walkways, terraces, pickups, enemy counts), choose what plays best and note it under *Handoff*.

## Units

- [ ] **1. Header stair and Pump Hall.** The checkerboard kit; the Tower Hall's garden door talk and its east door; the supply valve; the valve state the later units share.
- [ ] **2. Brine Gallery.** The frost curtain and the 1,472 moment, from either end.
- [ ] **3. Coil Vault.** The drain valve, and the lines after the first and second valve in either order.
- [ ] **4. Jacket Lane and Seed Archive.** Closes the ring at the Tower Hall's south-west door.
- [ ] **5. Tower Hall return.** Both valves start the real return fight; winning it opens the garden door.
- [ ] **6. The Heart.** The terraces, the dock and the confession.
- [ ] **7. Riser and water tank.** Both climbs, the fight, the plan, the top hatch and the level report.
- [ ] **8. The whole level.** Full runs in both directions, restarts at every stage, and pacing.

## Every unit is done when

- You can play to it and through it at `?level=hydroponics`, starting from a normal run of the level.
- Its routes are in `playtest.json` and pass `walk` both ways, and you have looked at screenshots of it.
- Typecheck, tests and the build pass, and its new progression has tests.
- Its lines are recorded and verified.
- Its box above is ticked, *Handoff* is updated, and the work is committed and pushed.

## Handoff

Facts the next unit needs and can't quickly find in the code. Keep it short, and delete what stops being useful.

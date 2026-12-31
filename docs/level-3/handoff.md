# Level 3 handoff: the job in hand

**One job, rewritten when it changes. Never add a history:** git has it. How lead and builder work together: skill `level-refit`, *Leading Codex*. Codex paints reference pictures; Claude builds.

Written 2026-12-31, evening. **The job: heat squads in the Foundry** (Chris: "have it implement the heat squads"). Codex builds this one; Claude reviews and merges.

## Codex: round 1, squads that arrive. Then stop and report

**Skills for this job:** `playtest`, `new-enemy` (placement and tests only), `gpu-cost` (only if a view goes over). Read `docs/building-blocks.md`, *Heat squads*, whole: it has every rule. `src/game/reinforce.ts` and `heat-director.ts` work and are tested; they are played in `?level=heat-range`. Don't rewrite them.

**Where:** `/Users/chrisedwards/projects/oss/cryo-break/.claude/worktrees/l3-polish`, branch `l3-polish`. Commit there after each numbered step. Don't merge or push.

**What is different here.** The Foundry has **no level doors** (`g.doors` is empty: its shutters are `Shutter` in `shutter.ts`, worked by `script.ts`), so nothing arrives by itself. And its shutters stay out of it:
- the tunnel's mouth (`L.returning`) and the freight door (`L.blue`) would let the player past the story if they opened;
- the loader bay has the Titan in it, and the lift's gate opens when it dies.

Pass `doors: false`.

### Steps, worst first

1. **Entries** (`b.squadPort`), each limited to its room by `zones`:
   - **Ingot gallery: 2 vents,** in the underside of the extract main over the racks (`services` in `gallery-roof.ts`): one that serves the rack aisle, one toward the trench.
   - **Casting hall: 2 vents and 1 robot bay.** Vents where crawlers drop 3 to 7 m on to open floor, in a duct that really runs there (`casting-services.ts`, or the extract over the fettling wheels in `casting-stations.ts`), on opposite sides of the wheel. The bay is a `gate` housing in a wall bay with no station and no opening (stations stand at 6, 106, 155, 169, 207, 221, 245, 338 and 352 degrees, `BAYS` in `casting-stations.ts`), its lane clear of the Titan's ring, the jump pads and the stairs.
   - **Repair line: 2 vents,** one to each lane, not under a ladder or a hook.
   - A vent is a grille you can see before it is used: frame, hinges, louvres, a scuffed lip, built as a `Part` in the room's own file, 0.9 m or more across so a crawler fits. The duct must be wide enough there: give it a drop box if it isn't. `VentEntry` supplies the dust and scrabbling and models no grille.
   - The gate housing was made for a grey test room. Paint it from this level (`paint`), then look at it beside the nearest station at 1600×900. If it looks like the poorer of the two, mend the housing.
2. **The response,** in `build.ts`: `b.reinforce({ doors: false, budget: 5, squads })`. Crawlers in threes most often; from the bay also a Bulwark with two crawlers, and a Strider with two crawlers. Numbers go in `T.foundry`.
3. **Where none may come:** the quench channel, control room, Tool Crib, last bay, tunnel, loader bay and lift; the satellite scene; while the player is on the crane's stairs, track or cab, or the freight door is being shown; and **the whole Titan fight** (from `inbound` until the end of the level), behind one switch in `T.foundry`, off, so Chris can try it. Entry `zones` do the rooms. For the rest add an optional `squadsHeld?(): boolean` to the script type (`src/levels/types.ts`), read only by `heat-director.ts`. **Not `hostilitiesHeld()`:** that makes every robot hold fire and stops the waves (`game.ts` 1178, 1429).
   A squad promised before one of these starts must be stood down by the script (`director.standDown`), not left hanging.
4. **Story:** SPARK's recorded *"We bring the heat, HALCYON brings friends."* once, after HALCYON's first squad line here, never over another line. The words are in [script.md](script.md#whenever-you-run-hot). No new lines.
5. **Nothing that counts robots may count these:** `casting_clear`, `remaining()`, the battle music, `guards`, the ambush, `bay_clear`. A squad robot must not hold the shutters shut, and none may be left behind the freight door when it jams.
6. **Prove it:** a new `scripts/playtests/foundry-squads.js` that, for every entry, stands in the room, sets `__cryo.heat(0.7)`, and checks: promised, warned for 4.6 s, all units out and on the floor within 6 s of opening, each able to reach the player, none stuck, nothing out of the level. Then each case in step 3: none promised, or stood down. Then a death and restart with a squad out. One boot, about a minute, a line per case. Add what is pure logic to `tests/`. Add the bay's lane to the routes in `playtest.json`.
7. **Docs in the same change:** `building-blocks.md` (vents in a level without doors), `script.md`, `rooms.md`, one line in `docs/DECISIONS.md` (next: 315), and what you learned in the skill it belongs to.

### Done means

- `npm run check -- foundry-refit --run scripts/playtests/foundry-squads.js` passes on your last commit, run once, in the foreground.
- Pictures at 1600×900 of each entry at rest and as it opens, in `playtest-out/squads/`, joined on one sheet.
- Views stay under 1.5 M triangles and 300 draws with a squad out: say the worst.
- Then `hc send t3q "<commit, what passed, what you doubt, limit left>"` and stop. **Round 2, the balance of hot against cold, comes after review.** Don't start it.

## Waiting for Chris

1. Notes from playing the lift, gallery, repair line and tunnel.
2. Sounds nobody has heard yet: `npm run listen`.
3. Heat squads during the Titan fight: built off, one switch in `T.foundry`. Try both.
4. Level 2's heat squads: whether every one is Eels ([question](../level-2/README.md)).

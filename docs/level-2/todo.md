# Level 2 to-do

**Open work that isn't about one room, robot or line.** Those lists are in [rooms.md](rooms.md), [robots.md](robots.md) and [script.md](script.md). Items marked **[proposal]** need Chris's approval before they're built. When something is done, delete it here; if others need to know how to use it, describe it in [building-blocks.md](../building-blocks.md).

## Build order

The risk is three new movement systems plus custom physics for every set piece.

1. **The Tower Hall blockout, with a rough Harvester** (decision 159): one circuit with a freeze and a fall. Follow the [blockout brief](rooms.md#blockout-brief). Write the Harvester's short research brief first.
2. **The rest of the level as a greybox,** from the hatch to the report: the ring, the garden, the riser and the water tank. Prove each new robot before its room's dimensions are locked:
   - one Eel coming out of a pipe onto the floor, sent by the real heat Director;
   - one Pollinator flock splitting around cover and taking a cold hit.

   Check Level 1's balance without the Scatter-Blaster at the same time.
3. **Campaign wiring** (below), before the level joins the campaign.
4. **One finished encounter per robot,** then a stress test at the real peak overlap: pre-placed inactive robots, AI and physics cost, every render pass, first-use loading, mass shattering. Set caps for each encounter before the robots spread to more rooms.
5. **Dress the deck.** Foliage effort goes into the Heart reveal and the sightlines around SPARK's dock: shots react, and things move subtly where the player can see.

## Campaign wiring

Hydroponics loads only from `?level=hydroponics` today (`src/main.ts`). It isn't in the campaign list.

- [ ] **List it** in `src/levels/index.ts` between `wakeCycle` and `foundry`, and add `public/levels/hydroponics.jpg`.
- [ ] **Renumber the Foundry to 3** (`src/levels/foundry/index.ts`), and fix the file comments and tests that call it *Level 2*. Its ID stays `foundry`, so old saves and URLs land on Foundry, Level 3, with their gear and results.
- [ ] **While Hydroponics is still a blockout,** it would block Wake Cycle's normal Continue, because `nextLevel` only looks at the very next level. Either skip over a blockout to the next playable level, or keep that build off the public Pages channel until it's playable.
- [ ] **Reports:** Level 1's report continues into Hydroponics, and Hydroponics' into the Foundry as it stands, arriving on its lift.
- [ ] **When the heat meter is on:**
  - Old Foundry saves and direct starts: on.
  - Restarting Hydroponics: off until the opening beat plays again.
  - A checkpoint restart after that beat: on.
- [ ] **Tests:** Wake Cycle → Hydroponics → Foundry adjacency. Old saves, dev jumps (`?level=hydroponics`), Continue, Play Again, reloading on the report, a fresh level select on Pages, and exact weapon and ammo carry-over.

## Engine

- [ ] **Line timing.** `GuideLine.after` counts from when the line is queued, not from the end of the line before. Add an option to time a pause from the previous line's end, so the script's silences survive any speaking pace. Check the 45 s cap on guided moments with voice off and with slow dialogue pace.
- [ ] **Give Hydroponics its heat squads.** None are configured yet. HALCYON sends none until the Harvester has made its entrance.
- [ ] **Cold from the room itself [proposal]:** reusable props for cold kills that make no heat.
  - frost curtains from chilled-brine or LN₂ lines you rupture;
  - ice you crack so robots drop through;
  - coolant canisters.

  The opening cold kill must work with only the wrench or the Pulse Repeater, on low cells and without the optional Volt-Lance. SPARK's hints carry `valid()` checks.

## Progression and recovery

- [ ] **A table of every latch** (hatch open, meter on, garden door talk, each valve, the 1,472 moment, hall doors shut, last fight won and doors open, garden line, confession, tank fight won, plan, tank hatch, exit) and its state after a skip, a hit, a death and Restart Checkpoint. The generic checkpoint saves only position and facing, moves on zone change only, and leaves the world live, so set safe points explicitly. Triggers that fire too early are refused until they can be retried.
- [ ] **Unit tests for the table**, in the style of `tests/coldopen.test.ts` and `tests/foundry.test.ts`.

## Weapons, pickups and balance

- [ ] **The cold loadout** (a dev jump here): the wrench and the Pulse Repeater, as Level 1 now hands you. The Volt-Lance is not assumed.
- [ ] **Pickups and secrets:** cells, lance charges and health. Four secrets, at least one reached by a climb (the Seed Archive). Par time is set after the first full playthrough; the older design aimed for 8–12 minutes.
- [ ] **The Scatter-Blaster's move from Level 1.** Built: the quarantine rack and its 32-cell pack, and a 40-cell resupply in its old Cold Storage place. To check:
  - **Level 1 balance, tested** on Veteran and Ironclad with only the Pulse Repeater and wrench, no Volt-Lance and low cells: the Cold Storage shield wall, the raised Strider, the atrium purge, and Bulwark Prime's shield phases. Tune the reachable ammo and coolant, and punish openings locally, before changing shared damage.
  - **Level 1 tests** still cover the separate `S3ice` secret and the crane and amber-card route. No script waits on owning the Scatter-Blaster; the dependency is combat.
  - **The rack:** a first pickup auto-equips with zero cells, and `onWeapon` fires only the first time. Keep the gun's own overheat apart from station heat.
  - **If you skip the rack,** the cold lesson must still work.
  - **The Foundry:** its cold loadout already includes the Scatter-Blaster, but a Continue carries what you actually have. Test entering it without the Scatter-Blaster or the Volt-Lance.
  - **Docs:** DESIGN.md's weapon list, its Cold Storage room and §3.2 match.

## Art, sound and voice

- [ ] **Recolour the frozen plants.** They are built dead and grey-brown. They should look flash-frozen while healthy: upright, bottle green to blue-green, under clear ice and frost (decision 151).
- [ ] **Add hanging vines,** frozen and living (decision 164). The plant system only grows tomatoes and beans up strings. It needs strands that hang from a tray or rail, in several lengths.
- [ ] **Materials:** new recipes for growing media, wet concrete, frosted polycarbonate, PVC channels, stainless tanks and algae-stained glass. Several variants of each.
- [ ] **Music** (`scripts/music.ts`, brief in `scripts/music-score.json`): new cues such as `hydro_cold`, `hydro_combat` (with drive) and `garden`, plus explicit silence in the car. Cues start promptly, never fade abruptly between rooms, and the first combat downbeat is auditioned in game.
- [ ] **Sound effects** (`scripts/sfx.ts`, brief in `scripts/sfx-brief.json`):
  - **the opening:** the car's brake and the ropes ringing out, frost forming, the hatch;
  - **climbing:** ladder rungs (clean and iced), the mantle;
  - **the room's machinery:** the hand lever, the bridge, the water main draining, ice cracking, frost curtains, the empty tank's drips and echo, its hatch crank;
  - **the farm:** pumps, water, grow-light hum, fans, leaves;
  - **the systems:** the HUD meter's ticks and band alerts, squad entries.
- [ ] **Record every new line** with `node scripts/voices.ts retake <speaker> "<line>"` (the `voice-dialogue` skill). That includes HALCYON's rotation and the cold-kill lines. The voice scanner only sees literal `say()` and inline `guided()` entries, so check the extracted clips for any lines kept in arrays. Prune stale clips.

## Performance

DESIGN.md §9.4 is the acceptance test: 300 draw calls, 1.5M triangles, at most 16 active enemies, 3 ms of simulation, 60 fps at the target settings.

- [ ] **What can see what:** narrow, offset inspection ports with explicit multi-tier `Zone.sees` links. Check glass occlusion and stacked zone boundaries from real player positions. Today's culler uses physics line of sight for robots and the first matching volume for zones.
- [ ] **Profile the worst views:** the Tower Hall's first view; the tower bridge; the last fight in the Tower Hall; and the full Heart reveal on its own, with wet glass, foliage, mist and fragments.
- [ ] **Clean switching:** switching levels repeatedly must not keep GPU or audio resources alive.

## Final checks

- [ ] **In visible Chrome:**
  - **both handoffs**, into the level and out of it;
  - **both directions** round the ring;
  - **a cold route and two hot routes,** one with the Pulse Repeater held down and one with the Scatter-Blaster (overheating the Pulse alone doesn't guarantee the sustained hot band);
  - **skips** at the first and the last line of each guided moment;
  - **restarts** in every latch state;
  - **low resources:** no Volt-Lance, low ammo;
  - **movement:** accidental mantles and dashes, the lift deck's and ladders' clearance, approaches off centre and in both directions;
  - **squads:** a squad already sent when you reach the garden's edge, and safe spawn clearance at every entry;
  - **sight lines** both ways through doors left ajar and through glass;
  - **audio:** the silences, PA timing and frost, auditioned in game.
- [ ] **Photo spots** for screenshot regression tests, and a smoke test on the GitHub Pages build.
- [ ] **Docs:** add new terms to `CONTEXT.md`, and tag the shipped beats in [script.md](script.md) and STORY.md Part 12.

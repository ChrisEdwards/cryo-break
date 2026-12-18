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

- [x] **1. Header stair and Pump Hall.** The checkerboard kit; the Tower Hall's garden door talk and its east door; the supply valve; the valve state the later units share.
- [x] **2. Brine Gallery.** The frost curtain and the 1,472 moment, from either end.
- [x] **3. Coil Vault.** The drain valve, and the lines after the first and second valve in either order.
- [x] **4. Jacket Lane and Seed Archive.** Closes the ring at the Tower Hall's south-west door.
- [x] **5. Tower Hall return.** Both valves start the real return fight; winning it opens the garden door.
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

### Unit 1

```text
Tower east deck (+5) → header, east then south (+5) → Pump Hall north landing (+5)
        north stair ↘                            ↙ east ramp
                       rim and supply island (0)
        west ramp ↘     marked ice drop ↓        ↙ east shelf ramp
                      maintenance shelf (−3) ← sealed gallery sill
```

- **Header, passage 1.** The 5 m run bends once to keep the Tower Hall and Pump Hall reveals separate. The existing east frame opens on the first Tower Hall clear. Visit the garden door for the scene or hear SPARK's two route lines at the east exit.
- **Pump Hall, arena 4.** Three rim crawlers, then two crawlers per pipe in east, south and north-west order. The first pipe opens as the ice fails. The two shelf ramps connect before the break, and the break adds a drop. The north-west recess holds an overcharge pickup. The ice has full movement grip for this pass. Size and encounter count remain provisional for the Eel.
- **Known bug: crawlers can stall at the foot of the west shelf ramp** (x156, z−52) while the player stands on the valve island. They pace there until the player moves into view. About one run in four of `scripts/playtests/pump-hall.js` fails on it, including at 5e3bbaa.
- **Gallery connection.** The low sill faces west at x146, z−46, 3 m below the deck. Arriving through `GALLERY_ENTRY` sets the shelf checkpoint.
- **Valve contract.** Emit `SUPPLY_SHUT` and `DRAIN_OPEN` from hand gear. `ringValves()` derives both-valves state from the level flags. `PUMP_FIGHT_CLEAR` is separate and waits for every rim and pipe crawler, including the final staggered pair. The valve, broken ice and fight progress survive both checkpoint paths. Unit 5 can use `TOWER_FIRST_CLEAR` to reuse the east shutter.

### Unit 2

```text
                                      drum side
Pump shelf → low sill → bend → screen →╭── dry bypass ──╮→ screen → sealed Coil sill
                                      ╰─ dosing trench ─╯
                                          brine joint
```

- **Brine Gallery, choke point then quiet (1).** The gallery follows the drum at −3 m. A shallow dosing trench opens halfway around the bend, with two ramps back to the dry deck. The joint is visible above the crawlers from both approaches. Either passage can stage the count after the fight.
- **Coil connection.** `COIL_ENTRY` in `gallery-layout.ts` is x82, z−17 at −3 m. The west-facing shutter is 4.8 m wide and 2.8 m high. Unit 3 opens it on `COIL_OPEN`.
- **Progress.** `GALLERY_FIGHT_CLEAR` waits for both crawlers. `GALLERY_COUNT_SEEN` is set when the scene finishes or is skipped. A checkpoint restore preserves the broken joint and fight results and lets an interrupted count play on the next approach.

### Unit 3

```text
Gallery → east ledge (−3) → south ramp (0) → west ramp → drain valve (+2) → north ramp → Jacket sill (+5)
              ↖                        ↗
                       sump (−7)
```

- **Coil Vault, climb (2).** The drain is on the pit edge of the middle landing, visible from both approaches. Three crawlers start under the coil racks. The coolant on the landing drops the middle crawler into the sump, which has two walkable ways out.
- **Progress.** `DRAIN_OPEN` starts one positioned runoff emitter at the wheel. `COIL_FIGHT_CLEAR` waits for all three crawlers. The ring announces each milestone once, after the associated fights, and leaves the gallery count passage quiet. Unit 5 can use `ringValves()`, `PUMP_FIGHT_CLEAR` and `COIL_FIGHT_CLEAR` to start the return.

### Unit 4

```text
Tower west deck (+5) → door → gantry over the pocket → through the hull → Jacket Lane (+5) → Coil sill (+5)
                                                              ↘ bay → Seed Archive (+5, racks to +9.5)
```

- **The ring is closed** and runs both ways from the first Tower Hall clear, which now opens both deck doors. Leaving by either one without the garden talk gives SPARK's two goal lines. `scripts/playtests/ring.js` plays the whole ring in both orders.
- **Drawing.** Zone boxes overlap around the drum. Wrap geometry in `b.claim(zone, …)` when its neighbour's box covers it. The Heart needs this too.
- **Seed Archive, hidden area (0).** Climb the open drawers, the south racks and the west racks, then jump the missing bay to the nook. Its two lance charges turn into cells unless the player already has the Volt-Lance, because Level 2 gives out no other new weapon.
- **Left for dressing:** the accession tags in the archive, and their match at SPARK's dock.

### Unit 5

```text
Tower bridge (+5) → coaming (+5.31) → garden hatch → airlock (+5) → sealed cap, z −79.4
```

- **The return, stronghold (5).** The second valve stages it while the hall is out of sight: the rink, the runoff, the frost and 14 robots. It locks 6.5 m inside either deck door, or on the first shot from the doorstep. The order the robots join in is `RETURN_POSTS` (`tower-layout.ts`) and `T.towerReturn.joins`: a Harvester, three Wasps and a Crawler; the same again, with the Wasps rising from under the north deck; then four Crawlers from the alcove off the channel.
- **Start it without the valves:** stand on the tending deck and run `__cryo.emit('tower-hall-return')`. It leaves the same state as a real run, with the pump and coil fights unfought. `scripts/playtests/tower-return.js` enters by each door, dies, restarts and wins.
- **For the Heart.** `GARDEN_OPEN` opens `GARDEN_DOOR`, and it never shuts. The opening is x 97.8–102.2, with its coaming at +5.31, its head at +8.96 and the deck's +5 on both sides. Replace the cap and the `garden-airlock` zone in `garden-airlock.ts`, and put your zone there before the hall's if the boxes overlap. The raised hatch hangs in the slot behind the drum wall, z −82.4 to −82.0, up to +12.7: keep it covered. `GARDEN_STEP` is the checkpoint outside.
- **Budget.** With ten robots out at once and five shattering together, the hall peaks at 292 draw calls and 1.44 M triangles. The last four Crawlers wait for the room to thin out, which keeps it there. Add nothing to the hall without measuring again.
- **Known bug on the first visit, left alone:** its robots can stall on both deck stairs. A straight leg clips the stairwell rail. The return has its own routes (`via` in `tower-navigation.ts`), so the fix is to use them for both visits.

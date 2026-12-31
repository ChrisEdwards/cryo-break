# Level 2 blockout

**The plan for building the rest of Hydroponics as a playable checkerboard blockout** (decision 170). It is built one unit at a time, each from a cleared context, so anything the next unit needs goes in *Handoff* below.

**What Chris will judge by playing it:** whether the route flows, the rooms are the right size, the pacing works, and the dialogue is fun or distracting.

## Decided

- **Scope:** header stair, Pump Hall, Brine Gallery, Coil Vault, Jacket Lane, Seed Archive, the Heart, the riser and the water tank. The elevator scene was built separately ([script.md](script.md) §1).
- **Built rooms keep their finished look.** In the Tower Hall, only open the three sealed doors and wire the return fight to the valves.
- **No dressing.** Build the real outlines, floor heights, ceilings, ramps, large cover and landmarks, with simple readable lighting. No props, plants, finished materials, new music or new sound effects. This overrides the AAA art standard in `AGENTS.md` for these rooms only. Put the ambition into flow, shape, sightlines, fights, staging and timing.
- **Checkerboard:** 1 m squares in world scale, on every blockout surface, with a separate colour for floors, walls, ceilings, ramps and stairs, and cover. Orange marks anything you interact with. Ice, water, the drum and the main each read as themselves in a flat tint. One shared kit, used by every room.
- **Stand-ins:** none left. The real Eels and Pollinators replaced the crawlers and wasps. The Pump Hall and water tank sizes stay provisional until Chris has fought an Eel in them.
- **Progression is real:** two hand valves in either order, then the return fight, then the garden door, the confession, the climb, the tank fight, the plan and the last climb. The ring works in both directions. Checkpoints and restarts work throughout.
- **Dialogue is recorded,** with the `voice-dialogue` skill, word for word from [script.md](script.md), with its triggers and silences. Each unit records the lines for its own room.
- **The way out:** the supply pipe already enters the drum's wall beside the garden door. Inside, it runs on to join the main.
- **Heat squads stay off** in the new rooms.
- **The end:** the level report, then the Foundry as it stands. The level is Level 2 of the campaign, marked as a blockout in the menus.

Where the docs leave a detail open (door openings, cover, the breakable ice, walkways, terraces, pickups, enemy counts), choose what plays best and note it under *Handoff*.

## Units

- [x] **1. Header stair and Pump Hall.** The checkerboard kit; the Tower Hall's garden door talk and its east door; the supply valve; the valve state the later units share.
- [x] **2. Brine Gallery.** The frost curtain and the 1,472 moment, from either end.
- [x] **3. Coil Vault.** The drain valve, and the lines after the first and second valve in either order.
- [x] **4. Jacket Lane and Seed Archive.** Closes the ring at the Tower Hall's south-west door.
- [x] **5. Tower Hall return.** Both valves start the real return fight; winning it opens the garden door.
- [x] **6. The Heart.** The terraces, the dock and the confession.
- [x] **7. Riser and water tank.** Both climbs, the fight, the plan, the top hatch and the level report.
- [x] **8. The whole level.** Full runs in both directions, restarts at every stage, and pacing.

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

- **Header, passage 1.** The 5 m run bends once to keep the Tower Hall and Pump Hall reveals separate. The existing east frame opens to the Tower Hall's keycard ([rooms.md](rooms.md#04-tower-hall)).
- **Pump Hall, arena 4.** Three rim crawlers, then an Eel from each pipe, in south-west, east and north-west order. The first breaks the ice ([rooms.md](rooms.md#05-pump-hall)); the others follow `T.pumpHall.afterIce` later, `T.pumpHall.pipeSpacing` apart, or after `T.pumpHall.longestWait` if nobody comes to look. The two shelf ramps connect before the break, and the break adds a drop. The north-west recess holds an overcharge pickup. The ice has full movement grip for this pass. Size and encounter count remain provisional until it is played.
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
Gallery → east ledge (−3) → south ramp (0) → west ramp → landing (+2) → north ramp → Jacket sill (+5)
              ↖                        ↗
                 pit, drain valve (−7)
```

- **Coil Vault, climb (2).** The drain is at the bottom of the pit (`DRAIN_PATH`), which has two walkable ways out. Three crawlers start under the coil racks: one drops as you enter, the wheel wakes the rest `T.coilVault.wakeDelay` later. The coolant on the landing drops the middle one into the pit.
- **Progress.** `DRAIN_OPEN` starts one positioned runoff emitter at the wheel. [The drain line](rooms.md#the-drain-line) says what it and the Jacket Lane's pipe carry in each valve state; `scripts/playtests/drain-line.js` checks them all. `COIL_FIGHT_CLEAR` waits for all three crawlers. The ring announces each milestone once, after the associated fights, and leaves the gallery count passage quiet. Unit 5 can use `ringValves()`, `PUMP_FIGHT_CLEAR` and `COIL_FIGHT_CLEAR` to start the return.

### Unit 4

```text
Tower west deck (+5) → door → gantry over the pocket → through the hull → Jacket Lane (+5) → Coil sill (+5)
                                                              ↘ bay → Seed Archive (+5, racks to +9.5)
```

- **The ring is closed** and runs both ways from the first Tower Hall clear, which now opens both deck doors. Leaving by either one without the garden talk gives SPARK's two goal lines. `scripts/playtests/ring.js` plays the whole ring in both orders.
- **Drawing.** Zone boxes overlap around the drum. Wrap geometry in `b.claim(zone, …)` when its neighbour's box covers it. The Heart needs this too.
- **Seed Archive, hidden area (0).** Climb the open drawers, the south racks and the west racks, then jump the missing bay to the nook. Its two lance charges turn into cells unless the player already has the Volt-Lance, because Level 2 gives out no other new weapon.
- **Left for the Heart:** the archive's [accession tag](rooms.md#10-seed-archive--optional) on one living tray at SPARK's dock.

### Unit 5

```text
Tower bridge (+5) → coaming (+5.31) → garden hatch → airlock (+5) → the Heart
```

- **The return, stronghold (5).** The second valve stages it while the hall is out of sight: the rink, the runoff, the frost and 12 robots. It locks 6.5 m inside either deck door, or on the first shot from the doorstep. The order the robots join in is `RETURN_POSTS` (`tower-layout.ts`) and `T.towerReturn.joins`: a Harvester, two clumps of Pollinators and a Crawler; the same again, with the clumps rising from under the north deck; then four Crawlers from the alcove off the channel.
- **Start it without the valves:** stand on the tending deck and run `__cryo.emit('tower-hall-return')`. It leaves the same state as a real run, with the pump and coil fights unfought. `scripts/playtests/tower-return.js` enters by each door, dies, restarts and wins.
- **The garden door.** `GARDEN_OPEN` opens `GARDEN_DOOR`. It comes down behind you once you are clear of it (`closeBehind` in `heart-script.ts`) and opens for anyone on the hall's side. `GARDEN_STEP` is the checkpoint outside.
- **Budget.** In six scripted fights the hall peaked at 280 to 291 draw calls and 1.47 to 1.49 M triangles. The empty hall is 1.36 M of that. The last four Crawlers wait for the room to thin out, which keeps it there. Add nothing to the hall without measuring again.
- **Robots follow the line of the leg they are on** (`ground-navigation.ts`), on both visits and in every ring room. Add a leg for any pocket a player can reach. `tests/robot-routes.test.ts` checks each leg, then sends crawlers along the routes.

### Unit 6

```text
airlock → dim passage east → arrival terrace (+5) → west terrace (+3.4) → WAKE + 0 beds (+1.7) → ground (0) → SPARK's dock
              undercroft and secret below ↓                                  the main ← causeway ← round the pond ↙
```

- **The Heart, quiet (0).** Layout, heights and routes are in `heart-layout.ts`, the room in `heart.ts`, the scene in `heart-script.ts`, its timing in `T.heart`. Its plants are finished, in `garden.ts`. `scripts/playtests/heart.js` plays it at a run, at a stroll and straight over the balcony, with skips, deaths and restarts. `heart-lead.js` films SPARK leading the way down.
- **Start there:** `__cryo.emit('heart-confessed')` stands on the dock with the confession over. `__cryo.emit('heart')` stands on the arrival terrace with it still to come.
- **Progress.** `CONFESSION_DONE` is set when the confession finishes or is skipped, and moves the checkpoint to the dock, facing the main. It is set early, on SPARK's "Come on", so the main's light and guard move while the view swings to it. Nobody speaks after that line.
- **Pursuit ends at the hatch.** Robots stop and hold fire once the player is in the airlock, and any that got in are put back outside. Don't bar the doorway with a keep-out: a robot caught against it plugs the door. `sheltered()` covers the riser too, and ends at the tank.
- **Light.** `ownLight` on a zone stops its lamps and its neighbours' shining through the walls.
- **Budget.** The worst view, from behind the dock, is 136 draw calls and 225,000 triangles; the arrival terrace is 113. Opening the garden door adds nothing to the Tower Hall.
- **Choices for Chris:** the grow lights sink while SPARK confesses, and a shaft of light comes up on the main as SPARK sends you on. SPARK leads you down the walk once he has welcomed you (decision 303). HALCYON speaks at the empty beds, or after 26 s if you stay above. A player who jumps straight down waits about 15 s at the dock for both lines.
- **Left for dressing:** the labelled seed drawers, the harvest bin and the planting plan. The WAKE + 0 beds and sign are in.

### Unit 7

```text
causeway → ladder → deck (+6.2) → ladder → deck (+11.9) → ladder → deck (+17.6) → side hatch → up inside the main
                                                                                                      ↓
Foundry ← up inside the main (+44) ← top hatch ← gangway (+32) ← shelf ← ramp ← shelf (+29) ← ramp ← tank floor (+26)
```

- **Out of the garden, climb (1).** Three ladders edge-on to the main, a quarter turn apart, joined by curved decks. Layout, heights and routes are in `riser-layout.ts`, the rooms in `riser.ts`, the script in `riser-script.ts`, its timing in `T.headerTank`. Round geometry comes from `blockout-round.ts`.
- **Water tank, small arena then quiet (2).** Two Eels: one from the pipe ahead, then one from the pipe behind while you are busy. Before each one a rattle runs round the wall to the pipe it will come from. The water left in the dish rises with each burst and drains as they die.
- **Progress.** `TANK_FIGHT_CLEAR` starts the plan, `PLAN_TOLD` marks its first five lines, and the hatch's wheel emits `TOP_HATCH_OPEN`. The first three lines are the guided moment `tank-plan`; a death or a restart in the middle starts it again. The wheel is locked until the fight is won, and holds its place when released.
- **Start there:** `__cryo.emit('riser')` stands at the side hatch, `'tank'` at the foot of the tank with the fight to come, and `'tank-won'` there with it over. `scripts/playtests/ending.js` plays the dock to the report, dies and restarts at every stage, and skips the plan: three parts that run side by side.
- **Timing in the replay, which aims like a person:** the climb takes 7 s, the fight 12 to 25 s. The plan holds the player for about 15 s with the voices, 18 s on subtitles alone. From there it is 7 s to the hatch at a run and 2.7 s on the wheel, and you can walk through 0.9 s later.
- **Budget.** The fight peaks at 255 draw calls and 108,000 triangles. The garden climb stays under 115 draw calls.
- **The end.** The report continues to the Foundry (the next level in `src/levels/index.ts`). A run started with `?level=` never writes the campaign save.

### Unit 8

- **One run, lift to report:** `scripts/playtests/full-run.js` plays the level with no teleports, refills or story events sent by hand. Options at the top of the file set the way round, the dice, a low-ammo start without the Scatter-Blaster, a fast expert, and a death and a restart at every stage. Both ways round pass every variant.
- **Pace,** in seconds. The player has human reactions and aim, and stops briefly to look at new rooms. *Fast* never stops.

| | Pumps first | Coils first | Fast |
|---|---:|---:|---:|
| Car to the Tower Hall | 32–61 | 30–31 | 17 |
| Tower Hall, both visits | 103–108 | 58–71 | 53–96 |
| Header, Pump Hall, Brine Gallery, Coil Vault, Jacket Lane | 66–67 | 76–80 | 55–61 |
| The Heart, with the confession | 92 | 92 | 89 |
| Riser, tank and last climb | 57–61 | 63–69 | 49–53 |
| **Whole level** | **351–381** | **318–335** | **272–303** |

- **Fights,** first-time player: first Tower Hall 10–33 s, Pump Hall 13–17 s, the return 25–35 s, the tank 22–34 s. The return did 16 to 132 damage, with one run down to 19 health, and the tank 12 to 44. No other fight passed 24. In the 61 s opening, the player chased a robot back into the passage.
- **Ammo never ran out** after the rack, even starting with no cells. The lowest count at the end of a stage was 23.
- **Quiet:** the longest stretch with no fight or talk is 18 s, the silent climb out of the garden. Nothing else passes 17 s.
- **The garden door talk is optional** and plays only if the player goes to the door. These runs predate the pipe scene and the keycard, which every player now plays.

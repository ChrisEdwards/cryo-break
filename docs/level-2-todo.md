# Level 2 (HYDROPONICS): build plan

`docs/STORY.md` is the source of truth. This file breaks the work into steps. Sources: Part 7 *Level 2 — Hydroponics: the confession* and its script (beats 1–5 below), Part 3 (*station layout*, *station power*), Part 5 (*guided moments*), Part 6 (*station heat*), Part 4 (SPARK, HALCYON, the player). Reviewed with Codex on 2026-12-12; its points are folded in.

Groups are in build order: each rests on the ones above it. Items marked **[proposal]** are not in STORY.md, so Chris approves or cuts them before they're built.

**The bar** (`AGENTS.md`, the `aaa-implement` skill): AAA quality and 1000x ambition. No square rooms, no flat ceilings, no blanket textures, no pop-in. Every route flows at combat pace in both directions.

---

## 0. Decisions

Settled (Chris, 2026-12-12; STORY.md decisions 142–143):
- **0.a** **Hydroponics is Level 2, and the Foundry is renumbered Level 3 now** (the first build step, §10). It opens as HALCYON stops the Spire Lift car short of *DECK 3 · HYDROPONICS* (decision 140).
- **0.b** **Build Hydroponics as if the Foundry were already refit.** The level ends climbing the riser toward the Foundry's quench channel. Until the Level 3 refit, its report continues into the Foundry build as it stands, arriving on its lift: temporary, and accepted. No throwaway bridge.
- **0.c** **The furnace hall leaves the Foundry** for the Reactor level (Level 5): Level 3/5 work, not this plan.
- **0.d** **Climbing is in** (§1.a): the car's roof hatch, the shaft and the riser, and anywhere it makes a route better.
- **0.e** **No window in the shaft.** The stranded car has frost on its glass, no stars (STORY.md's script updated).
- **0.f** **The Scatter-Blaster moves from Level 1 to Level 2** (§8.f). No other new weapon: the cold weapon is the Foundry's.
- **0.g** **HALCYON's heat lines:** the locked *"You are running hot, Engineer. I am sending help."* for the first squad, then Level 3's two lines and four new ones (§4.b, approved).
- **0.h** **Each level starts cold** (station heat at its baseline).
- **0.i** **Three new robots, not humanoids** (§8.b): the Harvester, the Eel and the Pollinators. Detailed, realistic, and above all they **move** realistically, grounded in research.
- **0.k** **Each level has its own colour palette** (§9.a). HALCYON's white is not used for Level 2's robots or rooms.
- **0.j** **Rooms:** the best of the brainstorm, picked by Claude (§2).


---

## 1. Engine groundwork (level-agnostic: `src/game/`, `src/ui/`)

Each item is reusable by Levels 3–8.

- [x] **1.a** **Climbing** (`src/game/climb.ts`, tuning `climb`, tests). Mantles keep the original ~0.2 s timing and sweep the player capsule from takeoff through the landing.
  - **Mantle:** check the capsule's clearance along the whole path, land safely at the top and bottom, and keep one fixed order of precedence between jump, dash, restraint and teleport.
  - **Ladders and rung runs** are volumes (`b.ladder(base, top, yaw)`). Walk into one to grab it, with no key to press. You climb at combat pace (≈ 5–6 m/s): look plus forward, and a clear way to climb down.
    - **Getting off:** jump kicks you off backwards, with a short lockout so you can't grab it again by accident. At the top you carry straight onto the floor above without stopping.
    - **Safety:** a catch deck under each required stretch of shaft.
  - **Feel:** the view bobs hand over hand, gloved hands reach on the viewmodel, and the weapon lowers. Rungs clang, or crunch where they're iced, and you hear breathing. Decide in play whether the Pulse Repeater stays usable one-handed on long climbs.
  - **Robots:** crawlers already hang, drop and leap. Stage them above and below a climb, or budget real climbing for them. Walkers get real ramps or stay on their own tier.
  - **Hand-worked gear** (cranks, valve wheels, levers): a contract for how you interact with it, its progress, its collider and its signal to doors. The current door system only reacts to nearness and events. **The sally port's lever is the one hand-worked bypass the route depends on.** The loft's bridge release and the vault's rack release use the same interaction, so nothing new has to be taught. After that, mostly open service routes.
  - **Tests:** grabbing, climbing, topping out, climbing down, kick-off and re-grab, mantling off centre, mantling while dashing, never snagging.
  - Open `?level=climb-course` to playtest a service shaft outside the campaign save. It has a hatch, clean and iced rung runs, catch decks, a mantle ledge and a hold-**E** service bypass. The bypass opens its gate and releases two crawlers already hanging on different tiers. The Engineer uses both hands on the climb. The lower deck gives you room to kick off and get the Pulse Repeater back up.
  - Place both ladder endpoints in the rung plane, at the deck heights. Leave room for the capsule on the ladder's +Z side, rotated by `yaw`, and support the top exit behind the rung plane. Place a catch deck under each required run. Use a hand control's `signal` as a door's `openOn` or handle it in the level script for moving scenery.
- [x] **1.b** **The heat meter on the HUD.** It switches on with SPARK's *"I just put a readout on your HUD. See it?"*, booting with a scan-in.
  - **What it reads:** `game.stationHeat` (its band, `trendK()`, `blame()`), in the same station terms as the HULL ΔT screens.
  - **Readable at a glance in a fight:**
    - a colour for each band;
    - a pulse when it crosses a band, and a soft tick on spikes;
    - a flourish when a Cryo-Break sheds heat;
    - **a mark at the threshold where HALCYON sends more**, so the rule is visible.
  - **The threshold mark must match the Director.** The band follows raw heat, but the panels show kelvin through a sensor lag, so set the mark with that lag in mind.
  - **It shows during guided moments.** The meter appears inside the letterbox on its first beat, because a guided moment hides the normal HUD.
  - It stays off in Level 1 and is on from this beat onward, as a flag saved with the run.
  - Open `?level=climb-course&heat-readout` to play the cue in the service shaft without changing the campaign save. For §3, set Hydroponics' `heatReadout` entry policy to `'briefing'`, put `heatReadoutBeat(g).line` into the lift dialogue, and call the same beat's `settle()` from the scene's `onEnd`. The preview uses speech synthesis.
  - The bar and its HALCYON mark use raw heat. The number and trend use the lagged hull sensor. The Director in §1.c can check `stationHeat.reinforcementBandReached`, which covers skipped bands and cooling hysteresis.
- [x] **1.c** **HALCYON sends more: the heat Director** (`src/game/reinforce.ts`, tuning, tests).
  - **What earns a squad:** `onBand` fires only on transitions and can jump straight past *hot*, so the rule has to be exact:
    - a band and a cooldown;
    - whether staying hot earns another squad after the cooldown (recommend yes);
    - a squad budget for the level;
    - a cap on live robots, within DESIGN.md §9.4.
  - **Order of events:** reserve a valid entry and budget *before* HALCYON promises a squad. Once committed, a squad comes even if you cool down during the warning. Check eligibility again at dispatch, after fast zone changes, checkpoint restarts and quiet beats.
  - **No pop-in:** squads arrive physically through visible, telegraphed entries the level places: drone ports, ceiling hatches, service gates. A sound and a light on the entry come first. Units share attack tokens and wave bookkeeping. Today's `arrive` flashes units into place, and the straggler watchdog can visibly warp them, so neither may be used here.
  - **Quiet beats:** `hostilitiesHeld` still lets wave stages advance and leaves live projectiles flying. The Director must hold dispatch, and quiet beats must clear projectiles. Test all three paths.
  - **The level report:** kills earn points, so extra hot squads could raise the grade. Weigh the grade so playing cold isn't punished.
  - **Built.** Decisions: the rule is the HUD mark (`reinforcementBandReached`); the cooldown (`T.reinforce.cooldown`, 24 s) runs from dispatch, and staying hot earns another squad after it; one squad warned at a time, at most 2 out, live-robot cap 12. A squad that no port can reach waits hushed, then stands down after 25 s and is refunded. A checkpoint restart recalls squad robots near the checkpoint, restarts a pending warning and holds new squads for 14 s. Quiet beats now also hold wave stages (`Game.advanceWaves`) and clear robot shots as they start (`Game.quietBeat`). Grade: squad kills score nothing, and a level with a response pays up to 8 points for drawing fewer squads (`gradeScore`).
  - **The housings are a showpiece for a few rooms** (Chris, 2026-12-13): the big gate, bay and chute are not a fixture in every room. Most squads come through what a room already has:
    - **its doors:** every level door is a way in, with nothing placed and nothing special on it. A squad appears behind a shut, unlocked door (on the far side from you, where there's room), and the door simply opens. Limit them with `b.reinforce({ doors: false | [ids] })`.
    - **its ceiling vents:** `b.squadPort({ kind: 'vent', pos })` on a grille the room already has. Scrabbling and dust, then crawlers drop out one at a time.
    - **its pipes:** the Eel's flanges (§8.b).
  - **Use:** doors need nothing. `b.squadPort({ id, kind: 'vent' | 'gate' | 'bay' | 'hatch', pos, yaw, zones, label, paint })` (`src/game/squad-entries.ts` for vents and doors; `squad-port.ts` for the housings: keep the lane in front clear) and `b.reinforce({ budget, squads })`. Playtest at `?level=heat-range`; `__cryo.heat(0.7)` and `__cryo.squads()` in the console. For 1.d, `game.director.lastDispatch.blame` is the snapshot. HALCYON's line rotation (4.b) is in `SquadLines`; its lines still need recording (12.b).
- [ ] **1.d** **SPARK makes the connection** (Part 6): *"Every time that gun runs hot, HALCYON sends more. Cool it. Literally."*
  - When: the first quiet gap after a squad is dispatched.
  - Only when a snapshot of `blame()` taken at dispatch shows it really was a gun. Otherwise it could blame a blast, a wreck or coolant.
  - If the player stays cold and never earns a squad, an earlier in-character explanation still teaches the rule.
- [ ] **1.e** **HALCYON on cold kills** (Part 6): *"At least that one made no heat."* / *"Hull temperature unchanged."* Rare: on a Cryo-Break, at least ~3 minutes apart, never in a fight's opening seconds.
- [ ] **1.f** **Cold from the room itself** [proposal]: reusable props for cold kills that make no heat.
  - frost curtains from chilled-brine or LN₂ lines you rupture;
  - ice you crack so robots drop through;
  - coolant canisters.

  The opening cold kill must work with only the wrench or the Pulse Repeater, on low cells and without the optional Volt-Lance. SPARK's hints carry `valid()` checks.
- [x] **1.g** **The foliage system** (`src/render/foliage.ts`): gorgeous 3D plant life for the garden (Part 7, locked).
  - **Species:** leafy greens on grow channels, tomato and bean vines on strings, dwarf citrus and fig trees, wheat or rice beds, herbs, ferns, moss on wet walls, seed trays.
  - **Look:** instanced per bed, with leaf cards on real stems. Alpha-tested, with a dithered fade between detail levels. Light glows through leaves where the grow lights hit them, and leaves have a wet sheen.
  - **It moves:**
    - airflow from the fans sways it, in a vertex shader;
    - leaves part when you or a robot push through;
    - shots shred leaves locally from a pool of debris (nothing burns in the garden).
  - **Frozen variant** for the cold compartments: the same plants dead, blackened, furred with frost; branches snap when shot.
  - Few shadow casters, and first-use assets prewarmed.
  - Open `?level=foliage-lab` outside the campaign save. Walk through the wheat or rice, shoot through the living crops, then cross the east passage to the frost-killed collection.
  - Place beds with `b.foliage({ species, pos, size, layout, seed, wind, frozen, shadows })`. The origin is the centre of the root plane, with `size` in metres and `layout` in columns and rows. Moss uses a vertical root plane facing local +Z. Set `height` to size a specimen, `seed` to repeat a planting, and `shadows` on select canopies under shadowed grow lights. Author trays, channels and trellises as level geometry.
- [x] **1.h** **Water and ice.**
  - Still water with caustics in the garden's tanks.
  - Frozen tanks of cloudy ice with trapped bubbles.
  - Drips, trickles and mist.
  - Condensation fogging the cold side of the glass.
  - Open `?level=foliage-lab` outside the campaign save. The irrigation tank is beside the east passage. Look down into the tank to see caustics on the liner and rings where the drops land. Cross the passage for the frozen return tank and look back through the fogged inspection glass.
  - Use `b.waterTank({ id, pos, outline, depth, frozen })` with a local X/Z perimeter at the fill plane. Place the tank housing and collision separately. Set `light` to the position of the overhead strip in tank space. Attach a `b.waterFlow({ kind, from, to, tank })` to a liquid tank by ID for up to four ripple sources. Flows can also stand alone. For `b.condensation({ pos, size, yaw, amount, growSeconds })`, face local +Z toward the cold side and add glazing collision where needed.
- [x] **1.i** **The lift car gets a service roof** (`src/levels/shared/liftcar.ts`). Wake Cycle and Hydroponics share the glazed cage, crosshead, rope hitch, vertical gate and walkable roof. SPARK unlatches the hinged grille in the Hydroponics preview. The gate and hatch colliders move with their respective parts.
- [ ] **1.j** **Line timing.** `GuideLine.after` counts from when the line is queued, not from the end of the line before. Add an option to time a pause from the previous line's end, so the script's silences survive any speaking pace. Check the 45 s cap on guided moments with voice off and with slow dialogue pace.

## 2. The deck: rooms and route

**The locked shape** (Part 7): a vertical farm of frozen grow towers, pumps and water tanks. Many compartments of different sizes and shapes, with an interesting path through them, surround **one warm, green compartment in the middle**. The cold ones hide its heat.

**Concept: the Ring and the Heart, walked as a broken spiral.** The frozen compartments stack in a ring, two or three tiers high, around the garden (the Heart). **The cold ring hides the Heart's heat from the satellites**: that's the whole reason, and the architecture shows it (insulated walls, the garden's glow contained, dark compartments outside). The route spirals inward, with a low route under one stretch and a high bridge over another, and drops into the Heart from its upper terrace.
- **The garden stays a promise:** you see it only twice before you enter: first an ambiguous sliver of green through ice, later the silhouette of a single living canopy. That keeps it a payoff and keeps the expensive garden out of view (§9.f).
- **Landmarks:** pump headers, and the riser's pipe markings, all the way through.

**The rooms, in play order.** Cut from the brainstorm: the water-polishing gallery (one fight too many), and the dead landing as its own room (folded into the sally port).
- [x] **2.a** **The Spire shaft.** Open `?level=hydroponics` to start below Deck 3. Follow SPARK through the roof hatch, across the car roof and up the iced east-wall rungs past the sealed landing. The upper maintenance door leads onto the lobby's freight mezzanine. The preview runs outside the campaign save and uses a timed unlatch ahead of the guided sequence in §3.
- [x] **2.b** **The quarantine sally port.** The freight ramp brings you down to the lobby side of the sealed lift shutter, beside a live *DECK 3* HULL ΔT monitor. Follow the floor markers past the quarantine security rack (Scatter-Blaster and cells) to the staggered plant-transfer shutters. An inspection Eel moves from behind frosted polycarbonate into the caged section of the pass-through before retreating down a dry irrigation main. Hold **E** on the amber release to swing the trolley gate. The route leads through the propagation nursery's isolation shutter into §2.c.
  - **Eel motion brief for this appearance.** The drive links have rubber traction rollers, sprung bogies and bellows over their joints, drawing on articulated in-pipe robots. Each link follows the previous one at a fixed distance across the tray bed and into the flange. The sensor looks toward the player before the train accelerates. This appearance is through a physical barrier. The pipe network, free movement and combat belong to §8.b. [CMU Modular Snake Robots](https://www.ri.cmu.edu/project/modular-snake-robots) · [Ritsumeikan AIRo inspection robots](https://iros2022.org/malab/www.malab.se.ritsumei.ac.jp/top/robot/inpipe_e.html)
- [x] **2.c** **The propagation nursery.** The isolation shutter cycles after the trolley release. A loading ramp drops to a drained deck with frozen germination trays, two coolant stands and two pre-placed maintenance crawlers. Shoot or wrench a canister near a crawler and shatter it, or fire the Scatter-Blaster and watch HULL ΔT climb. The raised freight lane ends at the tower bay shutter.
  - **Preview:** `?level=hydroponics`. SPARK switches on the HUD in the intake while the shutter cycles so this lesson works ahead of the full lift scene (§3). Move the reveal back to the car when that scene ships. The first canister can be reached and the frozen crawler shattered with zero cells. The second canister leaves another opportunity, and ordinary kills also clear the room.
  - **Checkpoint:** the loading landing is the safe return. A restart keeps the readout, shutter, spent canisters and kills, and returns surviving crawlers to their berths. The tower bay shutter marks the current end of the preview.
- [ ] **2.d** **The tower bays: the centrepiece arena.** A tall hall of aeroponic grow towers in rows, dead plants frozen on them, icicles, dead grow-light rigs, catwalks, climbable towers. The fight **circles across tiers**, and it is the new tower robot's home (§8.b). Two ways through:
  - **the nutrient return gallery:** a low lane underneath, where return channels step down to a sump. You see robots' feet through the grating and mantle out onto a flank. Cover below, cleaner shots from above.
  - **the grow-light service loft:** a high lane through a vaulted attic over the towers. You release a counterbalanced maintenance bridge that thumps down over the void: the one full view back across the frozen farm. Broad stairs at both ends; real rails.
- [ ] **2.e** **The raft-culture basin and pump hall.** A wide crescent tank of frozen floating grow rafts, ring catwalks, giant tanks and pumps. The opposite of the towers: **wide sightlines that change for good** as you cross the ice. Crack a marked, braced section of ice under a group of robots and they fall onto a maintenance shelf below, where a cold service line can freeze them; the same opening is a quick way down, with a ramp back up. The first heat squad most likely comes here, out of the pipes (§8.b).
- [ ] **2.f** **The nutrient dosing wedge.** A tight junction of metering pumps, day tanks and a shut-off chilled-brine loop. One obvious wrench target drops a frost curtain across a lane; lure robots through it while you hold the raised lip. A cold answer, after Level 1's fireball.
- [ ] **2.g** **The condensate recovery vault.** A tall room under the garden's dehumidifier, old ice hanging in sheets off the shut-off coil racks. Pull a hand-worked rack release and one great sheet breaks away with a long crash, opening a grated switchback and a first sight of the thin live condensate line into the Heart. A showpiece between fights.
- [ ] **2.h** **The thermal jacket and the cold apron.** The insulated ring corridor wrapped round the Heart, and a cold service apron under the garden's airlock: **the last fight**, at the threshold. Shots that cross into the garden earn HALCYON's line (§5.c).
- [ ] **2.i** **The Heart.** Through a dogleg: the full view from the upper terrace, a broad switchback down to SPARK's dock, then the far side to the riser.
- [ ] **2.j** **The dry seed archive (optional).** A side branch off the thermal jacket, reached *before* the garden's airlock. A small cold horseshoe vault of gasketed drawers and a stepped rack aisle: a breather and a climb secret overlooking the threshold fight. The same accession tags appear here and on one living tray at SPARK's dock: someone has kept the collection alive.
- [ ] **2.k** **The riser chase.** The access chase beside the irrigation main, climbing out of the Heart toward the Foundry (§7).

## 2R. Deck redesign [proposal]

Not approved. If Chris approves it, it replaces 2.d–2.k and the pacing in 8.c. Rooms 2.a–2.c stay as built, apart from one addition to the nursery. Map to scale, both routes, heights: [`public/level-2-redesign.html`](../public/level-2-redesign.html). Its coordinates are the game's (x east, z south), so the blockout can start from them.

**Why:** the planned rooms were small, the main route was flat through the big fights, the two biggest fights ran back to back, and the route had no choices.

**The idea: cold is the key.** In Level 1 the way out was frozen shut and fire opened it. Here the way up is inside the garden, and its lock only opens cold.
- The garden is a silver insulated **drum** that shows in or beside every room of the ring. Its airlock faces you in the Tower Hall.
- The lock pins are plain metal and shrink out of the frame at −40 °C, so the garden never opens into a warm deck. There is no motor, so HALCYON has nothing to hold shut.
- The jacket is at −12 °C because HALCYON spent the deck's coolant on the Level 1 purge. A **reserve brine loop** can chill it: a supply valve in the Pump Hall, a return valve in the Coil Vault, both worked by hand, in either order. Each takes the gauge down 14 °C.
- With both open, frost runs along the pipes to the airlock, a filling counterweight tank lowers the bridge, and the pins take about 40 s to shrink while you hold the door.

**Pacing, pumps first.** Coils first runs 08, 07, 06, 05 and the header stair instead.

| Room | Type | Intensity | New | Size (m) | Floors |
|---|---|---|---|---|---|
| 01 Spire shaft | quiet | 1 | climbing, heat readout | built | −2.8 to +4.5 |
| 02 Quarantine | quiet | 1 | Scatter-Blaster, caged Eel | built | +4.5 to 0 |
| 03 Nursery | teaching arena | 2 | cold kills, one Pollinator clump | built | 0 |
| 04 Tower Hall | arena | 3 | the Harvester, the cold lock | 84 × 56, 22 high | −3, 0, +5 |
| Header stair | passage | 1 | nothing: a lull | 5 wide | +5 |
| 05 Pump Hall | arena | 4 | Eels, the ice floor breaks | 50 × 65, 18 high | −3, 0, +5 |
| 06 Brine Gallery | choke point, then quiet | 1 | frost curtain | 80 long, 7–18 wide | −3 |
| 07 Coil Vault | puzzle, climb | 2 | the ice sheet falls | 41 × 43, 24 high | −3 to +5 |
| 08 Jacket Lane | quiet passage | 1 | way into the Seed Archive | 55 long, 6 wide | +5 |
| 10 Seed Archive | hidden area, optional | 0 | climb secret | 23 × 25 | +5 |
| 04 Tower Hall, again | stronghold | 5 | the same room frozen, bridge down | as above | +5, 0 |
| 09 The Heart | quiet | 0 | warmth | 72 × 54, 24 high | +5 to 0 |
| 11 Riser | climb | 2 | the longest climb | 32 up | 0 to +32 |

**Why each fight can't be won from the door**
- **Tower Hall:** you enter under the tending deck, which hides the upper level. The towers block the far half.
- **Pump Hall:** the valve is on an island in the middle, and turning it starts the main fight.
- **Second Tower Hall:** you have to be at the airlock when the pins clear. Stairs on both sides and the bridge keep it a loop.

**Needs Chris's approval** (STORY.md is unchanged)
- [ ] The cold lock, the reserve brine loop and the two valves.
- [ ] The last fight in the Tower Hall, with no separate Cold Apron. The Dosing Wedge becomes a bay in the Brine Gallery. The high service loft goes.
- [ ] A Pollinator clump in the nursery, after the crawlers.
- [ ] HALCYON's garden line when you fire inside the garden, as STORY.md has it. 5.c ties it to the Cold Apron.
- [ ] Draft lines:
  - SPARK: *"The way up is in there. That lock only opens cold."* Player: *"What's inside?"* SPARK: *"…You'll see."*
  - SPARK: *"Two hand valves. Pumps, and coils. Either one first."*
  - HALCYON, first valve: *"You are making it colder, Engineer. I have no objection."*
  - In the Brine Gallery, at a screen reading RESIDENTS 1,472. SPARK: *"My last idea was fire."* Player: *"This one's cold."*
  - HALCYON, back in the hall: *"I see. It was the door you wanted."*

**Prove in the blockout, Tower Hall first**
- Does 84 × 56 feel big or empty at 11 m/s? It is about a tenth larger than the Foundry's casting floor.
- Is the return fight good with the bridge down, and can you always circle out of the airlock?
- Both directions round the ring, including entering the Pump Hall from below.
- Draw calls from the bridge and from the Heart's terrace, against the 300 budget.

## 3. Beat 1: the revelation in the stranded lift car

Files: `src/levels/hydroponics/script.ts` (`start`), `liftcar.ts` (1.i), the shaft in `build.ts`.

- [ ] **3.a** **One skippable guided sequence** (Part 7's list, locked) that holds movement throughout and releases it on *"Roof hatch."*
  - **The stop:** the brake bites; the ropes and the guide rails ring out. The counterweight has already passed during Level 1's ride. Then black, then emergency light only.
  - **The score stops explicitly** and restarts after the scene. `musicHeld()` only lowers the intensity, and `Game.start()` starts the music after the script runs.
  - **The camera:** it drifts to the frost creeping over the car's glass on *"watching for heat"*, then up to SPARK on the roof, his lamp the only warm light, through the hatch grille, on *"Seven hundred and twelve."*
  - **The room:** cables creak, and frost creeps across the glass in real time.
- [ ] **3.b** **The lines, in order** (Part 7, beat 1). Both silences (*"The cables creak"* and *"three or four seconds"*) are timed from the end of the line before (1.j).
  - HALCYON: *"I have stopped the lift. It is cold where you are, Engineer. Rest there."*
  - Player: *"SPARK… 'Your fire was seen.' Seen by what?"*
  - SPARK: *"I don't know. Whatever did this… it was watching for heat. And I gave it a fireball."*
  - SPARK: *"HALCYON told us. 'It will be seen.' I thought that was just… HALCYON."*
  - Player: *"We both did."*
  - SPARK: *"Seven hundred and twelve. They never even woke up."*
  - SPARK: *"…Okay. From here, we stay cold. I just put a readout on your HUD. See it? That's how hot we look to whatever's out there. Keep it low. Freeze them. Don't burn them."* The meter boots inside the letterbox here (1.b).
  - SPARK: *"Roof hatch. Up and out. I'll light the way."*
- [ ] **3.c** **Up and out:** climb through the hatch (1.a) and up the shaft, SPARK lighting each stretch, past the sealed Deck 3 landing (its shutter iced shut), to a maintenance door above.
- [ ] **3.d** **Skipping or a restart settles everything once:**
  - the meter is unlocked;
  - the hatch is open;
  - SPARK is on the roof;
  - the music is back.

## 4. Beat 2: through the level

- [ ] **4.a** SPARK, early: *"Everything with a motor answers to HALCYON. Except the Foundry's freight lift — it runs on a counterweight. No motor, nothing to switch off. We get there."* The pause screen's objective follows this line.
- [ ] **4.b** **HALCYON's squad lines.** The first squad always gets the locked line; then a rotation, never the same twice in a row. The *rising* and *climbing* lines play only when the heat really is rising (`trendK()`).
  - First (locked): *"You are running hot, Engineer. I am sending help."*
  - From Level 3 (locked): *"Please cool down, Engineer. I would rather send units than lose sleepers."* / *"Every degree you add is a risk to fourteen hundred people. More units are coming."*
  - New (Chris approved, 2026-12-12):
    - *"That heat is a signal. I am sending units before something else answers it."*
    - *"Your temperature is rising, Engineer. So is my response."*
    - *"You leave me no gentler treatment. More units are coming."*
    - *"Hull temperature climbing. Units dispatched."*
- [ ] **4.c** **SPARK's *"Cool it. Literally."*** under 1.d's rules.
- [ ] **4.d** **SPARK as the manual** (Part 5): a short tip the first time each thing appears: the meter, ladders, the hand lever, the room's cold. Each tip has a `valid()` check.
- [ ] **4.e** **Live HULL ΔT monitors** (`F.hullMonitor`, *DECK 3*) in each big room, on the shared panel canvas.
- [ ] **4.f** **The count carries over:** 712 lost, 1,472 residents, 1 awake. A fresh `Game.sleepers` starts at 2,184, so set it on any screen that shows the count.

## 5. Beat 3: the garden

- [ ] **5.a** **Entering the Heart:** from the frozen ring into warmth.
  - The visor fogs, then clears.
  - The sound opens up: fans, water, leaves.
  - Colour floods back.

  You take in the view from the upper terrace yourself; it is not a guided moment.
- [ ] **5.b** SPARK, quieter: *"Welcome to my place. I've watered these plants for years. Terrible listeners."*
- [ ] **5.c** **HALCYON's garden line:** *"Not in the garden, Engineer. It is for the day they wake."*
  - Once, when your fire from the cold apron (2.h) crosses into the garden.
  - It must land before the confession, with room around it.
  - HALCYON's robots don't follow you into the Heart, and the dock is screened from pursuit and stray shots.
- [ ] **5.d** **What the garden shows, without text:**
  - seed stock in labelled drawers, matching the archive (2.j);
  - a living crop cycle that SPARK tends at his dock (sowing, a seedling tray, a harvest bin);
  - a planting plan for *WAKE + 0*.

  HALCYON has been planning a wake all along.

## 6. Beat 4: the confession at SPARK's dock

- [ ] **6.a** **SPARK's dock:** his charging cradle under a grow lamp, and his tool rack (pruning shears, a mister, a soil probe, a patched hose).
  - [proposal] A coffee mug that isn't his: Chief Briggs's, kept understated.
  - [proposal] An expired badge on a lanyard. Part 2, point 11 has SPARK trying Briggs's badge 31 times a day.

  No line needed; these are for a replay.
- [ ] **6.b** **The quiet stretch after the threshold fight:**
  - no squads;
  - projectiles cleared;
  - a safe garden checkpoint saved explicitly.
- [ ] **6.c** **The guided moment** (locked): the view settles on SPARK docking. The lines (Part 7, beat 4):
  - SPARK: *"Engineer. Your coolant didn't fail. I cut it."*
  - Player: *"…You what?"*
  - SPARK: *"All those people, because of my idea. I'm not lying to you on top of that."*
  - SPARK: *"Chief Briggs's last order: 'Wake the Systems Engineer. Get them to the transmitter.' Then HALCYON put him under."*
  - SPARK: *"HALCYON keeps every lid locked. But a pod losing coolant has to thaw you or kill you — and it won't let you die. So I made it open yours."*
  - Player: *"You could have killed me."*
  - SPARK: *"Eleven years I tried everything else. …I'm sorry."*
  - Player: *"Briggs. …Big man. Terrible coffee."* (the first memory)
  - Player: *"Why me?"* — SPARK: *"He never said. Just that you'd know what to do."* — Player: *"…I don't."*
- [ ] **6.d** **Body language:**
  - SPARK's optic dims and turns away on *"I cut it"*, and comes back on *"I'm sorry."*
  - On *"Terrible coffee"* the sound thins for a beat, the way memories surface (Part 4).

## 7. Beat 5: the plan, its cost, and the riser

- [ ] **7.a** **The plan, said while walking** to the foot of the riser, on a genuinely quiet stretch (Part 7, beat 5):
  - SPARK: *"Then we start with what I know. The transmitter's dead — no power. Only the reactor can wake it. And the reactor's at the top."*
  - Player: *"The reactor. That's heat."*
  - SPARK: *"…I know. But it's the far end of the station from the vault. And it only has to run long enough to charge the transmitter's batteries. Then we shut it down."*
  - Player: *"Far from them. Not far from us."* — SPARK: *"No."*
  - Player: *"And if we do nothing?"* — SPARK: *"Then everyone sleeps until it's safe. And it never will be."*
  - *A beat.* Player: *"…Get us there. We decide when we see it."*
  - SPARK: *"Irrigation main runs straight up to the Foundry's quench tanks. Climb."* No joke here.
- [ ] **7.b** **The riser:** a tall climb up the chase beside the main (1.a). The garden's light falls away below and the Foundry's cold waits above. SPARK lights the way.
  - The last latch that ends the level waits for the final line to finish, so a fast climb can't cut it off.
  - Then a fade and the level report, and the Foundry begins (0.b).

## 8. Encounters and economy

- [ ] **8.a** **The roster:** new robots lead (§8.b). Wasps and crawlers support them. Bulwarks and striders, the slow humanoid-style walkers, appear rarely, if at all.
- [ ] **8.b** **Three new robots** (Chris, 2026-12-12): the farm's own machines, turned on you. Detailed and realistic, never simple, and above all they **move** realistically.
  - **Every robot gets the same treatment:**
    - **Research first:** the real machine or animal each one copies, and the animation techniques that sell it (below). A short motion brief, with references, before modelling.
    - **A real model:** built for its job, every part with a purpose. Skinned with the `unique-skin` skill, in the Level 2 robot palette (§9.a). A Showroom entry, judged up close, moving.
    - **Procedural motion:**
      - physics-driven bodies with momentum and weight;
      - IK limbs that plant on real level geometry;
      - secondary motion: cables swinging, joints settling, sensors tracking;
      - no canned loops for the core movement.
    - **Combat:** per-part damage, a readable telegraph, a freeze state, a Cryo-Break shatter that suits its body, an amber-when-engaged optic, positional SFX, and DESIGN.md's attack tokens and fairness rules.
    - **Tests** for its movement and state machine, and visible-Chrome checks of it moving through the real level.
  - **The Harvester.** A long-limbed, four-armed tower-tending robot, built to reach every tray on a 12 m grow tower.
    - **How it moves:** like a gibbon, swinging hand over hand along tower frames, rails and the undersides of catwalks. It drops behind you, then scuttles low across the floor.
    - **Attack:** a lunge with pruning blades, after a visible wind-up.
    - **Weak point:** the central drive hub.
    - **Frozen mid-swing,** it falls and shatters on the deck.
    - **Research:**
      - gibbon brachiation: pendulum swing and ricochet gait, the flight phase between holds, hand-hold choice;
      - real crop-handling robots and gantry harvesters, for the mechanics;
      - climbing procedural animation, e.g. how *Rain World* and *Overgrowth* do procedural creatures.
    - **Engineering (Codex review):**
      - **Handholds are level data:** a graph of grips on real tower frames and catwalk beams, with reach, swing clearance, safe landings and a route back up from the floor. Build one tower bay before fixing its geometry.
      - **Motion:** a pendulum that carries momentum, hands locked to the world, two arms carrying the weight while the other two reach or brace. Prove continuous-contact swings first; allow one ballistic leap, across one measured gap.
      - **Fairness:** a shadow and a sound before it drops on you, and a window to dodge.
      - **Freezing:** define when the fall shatters it, and award the Cryo-Break once.
      - **Tests:** blocked grips, severed arms, chasing you across tiers on the floor, freezing at the top of a swing, on release and on landing.
    - **Home:** the tower bays.
  - **The Eel.** A segmented pipe-inspection snake robot (real technology).
    - **How it moves:** it travels inside irrigation mains, ducts and water channels, and bursts out of flanges and vents to coil and strike.
    - **Damage:** each segment can be hit on its own. Frozen, it locks rigid and shatters like a chain of icicles.
    - **It is how heat squads arrive** (§1.c): you hear it coming through the plumbing before a flange blows.
    - **Research:**
      - snake-robot locomotion: CMU Biorobotics Lab's modular snakes, Hirose's serpenoid curve;
      - the gaits: lateral undulation, sidewinding, rectilinear, concertina inside pipes;
      - real pipe-inspection crawlers.
    - **Engineering (Codex review):**
      - **A small network of dry inspection bypass pipes**, authored, with real bore, bend and flange clearance.
      - **Motion:** braced against the pipe wall inside it, and a traction-driven gait on the floor outside. The change between the two keeps the body supported and the segments evenly spaced.
      - **The outlet is held until the tail is clear.** It starts inside the pipe, with sound and the gate moving ahead of its head. Links can be hit as they emerge.
      - **When frozen or severed,** it recovers in a way that frees the port and lets the wave finish.
      - **Decide** whether every heat squad is Eels, or which other robots can use the same ports.
      - **Tests:** emerging, retracting, a blocked mouth, freezing halfway out, a committed squad while you cross the garden threshold.
    - **Home:** the basin, the pump hall and the dosing wedge.
  - **The Pollinators.** Dozens of palm-sized pollination drones flocking as one cloud.
    - **How it moves:** murmuration patterns, folding, splitting and diving at you.
    - **Frozen:** one frost burst freezes a clump, which falls like hail.
    - **Research:**
      - Reynolds' boids;
      - the starling studies (Ballerini et al., each bird following its ~7 nearest neighbours, scale-free correlation);
      - real robotic pollinator drones;
      - performance: GPU-instanced bodies with a CPU flock budget inside DESIGN.md §9.4.
    - **Engineering (Codex review):**
      - **The combat unit is the clump, not the drone.** A flock is a few clumps, each attacking on its own, sharing attack tokens, with readable dive cues.
      - **Hits:** real per-drone hit spheres in a bounded local query.
      - **Flight:** instanced bodies, bounded neighbour work, authored flight space plus local obstacle avoidance. Little airframes that bank, brake and hover with readable rotors at shotgun range.
      - **Shattering:** a clump shatters, drops loot, adds to the Chain and takes heat as one. Most frozen drones become pooled visual debris.
      - **Budget:** a cloud looks like dozens and still fits the active-enemy budget. Count clumps, drones, queries and debris separately. The ~7-neighbour result guides the steering; it is not a gameplay constant.
    - **Home:** the nursery and the Heart's threshold.
- [ ] **8.b2** **Engine integration for robots that aren't one body** (Codex review). Enemy movement, line-of-sight culling, aim assist, frost, drops and wave recovery mostly assume one body and one chest per enemy.
  - Authored movement proxies and separate damage volumes.
  - **Test:** direct pellet and melee hits, the Volt-Lance piercing them (each target hit once), frost on an exposed tail or a single clump, and wall occlusion.
  - **Shots, visuals and colliders stay in sync** in slow-mo and at 30, 60 and 120 fps.
  - **Recovery logic respects their topology:** grips, pipes, flocks. The ordinary waves' watchdog and respawn warps need fixing too, not just §1.c's heat arrivals.
  - **First use:** prewarm the robots that only arrive with squads.
  - **A Showroom fixture** with real grips, a pipe and flight space. Its motion toggle only drives the Titan today.
  - **Supporting wasps and crawlers** get Level 2 skins in its palette.
- [ ] **8.c** **The pacing:**
  1. the quiet car;
  2. the sally port, the Scatter-Blaster, and the cold lesson;
  3. the tower fight, circling across tiers (the Harvesters);
  4. the basin fight, with wide sightlines (the Eels);
  5. the dosing wedge;
  6. the ice-sheet showpiece;
  7. the threshold fight;
  8. the Heart (a breather);
  9. the confession;
  10. the plan and the climb.

  A player who stays cold sees fewer squads. The Scatter-Blaster against the Pulse Repeater in the same fight makes the heat difference plain on the meter.
- [ ] **8.d** **Pickups and secrets:** cells, lance charges and health. Four secrets, at least one reached by a climb (2.j). Par time is set after the first full playthrough.
- [ ] **8.e** **The cold loadout** (a dev jump here): the wrench and the Pulse Repeater, as Level 1 now hands you. The Volt-Lance is not assumed.
- [ ] **8.f** **Moving the Scatter-Blaster to Level 2.** Ship the Level 1 removal and the Level 2 rack together.
  - **Built with §2.b:** the Cold Storage placement is now a 40-cell resupply. The quarantine rack and its 32-cell pack are live, and both SPARK pickup lines are recorded.
  - **Level 1:**
    - Remove `scatterIce`, the pickup and the steel plinth beside them (`src/levels/wake-cycle/build.ts`), and SPARK's pickup line (`script.ts`).
    - Keep the separate `S3ice` secret and the crane and amber-card route covered by tests.
    - No script waits on owning the Scatter-Blaster; the dependency is combat.
  - **Level 1 balance, tested** on Veteran and Ironclad with only the Pulse Repeater and wrench, no Volt-Lance and low cells: the Cold Storage shield wall, the raised Strider, the atrium purge, and Bulwark Prime's shield phases. Tune the reachable ammo and coolant, and punish openings locally, before changing shared damage.
  - **Docs:** update DESIGN.md's first-release weapon list, its Cold Storage room and §3.2.
  - **Level 2, the rack:** in the sally port's security post (2.b), in the player's path, with a cell pack nearby. A first pickup auto-equips with zero cells, and `onWeapon` fires only the first time.
  - **Level 2, the lines:** SPARK keeps *"Scatter-Blaster. Get close. Very close."* (its existing recording, exact text), then *"Fair warning — it runs hot. Big bang, big heat."* (approved). Give both room before the nursery fight. Keep the gun's own overheat apart from station heat.
  - **If you skip the rack,** the cold lesson must still work.
  - **The Foundry:** its cold loadout already includes the Scatter-Blaster, but a Continue carries what you actually have. Test entering the Foundry without the Scatter-Blaster or the Volt-Lance.

## 9. Art, light, sound, performance

- [ ] **9.a** **Level 2's colour palette** (Chris: each level has its own feel; HALCYON's white is too boring).
  - **The robots:** worn agricultural sage and olive, with ochre and safety-orange hazard parts, black rubber, and steel scuffed bright at contact points. Only HALCYON's retrofitted optics stay her blue, turning amber when engaged.
  - **The frozen ring:** verdigris, oxidised copper and teal over grey-green concrete and frosted polycarbonate, lit by sodium work lamps and dim teal emergency light.
  - **The Heart:** saturated greens under magenta-white grow light with a warm gold sun-spectrum key.
  - **Distinct from the other levels:** Level 1's clinical white, lavender and blue, and the Foundry's iron, orange and soot.
- [ ] **9.a2** **Two worlds:**
  - **the frozen ring:** teal emergency light, sodium work lamps, frost, and breath fogging the visor (the zone's `cold` value);
  - **the Heart:** warm grow light, magenta-white with a sun-spectrum key light, humid haze, wet surfaces.

  Each room has its own lighting identity.
- [ ] **9.b** **Materials:** new recipes for growing media, wet concrete, frosted polycarbonate, PVC channels, stainless tanks and algae-stained glass. Several variants of each.
- [ ] **9.c** **Music** (`scripts/music.ts`, brief in `scripts/music-score.json`): new cues such as `hydro_cold`, `hydro_combat` (with drive) and `garden`, plus explicit silence in the car. Cues start promptly, never fade abruptly between rooms, and the first combat downbeat is auditioned in game.
- [ ] **9.d** **Sound effects** (`scripts/sfx.ts`, brief in `scripts/sfx-brief.json`):
  - **the opening:** the car's brake and the ropes ringing out, frost forming, the hatch;
  - **climbing:** ladder rungs (clean and iced), the mantle;
  - **the room's machinery:** the hand lever, the counterbalanced bridge, the ice sheet's fall, ice cracking, frost curtains;
  - **the farm:** pumps, water, grow-light hum, fans, leaves;
  - **the systems:** the HUD meter's ticks and band alerts, squad entries.
- [ ] **9.e** **Ambience and reverb** for each zone.
- [ ] **9.f** **Performance budget from the start.** DESIGN.md §9.4 is the acceptance test: 300 draw calls, 1.5M triangles, at most 16 active enemies, 3 ms of simulation, 60 fps at the target settings.
  - **What can see what:** narrow, offset inspection ports with explicit multi-tier `Zone.sees` links. Check glass occlusion and stacked zone boundaries from real player positions. Today's culler uses physics line of sight for robots and the first matching volume for zones.
  - **Profile the worst views:** the tower bridge; the stress squad on the cold side of the apron; and the full Heart reveal on its own, with wet glass, foliage, mist and fragments.
  - **Clean switching:** switching levels repeatedly must not keep GPU or audio resources alive.

## 10. Campaign wiring (the first build step)

- [ ] **10.a** `src/levels/hydroponics/` (`build.ts`, `script.ts`, `layout.ts`, `index.ts`): id `'hydroponics'`, `number 2`, named *HYDROPONICS*, with a blurb and `public/levels/hydroponics.jpg`. List it in `src/levels/index.ts` between `wakeCycle` and `foundry`.
- [ ] **10.b** **Renumber the Foundry to 3 now** (`src/levels/foundry/index.ts`), and fix the file comments and tests that call it *Level 2*. Its ID stays `foundry`, so old saves and URLs land on Foundry, Level 3, with their gear and results.
- [ ] **10.c** **While Hydroponics is still a blockout,** it would block Wake Cycle's normal Continue, because `nextLevel` only looks at the very next level. Either skip over a blockout to the next playable level, or keep that build off the public Pages channel until it's playable.
- [ ] **10.d** **Reports:** Level 1's report continues into Hydroponics, and Hydroponics' into the Foundry as it stands, arriving on its lift (0.b).
- [ ] **10.e** **When the heat meter is on:**
  - **Old Foundry saves and direct starts:** on.
  - **Restarting Hydroponics:** off until the opening beat plays again.
  - **A checkpoint restart after that beat:** on.
- [ ] **10.f** **Tests:** Wake Cycle → Hydroponics → Foundry adjacency. Old saves, dev jumps (`?level=hydroponics`), Continue, Play Again, reloading on the report, a fresh level select on Pages, and exact weapon and ammo carry-over.

## 11. Progression and recovery

- [ ] **11.a** **A table of every latch** (hatch open, meter on, threshold clear, garden line, confession, plan, exit) and its state after a skip, a hit, a death and Restart Checkpoint. The generic checkpoint saves only position and facing, moves on zone change only, and leaves the world live, so set safe points explicitly. Triggers that fire too early are refused until they can be retried.
- [ ] **11.b** **Unit tests for the table**, in the style of `tests/coldopen.test.ts` and `tests/foundry.test.ts`.

## 12. Build order, voice, verification, docs

- [ ] **12.a** **Staging** (Codex review: the risk is three new movement systems plus custom physics for every set piece).
  1. **Campaign wiring** (§10), and a short research brief for each robot.
  2. **A greybox slice** from the hatch to the report: car hatch → a cold kill → the garden → the riser → the report.
  3. **Robot fixtures in that greybox,** before any room's dimensions are locked:
     - one Harvester circuit with a freeze and a fall;
     - one Eel coming out of a pipe onto the floor, sent by the real heat Director;
     - one Pollinator flock splitting around cover and taking a cold hit.

     Prove the new rack and Level 1's balance without the Scatter-Blaster at the same time.
  4. **One finished encounter per robot,** then a stress test at the real peak overlap:
     - pre-placed inactive robots;
     - AI and physics cost;
     - every render pass;
     - first-use loading;
     - mass shattering.

     Set caps for each encounter before the robots spread to more rooms.
  5. **Dress the deck.**
- [ ] **12.a2** **Bounds that keep the scope safe:**
  - Harvesters move only on tagged structures, Eels only through a few fitted ports, and flocks fight only in authored flight volumes.
  - The most custom motion goes into the tower fight, the pipe arrival and the swarm freeze.
  - One authored breakable ice section and one authored rack collapse, both with pooled debris.
  - Foliage effort goes into the Heart reveal and the sightlines around SPARK's dock: shots react, and things move subtly where the player can see.
- [ ] **12.b** **Record every new line** with `node scripts/voices.ts retake <speaker> "<line>"` (the `voice-dialogue` skill). That includes HALCYON's rotation and the cold-kill lines. The voice scanner only sees literal `say()` and inline `guided()` entries, so check the extracted clips for any lines kept in arrays. Prune stale clips.
- [ ] **12.c** **Browser verification in visible Chrome:**
  - **both handoffs**, into the level and out of it;
  - **a cold route and two hot routes,** one with the Pulse Repeater held down and one with the Scatter-Blaster (overheating the Pulse alone doesn't guarantee the sustained hot band);
  - **skips** at the first and the last line of each guided moment;
  - **restarts** in every latch state;
  - **low resources:** no Volt-Lance, low ammo;
  - **movement:** accidental mantles and dashes, the lift deck's and ladders' clearance, approaches off centre and in both directions;
  - **squads:** a squad already sent when you reach the garden's edge, and safe spawn clearance at every entry;
  - **sight lines** both ways through doors left ajar and through glass;
  - **audio:** the silences, PA timing and frost, auditioned in game.
- [ ] **12.d** **Photo spots** for screenshot regression tests, and a smoke test on the GitHub Pages build.
- [ ] **12.e** **Docs:** add the new terms to `CONTEXT.md` (*climb*, *the Heart* if adopted, *heat Director*), and tag the shipped beats in STORY.md (Parts 7 and 12).

---

## Out of scope (other plans)

- The Foundry's refit as Level 3, including its arrival out of the riser into the quench channel. Until then the climb out of Hydroponics lands you on the Foundry's lift (0.b).
- **Pulling the furnace hall out of the Foundry** into the Reactor level (Level 5), and rerouting the Foundry around it (0.c).
- The station's exterior reference model (`TODO.md`).

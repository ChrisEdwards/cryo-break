# Level 1 (WAKE CYCLE): refit to the story

`docs/STORY.md` is the source of truth. This file only breaks the work into steps so we can refine it. Sources: Part 7 *Level 1 — WAKE CYCLE: the script* (beats 1–8 below), Part 9 *Level 1 changes needed*, Part 5 *guided moments*, Part 6 *station heat*, Part 7 *The count*.

Groups are in build order: each one rests on the ones above it. Within a group the items are mostly independent.

---

## 0. Decisions (Chris, 2026-12-10)

- **0.a** **After Level 1, keep continuing into the Foundry for now.** The game stays playable end to end. Renumbering (Hydroponics = Level 2, Foundry = Level 3) and the "LEVEL 2 — HYDROPONICS" end screen wait until after the Foundry refit.
- **0.b** **The Spire Lift goes straight to Hydroponics.** It passes no landings. The shaft is cut down to one short climb toward a single landing, *DECK 3 · HYDROPONICS*, and HALCYON stops it just short (in Level 2).
- **0.c** **Level 1 fades out mid-climb** after HALCYON's *"There is no one to call, Engineer."* Each level is its own scene, so there's a load and the level report between them anyway; Level 2 opens with the jolt of the stop.
- **0.d** **Propellant tanks:** the bodies are thick-walled and only ping and spark when hit. The only weak point is the vent valve on the tank under the crane.
- **0.e** **The atrium impact fires the way the purge does today:** on walking into the atrium's trigger area with the amber card. No minimum delay after the fireball. The atrium doors seal at the impact (emergency bulkheads after a hit), so you're held in the atrium through the 712 sequence and the purge.
- **0.f** **Cut SPARK's *"Gate's down. Hold on to something — it's a long way up."*** *"Up we go…"* replaces it.
- **0.g** **No glint on the lift ride** (cut from STORY.md, decision 139): no window in the shaft, no guided moment on the lift.

---

## 1. Engine groundwork (level-agnostic, in `src/game/`)

Everything later needs these. Each is reusable by Levels 2–8.

- [x] **1.a** **The player as a speaker.** Done: `'player'` speaker (`SPEAKERS` in `src/audio/lines.ts` is the one list), subtitles and comms log labelled **YOU** in warm off-white, no radio chirp or PA tone, his own in-helmet audio chain (close-mic warmth, visor reflections, dead centre, ducks everything a little harder), a speech-engine fallback voice that never borrows SPARK's, tests. Extra: **visor breath**: his breath fogs the inside of the visor in step with the loudness of his voice, lingering in cold zones (`cold` on a zone; tuning `visor`).
- [x] **1.b** **Cast the player's voice.** Done: the ElevenLabs library voice *Chuck Miller — Deep, Raspy, American* (Chris, 2026-12-10), in `scripts/voice-cast.json`. Designed voices were tried first and dropped: saved, they lost the gravel their previews had. Hoarse only in the cold open (STORY.md decision 141): the direction sits on his two cold-open lines in `DIRECTION`, `scripts/voices.ts`. In game his voice is direct speech: warm, full-range, close, never radio-coloured. Tools added to `scripts/voices.ts`: `library` (search, preview and cast real recorded voices), `try` (record any line with its direction, optionally on another model), `audition --from` / `--append`. Added to the ElevenLabs account (My Voices).
- [x] **1.c** **Guided moments.** Done: `game.guided(target, lines, opts)` (`src/game/guided.ts`, pure and tested; tuning `guided`). Letterbox to 2.39:1 with the gameplay HUD fading under it and subtitles moving into the lower bar; a minimum-jerk head turn the short way round (yaw leads, pitch trails, a slight bank, a few % zoom on the hold) that tracks moving targets; the mouse nudges the view on a soft leash; lines start as the view lands and the hold lasts until they end; hold Space to skip (a tap does nothing, a key already held doesn't count; the key fills as you hold), cutting the moment's lines; robots hold fire; a real hit hands control back (lines play on), death ends it; moments queue and chain with the bars kept up; the weapon lowers out of shot. `onEnd(reason)` is where a script settles the scene's end state, so a skip never leaves it half-done. Restraints (`src/game/control.ts`: `move` / `look` / `act`, stacked by owner) hold the player back. Dev: `__cryo.guide()`.
- **1.d** *Folded into 3.a* (Chris, 2026-12-10): look but don't move is built where it's first needed, the cold open.
- [x] **1.e** **Hidden station heat.** Done: `game.stationHeat` (`src/game/heat.ts`, pure and tested; tuning `heat`). A two-compartment hull model: each burst spikes a fast *plume* that fades in seconds and leaves part of itself *soaked* into the hull, which radiates away over minutes (waiting barely moves it). Raised by every player shot (the wrench makes none; pulse < scatter < lance < Nova per point of damage, so the same fight leaves the hull at ≈0.33 with the Pulse Repeater and ≈0.8 with the Nova), Pulse Repeater venting, Nova blasts, cook-offs, hot kills (burning wrecks), satellite strikes and the Foundry's lit furnace (a continuous emitter). Lowered by freezing, Cryo-Breaks and coolant canisters, straight out of plume and soak: one wasp Cryo-Break sheds more than a minute of hiding (a test holds Part 6's rule). Robots' own fire makes none (no runaway loop). Exact at any frame rate; a sensor lag so readouts curve; bands (cold / warm / hot / critical / over) with hysteresis and `onBand` listeners; `blame()` per source for SPARK's lines; `follow()` for Level 5's reactor; `reading()` in kelvin, `trendK()`, `history()` and labelled `markers()` ready for 1.f. Dev: `__cryo.heat()` toggles a live graph (or `?heat`), `__cryo.heat(0.9)` sets it. Decided (Chris, 2026-12-10): robots' fire makes no heat; each level starts cold (revisit when building Level 2's opening).
  Extra: **hull ticks** (`src/game/hullticks.ts`, tuning `heat.ticks`): the only thing the player perceives of the heat in Level 1 besides the screens. Fast changes in heat load stress into the metal, which lets go in small positional metallic ticks on real walls and ceilings around you, a cluster that thins out over seconds (duller as it expands after a Nova shell, crisper as it contracts after a Cryo-Break); a strike or the fireball makes the whole structure groan once. The hull's slow drift stays silent. Audition: `__cryo.heat(0.6)` then `__cryo.heat(0)`.
- [x] **1.f** **A live HULL ΔT screen.** Done: `src/render/hullscreen.ts` (tuning `hullScreen`, tests). Place one with `F.wallScreen(b, x, y, z, yaw, 'hullDT', w, 'DECK 2')` or a desk `F.terminal(..., ['hullDT', …], { deck: 'DECK 2' })`; the static atlas screen is gone (the id now always means the live one). It shows the deck, a status chip (NOMINAL → ELEVATED → HIGH → CRITICAL → OVER RANGE) and a crossfading colour theme per band, the reading in K with its trend, two minutes of history pre-filled with the cold years' noisy baseline and scrolling smoothly against station time (carried on from the cold open's 03:12), auto-ranging in steps 0.25–4 K, tagged events (DET, CRYO, IMPACT…), the band scale and the signature limit, the directive (*HOLD THERMAL OUTPUT AT ZERO* when cold) and, once warm, the SOURCE in station terms (SMALL-ARMS FIRE, DETONATION…). A panel shader gives scanlines, a refresh roll, grain, an alarm wash when critical and interference tearing on a strike or the fireball; cover glass catches reflections. One canvas per deck shared by all its screens, redrawn at 12 Hz only while one is in view (≈0.06 ms a draw). The Foundry's five Deck 6 screens are live now. Dev: `__cryo.hullScreen('DECK 2')` puts one in front of you.
- [x] **1.g** **An impact without a breach.** Done: `impact(game, { origin, bulkheads, onImpact, onSettled })` (`src/game/impact.ts`, tuning `impact`, tests). `far` (default): it lands on another section and comes through the frame. You get a concussion, the deck jumping (you're thrown toward the hit), hearing swimming for a moment, the station wobbling (a slow, wandering lean of the camera), high-bays swinging as real pendulums with their cones and shadows sweeping and creaking at each turn, a brownout (dark, then banks clacking back on, some lamps faulty from then on, some shorting out for good in sparks), dust and rime sifting off the ceiling, conduit spark showers, a cracked line venting, structure groans, the impact klaxon, and bulkheads dropping shut under rotating red beacons (`game.seal` / `game.unseal`). The strike now composes it and adds only the breach. High-bays are built as separate swinging pieces. New recorded SFX: `impact_far`, `structure_strain`, `debris_rain`, `power_drop`, `power_restore`, `bulkhead_slam`, `impact_klaxon`, `fixture_short`, `lamp_creak`, each with a synth fallback. Dev: `__cryo.impact()`, `__cryo.impact(0.5)`, `__cryo.impact('near')`, `__cryo.impact({ bulkheads: [...] })`, `__cryo.unseal()`.
- [x] **1.h** **A live sleeper board.** Done: the count is a model, `game.sleepers` (`src/game/sleepers.ts`, pure and tested; tuning `sleepers`): 2,184 pods in 12 bays of 182, yours (2-07) awake with 2-08 and 2-09 beside it. `lose(712)` takes the pods nearest a point in the far bays (bay 2 always spared), a ragged blob the same every play, their telemetry dropping out as a wave over 6.5 s (a slow start, an avalanche, a long tail of stragglers) with the count falling one pod at a time; `sleep()` is the ending (AWAKE 1 → 0, IN CRYOSLEEP up by one); a respawn mid-drop lands the rest. Every vault screen draws from it (`src/render/sleeperboard.ts`, tuning `sleeperBoard`): the atrium board (RESIDENTS, AWAKE, IN CRYOSLEEP, the ▼712 VITALS LOST delta with its station time, a vault map of every pod, per-bay counts or NO SIGNAL, a state footer), the side walls' occupancy maps (now live, so they lose the same third at the impact, as 6.b wants) and the pod bay's status terminal (`'status'` is now always the live one). Digits roll like an odometer; the pods are a data texture drawn by the panel shader, each with a slow cryo heartbeat, yours amber with a lub-dub and a sonar ping; lost pods flash white-hot, cool to red, end as dark sockets. The panels follow the room's power: an impact's brownout kills them, and they boot and resync bay by bay. Soft synth sounds at the board (`board_alert`, `board_tick`, `board_settle`, `board_boot`). The HULL ΔT shader is shared (`src/render/panelfx.ts`). Dev: `__cryo.sleepers('drop' | 'look' | 'sleep' | 'wake' | 'reset' | 'power')` (`'look'` previews 6.d's guided moment), `__cryo.board('halcyon' | 'pods' | 'status')` puts one in front of you (the ending's vault has no board yet: place one with 3.f).

## 2. On-screen text fixes (cheap, independent; can go anytime)

All in `src/render/materials/atlas.ts` and `src/render/screens.ts` unless noted.

- [x] **2.a** Done with 1.h: the board and the status terminal both read the live count. **Sleeper board:** "RESIDENTS IN CRYOSLEEP 2,184" contradicts "AWAKE 1". Show *RESIDENTS 2,184* and *AWAKE 1* separately (Part 9). Same check on the pod bay's `status` screen (it already says RESIDENTS / AWAKE; keep it consistent).
- [x] **2.b** Done. **Thaw Corridor ACCESS DENIED screen:** replace *ATTEMPTS TODAY: 31* with *LAST ATTEMPT: CYCLE 0014* (Part 9), so the barricade beside it reads eleven years old.
- [x] **2.c** Done: the live status terminal reads *WAKE REQUESTS · "WHEN SAFE"*, QUEUED 1,204, GRANTED 0. **1,204 queued wake requests** stay on the `status` screen (residents who asked to be woken "when it's safe"); check the wording supports that reading.
- [x] **2.d** Done. **Rename Okafor to Briggs** on the roster and the crew log (Part 9; Part 4 has *Chief T. Briggs*).
- [x] **2.e** Done: the crew log is Chief Briggs's, dated in cycles (wake day 0012 came and went; HALCYON: *"It is not safe to wake them."*, true, where *"not yet rested"* was a lie; the spire sealed at 0014, matching the barricade); the roster lists the night watch with Briggs as CH ENG, and you below it as *+ POD 2-07 NOT ON ROSTER · UNSCHEDULED WAKE* (you worked in the other half; no reveal); Halversen's order is dated CYCLE 0031 (she lasted months longer); her note and the `fault` screen already fit. **Recheck every screen against Part 2 (the truth):** the crew log ("Only 4 of us left", "It sealed the spire", days 14–16: does it fit Briggs trying to wake the player and being frozen?), the roster (the player as "POD 2-07 ENG" when they're the Chief Systems Engineer from the military half), the sedation order, Halversen's note, the `fault` screen.
- [x] **2.f** Done (neither is placed in the level yet; they're right for when 8.b does). **Spire Lift text:** the `lift` screen ("DESTINATION: FOUNDRY") and the `spire` sign ("FOUNDRY ACCESS") to read *DECK 3 · HYDROPONICS*.
- [x] **2.g** Done: the atrium oculus showed a gas giant's limb; it's now stars and a galaxy band with soft dust lanes. The pod window is frost only; the lift shaft has no window (0.g). **No Earth anywhere** (Part 5): confirm nothing in Level 1 shows a planet (pod window, skies, any backdrop).

## 3. The cold open (beat 1)

`src/levels/wake-cycle/script.ts` (`start`, `updateIntro`, `onPodBroken`), `src/game/game.ts` (pod glass).

- [x] **3.a** **Look but don't move** (was 1.d): the camera is yours, but you can't move, jump, dash or swing until *THAW COMPLETE*. Hold it with `game.restraint.hold('thaw', ['move', 'act'])`, release it at *THAW COMPLETE* (the restraint mechanism from 1.c; not a guided moment: STORY.md says the camera stays yours). Give trying to move a cue so it reads as held, not broken (e.g. the restraints straining, a small shake, *THAW IN PROGRESS* flashing on the pod screen). The glass **can't be broken** until then: no "CLICK — STRIKE THE GLASS" prompt, no damage to `podGlass`. Then move the Foundry lift arrival (`arrival()` in `src/levels/foundry/script.ts`) and the Spire Lift ride off the old `inputEnabled` / `carried` flags onto restraints too.
- [x] **3.b** **Live pod screen:** *COOLANT FAULT · THAW IN PROGRESS · LID RELEASE: LOCKED* flips to *THAW COMPLETE* at the end of the dialogue (the `pod` screen is a static texture today).
- [x] **3.c** The new order: SPARK *"Engineer? Engineer, can you hear me? Your pod's coolant has failed."* (kept) → Player, hoarse, *"…Yeah. I hear you."* → HALCYON *"Pod two-oh-seven reports an unscheduled wake. Please remain still. A unit is coming to assist you."* (kept, but **moved**: today it plays after you break out) → Player *"…Who's 'Engineer'?"* → SPARK *"You are. Thaw fog — it scrambles the memory. It comes back, a piece at a time."* → *THAW COMPLETE*, control returns → SPARK *"I can't open it from out here. You'll have to break the glass yourself."* (kept).
- [x] **3.d** **Remove** the *"…Or that. That works."* fallback (you can no longer break the glass early).
- [x] **3.e** Keep the wrench tutorial and HALCYON's *"Hold still, Engineer. This will not hurt."* as the Wasp drone arrives (kept).
- [x] **3.f** **Pods 2-08 and 2-09 beside yours,** holding your wife and daughter, frosted over and unlabelled (Part 9). Today the player's pod stands alone at the front of the bay and the rows start at z −5; the bay layout needs a change so two occupied pods stand right next to 2-07. Keep it buildable for the ending, which comes back to this vault.

- **Section 3 done** (2026-12-10). The cold open (`coldopen.ts`): you wake lying back at 50° in a reclined cryo-stasis unit (model from `reference-images/cryo-pod.jpeg`, built in `cryopod.ts`: shell panels with seams, gunmetal caps, hinges, latches, a manual-release box, braided hoses, rams, a vitals tablet on an arm, decals; the sleepers a shadow behind dense frost). Restraint `'thaw'` holds move and act; trying to move strains the restraints (a jolt, a creak, the pod screen's *MOTION DETECTED · REMAIN STILL*). The five lines play in the new order, the thaw bar fills, *THAW COMPLETE*, and the capsule rises upright on its rams (hydraulics, vapour, an overshoot and clank), the lap bar swings up, then SPARK's *"I can't open it…"*; the glass takes no damage before that (a dull knock instead). The live pod screen is `'pod'` (`src/render/podscreen.ts`): it rides the capsule inside and sits on the tablet outside. The pod bay was rebuilt (`podbay.ts`): a vaulted nave on a raised dais with 2-08 and 2-09 either side of yours (frosted, unlabelled, `podVitals` screens), six pods along the side daises, a coolant trench under grating, and glazing onto **the stacks** (`stacks.ts`): terraced banks of instanced pods for bays 1 and 3 whose canopies and status beads follow the count (lost pods flash and go dark), gantry cranes working the runways, and ground fog (boil-off) on the daises, in the trench and in the wells. S1 is a bridge from the west hatch to rank 2's walkway. The Foundry lift arrival and the Spire Lift ride now use restraints (`'arrival'`, `'lift'`, `'exit'`); `inputEnabled` / `carried` are gone. Dev: `__cryo.thaw()` skips the cold open. Voice: three new lines (both player lines and SPARK's *"You are. Thaw fog…"*) need recording (9.a); `node scripts/voices.ts prune` drops stale clips offline.

## 4. Through the level (beats 2–3)

- [ ] **4.a** Keep HALCYON's *"Every one of them is sleeping peacefully…"* and *"Surgical theatre sealed…"* (kept).
- [ ] **4.b** **Place HULL ΔT screens** in Level 1 (pod bay, Thaw Corridor, atrium, Cold Storage), live from the hidden heat, so they visibly climb as you fight. Deck label *DECK 2*; see 1.f for the calls.
- [ ] **4.c** **HALCYON's first warning,** once, after your first real fight in the atrium: *"You are the warmest thing aboard, Engineer. Warm things are easy to see."* Fire it when the `atriumIntro` wave is cleared (add an `onDone` event to it in `build.ts`).

## 5. Cold Storage: the crane and the fireball (beat 4)

The biggest piece of new work. `build.ts` zone E (Cold Storage), `script.ts` `enter_E`.

**Geometry and props**
- [ ] **5.a** **Remove the old route to the card:** the grav-lift → pod tops → crane-platform hop, and the amber card on that platform. Otherwise the player skips the puzzle. (Keep the grav-lift only if it leads somewhere else.)
- [ ] **5.b** **The crane:** an overhead crane on a rail high over the ice, with an enclosed **cab** holding the amber card, visibly frozen to its rail (heavy rime on the rail and brakes). Label: *CRANE 2*.
- [ ] **5.c** **The crane console,** used by walking up to it (like the Foundry's ignition console). First time: motors whine, the crane shudders and sheds frost, nothing moves; the console reads *CRANE 2 · BRAKES ICE-LOCKED*. After the fireball: it works.
- [ ] **5.d** **Orange propellant tanks** (liquid oxygen / liquid hydrogen dewars). Clearly distinct from the existing coolant canisters, and check the orange-red cryo cassettes in this room don't read as the same thing. At least one stands under the crane with a **vent valve** that a wrench hit or a shot knocks open (like the Foundry's breakers). Tank bodies only ping and spark when hit; the vent valve is the one weak point.
- [ ] **5.e** Optional dressing: a −60 °C readout or sign, and a hazard placard on the tanks (*PROPELLANT*).

**Effects**
- [ ] **5.f** **Venting:** a hiss and a white vapour cloud that pools low across the ice under the crane and lingers.
- [ ] **5.g** **Ignition:** shooting into the cloud sets off a fireball. Big, hot and loud; it blows the rail ice off in steam. Damage the player if they're in it (SPARK said "back off"). Should enemy fire ignite it too?
- [ ] **5.h** **The heat spike:** the fireball pushes the hidden heat (and every HULL ΔT screen) off the scale. This is the heat that is "seen".
- [ ] **5.i** **The crane runs:** it travels down its rail and lowers the cab to the east gantry; the card is taken from there.

**Script (the try, fail, solve loop)**
- [ ] **5.j** On entry: SPARK *"It's minus sixty in here. Watch the ice — and the canisters."* (kept), then *"Orange tanks are propellant. Don't shoot those."*
- [ ] **5.k** SPARK *"There — the amber keycard. In the crane cab, up top."* plus the objective marker on the cab (replaces today's *"…up on the crane platform. Find a way up."*). Probably after the `coldA` waves, so the puzzle isn't buried in the fight.
- [ ] **5.l** **Guided moment:** the crane console failing (Part 7, *Guided moments*).
- [ ] **5.m** SPARK *"It's frozen to its rail. That ice needs heat — a lot of it."* → *"Okay. I know what I said about the orange tanks. Knock the vent open on one under the crane — then back off and light the cloud."*
- [ ] **5.n** On the vent opening: HALCYON *"Please do not do that. It will be seen."*
- [ ] **5.o** On taking the card: Player *"Good boy, SPARK!"* → SPARK *"Come on, I'm not a dog!"* → Player *"No. You're way better than that."* → SPARK *"Amber door, command dais. Back to the atrium."* (replaces today's `onCard('amber')` line).
- [ ] **5.p** Update `objective()` for each step (find the card, the crane is frozen, vent a tank, light the cloud, take the card).

## 6. The walk back and the atrium impact (beats 5–6)

`script.ts` (`lockdown`, `startLockdown`, the core array), `build.ts` (atrium triggers and the `purge` wave).

- [ ] **6.a** **The walk back:** HALCYON, very quietly, *"It has been seen."* once you leave Cold Storage with the card. Needs a quieter delivery than her PA lines (the recording, a mix setting, or both).
- [ ] **6.b** **The impact,** on walking into the atrium trigger with the card, as the purge fires today (no minimum delay): the breach-free strike from group 1, with the atrium doors sealing as emergency bulkheads: a lurch, swinging lights, alarms. **A third of the core array goes dark** (today the whole array dims only after the boss) and the side walls' occupancy grids lose a third of their lit cells.
- [ ] **6.c** SPARK *"That wasn't us. That came from outside."* → HALCYON *"Seven hundred and twelve."* → Player *"Seven hundred and twelve… what?"*
- [ ] **6.d** **Guided moment:** the view turns to the sleeper board as it drops from **2,184 to 1,472**, with SPARK: *"The board. It read twenty-one eighty-four. Now it reads fourteen seventy-two. Engineer… something just killed seven hundred and twelve people."*
- [ ] **6.e** HALCYON *"Your fire was seen. They will not wake."* → *"You have been given every opportunity to rest. I am withdrawing that option."* (kept) → the purge.
- [ ] **6.f** **Reframe the purge as coolant flooding the atrium to cool the station:** venting coolant, rolling cold fog, frost creeping on surfaces; the boss's coolant canister drops are part of it. Today it is a red-lit "PURGE PROTOCOL" lockdown; consider a toast like *COOLANT PURGE*.
- [ ] **6.g** **Music** for the impact and the board: probably silence or a sting under the dialogue, then the purge cue.
- [ ] **6.h** Re-sequence today's trigger: the `lockdown` trigger currently starts the purge straight away; it should start the impact sequence, and the purge (`lockdown_go`) waits for the dialogue or the skip.

## 7. Bulwark Prime (beat 7)

- [ ] **7.a** Replace HALCYON's death line *"Noted."* with *"You were always my most difficult patient."* (`onEnemyDeath` in `script.ts`). Keep SPARK *"Shutters are opening. The lift — go!"* (kept).
- [ ] **7.b** Check the core array's state after the boss still makes sense, given a third went dark at the impact.

## 8. The Spire Lift (beat 8)

`spirelift.ts`, `build.ts` (`SPIRE` and the zone G geometry).

- [ ] **8.a** **Remove the Foundry landing and the loader's silhouette** waiting in it, and SPARK's *"…That's the foundry loader…"* line: the Titan's cameo moves to Level 3's hoist-house window.
- [ ] **8.b** **One short climb straight to Hydroponics:** remove the three landings it passes today, shorten the shaft, and give it a single landing above, *DECK 3 · HYDROPONICS*. Update `SPIRE` in `build.ts` and the ride timing in `spirelift.ts`.
- [ ] **8.c** SPARK *"Up we go. Get you to the transmitter, call Earth — and everybody goes home."* (replaces *"Gate's down. Hold on to something — it's a long way up."*)
- [ ] **8.d** HALCYON *"There is no one to call, Engineer."* (replaces *"Nothing up there but furnaces and cold…"*).
- [ ] **8.e** Fade out mid-climb after *"There is no one to call, Engineer."* and finish the level; the report then continues into the Foundry (for now).

## 9. Voice, tests and a full play-through

- [ ] **9.a** **Record** every new and changed line: `node scripts/voices.ts record` (Part 9). The player's lines need the new cast from group 1.
- [ ] **9.b** **Remove clips** for lines that no longer exist (*"…Or that. That works."*, *"Noted."*, the old lift lines, the old amber-card lines) if the voice script doesn't prune them itself.
- [ ] **9.c** **Tests:** `tests/lines.test.ts` (player speaker), `tests/spirelift.test.ts` (new climb height), `tests/zfight.test.ts` (new Cold Storage, pod bay and shaft geometry), plus anything in `tests/level.test.ts` or `tests/campaign.test.ts` that assumes the old flow.
- [ ] **9.d** **Play it start to finish** and check: you can't move or break the glass during the cold open; the crane can't be bypassed; every guided moment can be skipped by holding Space; no hint plays after you've already done the thing (`valid()` checks); the objective text is right at every step.
- [ ] **9.e** **Update STORY.md** to tag what was built **[implemented — Level 1]**, and update Part 12 *Where we left off*.

---

## Already right (no change)

The tutorial lines (wrench, charge, Pulse Repeater, dash, canisters, frozen tips); HALCYON's lines in the Med-Deck and theatre; the boss fight itself; HALCYON's *"There. Rest."* on death; the cyan → amber keycard route through the Med-Deck and Cold Storage. Part 6's cold-kill lines (*"At least that one made no heat."*) and the HUD heat meter start in Level 2, not here. The military-half hints were dropped from the story and were never built.

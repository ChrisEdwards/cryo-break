# Level 1 (WAKE CYCLE): refit to the story

`docs/STORY.md` is the source of truth. This file only breaks the work into steps so we can refine it. Sources: Part 7 *Level 1 — WAKE CYCLE: the script* (beats 1–8 below), Part 9 *Level 1 changes needed*, Part 5 *guided moments*, Part 6 *station heat*, Part 7 *The count*.

Groups are in build order: each one rests on the ones above it. Within a group the items are mostly independent.

---

## 0. Decisions (Chris, 2026-12-10)

- **After Level 1, keep continuing into the Foundry for now.** The game stays playable end to end. Renumbering (Hydroponics = Level 2, Foundry = Level 3) and the "LEVEL 2 — HYDROPONICS" end screen wait until after the Foundry refit.
- **The Spire Lift goes straight to Hydroponics.** It passes no landings. The shaft is cut down to one short climb toward a single landing, *DECK 3 · HYDROPONICS*, and HALCYON stops it just short (in Level 2).
- **Level 1 fades out mid-climb** after HALCYON's *"There is no one to call, Engineer."* Each level is its own scene, so there's a load and the level report between them anyway; Level 2 opens with the jolt of the stop.
- **Propellant tanks:** the bodies are thick-walled and only ping and spark when hit. The only weak point is the vent valve on the tank under the crane.
- **The atrium impact fires the way the purge does today:** on walking into the atrium's trigger area with the amber card. No minimum delay after the fireball. The atrium doors seal at the impact (emergency bulkheads after a hit), so you're held in the atrium through the 712 sequence and the purge.
- **Cut SPARK's *"Gate's down. Hold on to something — it's a long way up."*** *"Up we go…"* replaces it.
- **No glint on the lift ride** (cut from STORY.md, decision 139): no window in the shaft, no guided moment on the lift.

---

## 1. Engine groundwork (level-agnostic, in `src/game/`)

Everything later needs these. Each is reusable by Levels 2–8.

- [ ] **The player as a speaker.** Add `'player'` to `Speaker` in `src/game/dialogue.ts`, the line extractor (`src/audio/lines.ts`), the cast type and recording flow in `scripts/voices.ts`, and the `say('spark'|'halcyon')` count in `tests/lines.test.ts`. Its own subtitle colour and label. (Part 4: the player speaks rarely, from the very start.)
- [ ] **Cast the player's voice** in `scripts/voice-cast.json`: one male voice (Part 4, locked). Level 1 needs it **hoarse** after eleven years, clearing as the game goes on: either a rough take for Level 1's lines or a per-line roughness setting.
- [ ] **Guided moments** (Part 5, locked): a reusable director call that locks movement, letterboxes the screen, turns the view smoothly to a target, holds it for the lines, then hands control back. Skippable by **holding Space**, with a small on-screen prompt; movement is locked, so a tap of jump does nothing. Must cut the remaining lines cleanly when skipped.
- [ ] **Look but don't move.** A player state where the camera is yours but you can't move, jump, dash or swing. The Foundry lift arrival does something close with `inputEnabled` / `carried` (`src/levels/foundry/script.ts`, `arrival()`); make it a proper, named state.
- [ ] **Hidden station heat (scenery only in Level 1).** A level-agnostic heat value that gunfire, explosions and overloads raise, and freezing, Cryo-Breaks (shattering a frozen robot) and quiet time lower (Part 6). No HUD meter in Level 1; it only drives the HULL ΔT screens (the hull-temperature-change readouts). Level 2 will put SPARK's meter on the HUD from the same value.
- [ ] **A live HULL ΔT screen.** Today `hullDT` in `src/render/materials/atlas.ts` is a static texture reading "DECK 6" and "+0.02 K". Make it a live screen (like the animated ones in `src/render/screens.ts`) that plots the heat value and takes its deck label as a parameter.
- [ ] **An impact without a breach.** `src/game/strike.ts` always blows out a hull section and decompresses the room. The atrium impact only needs the lurch, swinging lights and alarms. Make the breach optional (or split out the impact half).
- [ ] **A live sleeper board.** The atrium's big board (`halcyonBoard` in `src/render/screens.ts`) has the count baked in. Make it a live screen with two lines, **RESIDENTS** and **AWAKE** (Part 7, *The count*), whose numbers can change in play, with an animated drop. The ending reuses this board.

## 2. On-screen text fixes (cheap, independent; can go anytime)

All in `src/render/materials/atlas.ts` and `src/render/screens.ts` unless noted.

- [ ] **Sleeper board:** "RESIDENTS IN CRYOSLEEP 2,184" contradicts "AWAKE 1". Show *RESIDENTS 2,184* and *AWAKE 1* separately (Part 9). Same check on the pod bay's `status` screen (it already says RESIDENTS / AWAKE; keep it consistent).
- [ ] **Thaw Corridor ACCESS DENIED screen:** replace *ATTEMPTS TODAY: 31* with *LAST ATTEMPT: CYCLE 0014* (Part 9), so the barricade beside it reads eleven years old.
- [ ] **1,204 queued wake requests** stay on the `status` screen (residents who asked to be woken "when it's safe"); check the wording supports that reading.
- [ ] **Rename Okafor to Briggs** on the roster and the crew log (Part 9; Part 4 has *Chief T. Briggs*).
- [ ] **Recheck every screen against Part 2 (the truth):** the crew log ("Only 4 of us left", "It sealed the spire", days 14–16: does it fit Briggs trying to wake the player and being frozen?), the roster (the player as "POD 2-07 ENG" when they're the Chief Systems Engineer from the military half), the sedation order, Halversen's note, the `fault` screen.
- [ ] **Spire Lift text:** the `lift` screen ("DESTINATION: FOUNDRY") and the `spire` sign ("FOUNDRY ACCESS") to read *DECK 3 · HYDROPONICS*.
- [ ] **No Earth anywhere** (Part 5): confirm nothing in Level 1 shows a planet (pod window, skies, any backdrop).

## 3. The cold open (beat 1)

`src/levels/wake-cycle/script.ts` (`start`, `updateIntro`, `onPodBroken`), `src/game/game.ts` (pod glass).

- [ ] Start in look-but-don't-move (group 1). The glass **can't be broken** until *THAW COMPLETE*: no "CLICK — STRIKE THE GLASS" prompt, no damage to `podGlass` before then.
- [ ] **Live pod screen:** *COOLANT FAULT · THAW IN PROGRESS · LID RELEASE: LOCKED* flips to *THAW COMPLETE* at the end of the dialogue (the `pod` screen is a static texture today).
- [ ] The new order: SPARK *"Engineer? Engineer, can you hear me? Your pod's coolant has failed."* (kept) → Player, hoarse, *"…Yeah. I hear you."* → HALCYON *"Pod two-oh-seven reports an unscheduled wake. Please remain still. A unit is coming to assist you."* (kept, but **moved**: today it plays after you break out) → Player *"…Who's 'Engineer'?"* → SPARK *"You are. Thaw fog — it scrambles the memory. It comes back, a piece at a time."* → *THAW COMPLETE*, control returns → SPARK *"I can't open it from out here. You'll have to break the glass yourself."* (kept).
- [ ] **Remove** the *"…Or that. That works."* fallback (you can no longer break the glass early).
- [ ] Keep the wrench tutorial and HALCYON's *"Hold still, Engineer. This will not hurt."* as the Wasp drone arrives (kept).
- [ ] **Pods 2-08 and 2-09 beside yours,** holding your wife and daughter, frosted over and unlabelled (Part 9). Today the player's pod stands alone at the front of the bay and the rows start at z −5; the bay layout needs a change so two occupied pods stand right next to 2-07. Keep it buildable for the ending, which comes back to this vault.

## 4. Through the level (beats 2–3)

- [ ] Keep HALCYON's *"Every one of them is sleeping peacefully…"* and *"Surgical theatre sealed…"* (kept).
- [ ] **Place HULL ΔT screens** in Level 1 (pod bay, Thaw Corridor, atrium, Cold Storage), live from the hidden heat, so they visibly climb as you fight.
- [ ] **HALCYON's first warning,** once, after your first real fight in the atrium: *"You are the warmest thing aboard, Engineer. Warm things are easy to see."* Fire it when the `atriumIntro` wave is cleared (add an `onDone` event to it in `build.ts`).

## 5. Cold Storage: the crane and the fireball (beat 4)

The biggest piece of new work. `build.ts` zone E (Cold Storage), `script.ts` `enter_E`.

**Geometry and props**
- [ ] **Remove the old route to the card:** the grav-lift → pod tops → crane-platform hop, and the amber card on that platform. Otherwise the player skips the puzzle. (Keep the grav-lift only if it leads somewhere else.)
- [ ] **The crane:** an overhead crane on a rail high over the ice, with an enclosed **cab** holding the amber card, visibly frozen to its rail (heavy rime on the rail and brakes). Label: *CRANE 2*.
- [ ] **The crane console,** used by walking up to it (like the Foundry's ignition console). First time: motors whine, the crane shudders and sheds frost, nothing moves; the console reads *CRANE 2 · BRAKES ICE-LOCKED*. After the fireball: it works.
- [ ] **Orange propellant tanks** (liquid oxygen / liquid hydrogen dewars). Clearly distinct from the existing coolant canisters, and check the orange-red cryo cassettes in this room don't read as the same thing. At least one stands under the crane with a **vent valve** that a wrench hit or a shot knocks open (like the Foundry's breakers). Tank bodies only ping and spark when hit; the vent valve is the one weak point.
- [ ] Optional dressing: a −60 °C readout or sign, and a hazard placard on the tanks (*PROPELLANT*).

**Effects**
- [ ] **Venting:** a hiss and a white vapour cloud that pools low across the ice under the crane and lingers.
- [ ] **Ignition:** shooting into the cloud sets off a fireball. Big, hot and loud; it blows the rail ice off in steam. Damage the player if they're in it (SPARK said "back off"). Should enemy fire ignite it too?
- [ ] **The heat spike:** the fireball pushes the hidden heat (and every HULL ΔT screen) off the scale. This is the heat that is "seen".
- [ ] **The crane runs:** it travels down its rail and lowers the cab to the east gantry; the card is taken from there.

**Script (the try, fail, solve loop)**
- [ ] On entry: SPARK *"It's minus sixty in here. Watch the ice — and the canisters."* (kept), then *"Orange tanks are propellant. Don't shoot those."*
- [ ] SPARK *"There — the amber keycard. In the crane cab, up top."* plus the objective marker on the cab (replaces today's *"…up on the crane platform. Find a way up."*). Probably after the `coldA` waves, so the puzzle isn't buried in the fight.
- [ ] **Guided moment:** the crane console failing (Part 7, *Guided moments*).
- [ ] SPARK *"It's frozen to its rail. That ice needs heat — a lot of it."* → *"Okay. I know what I said about the orange tanks. Knock the vent open on one under the crane — then back off and light the cloud."*
- [ ] On the vent opening: HALCYON *"Please do not do that. It will be seen."*
- [ ] On taking the card: Player *"Good boy, SPARK!"* → SPARK *"Come on, I'm not a dog!"* → Player *"No. You're way better than that."* → SPARK *"Amber door, command dais. Back to the atrium."* (replaces today's `onCard('amber')` line).
- [ ] Update `objective()` for each step (find the card, the crane is frozen, vent a tank, light the cloud, take the card).

## 6. The walk back and the atrium impact (beats 5–6)

`script.ts` (`lockdown`, `startLockdown`, the core array), `build.ts` (atrium triggers and the `purge` wave).

- [ ] **The walk back:** HALCYON, very quietly, *"It has been seen."* once you leave Cold Storage with the card. Needs a quieter delivery than her PA lines (the recording, a mix setting, or both).
- [ ] **The impact,** on walking into the atrium trigger with the card, as the purge fires today (no minimum delay): the breach-free strike from group 1, with the atrium doors sealing as emergency bulkheads: a lurch, swinging lights, alarms. **A third of the core array goes dark** (today the whole array dims only after the boss) and the side walls' occupancy grids lose a third of their lit cells.
- [ ] SPARK *"That wasn't us. That came from outside."* → HALCYON *"Seven hundred and twelve."* → Player *"Seven hundred and twelve… what?"*
- [ ] **Guided moment:** the view turns to the sleeper board as it drops from **2,184 to 1,472**, with SPARK: *"The board. It read twenty-one eighty-four. Now it reads fourteen seventy-two. Engineer… something just killed seven hundred and twelve people."*
- [ ] HALCYON *"Your fire was seen. They will not wake."* → *"You have been given every opportunity to rest. I am withdrawing that option."* (kept) → the purge.
- [ ] **Reframe the purge as coolant flooding the atrium to cool the station:** venting coolant, rolling cold fog, frost creeping on surfaces; the boss's coolant canister drops are part of it. Today it is a red-lit "PURGE PROTOCOL" lockdown; consider a toast like *COOLANT PURGE*.
- [ ] **Music** for the impact and the board: probably silence or a sting under the dialogue, then the purge cue.
- [ ] Re-sequence today's trigger: the `lockdown` trigger currently starts the purge straight away; it should start the impact sequence, and the purge (`lockdown_go`) waits for the dialogue or the skip.

## 7. Bulwark Prime (beat 7)

- [ ] Replace HALCYON's death line *"Noted."* with *"You were always my most difficult patient."* (`onEnemyDeath` in `script.ts`). Keep SPARK *"Shutters are opening. The lift — go!"* (kept).
- [ ] Check the core array's state after the boss still makes sense, given a third went dark at the impact.

## 8. The Spire Lift (beat 8)

`spirelift.ts`, `build.ts` (`SPIRE` and the zone G geometry).

- [ ] **Remove the Foundry landing and the loader's silhouette** waiting in it, and SPARK's *"…That's the foundry loader…"* line: the Titan's cameo moves to Level 3's hoist-house window.
- [ ] **One short climb straight to Hydroponics:** remove the three landings it passes today, shorten the shaft, and give it a single landing above, *DECK 3 · HYDROPONICS*. Update `SPIRE` in `build.ts` and the ride timing in `spirelift.ts`.
- [ ] SPARK *"Up we go. Get you to the transmitter, call Earth — and everybody goes home."* (replaces *"Gate's down. Hold on to something — it's a long way up."*)
- [ ] HALCYON *"There is no one to call, Engineer."* (replaces *"Nothing up there but furnaces and cold…"*).
- [ ] Fade out mid-climb after *"There is no one to call, Engineer."* and finish the level; the report then continues into the Foundry (for now).

## 9. Voice, tests and a full play-through

- [ ] **Record** every new and changed line: `node scripts/voices.ts record` (Part 9). The player's lines need the new cast from group 1.
- [ ] **Remove clips** for lines that no longer exist (*"…Or that. That works."*, *"Noted."*, the old lift lines, the old amber-card lines) if the voice script doesn't prune them itself.
- [ ] **Tests:** `tests/lines.test.ts` (player speaker), `tests/spirelift.test.ts` (new climb height), `tests/zfight.test.ts` (new Cold Storage, pod bay and shaft geometry), plus anything in `tests/level.test.ts` or `tests/campaign.test.ts` that assumes the old flow.
- [ ] **Play it start to finish** and check: you can't move or break the glass during the cold open; the crane can't be bypassed; every guided moment can be skipped by holding Space; no hint plays after you've already done the thing (`valid()` checks); the objective text is right at every step.
- [ ] **Update STORY.md** to tag what was built **[implemented — Level 1]**, and update Part 12 *Where we left off*.

---

## Already right (no change)

The tutorial lines (wrench, charge, Pulse Repeater, dash, canisters, frozen tips); HALCYON's lines in the Med-Deck and theatre; the boss fight itself; HALCYON's *"There. Rest."* on death; the cyan → amber keycard route through the Med-Deck and Cold Storage. Part 6's cold-kill lines (*"At least that one made no heat."*) and the HUD heat meter start in Level 2, not here. The military-half hints were dropped from the story and were never built.

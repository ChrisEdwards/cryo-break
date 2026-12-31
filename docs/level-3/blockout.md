# Level 3 blockout

**The plan for building the new Foundry as a playable checkerboard,** the way Level 2 was built ([its plan](../level-2/blockout.md) is the worked example). One unit at a time. Anything the next unit needs goes in *Handoff* below.

**What Chris will judge by playing it:** whether the route flows, the rooms are the right size and feel high and low, the Titan is fun at every height, and the story lands.

## Decided

- **Campaign Level 3** lives in `src/levels/foundry-refit/`. The title loads its card. The Hydroponics report fetches its builder, script and worker.
- **The old Foundry's code is gone** (decision 292). Its furnace hall and strike are meant for Level 5: take them from commit `dd61f74`. `src/game/strike.ts` stays.
- **Shape:** the coordinates are in the script of [the map](../../public/level-3-map.html), the heights, ramp lengths and clear views in the [README](README.md#the-rooms). Put them in one `layout.ts` that geometry, script and tests share. Where play proves a number wrong, change it, change the map too, and say so in *Handoff*.
- **No dressing.** Real outlines, floors, ceilings, ramps, large cover and landmarks (the wheel, the ladle and its frozen pour, the hung chassis, the racks, the counterweight) as plain shapes. Simple readable light. No props, finished materials, new music or new sound effects. This overrides the AAA art standard in `AGENTS.md` for this level only. Put the ambition into flow, shape, sightlines, fights, staging and timing.
- **Checkerboard:** the shared kit (`src/levels/shared/blockout.ts`, `blockout-round.ts`), 1 m squares, its colour roles. Add a role only if nothing fits.
- **Progression is real:** blue card, quench gun, cleared rooms, amber card, Titan, lift. Checkpoints and restarts work throughout.
- **Dialogue** is word for word from [script.md](script.md), wired in unit 6 and recorded with the `voice-dialogue` skill.
- **Heat squads stay off,** as in Level 2's blockout.
- **Arrival:** out of the riser, as Hydroponics ends. **The end:** the lift rises, then the level report.

Where the docs leave a detail open, choose what plays best and note it in *Handoff*. A change to the story, the route or what a room is for goes to Chris.

## Units

- [x] **1. The whole shell.** Every room, ramp, trench, walk, deck, door opening and ceiling on the map, joined up and walkable from the riser to the lift. Jump pads, with their arrow fixed and the landing test for every level. No robots, no locks, no story. Both long views proven at eye height.
- [x] **2. The Titan on the casting floor.** The level ring, trench, walks and decks with the real Titan: its plate breaking from damage, the high swing, the low grab, coming in on a player up high, the charge that shakes you off when both grabs are gone, and the stomp that no longer hits through floors. Its entrance from the bay, the locked gate, death and restart. **Stop here for Chris to play it.**
- [x] **3. The quench gun, and the Tool Crib that hands it over.** A plain stand-in model with the real behaviour. The arch, the exit check, the crawler and the pair.
- [x] **4. The way in:** quench channel fight, control room, ingot gallery fight on both branches, blue card.
- [x] **5. Casting floor first visit, and the repair line.** The arena that pulls you all the way round, the blue door, the hook drops, the pattern store lane, the last bay, amber card, tunnel.
- [x] **6. The story.** The window moment, the satellite, the Titan's lines, the lift ride and the report. Lines recorded.
- [x] **7. The whole level.** Full runs both ways through each split, restarts at every stage, pacing against Level 2's, and a list of what to change.

## Every unit is done when

- You can play to it and through it at `?level=foundry-refit`, from the riser.
- Its routes are in `playtest.json` and pass `walk` both ways, and you have looked at screenshots of every room it touched.
- Typecheck, tests and the build pass, and its new progression has tests.
- **It left the next unit better equipped** (*Continuous Learning* in `AGENTS.md`). Before building, look for a better way than last time: how the best current games do this kind of room or fight, and what slowed the last unit down. After, put what you proved into the skill that covers it, with the number or picture that showed it, replacing older advice. A check you ran twice by hand becomes a script or a test. Say in the report what you improved, or that nothing earned it.
- Its box above is ticked, *Handoff* is updated, and the work is committed and pushed.

## Handoff

Facts the next unit needs and can't quickly find in the code. Keep it short, and delete what stops being useful.

### Unit 1

- `layout.ts` owns the sills, wheel, pit, walks, pads and views. The +6 decks are 4.9 m deep to land and turn. The +16 cab landing moved 1.6 m east to centre it inside the screen. The hall roof is at +28. The tunnel runs at −6 below the loader, turns at (−75, −65) and rises 6 m over about 19 m. The old direct approach folded against the mouth. Both gallery lanes now enter the booth through its open corner.
- `tests/foundry-refit.test.ts` checks both continuous runs, tread corners, headroom and three views. `tests/grav-lift.test.ts` rides every pad.

### Unit 3

- The gun is `quench` in `weapons.ts`; its canisters and ice are `quench.ts`, its numbers `T.quench`. `coolant` counts canisters and is saved with the loadout. The Q-10 model and pressure flask share a builder in `src/render/quench-gun.ts`. The reload is one clock (`src/game/quench-reload.ts`) that the pose (`src/render/quench-pose.ts`), the hands (`quench-hands.ts`), the empties (`src/game/spent-canisters.ts`), the sounds and the HUD all read. `Casting.issue()` hands it over at the arch, or on the casting floor if you got there without it.
- The first crawler unfolds at the ramp, then its pair comes in. A real freeze brings up the switch hint.
- Three charged hits freeze it 24/24 times at 1.5–3.5 m across four states, and 24/24 canisters chill, freeze or extend at 4–25 m. The arc is unchanged. Each break sends it back along a clear lane, with a counterattack as soon as it has a target.
- Veteran with `globalThis.human=true` (600 ms lag, aim wide every third throw, wrench up close) won 3/3 in 122–153 s with the reload, 51–147 damage and 0–8 canisters left. With the wrench alone (`globalThis.wrenchOnly=true`) it takes 103–139 s and 119–232 damage: no shortcut. Add `globalThis.film=true` and `--sheet` for a frame every 3 s.
- On the casting floor the Titan has no body the player bumps into. `Titan.limbs` takes the shots and `shoulderAside` keeps you off its feet: `titan-close.js` checks both, with the wrench and the gun.

### Unit 2

- [Play the Titan](https://chrisedwards.github.io/cryo-break/?level=foundry-refit&titan) or start at the riser with `?level=foundry-refit`. Take the repair line and return through the dispatch tunnel. Both routes give wrench, pulse, scatter, lance, 120 cells and six lance shots.
- `Casting` arms the encounter at the tunnel bend, resets there until `titan_dead` and seals the three exits once clear of the sill. The shortcut starts with both cards.
- Same hall. The old 2,400 HP lasted 45 s. It has 7,680 now; how long that lasts is under Unit 3. Someone who only runs laps and shoots takes 208 damage and hasn't won in 190 s.
- `ring.lane` (`pursuit.ts`) says how far a charge can run and what ends it, from `layout.ts`. Move a walk, deck or trench there and the charge follows. Anything new standing on the ring has to be added to it.
- Run `foundry-refit --run scripts/playtests/titan-check.js` for the live route, resets, obstacles and impacts. Use `casting.js` with `--hud --sheet --size 1600x900` for tells and `-e 'globalThis.trial=1' --run scripts/playtests/titan-run.js` for combat (seeds 1–5). `titan-lazy.js` tries to win without playing.

### Unit 4

- The flange vents once (`pipe_burst`). Shoot from under the grate to freeze the Torch and two crawlers. `channel_clear` and `gallery_clear` are wave completions. The game calls blue `cyan`. Both approaches take the same card.
- Run `scripts/playtests/foundry-run.js` with `globalThis.high=true` for racks, false for trench. After the review each room has two waves. One shield and two health packs before blue. Review 4 restored standard damage and attack slots. Recovery by crew is set in `readyCrews`. Add `globalThis.film=true` and `--sheet` for the two moving crawlers on the grate. The gallery crawlers use both ramps to reach the aisle.

### Unit 5

- Blue opens with cyan and `casting_clear` after the lesson and three crews of 4, 5 and 5. Cold, damage and death wake reserves immediately. Proximity waits for the crawler lesson to finish before calling either of the first two floor crews within 8 m, but the third, the booth and the far channel crew wait until their opening crew falls before responding to proximity. `foundry-crew.js` tests early clearance. The shutter at the tunnel mouth prevents entering backwards.
- `drop0` and `drop1` release the two banks of three hooks. Clearing both banks enables inspection in the last bay. Amber opened dispatch until the card moved. `foundry-run.js` now runs to the Titan. Set `globalThis.floor=true` to stage at the booth and `globalThis.entry=true` to stop at blue.
- Hooks hang above the store lip. A drop toward the trench carries inward at 7 m/s. Two pairs per bank keep survivors marked by the wave HUD. Review 5 left these banks alone. The store has six canisters at 182°, radius 63, collected in 5/5 high runs. If shoved off, return via the first ramp.

### Unit 6

- All 31 lines recorded. The three heat lines wait for squads. The two shared HALCYON warnings also complete their entries in the global pool.
- `story.ts` owns the scenes and `staging.ts` the moving blockout pieces. `loader_seen` settles the window. `bay_clear` opens dispatch and saves the bay checkpoint only on finishing or skipping inspection. On the lift the counterweight descends past the car before the fade to the report.
- Replay `scripts/playtests/foundry-story.js --hud --sheet` for all three or set `globalThis.skipFoundry=true`. At subtitle reading speed the scenes ran 26, 58 and 15 s. The Bulwark waits 7.2 m from the nearest point on the loader path. Judge the warning and the whispered line by ear in play.

### Unit 7

Six continuous Veteran runs reached the report. All 27 active lines started in each run. The replay decodes the recordings for timing, and uses the supplies it actually picked up, including at the Titan. The [Hydroponics runs](../level-2/blockout.md) took 318–381 s. Foundry took 366–431 s. The longest difference is the second visit to the floor, with 76–90 s fighting the Titan.

| Gallery and repair | Whole run (s) | First casting fight (s) | Both banks (s) | Titan (s) | Health and canisters left |
|---|---:|---:|---:|---:|---|
| Racks, store | 431 | 63 | 43 | 86 | 100, 9 |
| Racks, low | 371 | 45 | 26 | 90 | 100, 5 |
| Racks, store | 366 | 64 | 32 | 76 | 85, 6 |
| Trench, low | 369 | 56 | 25 | 84 | 100, 6 |
| Trench, store | 406 | 65 | 45 | 82 | 91, 3 |
| Trench, low | 403 | 86 | 19 | 88 | 100, 10 |

- Set `globalThis.full=true` for the whole run in `scripts/playtests/foundry-run.js`. Set `high` for racks and `store` for the upper line independently. Trials 1–3 used the matching lanes except trial 2, which crossed over. `foundry-restarts.js` checks both death and manual restart at 14 stages.
- With `globalThis.floor=true` and `globalThis.traceHits=true` the replay stops after casting and lists time, attack, damage, location and active robots for every hit. The big spikes were overlaps. In one 149-damage run Wasps cost 81 and the Torch 40. Another had two orbs hit while a crawler riveted the visor with nine robots active. The gallery and floor originally staggered attack starts by 1.05 s, or 2.15 s after a crawler or Torch starts. Both attack slots remain. Across the six full runs the lesson and floor cost 5–44 damage together. Five additional booth starts cost 4–81.
- **Watch in person.** The trench approach still had one high run. Of 141 through blue, 38 came in the channel and 103 in the gallery (44 beam, 32 crawler, 27 orbs). Check visibility of the booth Strider from below before dressing the gallery. Check the length of the line against its six extra canisters, and whether the reveal holds attention. Titan heat peaked at 0.17–0.64 including carried heat. Two runs crossed HIGH, so check heat again before enabling reinforcements.

### Hot against cold

Six continuous Veteran runs with [Foundry heat squads](rooms.md#heat-squads). Run `foundry-run.js` with `full=true`, `style` as below, and trial 1 with `high=true` (racks and store) or trial 3 with `high=false` (trench and low lane). Cold uses the pipe, quench canisters, wrench and Pulse. Mixed uses the usual replay. Hot uses Pulse, scatter and lance through the Titan.

| Style | Route | Promises in order | Peak heat | HIGH or above (s) | Health lost | From squads | Deaths | Time (s) |
|---|---|---|---:|---:|---:|---:|---:|---:|
| cold | high | 0 | 0.396 | 0 | 155.6 | 0 | 0 | 500 |
| cold | low | 0 | 0.362 | 0 | 119.6 | 0 | 0 | 487 |
| mixed | high | 1 gallery | 0.824 | 39 | 169.0 | 0 | 0 | 485 |
| mixed | low | 3 gallery, casting ×2 | 0.700 | 114 | 95.7 | 4.1 | 0 | 459 |
| hot | high | 5 gallery, casting ×3, repair | 1.600 | 385 | 178.8 | 4.0 | 0 | 451 |
| hot | low | 5 gallery, casting ×3, repair | 1.600 | 446 | 333.0 | 45.9 | 0 | 512 |

One hot high warning was refunded, leaving four dispatches. Peak is raw station heat, which can exceed 1. Health lost counts damage after shields across the whole run, including health later recovered. The squad column counts direct hits and projectiles.

The first hot controls with `globalThis.noSquads=true` lost 137.2 high and 232.4 low, so the two hot wins cost 30% and 43% more. Treat these as samples. Repeating the controls cost 270 high and 416 low, with a death at the Titan on low. The boss alone can swing the comparison.

### Now

- Foundry kit (Part A). FM6 and FM7 built. Door travel and surface tests pass. Next reduce tall wall cost, compare lab views and stop for review.
- Unit 7 (20f92df) completed six continuous Veteran runs across all four lane combinations in 366–431 s, with all 27 active lines starting. Death and manual restart passed at 14 stages, all 25 walks passed, and 756 tests passed. The loader clears the waiting Bulwark by 7.2 m centre to centre. Review 6 is cbf232f.
- Review 7, beam. On the trench and both sides of the pour the old shot cost 22 with the lens behind the player. Run `--sheet --run scripts/playtests/foundry-beam.js` to compare facing away (0 each) to standing in the line (22 each). These guns need an unobstructed lens in view during anchor and the first 0.5 s of paint. Then turning away still costs 22 in all three views. The 1.25 s tell ends with 0.4 s locked. Cover takes the shot. A near miss still shakes the view. Other levels keep their original Striders.
- The Bulwark now approaches from the opening crew and a crawler takes its old east post. The Crib shield moved onto the first lap. Pickup count and damage are unchanged. Before the turn-away fix, trials 1–10 with `traceHits`, `full` and alternating racks/trench averaged 37.5 (18–62) damage through blue and 22.7 (0–34) more for the lesson and casting with supplies carried over. Ten separate starts at the booth (`floor`, `traceHits`) averaged 36.7 (8–98) for lesson and casting. Restoring the Wasps’ six-second recovery brought the ten booth starts to 30.3 (10–63) before the turn-away fix. The replay waits to land before choosing the gallery exit.
- Review 7, gun. Run `foundry-refit --size 960x540 --sheet --run scripts/playtests/quench-view.js` for five weapons from one pose, launch, feed, seat and ice, and offline levels (dry peak, first 200 ms RMS, next 300 ms RMS, dB). The sleeve cycles inside the original 0.65 s. The muzzle stays put through all 41 tested poses, loaded and empty. Review corrections after c91b02e are in /tmp/qread. Use `--size 1600x900 -e 'globalThis.fills=true' --run scripts/playtests/quench-view.js` to check 10, 3 and 0 and the soft halo 0.07 s out on fresh and reused bottles. The flank word was obscured in hand, so the top plate alone carries Q-10.
- Review 7 complete. Beam fa61d3d and ad5c96c, gun c91b02e. Typecheck and 760 tests passed. A human-style Titan replay won in 84.2 s with 92 health and no canisters left. The second hit froze the Titan in /tmp/lobfinal. That old isolated replay missed its follow-up shatter. The fight replay registered 11. Logs /tmp/finalfight.log and /tmp/lobfinal.log.
- **After Chris's playtest (2026-12-27).** The amber card is in the pattern loft (route `loft`), the amber door is at the last bay's entrance, and taking the card drops the `cache` crew. `pipe_seen` starts the pipe line and its robots wait for you. Dressing is approved; the level is still dev-only at `?level=foundry-refit`.
- Review 8. The Titan shortcut started full at 10, logged 17 shots and 14 contacts, with a net seven more canisters collected and 23 s dry. Reported to the lead. No supply changes.
- [Standalone ladle study](hero-studies.md) in `ladle.ts`. First plates /tmp/ladle2, revised plates /tmp/ladle3. The revised lip clears the metal by shifting the vessel 3.03 m back relative to the checkerboard. Check crane alignment before placement. No imports from level code. Committed as 4ff1458.
- The satellite study in `satellite.ts` has an eye and is not to be used; model it again from its pictures.

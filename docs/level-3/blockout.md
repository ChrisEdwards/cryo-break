# Level 3 blockout

**The plan for building the new Foundry as a playable checkerboard,** the way Level 2 was built ([its plan](../level-2/blockout.md) is the worked example). One unit at a time. Anything the next unit needs goes in *Handoff* below.

**What Chris will judge by playing it:** whether the route flows, the rooms are the right size and feel high and low, the Titan is fun at every height, and the story lands.

## Decided

- **Its own level until it is good:** `src/levels/foundry-refit/`, id `foundry-refit`, opened with `?level=foundry-refit` and loaded only on request, like `kit-lab` in `src/main.ts`. The campaign keeps the old Foundry. Swapping them is Chris's call, after he has played it.
- **Leave `src/levels/foundry/` alone.** Its furnace hall and strike go to Level 5. Copy or share what is useful; don't break it. The Titan is shared: the old fight, its strike and its tests must still work, so new behaviour is switched on by the level.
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
- [ ] **4. The way in:** quench channel fight, control room, ingot gallery fight on both branches, blue card.
- [ ] **5. Casting floor first visit, and the repair line.** The arena that pulls you all the way round, the blue door, the hook drops, the pattern store lane, the last bay, amber card, tunnel.
- [ ] **6. The story.** The window moment, the satellite, the Titan's lines, the lift ride and the report. Lines recorded.
- [ ] **7. The whole level.** Full runs both ways through each split, restarts at every stage, pacing against Level 2's, and a list of what to change.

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
- `tests/foundry-refit.test.ts` checks both continuous runs, tread corners, headroom and three views. `tests/grav-lift.test.ts` rides every pad. Only the old Foundry roof strike is expected.

### Unit 3

- The gun is `quench` in `weapons.ts` (numbers in `T.quench`), its flask is `coolant`, saved with the loadout. The model is a stand-in and it borrows `propellant_hiss`; both want doing when the level is dressed. `Casting.issue()` hands it over at the arch, or on the casting floor if you got there without it.
- The first crawler rushes you; the plan says it unfolds slowly. Unit 5 owns that staging, and clearing the crawlers before the blue door opens (`deploy()` removes any left).
- Five Veteran fights: frozen and shattered, 98–106 s and never above 0.40 heat. Hot guns only, 105–125 s, HIGH after 13 s and then off the scale. `titan-run.js` plays both (`globalThis.cold`).
- On the casting floor the Titan has no body the player bumps into. `Titan.limbs` takes the shots and `shoulderAside` keeps you off its feet: `titan-close.js` checks both, with the wrench and the gun.

### Unit 2

- [Play the Titan](https://chrisedwards.github.io/cryo-break/?level=foundry-refit&titan) or start at the riser with `?level=foundry-refit`. Take the repair line and return through the dispatch tunnel. Both routes give wrench, pulse, scatter, lance, 120 cells and six lance shots. The lift stays put until unit 6.
- `Casting` arms the encounter at the tunnel bend, resets there until `titan_dead` and seals the three exits once clear of the sill. Unit 5 should require the amber card here and keep the shortcut. Unit 6 owns the earlier cameo, footsteps, long shadow and lines.
- Same hall. Nine supply stops round the ring, six above or below, refill in 24 s. The old 2,400 HP lasted 45 s. At 5,760 HP five Veteran wins take 92–104 s with a mean 152 damage taken. Someone who only runs laps is hit by 14 of 22 charges and hasn't won in 190 s; someone who stands still, on any level, dies in 30–50 s. Recheck with the quench gun before tuning again.
- `ring.lane` (`pursuit.ts`) says how far a charge can run and what ends it, from `layout.ts`. Move a walk, deck or trench there and the charge follows. Anything new standing on the ring has to be added to it.
- Run `foundry-refit --run scripts/playtests/titan-check.js` for the live route, resets, obstacles and impacts. Use `casting.js` with `--hud --sheet --size 1600x900` for tells and `-e 'globalThis.trial=1' --run scripts/playtests/titan-run.js` for combat (seeds 1–5). `titan-lazy.js` tries to win without playing.

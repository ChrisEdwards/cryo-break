# CRYO-BREAK — Context

Serious, realistic browser FPS (three.js + Rapier + Web Audio, TypeScript/Vite). Full design: `docs/DESIGN.md`.

## Ubiquitous language
- **Cryo-Break** — shattering a FROZEN robot (double drops, Chain ×2, frost cascade). One shot that bursts a canister and kills the robot beside it counts too (`src/game/coolant.ts`).
- **Frost gauge / FROZEN** — per-robot brittleness meter; full = any ≥10 dmg hit shatters it.
- **Chain** — kill combo ×1–×8, resets 3 s after last kill. **Overclock** — 6 s buff at Chain ×5.
- **Charge ring** — the Arc-Wrench's held swing, shown round the crosshair: two arcs close, and once they lock, letting go freezes. The ring, the sounds and the strike all read `weapons.wind` (`src/game/wrench-charge.ts`, `src/ui/charge-ring.ts`).
- **High ground** — what Bulwark Prime does about a player on a walk above it: **leap** (up to you, onto a **perch**), **hop** (back down, or across the hall), **punch** (from below) (`src/game/prime-high-ground.ts`). **Ground mark** — the ring on the floor where something heavy will land (`src/game/ground-mark.ts`).
- **Quake** — one very heavy blow on the building and all it sets off: lamps, dust, wreckage, your knees and gun, the pad, a ripple along a walkway (`quake()`, `src/game/quake.ts`; a level adds its own in `onQuake`). **Hush** — music and room falling away before a blow (`audio.hush`). **Rumble** — the controller's motors: `rumble.hit`, `rumble.hold` (`src/game/rumble.ts`).
- **Heat** — weapon overheat meter (no reloads, but for the quench gun: `weapons.reload`). **Station heat** — how visible Aegis-9 is from orbit (`game.stationHeat`, `src/game/heat.ts`); shots and blasts raise it, freezing and Cryo-Breaks lower it; shown as **HULL ΔT** on screens (the **hull monitor**: `F.hullMonitor`, the live panel in its instrument case; `src/render/hullscreen.ts`), heard as **hull ticks** (the metal expanding and contracting).
- **The count** — everyone aboard, pod by pod: **residents** (2,184, then 1,472 after the strike), **awake** (1: you), in cryosleep (the rest) (`game.sleepers`, `src/game/sleepers.ts`). Shown on the **sleeper board** (the atrium's big board), the vault's occupancy maps and status terminals (`src/render/sleeperboard.ts`).
- **Cryo-stasis unit / pod** — a sleeper's capsule (Northgate CS-7): an octagonal shell on a skid base, reclined 50° on a hinge and two rams, frosted canopy, vitals tablet on an arm (`src/levels/wake-cycle/cryopod.ts`). **Your pod** (2-07) is live: it rises upright at **THAW COMPLETE** (`yourpod.ts`). **Pod screen** — a pod's live display (`'pod'`: fault, thaw, lid lock, event log; `'podVitals'`: a sleeper's) (`src/render/podscreen.ts`). **The stacks** — the terraced banks of pods through the pod bay's glazing (bays 1 and 3), instanced and driven by the count (`stacks.ts`).
- **Cold open** — level 1's first beat: you wake held in your pod (restraint `'thaw'`), the lines play, the thaw completes, and only then can the glass be broken (`src/levels/wake-cycle/coldopen.ts`).
- **Heat Director** — HALCYON sends more: once the heat reaches HIGH (the HUD shows heat only, never her threshold) she promises a **squad** and sends it in after a warning (`src/game/reinforce.ts` decides, `heat-director.ts` makes it physical). Mostly through the room's own **doors** (any level door: the squad appears behind it and it opens) and **vents**; in a few showpiece rooms through a **squad port**, a big entry housing: `gate`, `bay` (wasps), `hatch` (a ceiling drop chute) (`squad-entries.ts`, `squad-port.ts`, `b.squadPort()`).
- **The main** — Hydroponics' irrigation main, the pipe up to the Foundry and the way out of Level 2: shut the supply (Pump Hall), open the drain (Coil Vault), win the last fight in the Tower Hall, climb it. **The Heart** — the one warm garden it rises through, SPARK's home.
- **Part** — separately damageable robot component (limb, rotor, plate, sensor, power cell).
- **Eel** — Level 2's jointed pipe robot, eleven **links** following the line its head drew (`src/game/eel.ts`). It comes out of a **pipe port** (`src/levels/hydroponics/pipe-port.ts`). **Clump** — the Pollinators' combat unit: one enemy made of many **drones** (`src/game/pollinators.ts`).
- **Fracturable** — prop pre-split into Voronoi fragments that become debris.
- **Focus** — the visor's 4× zoom, for reading notes and labels (F or right mouse, held or tapped; L2 held): `game.focus`, `src/game/focus.ts`. Not a gun sight: a shot or a hit drops it.
- **Grav-Lift** — magnetic launch pad, fixed arc. **Thruster Dash** — 2-charge burst move.
- **Telegraph** — visible + audible warning before an enemy attack.
- **Attack token** — permission an enemy needs to fire; caps simultaneous shooters.
- **Zone** — level area A–G with own lighting, reverb, checkpoint.
- **Director** — sim system running waves and scripted events (e.g. Lockdown).
- **Photo spot** — fixed camera pose in a level's `playtest.json`, shot by `npm run playtest -- <level> shots` (skill `playtest`).
- **Skin** — a model's own generated texture atlas, every piece painted and aged for itself (`src/render/skin/`, skill `unique-skin`). **Showroom** — dev turntable page (`/showroom.html`) for judging a model up close.
- **Level script** — a level's story beats, attached to the Game via `LevelScript` hooks. **Blockout** — work-in-progress level, dev-only. A level marked `rough` is in the campaign with some rooms still in blockout, and the menus say so.
- **Loadout** — weapons + ammo carried into the next level. **Run** — current level, entry loadout, finished-level results (the save slot).
- **Guided moment** — the game briefly takes the camera (letterbox, turn to a target, hold for the lines, hold Space to skip): `game.guided()`; with a `camera` it cuts to its own moving shot instead, never showing the player (`crane()`, or `sweep()` through several framings timed to the words), `src/game/guided.ts`. **Restraint** — an owner holding back the player's `move` / `look` / `act` (`game.restraint`).
- **SPARK** — maintenance-unit companion. **HALCYON** — rogue cryostasis-management AI (renamed from LULLABY). **Core array** — HALCYON's orbiting vital-sign panels over the atrium's well, her face; it can turn to look at you (`src/levels/wake-cycle/corearray.ts`).

## Rules
- Levels live in `src/levels/<id>/`: `build.ts` (geometry), `script.ts` (story beats), `index.ts` (`LevelDef`); order in `src/levels/index.ts`. Keep `src/game/` level-agnostic.
- Each level runs in a fresh `Game` (own scene + physics world), disposed on exit. Delays use `game.after()`, never `setTimeout`.
- Dev: `?dev` unlocks blockouts, `?level=<id>` starts there without writing the campaign save, `__cryo.load(id)` / `__cryo.gpu()` in the console.
- All tunable numbers live in `src/tuning.ts`.
- Coplanar surfaces (z-fighting) are resolved at build: `LevelBuilder.build` runs `game/coplanar.ts` (details stand 4 mm proud, adjoining structure yields; shell walls/floors/ceilings are tagged structure). `tests/zfight.test.ts` gates every level, with every door shut and open (`render/door-leaf.ts`) and every `b.live` mesh in place. Nothing nudges doors and live meshes for you: set them 6 mm or more off what they pass.
- Solid meshes cast and receive shadows from pooled lights by default (`src/render/lampshadows.ts`). Walls block light, so each enclosed space needs its own fixture. `b.geo(..., { castShadow: false })` marks static detail that only receives shadows. `userData.noShadow` leaves a live mesh out and `userData.ownShadows` lets a subtree set its own flags.
- Use `game.movingShadows.add(root, profile?)` for moving props and items that cast shadows (`src/render/moving-shadows.ts`). It projects the current pose into each lamp's lighting. Supply model-space boxes or ellipsoids for a fitted silhouette, or omit the profile to fit a box around the solid model. Only surfaces such a shadow can reach are drawn with the code for it (`src/render/moving-shadow-draws.ts`), judged by their bounds: set `userData.reshapes = true` on a lit mesh whose shader moves its vertices, or a shadow may miss it.
- v0.1 game logic (`src/game/`) still holds three.js objects directly. The pure headless `sim/` split in DESIGN.md §9 is not done yet; do it before writing the autoplay bot.
- Audio samples: CC0 only, logged in `assets/audio/MANIFEST.md`.
- Voice lines: use `node scripts/voices.ts retake <speaker> "<exact game line>"` to generate and verify one line. `verify` checks existing audio with local speech recognition. See the `voice-dialogue` skill for setup, delivery and auditioning. Clips in `public/voice/` are keyed by speaker and text. Missing clips fall back to browser TTS.
- Dialogue goes through `Game.say(who, text, opts)`: give hints a `valid()` check so they never play after the player already did the thing.
- Lines that need the player looking at something go through `Game.guided(target, lines, opts)`; settle the scene's end state in `onEnd` (it also runs on a skip). Take control away with `game.restraint`, not new flags.
- Music: recorded score (`node scripts/music.ts list|compose|master|audition`, brief in `scripts/music-score.json`) plays via `src/audio/recorded.ts`; the synth score (`music.ts`) is the fallback for any cue without a recording.
- Sound has a place: `audio.play(name, { pos })`, or `{ follow }` for what moves. Walls and doorways are worked out for you (`docs/building-blocks.md`, *Sound in the world*). Never build a panner by hand.
- SFX: recorded takes (`node scripts/sfx.ts list|record|audition`, brief in `scripts/sfx-brief.json`) via `src/audio/samples.ts`; synth recipes in `sfx.ts` cover anything not recorded (musical cues, UI beeps, warning tones).

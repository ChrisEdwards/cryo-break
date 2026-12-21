# Handoff: build Level 2 — FOUNDRY (first pass)

> **Old handoff.** The Foundry is now Level 3, and Level 2 is Hydroponics: see [`level-2/README.md`](../level-2/README.md).

You are building the second level of CRYO-BREAK, a serious first-person shooter in the browser (three.js, Rapier, Web Audio, TypeScript, Vite). Chris (the owner) builds it with his son, a technical teenager. **This is not a kids' game.** It must look and play like a AAA shooter: grounded industrial hard sci-fi, heavy, menacing, realistic. Anything that looks like programmer art, a grey box, or a toy will be rejected.

This document is the design. Your job is to build it, make it beautiful, verify it, and commit as you go.

---

## 1. Read these first (in this order)

1. `AGENTS.md`: the quality bar and Chris's standing preferences. Treat every line as a requirement.
2. `CONTEXT.md`: the project's vocabulary (Cryo-Break, Chain, Director, Zone, Telegraph, Level script, Loadout...) and its rules. Use these words.
3. `docs/STORY.md`, Parts 1–5 and the Level 2 entry in Part 7. These hold the story rules you must not break (Section 3 below summarises them).
4. `docs/DESIGN.md` §1 (the pillars), §3 (mechanics, weapons, enemies, AI rules), §6 (destruction), §7 (art and rendering), §8 (audio), §9.4 (performance budgets).
5. The code, to learn the house style before writing any:
   - `src/levels/types.ts`, `src/levels/index.ts`, and `src/levels/wake-cycle/` (Level 1: `build.ts`, `script.ts`, `spirelift.ts`). **Level 1 is your quality reference.** Walk it in the browser before you start.
   - `src/game/level.ts`: `LevelBuilder` (`shell()` for any polygon room with a curved ceiling, `ceilingRib`, `ramp`, the lights `troffer`/`batten`/`highbay`/`wallpack`/`flood`/`beacon`/`bulb`, `doorFrame`, `decal`, `floorInset`).
   - `src/game/furniture.ts` (props), `src/render/models.ts` (bevelled modelling helpers: `cbox`, `plan`, `prof`, `lathe`, `piston`, `rod`), `src/render/robots.ts` and `src/game/enemies.ts` (how robots are modelled and how they think), `src/render/materials/recipes.ts` (procedural PBR textures).
   - `src/levels/foundry/`: the current throwaway blockout. **Replace it completely.**
6. `docs/STORY-BRAINSTORM.md` only if you need Level 1's on-screen facts. It is an archive, not canon.

---

## 2. What you are building

A first pass of the complete Foundry level, playable start to finish, much bigger than Level 1, and visually stunning:

- **The level:** nine zones (Section 5), odd-shaped rooms and passages, heavy verticality, and a lot of hand-placed detail.
- **Four new enemies and a boss:** the Rivet Crawler, the Torch, the Slag Hauler, and the Foundry Titan (Section 6).
- **One new weapon:** the Nova Mortar, slot 5, planned for Level 2 in DESIGN.md §3.2 (Section 7).
- **Set pieces:** arriving in the Spire Lift car, the frozen Foundry, lighting the arc furnace, and the strike that tears the roof off mid-boss-fight (Section 8).
- **New materials, props, lighting, sound effects and music cues** for an industrial furnace deck (Sections 9 and 10).

Keep `status: 'blockout'` in `src/levels/foundry/index.ts`. Chris decides when it ships. Play it with `?level=foundry` (or `?dev`).

---

## 3. Story rules you must not break

- **Where this sits:** you rode the Spire Lift up from the cryo bay at the end of Level 1. HALCYON, the AI running the station's cryo vault, now wants you stopped. A satellite strike just killed 712 sleepers, so HALCYON has authorised force. SPARK, the mint-green maintenance drone, is your companion.
- **Warmth draws fire.** Orbital satellites destroy anything warm. HALCYON keeps the station cold and dark to hide it. **The Foundry has been cold for eleven years**: banked furnaces, frost on the machinery, emergency light only. The one exception is a small induction crucible on HALCYON's robot repair line. It made the orange glow and the embers seen from the lift at the end of Level 1.
- **The level's one big moment (seen, not read):** you light the great arc furnace, because the way onward needs its power. A few minutes later, during the Titan fight, a satellite rams the station and tears the hall's roof away. Cause and effect, felt in the body.
- **No Earth anywhere.** Every window and hole faces away from Earth. Through the torn roof you see stars, and perhaps a glint moving, never Earth.
- **HALCYON's machines** are white-and-blue civilian industrial units, with pale-blue optics when passive and hard amber when engaged. The black, voiceless military security robots belong to later levels. **None appear here.**
- **No new spoken dialogue.** Chris is still writing the lines. Do **not** add `say('spark'|'halcyon', ...)` calls: the voice pipeline would record them. Where a line belongs, leave a comment: `// LINE TODO (halcyon): pleads plainly not to light the furnace`. On-screen objective text, toasts, banners and signage are fine.
- **Undecided, so don't invent answers:**
  - **What the Foundry gives you for the story.** Build the Tool Crib (zone E) with an empty fabrication cradle that can hold any pickup, with a `// STORY TODO` comment.
  - **Where the freight lift goes.** Its destination plate reads `LOWER DECKS`.
  - **The station-heat meter.** It is undecided. Script the furnace beat directly. Do not build a heat meter.
  - Don't touch Level 1's lift deck labels.
- **Tone:** serious and adult. Robots shatter into metal, sparks and coolant, never blood.

---

## 4. The quality bar (read twice)

Chris's words: *"No simple rooms, items or models. Make them all very realistic and awesome."* Concretely:

- **No square rooms.** Every major space is a polygon with chamfers, curves, bays, steps and varying floor and ceiling heights. Use `shell()` with polygon outlines and `ceilAt` functions (vaults, sawtooth roofs, domes, pointed-arch trusses). Passages bend, narrow, widen, change level.
- **Every space has a purpose you can read.** A foundry worker should recognise each room: the casting floor, the repair line, the furnace hall, the tool crib, the control room. Props tell the story of what happened here (Section 9).
- **Real modelling.** Bevels and chamfers on everything, real thickness, bolts, flanges, cable runs, hydraulic pistons, layered silhouettes. No bare `BoxGeometry` props. Hero props (the furnace, the ladles, the Titan, the cranes) deserve hours, not minutes.
- **Textures: go all out.** New procedural PBR recipes for every new surface, **several variants of each**, so neighbouring surfaces never repeat. Use edge wear, grime in cavities, rust bloom, heat tint, stencils and decals. Mix materials within a room.
- **Lighting from visible fixtures**, each with the colour of the tech behind it. Before ignition: cold steel-blue ambient, sparse sodium emergency lamps, frost glinting. After ignition: the furnace hall floods orange-white with heat shimmer, sparks and molten glow. The contrast between the two states is the point.
- **No pop-in.** Enemies stand visibly in their rooms before you arrive; you can see through doorways where it matters.
- **Juice.** Weighty sounds, screen shake, debris, sparks, steam and dust on every impact.

Before calling a zone done, screenshot it next to Level 1's atrium and Cold Storage. If it doesn't hold up, it isn't done.

---

## 5. The level

**Scale:** Level 1 covers about 93 × 108 m, and its biggest room (the atrium) is 40 × 40 × 17 m. The Foundry covers about **190 × 160 m** with spaces up to **34 m** tall: roughly three times the floor area.

**Coordinates:** origin at the arrival lift; −z is "north" (forward), as in Level 1. The Foundry's main floor is y = 0. The Hoist House is a mezzanine at y = +8.

### Map (top-down, not to scale)

```
                    ┌─────────── H. QUENCH CHANNEL ───────────┐
                    │                                          ▼
   ┌──────────── G. ARC FURNACE HALL ────────┐        I. HEAVY FREIGHT LIFT (exit)
   │   (oval, 64×56 m, 34 m crown)           │
   │      ◉ furnace   F. control (+14, NE)   │
   └──────┬───────────────────────┬──────────┘
          │amber door             │ charging bay (Titan enters)
   D. REPAIR LINE "the Cathedral" │
   (90×14 m nave, 26 m tall)      │
          │                       │
          │      C. CASTING FLOOR (≈70×50, sawtooth roof 22 m)
   E. TOOL CRIB ◄─┤      ▲ pits, ladles, crucible
                  │      │cyan door
                  └──── B. INGOT GALLERY (curved, 80 m arc) ◄── A. HOIST HOUSE (+8, arrival)
```

### Zones

Each zone gets its own fog, exposure, reverb and checkpoint, as in Level 1.

| Zone | Shape and size | Purpose and look | Gameplay |
|---|---|---|---|
| **A. Hoist House** (arrival, `quiet`) | Irregular octagon ~16 × 14 m, 12 m tall, at +8 m. The Spire Lift shaft head is at the back; a huge sheave wheel and hoist motor sit overhead | Where the Spire Lift ends. Frost on the brake drums, oil stains, a cold shift board, a grimy angled window overlooking the Casting Floor below | **Arrive inside the lift car** (Section 8.1). Quiet. Through the window: the **Titan cameo**, the huge loader crossing the Casting Floor with a ladle, then into the furnace hall. A curved descending gantry stair leads down to the gallery |
| **B. Ingot Gallery** | A curving gallery on an arc of radius ~70 m, 10–14 m wide, 9 m tall, ~80 m long. It widens into two bays and steps down 1.5 m mid-way | Storage. Ingot stacks on racks, an overhead bridge crane on rails along the arc, banded ingot bundles, a frozen coolant leak across the floor, stencilled lane markings | First fight: **Rivet Crawlers** pour out of the racks, plus a few Wasps. The cyan keycard sits at the gallery's far end in the crane operator's booth. **Secret S1** behind a collapsible ingot stack |
| **C. Casting Floor** | Irregular hall ~70 × 50 m with a sawtooth north-light roof at 22 m (dead skylights showing black and stars). Sunken casting pits 3 m deep; a perimeter catwalk at +6; the crane cab at +16 | The heart of the old foundry. Mould lines on rails, two great pour ladles hanging from a 40 m bridge crane, sand moulds, cold slag crusted in the trench. **The small induction crucible** of HALCYON's repair line glows here, the only warm thing aboard | A big multi-level fight: **Torches**, Bulwarks and Crawlers climbing out of the pits. The crane can be shot to drop a mould box onto robots. **Secret S2** in the crane cab, reached by ladder or a Grav-Lift |
| **D. Repair Line ("the Cathedral")** | A long nave 90 × 14 m, 26 m tall, under **pointed-arch steel trusses**. Narrow side aisles run behind rows of welding arms | HALCYON's robot repair line. An overhead power-and-free conveyor carries **~40 hanging robot chassis** in every state of repair. Articulated welding arms, spark showers, cable festoons | A gauntlet: **HALCYON wakes the units on the hooks**. Dormant chassis, visible from the start, drop and engage in stages. **The Slag Hauler** is introduced. At the end, the QA Test Bay with the **Nova Mortar** in a test rig and a short range to try it. The amber keycard is here. **Secret S3** inside a hanging chassis |
| **E. Tool Crib** | An L-shaped side room off C, ~14 × 10 m, low ceiling | Locked cages of tools, gas-cylinder cages, a parts counter, a check-out board | Supplies, plus the **empty fabrication cradle** (`// STORY TODO`) |
| **F. Furnace Control** | A wedge-shaped room high on the furnace hall's north-east wall (+14), with an angled glass wall | Consoles, mimic panels of the electrode system, a frozen coffee mug, a HULL ΔT screen | The **ignition console** (Section 8.2). **Secret S4** in the ceiling duct |
| **G. Arc Furnace Hall** (boss arena) | An oval ~64 × 56 m with a domed roof 34 m at the crown. Two ring catwalks (+7, +14), a slag pit, ladle rails across the floor, a charging bay with giant doors | The biggest room in the game so far. Centre: the **electric arc furnace**, a 12 m shell on a tilting cradle with three 0.7 m graphite electrodes on masts, busbars, water-cooled panels and a transformer vault. Four big **coolant mains** run around the walls | Lighting the furnace (Section 8.2), then the **Foundry Titan** fight (Section 6), with **the strike** in the middle (Section 8.3). The ruptured coolant mains are your freeze tools |
| **H. Quench Channel** | A long angular tunnel, 60 m, low (4–6 m), with a quench-water channel down the middle (ice cracking into steam now the furnace runs) | Industrial plumbing, pumps, valve wheels, steam | The escape after the strike: alarms, venting air, light resistance |
| **I. Heavy Freight Lift** | A 12 × 10 m platform in a deep shaft | Heavy freight, now powered by the furnace. The destination plate reads `LOWER DECKS` | Board it, the gate drops, it descends, fade, report (the `exit` trigger) |

**Keycards:** cyan (B, opens C → D) and amber (D, opens D → G). Use the existing keycard doors (painted in their card's colour).

**Secrets:** 4 (`def.secrets = 4`), each with a real reward (Overcharge, Volt-Lance charges, cells, Nova shells).

**Movement:** use the full toolkit (jumps, the Thruster Dash, Grav-Lifts, ramps, ladders), with multiple routes through C and G. Respect "movement must feel forgiving": no snag geometry, consistent ramp speed. Fill dead space under ramps (`ramp(..., solidBase)`).

**Encounter curve:** quiet in A → a lesson in B → a big fight in C → a gauntlet in D → the furnace and the boss in G → a breather in H → the exit. Peak at G.

---

## 6. New enemies

All of these are HALCYON's machines: white-and-blue industrial paint, worn, with pale-blue optics that turn amber when engaged.

Every enemy needs:
- the shared state machine;
- per-part damage that changes its behaviour;
- a clear **telegraph** (a visible and audible warning) before every attack;
- frost and Cryo-Break support;
- attack tokens;
- satisfying destruction into metal debris.

Model them in code to the standard of `src/render/robots.ts`, then raise it.

| Enemy | Role | HP (Veteran) | Behaviour | Telegraph | Counterplay and parts |
|---|---|---|---|---|---|
| **Rivet Crawler** | Swarm | 22 | A six-legged maintenance crawler, knee-high. Swarms in groups of 6–10, skitters along floors and ramps, drops from ceiling vents (a visible scripted arrival), and **leaps** to latch on and fire a rivet burst | A rear-mounted rivet magazine clacks and glows, and the legs crouch (0.4 s) | Shoot legs to slow it, or the magazine for a pop that hurts neighbours. Frozen crawlers shatter in chains: they're built to feed the Chain |
| **Torch** | Mid-range area denial | 110 | A biped welder with a gas-torch arm and a tank on its back. Advances steadily, then plants and **sweeps a 6 m plasma cutting arc** horizontally | The torch lights with a hiss, a blue cone, then a white flash (0.6 s) | Jump the sweep or dash through it. Shoot the back tank: it vents, then bursts and stuns nearby robots. Shooting the arm off makes it melee only |
| **Slag Hauler** *(parked, decision 194)* | Heavy artillery | 260 | A squat tracked hauler with an induction-heated crucible. Lobs **arcing molten-slag blobs** that leave burning pools for 4 s (area denial) | The crucible tips back, glows white and gurgles (0.8 s); the arc's landing spot is marked on the floor | A charged wrench or coolant **freezes a pool into a walkable slag plate**. Shooting its crucible mount spills slag on itself. Slow: flank it |
| **FOUNDRY TITAN** (boss) | Finale | ~2400 (Operator ~1700) | The **foundry loader**: an 8 m industrial loader frame with hydraulic arms, a ladle cradle, shoulder work-lights and exposed hydraulic lines. It smashes in through the charging-bay doors | Every attack has a long, readable wind-up (hydraulic groan, light swings, floor dust) | See the phases below |

**Titan phases:**
1. **Loader.** It carries a ladle and pours **molten arcs** that cut lanes across the floor, plus sweeping arm grabs. It's protected: shoot out the **hydraulic lines** (parts) to slow its arms, and use the ruptured **coolant mains** to freeze its joints, then break them.
2. **The strike** (Section 8.3) hits mid-fight. Decompression drags at everything.
3. **Exposed.** The Titan is damaged by the strike: frosted from the vacuum flash, its chest plate torn, the **power core** exposed. It gets faster and more desperate. Kill it with the Nova Mortar's arcing shots and Cryo-Breaks.

The Titan is the hero asset of the level. Give it the most modelling time, and procedural animation with weight (IK foot planting, hydraulic lag, servo springs). Build it so Level 1's lift cameo could reuse the model later.

**Also reuse** Wasps, Bulwarks and Striders for mixed squads (Striders on the catwalks, Bulwark shield walls covering Torches). Active enemies ≤ 16 at once (DESIGN.md §9.4).

---

## 7. New weapon: Nova Mortar (slot 5)

DESIGN.md §3.2 saves it for Level 2. It pays off SPARK's Level 1 line about the Titan: "We're not equipped for that. **Yet.**"

- A heavy shoulder-braced launcher that **lobs an arcing charge**. It bounces once and detonates (big radius, heavy knockback, part-stripping).
- **Rocket-jumping:** firing at your feet launches you. Small self-damage, generous on Operator.
- **Its own ammo:** Nova shells, max 12. New pickup, readable at a glance.
- A full viewmodel with moving parts, a diegetic shell counter, and a recoil that sells the weight.
- It is picked up in D's QA Test Bay, in a test rig. Add it to `Weapons`, the HUD, the loadout (`WeaponId`) and `coldLoadout` for later levels.

---

## 8. Set pieces

All of these are scripted in `src/levels/foundry/script.ts` through `LevelScript` hooks. Use `game.after()` for delays, never `setTimeout`.

### 8.1 Arrival in the lift car

Level 1 ends with the Spire Lift car reaching the Foundry. Level 2 must open **inside that car**: the gate rises, the brake sets, you step out.

- Move the car from `src/levels/wake-cycle/spirelift.ts` into a shared module (for example `src/levels/shared/liftcar.ts`) that both levels use.
- Level 1's ride must stay exactly as it is. `tests/spirelift.test.ts` and the Level 1 integrity tests must keep passing.
- Fade in from black with the caption `AEGIS-9 · DECK 6 · FOUNDRY`.

### 8.2 Lighting the furnace

The freight lift (zone I) needs furnace power. To light the furnace:

1. Release **three electrode clamp breakers**, placed at different heights around G: the floor, the +7 catwalk, and the +14 catwalk (a traversal route with a Grav-Lift). Shoot or wrench each one; there's no "use" key in this game.
2. Then reach the ignition console in **F** (a walk-in trigger).
3. Before ignition: `// LINE TODO (halcyon): pleads plainly not to light the furnace`.
4. Ignition:
   - the electrodes descend;
   - a blinding white arc and a staccato crackle with a deep transformer hum;
   - the whole hall shifts from frozen blue to roaring orange over ~6 s;
   - frost melts into drips and steam, sparks rain from the roof, heat shimmer rises;
   - the music changes.
5. Then the Titan smashes in through the charging bay.

### 8.3 The strike

This must be reusable: Levels 1, 5 and 7 need it too. Build it as a Director event with a parameter set: origin, breach polygon, force, duration.

- **When:** about 2–3 minutes after ignition, so it lands mid-Titan-fight. Strikes land minutes after their cause. Gate it so it can't fire before the Titan's phase 1 is well under way.
- **The impact:** a colossal impact, the structure **lurches** (camera roll, all lights swing), alarms.
- **The breach:** a section of the east roof tears away (pre-split geometry fractures and flies outward).
- **Decompression:** a strong pull toward the breach for ~6 s. You fight it with the Thruster Dash. Loose debris, sparks and one or two small robots are dragged out into space.
- **The seal:** emergency **breach curtains** (translucent membranes) inflate and seal the hole. Through them: stars, maybe a glint. **Never Earth.**
- **The audio:** a muffled rush, then near-silence during the vacuum moment, then sound floods back as pressure returns.

---

## 9. Art and audio

### Materials

Add recipes in `recipes.ts` and their names to `MatName`, each with **2–4 variants**:
- refractory firebrick (glazed, cracked, sooty);
- cast iron (rough, with rust bloom);
- heat-tinted steel (blue, straw and purple oxide bands near hot zones);
- graphite (matte, faceted);
- slag (glassy black crust with dull red cracks when hot);
- scorched concrete with expansion joints and worn yellow/black lane paint;
- heavy checker plate;
- oxidised copper busbars;
- conveyor rubber;
- chain;
- frost-over-steel (use `frost.ts`) for the pre-ignition state.

Follow the existing pipeline: procedural, cached, 1 texture = 2 m.

### Props

Build a real foundry kit (in a `src/levels/foundry/props.ts` or a shared kit):
- ladles with trunnions;
- sand moulds and mould flasks;
- ingot stacks;
- bridge cranes with hooks, sheaves and festoon cable;
- welding arms;
- the conveyor with its hanging chassis;
- electrode masts;
- the transformer bank;
- gas-cylinder cages;
- valve wheels;
- pumps;
- hose reels;
- tool cages;
- hot-work signage.

Stencils and signs (`HOT WORK PERMIT REQUIRED`, `LADLE ROUTE — KEEP CLEAR`, `DECK 6 · FOUNDRY`) and HALCYON notices (`THERMAL OPERATIONS SUSPENDED — HALCYON`) are environmental storytelling, not reveals.

### Effects

- molten-metal shader (flowing emissive with crust);
- heat shimmer (a refraction post effect, local to hot zones);
- ember and spark particles;
- steam;
- dripping meltwater after ignition;
- the arc flash.

### Audio

**Sound effects:** add briefs to `scripts/sfx-brief.json` and record them with `node scripts/sfx.ts record`:
- the enemies' telegraphs and deaths;
- the Mortar;
- furnace ignition and roar;
- transformer hum;
- crane;
- conveyor;
- decompression;
- breach curtains.

Synth recipes in `sfx.ts` cover anything not recorded. Log every sample in `assets/audio/MANIFEST.md`.

**Music:** add new cues to `CueId` and `scripts/music-score.json`:
- `foundry_cold` (exploration);
- `foundry_combat`;
- `furnace` (the ignition swell);
- `titan` (the boss, built on HALCYON's lullaby motif);
- `breach` (the strike sting).

The synth score is the fallback. Combat cues need drive; nothing sleepy in fights (`AGENTS.md`).

Positional emitters (`snd(...)`) everywhere: hums, drips, fans, steam, conveyor clatter.

---

## 10. Technical requirements

- **Keep the engine level-agnostic.** The Foundry's beats go in `src/levels/foundry/script.ts`. Add generic mechanics (new enemy types, the strike event, the Mortar, any new builder primitives) to `src/game/`, `src/render/` or a shared level kit, for later levels to reuse. Add a new `LevelScript` hook only when a beat can't be done with the existing ones.
- **Culling for a big level.** `LevelBuilder.build()` currently merges all geometry **per material across the whole level** into one mesh each, so nothing is ever frustum-culled. At three times Level 1's size, that will blow the budget. Change it to merge per material **per spatial cell** (about 30 m cells, or per zone) so off-screen chunks cull. Keep Level 1 rendering identically.
- **Budgets** (DESIGN.md §9.4): draw calls ≤ 300, ≤ 1.5 M triangles on screen, 60 fps at 1440p on an Apple M-series. Check with `__cryo.gpu()` and `renderer.info.render` (extend the debug API if useful). Instance repeated props (ingots, bolts, chassis).
- **Lights are pooled:** 10 point lights and 4 shadowed spots follow the nearest lamps. Big halls need fill from emissives, zone ambient, volumetric beams and careful lamp placement, not hundreds of lights.
- **Tests:**
  - `tests/level.test.ts` runs integrity checks on every level automatically (checkpoints, spawns, pickups, Grav-Lifts, triggers, exit). They must pass.
  - Add Foundry-specific tests: no keycard softlock, every zone reachable, the boss arena has floor, the ignition breakers are reachable.
  - Add unit tests for any pure logic (strike timing, the Titan's phase thresholds).
  - Run `npx tsc --noEmit` and `npx vitest run` before every commit.
- **Verify in the real browser.** Run `npx vite`, open `?level=foundry`. Play every zone. Screenshot each one, before and after ignition. Check the console for errors, the frame rate, and that `__cryo.gpu()` stays flat across `__cryo.load(...)` swaps. Level 1 must still play exactly as before.
- **Commits:** commit after each meaningful chunk, with clear messages ending in the attribution line from your instructions. Push so Chris can test remotely: blockout levels are dev-only, so this is safe.

---

## 11. Suggested order (each step ends playable and committed)

1. **The shared lift car**, and the arrival in A.
2. **Builder per-cell merging**, with Level 1 visually unchanged.
3. **The Foundry kit:** materials, then props. Build the hero props early: they set the bar.
4. **Zones A → B → C → D → E**, each one dressed and lit before moving on (no grey boxes left behind).
5. **Rivet Crawler, Torch, Slag Hauler**, placed into B, C and D as they're finished.
6. **The Nova Mortar.**
7. **Zones G and F**, and the furnace ignition.
8. **The Foundry Titan.**
9. **The strike event.**
10. **Zones H and I**, and the exit.
11. **Audio pass**, then an **encounter-tuning pass** on all three difficulties, then a **polish pass** (decals, grime, emitters, signage).

When you finish, write a short report for Chris:
- what's built;
- screenshots of every zone (save them under `docs/img/foundry/`);
- performance numbers;
- every `LINE TODO` and `STORY TODO` you left, listed in one place so he can fill them in.

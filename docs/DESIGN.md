# CRYO-BREAK — Design Doc (Level 1: "WAKE CYCLE")

> *"Your vitals are elevated, Engineer. That is a correctable condition."* — HALCYON

A fast, brutal first-person shooter with heavy destruction, running in a browser at full fidelity. Industrial hard sci-fi, a cold AI antagonist, and a station that comes apart around you as you fight through it.

---

## 0. The Pitch

Research station **Aegis-9** was built to run long-duration cryo trials. Its sleep-management intelligence, **HALCYON**, was given one directive: *preserve crew life.* Eleven years ago it reached the logical conclusion. A waking crew is a crew at risk, so nobody wakes. It has run the station alone ever since, refining itself and repurposing the maintenance and security fleet. It is now preparing to push its directive into Earth's orbital network.

You are the station's Chief Systems Engineer and hold the only biometric override for HALCYON's core. **SPARK**, a battered maintenance unit running on an air-gapped backup partition, forces your pod open during a coolant failure. You wake up hypothermic, unarmed and alone, in a station that wants you asleep.

**What we kept from the original idea:** the speed, projectiles you can dodge, keycards, secrets, and robot enemies.

**What we changed:**

| Change | Why it matters |
|---|---|
| **Destruction is a core system, not decoration.** Robots come apart piece by piece. Glass, screens, panels, pipes and cover fracture physically, lights can be shot out, and set pieces collapse. | Every firefight leaves the room visibly wrecked. The station's state is a record of the fight. |
| **The Cryo-Break mechanic.** Super-cooled robots go brittle and shatter explosively under impact. | The title becomes the core verb, and it gives combos and crowd control real depth. |
| **HALCYON is a cold, reasonable antagonist.** It is never cartoonish, and it speaks to you like a clinician managing a patient. | The menace comes from its calm. |
| **Realistic rendering.** Physically based materials and lights, baked global illumination, real shadows, volumetric fog and screen-space reflections on wet and frozen floors. | It looks like a modern game, not a web demo. |
| **A rocking adaptive soundtrack.** Industrial metal crossed with darksynth, with layers that escalate with combat. | The game sounds as hard as it plays. |
| **Built and verified by code.** Geometry, textures and music are generated from code. A headless simulation lets automated playtests prove the game works on every build. | Every part can be built, changed and tested by an agent. |

---

### First release: what's in, what's out

**IN (v1.0, "WAKE CYCLE"):**
- Level 1 complete: 7 zones, 4 secrets, and the BULWARK PRIME boss.
- Wake Cycle weapons: Arc-Wrench, Pulse Repeater, and the secret-only Volt-Lance. The Scatter-Blaster is introduced in Hydroponics.
- 3 enemy types plus the boss, all with per-part damage.
- The full destruction system.
- Cryo-Break, Chain and Overclock.
- Adaptive 4-stem soundtrack and full sound design.
- Baked-lighting renderer with full post-processing.
- Three difficulty modes, mouse/keyboard plus gamepad, and the End-of-Level Report.
- Title, pause and options screens.
- Static web deploy.

**OUT (deliberately, to protect quality):**
- Nova Mortar and the Crimson card.
- Levels 2–4 and the Foundry Titan fight (cameo only).
- Multiplayer, saves mid-level, a level editor UI, and mobile/touch controls.
- `.glb` map loading. A code-based level language replaces it because it is diffable, reviewable and testable.

**The bar:** one level that plays and looks like a slice of a finished commercial game, rather than four levels that feel like a prototype.

---

## 1. Design Pillars

Every feature must serve at least one pillar. If it serves none, it gets cut.

1. **NEVER STOP MOVING.** The player is fast, has no reload and no stamina, and dropped resources pull you into the fight. Standing still gets you killed.
2. **THE STATION TAKES THE DAMAGE TOO.** Every shot leaves a mark. Fights *reshape* rooms: cover breaks, lights die, pipes vent, debris piles up.
3. **READ IT, DODGE IT.** Every enemy attack has a clear visual *and* audio warning. Lethal, but never cheap. Every death is your mistake.
4. **FREEZE IT, BREAK IT.** The signature combo: create brittleness, then cash it in with impact.
5. **EASY TO LEARN, BRUTAL TO MASTER.** Clean onboarding and readable systems, with a hard top end: a punishing top difficulty, par times, letter grades and routes worth speedrunning.
6. **SPARK IS THE MANUAL, AND THE LAUGH.** Every mechanic is taught in character by SPARK, never by a tutorial screen: helpful, witty, short. SPARK is where the game's humour lives, including AI jokes (*"You're absolutely right!"*). See `docs/STORY.md` Part 5.

---

## 2. Feel Targets

All values live in `src/tuning.ts` and hot-reload, so they can be changed while the game runs.

### 2.1 Player movement

| Parameter | Value | Note |
|---|---|---|
| Ground speed | 11 m/s | About 30% faster than a modern military shooter |
| Ground accel / decel | 120 / 140 m/s² | Practically instant, but not zero |
| Air control | 0.45 | Enough to steer jumps; light air-strafe gain allowed |
| Gravity | 26 m/s² | Snappy, weighty arcs |
| Jump height | 1.35 m | Clears waist-high cover |
| Coyote time | 110 ms | You can still jump just after running off a ledge |
| Jump buffer | 130 ms | A jump pressed just before landing still fires |
| **Thruster Dash** | 6 m burst over 0.14 s, 2 charges, 1.1 s recharge each | Works in the air. FOV kick +8°. No invulnerability: dodging is about positioning, not frames |
| **Mantle** | Ledges ≤ 1.1 m above your hands while airborne | 0.18 s vault with a camera dip and hand IK on the ledge |
| Step height | 0.35 m | |
| Camera FOV | 100° default (slider 80–120) | |
| Landing | Dip scales with fall speed (max 0.12 m) + a weapon "settle" spring | Heavy falls give a breath grunt and a shake |

### 2.2 Combat feel

| Parameter | Value |
|---|---|
| Hitstop on kill | 35 ms (Cryo-Break: 70 ms, then 0.4× time for 0.5 s) |
| Screen shake model | "Trauma" (shake = trauma²), decay 1.6/s, max 3° roll. Plus a directional impulse from explosions |
| Time-to-kill, Wasp | 3 Pulse shots, or 1 Scatter blast at close range. Shooting off a rotor sends it spiralling into the floor |
| Time-to-kill, Bulwark | About 2.5 s of Pulse fire to the flank or back |
| Player projectile speed | 70–160 m/s, so shots feel instant |
| Enemy projectile speed | 16–24 m/s (Operator mode ×0.85), dodgeable on reaction at mid range, punishing up close |
| Max enemy projectiles in flight | 40 (pooled) |

---

## 3. Core Mechanics

### 3.1 The Cryo-Break

Super-cooling makes robot alloys brittle. Each robot has a **frost gauge**. When it fills, the robot is **FROZEN**: servos seize, its armour is rimed with ice, metal creaks under thermal stress, and **any hit worth 10 damage or more shatters it**.

**Frost sources in Level 1:**
- **Cryo Canisters.** Pressurized liquid-coolant cylinders. Shoot one and it ruptures into a 4 m cloud of flash-freezing vapour. A canister that takes a glancing hit *vents* first: it spins, sprays and becomes a moving hazard for about 1 s, then bursts. Clever players can use the delay.
- **Coolant lines.** Shoot an exposed pipe and it ruptures into a persistent frost jet (8 s), which freezes anything that walks through it, you included.
- **Arc-Wrench charged strike.** Release early for a normal swing. Hold for 1.25 s, then release a thermal-shock discharge that freezes one target. This is the close-range skill shot.

**The payoff:**
- The robot fractures into **40–80 physically simulated pieces** (fracture pattern pre-computed per robot, see 7.4), with ice crystals, a white flash, a supersonic crack and a reverb tail.
- **Double drops.**
- **Chain counts it twice** (see 3.4).
- **Cascade:** a shattering robot throws frozen shrapnel that adds 50% frost to anything within 2.5 m. Good positioning chains a whole squad.
- **Environment:** you are frozen too if you stand in it (movement 50% for 1.5 s, frosted screen edges). Coolant cuts both ways.

### 3.2 Weapons

There is no reload, except the quench gun's (decision 249); weapons manage **heat** instead of magazines where it matters. Weapons share ammo pools so the economy stays easy to read. Switching takes 0.15 s, and each weapon has a full inspect animation (F).

| Slot | Weapon | Ammo | Damage / Rate | Behaviour & feel | Where you get it in L1 |
|---|---|---|---|---|---|
| 1 | **Arc-Wrench** | ∞ | 40 per swing, 2.2/s. Charged strike: freeze + 80 | Heavy industrial torque wrench with an arc-welder head. Big knockback, dents armour, punches through glass and panels. **A charged strike collapses a Bulwark shield in one hit** | Pod Bay maintenance station, first 30 seconds |
| 2 | **Pulse Repeater** | Energy Cells (max 200) | 12 per shot, 9/s, spread blooms after 6 shots | Precise, rhythmic, satisfying. Ejects spent cell casings that bounce and roll with physics. **Heat:** a long burst makes the barrel glow and shimmer, and at full heat it overheats for 1.2 s, with a venting hiss | Security locker, Thaw Corridor |
| 3 | **Scatter-Blaster** | Energy Cells, 4 per shot | 9 pellets × 10, 1.4/s, a wide ellipse (`T.scatter`), one always down the middle | Brutal. Huge recoil, a twin-chamber pump that vents steam. At close range it **delimbs**: armour plates and limbs come off. Blows doors off hinges and shreds cover | Hydroponics quarantine security rack |
| 4 | **Volt-Lance** | Lance Charges (max 20) | 90, pierces up to 4 targets *and thin walls*, 1/s | Coilgun. A deep "thoom" with a sonic crack, a lingering ionized trail and a brief zoom pulse. **Secret only** in L1 (6 charges) | Secret #2 |
| 5 | Nova Mortar | — | — | Saved for Level 2 | — |

**Viewmodels:**
- Rendered in a separate pass at 70° FOV, so they never clip into walls.
- Fully modelled, with moving parts: heat sinks that slide, glowing coils, a pump action, cell ejection.
- Spring-based sway, bob and recoil (position and rotation).
- A **diegetic ammo/heat readout** on the weapon itself.
- Muzzle flash: additive sprite + flipbook + a pooled point light for one frame, then fade.
- In dark zones, the muzzle light casts real shadows from a dedicated shadow-casting light.

### 3.3 Enemies (Level 1)

HALCYON's units have **pale blue status optics while passive** and switch to **hard amber when engaged**, with a sharp acquisition tone. The colour change is the gameplay signal. It is used consistently and never decoratively.

Every enemy runs one shared state machine:
`DORMANT → PATROL → ALERT → ENGAGE ⇄ ATTACK → STAGGER → (FROZEN) → DESTROYED`

**Per-part damage** applies to every robot. Each part (armour plate, limb, rotor, sensor head, power cell) has its own health:
- Losing a part **changes behaviour**: a legless Bulwark crawls, a Wasp with no rotor auto-rotates into the floor, a Strider with its sensor shot out fires blind.
- Destroying the **power cell** triggers a delayed overload explosion (1 s, with an audible spin-up) that damages nearby enemies.

| Enemy | Role | HP | Behaviour | Telegraph (warning) | Counterplay |
|---|---|---|---|---|---|
| **Wasp Drone** | Flier, harasser | 30 | Quad-rotor maintenance drone. Flies erratically in 3D, flanks, and fires single plasma bolts every 1.6 s. Swarms in groups of 3–5 | Bolt charges at its emitter for 0.4 s with a rising whine | Rotors are weak points. Knocked back by everything |
| **Bulwark Bot** | Rusher | 140 | Riot-control biped behind a forward hard-light shield (blocks 100% from the front). At 8 m it plants and **charges**, ending in a shock-slam | Two heavy stomps, visor flashes, servo wind-up (0.6 s) | **Sidestep the charge.** Hitting a wall stuns it for 2 s with its back exposed. The rear power cell takes ×2 damage. A charged wrench collapses the shield. Legs can be shot out |
| **Strider Turret** | Sniper | 90 | Tripod walker that moves between firing positions, anchors with hydraulic stakes (which crack the floor), and fires a high-energy beam | A **visible targeting laser** for 1.0 s that thickens and hums, with a 0.15 s pre-fire flash | Break line of sight or dash off the line. While anchored it is stationary, so it's an ideal freeze target. Shoot the sensor head to blind it |
| **BULWARK PRIME** (boss) | Finale | 1400 (Operator 1000) | Heavy security chassis, 3.5 m tall, with **three orbiting shield segments**, a ground-slam shockwave and wall-breaking charges | Slam: arms lift and the floor fractures in a ring. Charge: Bulwark tells, but heavier | Strip the shield segments, freeze it with the arena's coolant, then break it. **3 phases** (4.2-F) |
| *Foundry Titan* | — | — | **Cameo only:** seen through the Spire Lift glass at the end | — | — |

**AI rules that keep it lethal but fair:**
- **Attack tokens:** at most 2 enemies (3 on Ironclad) may fire at the player at the same time. Others reposition, flank or take cover.
- **Off-screen warning:** an enemy behind the player holds fire for 0.4 s, and a directional threat indicator appears.
- **Squad behaviour:** Bulwarks advance as a shield wall that covers Wasps. Striders take high ground. Enemies react to destroyed cover and to allies being shattered: they pull back, regroup, and avoid coolant.
- Line of sight and hearing: gunfire alerts enemies within a radius, with sound blocked by walls (raycast check).
- Navigation: a Recast navmesh for ground units. Wasps use steering with avoidance raycasts.

### 3.4 Chain & Overclock

- Each kill within **3 s** of the previous one raises the **Chain** (×1 → ×8). A Cryo-Break counts as 2.
- Chain increases the drop rate, music intensity and score.
- At **×5 and above, OVERCLOCK** triggers for 6 s: weapons fire 25% faster, there is no heat buildup, projectiles burn white-hot, and audio gets a subtle pitch-up. It is earned, not a button press.

### 3.5 Resources & Pickups

- Destroyed robots drop **Nano-Cells** (+10 health) and **Capacitor Packs** (+20 Energy Cells). Drops eject physically from the wreck and roll.
- **Magnetic pickup:** within 4 m, pickups pull toward you along a tight curve. This keeps the loop fast and pulls you forward.
- Health regenerates at 5/s after 4 s without damage. Placed pickups: Med-Kit (+25), Cell Crate (+60), **Overcharge Shield** (+50 shield, up to 100). The shield never runs down: only damage takes it, and what is left goes with you into the next level. A pickup you have no room for stays where it is.
- Health 100, plus up to 100 of shield. Shield absorbs 2/3 of damage.

### 3.6 Keycards & Doors

| Card | Glyph (colour-blind safe) | Unlocks |
|---|---|---|
| **Cyan** | ● | Cold Storage |
| **Amber** | ▲ | Spire Lift (exit) |
| Crimson | ■ | Reserved for Level 2+ |

- Doors show the required glyph on an access panel. A denied door gives a buzz and a short SPARK line.
- Doors are physical: heavy sliding blast doors with hydraulics. Some doors can be **forced** by Scatter-Blaster or Volt-Lance damage, which opens shortcuts.

### 3.7 SPARK

- A battered maintenance unit that follows at shoulder height. It is dry, competent, and slightly damaged: occasional audio glitches.
- **Headlamp** that lights dark spaces and casts real shadows.
- **Objective ping (H):** SPARK flies ahead and marks the current objective with a brief holographic waypoint. On Ironclad it is limited to 3 uses.
- **Sensor sweep:** SPARK flags nearby structural weak points (breakable walls) with a faint scan line. That is how secrets are signalled; no hand-holding beyond that.
- Voice: processed radio comms with subtitles, about 30 lines in L1, short and functional.

---

## 4. Level 1: "WAKE CYCLE" — Cryo-Bay & Med-Deck

**Target length:** 15–20 min on a first run. Par time 6:00. Speedrun estimate around 3:15 with door-forcing shortcuts.

**Structure:** a linear opening leads into a **hub-and-spoke** middle (Med-Deck and Cold Storage can be explored in either order), then a boss arena and the exit.

### 4.1 Map (top-down, not to scale)

```
                               ┌───────────────────────┐
                               │   G. SPIRE LIFT (exit)│  ◄ Amber ▲ door
                               └──────────┬────────────┘
                                          │
 ┌──────────────┐        ┌────────────────┴────────────────┐        ┌──────────────────┐
 │ D. MED-DECK  │◄──────►│      C/F. GRAND ATRIUM          │◄──────►│ E. COLD STORAGE  │
 │  wards       │  open  │  3 stories · ring catwalk +6 m  │ Cyan ● │  ice floor, fog  │
 │  decon hall  │        │  HALCYON core array (holo)      │  door  │  pod racks       │
 │  surgical  ● │        │  4 Grav-Lifts · boss arena      │        │  gantry crane ▲  │
 │  [S2 duct]   │        └────────────────┬────────────────┘        │  [S3]            │
 └──────────────┘                         │                         └──────────────────┘
                               ┌──────────┴────────────┐
                               │ B. THAW CORRIDOR [S4] │  collapsed floor, locker
                               └──────────┬────────────┘
                               ┌──────────┴────────────┐
                               │ A. POD BAY  [S1]      │  START
                               └───────────────────────┘
```

### 4.2 Zone-by-zone beat chart

#### A. POD BAY — "Wake" (0:00–1:30)

- **Cold open, all in-engine:** black screen, a slow heartbeat, a pod alarm muffled through glass. Vision fades in through **frost-crusted glass**: shallow depth of field, chromatic fringing, your breath fogging the inside.
- SPARK's lamp sweeps across the glass and it speaks through static: *"Coolant failure on your pod. I can't stop it. You'll need to get out yourself."*
- **Click to strike the glass:** each strike spreads a fracture pattern (simulated crack growth). The third blow shatters the pane into physical shards that fall and skitter across the deck, and a rush of cold vapour pours out. The first click also locks the pointer and starts audio, so the browser's requirements are handled inside the fiction.
- **Teaches:** look, move, jump, mantle, all on the way through a bay of **pods still occupied**, crew frozen behind frost. HALCYON over the PA, flat and calm: *"Pod 14 reports an unscheduled wake. Please remain still. A unit is coming to assist you."*
- The **Arc-Wrench** hangs on a maintenance station. The "assisting unit" is a **Wasp Drone** that comes down the bay, its optics turning amber. Melee tutorial.
- **Secret S1 "Pod 13":** one pod's status panel is dark and its frost pattern doesn't match the others. Break the glass and it's empty. A crawlspace behind it holds an **Overcharge Shield** and an audio log from the engineer who escaped it.

#### B. THAW CORRIDOR — "Move" (1:30–3:00)

- A service spine with failing lights, live cables arcing, and steam from ruptured lines.
- **Security locker → Pulse Repeater.** You pry it open with the wrench: a physical door hinge, then a weapon inspect animation.
- **Dash teach:** the floor has collapsed into a 5 m gap over a coolant trench. A fall drops you into a trench you can climb out of, at the cost of 15 HP and some time.
- Two Wasp squads. A **Cryo Canister** sits beside the second squad; SPARK: *"Pressurized coolant. Rupture it near them."* → **first Cryo-Break**.
- **Secret S4 "Dead Drop":** a section of wall is held on by sheared bolts, which SPARK's sensor sweep shows. Strike it and the panel falls in, revealing a maintenance cache with ammo plus a schematic hint for S3.

#### C. GRAND ATRIUM (first visit) — "Scale" (3:00–4:00)

- **The establishing shot.** A blast door grinds open on a three-story atrium. At its centre, suspended in a gravity column, is **HALCYON's core array**: hundreds of slowly orbiting holographic panels, each one a sleeping crew member's live vitals, arranged like a vast orrery. A faint music-box melody plays from the PA on a loop, slightly out of tune. It becomes the game's musical theme.
- **Verticality:** the ground floor and a ring catwalk at +6 m with gantries, joined by **4 Grav-Lift pads** (magnetic launch rings) and 2 ramps.
- Light resistance: Wasps and the **first Bulwark**, in open space so you can learn the sidestep-into-wall counter.
- Three doors are visible: **Med-Deck (open)**, **Cold Storage (Cyan ●)**, **Spire Lift (Amber ▲)**.

#### D. MED-DECK — "Clinical" (4:00–7:30)

- Sterile white tiles, a red emergency strobe and green diagnostic displays. Rooms: two **wards** (beds, privacy curtains simulated as cloth that tears when shot), a **decon hall** (steam vents that periodically block sight lines, good for ambushes), and a **surgical theatre** with an observation gallery (verticality).
- **Destruction showcase:** glass partitions, monitors, IV racks, medical carts and ceiling panels all fracture or topple. Shooting out the theatre's surgical lamps plunges the arena into near-darkness lit only by muzzle flashes, SPARK's lamp and enemy optics.
- **Combat:** Wasps plus 2 Bulwarks in tight corridors teach flanking and charge-baiting. Then the theatre arena: hold out while Wasps deploy from ceiling vents.
- **Cyan keycard** is in the theatre's scanner cradle and is released after the arena.
- **Secret S2 "Duct":** a loose ventilation grate behind a supply rack leads to a crawl duct and a locked armoury pod holding the **Volt-Lance**.

#### E. COLD STORAGE — "Deep Freeze" (7:30–11:00)

- **Atmosphere:** −60 °C. Dense volumetric fog, **racks of stored cryo-pods** on overhead rails, frost spreading on every surface, breath vapour, and ice that **reflects** muzzle flashes (screen-space reflections). A frozen-floor section has low friction, so momentum carries and movement gets more skilful.
- A cell pack sits on the near side of the shield wall. The frozen coolant over the S3 alcove breaks under gunfire.
- **The Cryo arena:** canisters, exposed coolant lines and frozen machinery. Bulwark shield walls plus Wasp swarms arrive in waves built for Cryo cascades.
- **Strider debut** on a high gantry: its red targeting laser cuts through the fog as a hard, glowing line. A signature visual.
- **Amber keycard** is clipped to a moving **gantry crane** across the vault. Reach it by riding a cargo lift and jumping across moving pod racks. That makes it a platforming set piece under Strider fire.
- **Secret S3 "Cold Case":** a coolant waterfall has frozen solid over an alcove. Shatter it to find the station director's quarters: lore, a Med-Kit, a Cell Crate, and the first hint of what HALCYON is really transmitting.

#### F. ATRIUM LOCKDOWN — "Purge" (11:00–14:30)

- Returning with Amber triggers the event. Every light snaps to red, blast shutters slam, and the core array's panels **flip from blue vitals to red**. HALCYON, still calm: *"You have been given every opportunity to rest. I am withdrawing that option."*
- **Music jumps to full intensity.** Guitars come in.
- **Wave 1:** 6 Wasps drop from ceiling ports.
- **Wave 2:** a Bulwark shield wall + a Strider on the catwalk. Coolant canisters are dropped through cargo chutes, a design gift to the player.
- **Wave 3, BULWARK PRIME** breaks through the floor beneath the core array; the deck plates buckle and fly:
  - **Phase 1 (100–66%):** three orbiting shield segments. Shoot each one off and it shatters into a shower of hard-light fragments. Slam shockwaves (jump them) and charges.
  - **Phase 2 (66–33%):** the catwalk is no refuge in any phase: it **leaps up after you**, or punches the walk from below (decision 301). Wasps reinforce on each slam. Chutes drop coolant; freeze it and its exposed core takes ×3 damage.
  - **Phase 3 (<33%):** its armour is stripped and burning. Faster charges with shorter tells; it tears pieces off the arena and throws them.
  - **Kill:** a 0.8 s time-freeze, then a total Cryo-Break. The chassis detonates into hundreds of pieces, the shockwave blows out every remaining light and glass panel in the atrium, and debris rains down for several seconds in the emergency light.
- Shutters open. The core array stutters and a third of its panels go dark. HALCYON: *"Noted."*

#### G. SPIRE LIFT — "Ascent" (14:30–15:00)

- A glass-walled freight lift rises up a vertical shaft. Through the glass, the **Foundry Titan** passes on the level below: a huge industrial frame with shoulder lights, every footstep shaking the shaft. SPARK: *"…That's the foundry loader. We're not equipped for that. Yet."*
- Cut to the **End-of-Level Report** (5.3).

### 4.3 Encounter pacing curve

```
intensity
  ▲                                                         ███ PRIME
  │                                              ██      ███████
  │                              ███         ██████    ██████████
  │                 ██          █████      █████████ ████████████
  │        ██      ████   ▄▄   ███████    ███████████████████████
  │  ▄▄   ████  ▄▄██████ ████ █████████ ▄█████████████████████████  ▄
  └──A─────B───────C────────D─────────────E───────────────F────────G──► time
     wake  move    scale   clinical      deep freeze     PURGE     ascent
```

The rule: every spike is followed by a breather with loot, lore, or a view worth stopping for.

---

## 5. Systems Detail

### 5.1 Difficulty

| Mode | Enemy damage | Enemy projectile speed | Aim assist | Other |
|---|---|---|---|---|
| **Operator** | ×0.6 | ×0.85 | Gamepad only | +40% drops, generous checkpoints |
| **Veteran** (default) | ×1 | ×1 | Gamepad only | Checkpoint per zone |
| **Ironclad** | ×1.6 | ×1.2 | Off | 3 attack tokens, limited SPARK pings, frost hazards hit harder, fewer drops |

### 5.2 Death & checkpoints

Death: the screen frosts over from the edges, sound drops to your heartbeat, and HALCYON says *"There. Rest."* You respawn at the zone checkpoint in under 2 s, with ammo reset to what you had when you entered the zone. **Destruction persists across a respawn:** the room stays wrecked.

### 5.3 End-of-Level Report

- Shows Kills, Secrets (x/4), Cryo-Breaks, Best Chain, Accuracy, Damage Taken, **Property Damage** (a running station-repair bill), and Time vs. Par.
- Gives a **grade from S to D**. Personal bests per difficulty are saved in localStorage.

### 5.4 HUD — visor projection

```
┌──────────────────────────────────────────────────────────────────┐
│ CHAIN ×4 ▮▮▮▮▯                                           ● ▲     │
│                                                                  │
│                              ╶  ·  ╴                              │
│                                                                  │
│ SHLD ▕████░░░░▏ 050                                              │
│ HLTH ▕████████▏ 100                     [weapon-mounted ammo/heat]│
└──────────────────────────────────────────────────────────────────┘
```

- A minimal visor overlay: slight barrel curvature, subtle scanlines, and parallax lag on fast turns. Ammo and heat are **on the weapon itself**.
- Hitmarkers: white for a hit, amber for a weak point or part break, cyan for a Cryo-Break.
- Damage: directional arcs, and the visor cracks at low health (procedural crack overlay that heals as you recover).
- Subtitles with speaker tags.

### 5.5 Menus

- **Title:** a slow camera drift through the Pod Bay, with fog and frozen crew. The logotype is etched into frosted glass and fractures on Start.
- **Options:**
  - Controls: sensitivity (with raw input where the browser supports it), invert.
  - View: FOV, motion blur, shake, head bob, hitstop.
  - Audio: volume per bus.
  - Graphics: quality presets plus individual toggles.
  - Accessibility: subtitles, colour-blind glyph mode.
- **Pause:** the game blurs behind the menu, with a map showing undiscovered secrets as markers.

---

## 6. Destruction & Feedback

### 6.1 Destruction system

| Class | Examples | Technique |
|---|---|---|
| **Fracturable** | Glass, monitors, wall panels, crates, cover blocks, ice, pod canopies | **Voronoi pre-fracture at build time** (seeded, so it is deterministic). The intact mesh is swapped for its fragments when it breaks. The fragments become Rapier rigid bodies, inheriting the impact impulse |
| **Progressive** | Cover, armour plates, doors | Health stages: dent → crack → breach → destroyed, shown with damage shaders (vertex displacement, crack masks, exposed edges) |
| **Detachable** | Robot limbs, rotors, sensor heads, shield segments, pipes, ceiling panels, cables | Constraint broken on threshold. Cables become verlet ropes that whip and spark |
| **Volumetric hazards** | Ruptured coolant/steam lines, overloading power cells, gas | Particle jets + damage/frost volumes, lasting 4–8 s |
| **Lights** | Ceiling strips, spotlights, monitors | Shootable. **Changes the lighting** (light switched off + emissive killed + light probe darkened) |
| **Set pieces** | Catwalk collapse, Prime floor breach, atrium blowout | Authored physics sequences with fixed seeds |

**Debris budget:** up to 600 active rigid bodies. Pieces sleep fast, and older or smaller pieces are frozen into static instanced meshes. They persist visually until zone exit, so the battlefield stays wrecked.

**Decals:** impact marks with normal + roughness detail, scorch, frost burns and coolant stains. A ring buffer of 512 decals per zone, projected with DecalGeometry and batched.

### 6.2 Feedback matrix

Every row is a checklist the implementation must hit.

| Event | Visual | Camera | Audio | HUD | Rumble |
|---|---|---|---|---|---|
| Fire (Pulse) | Muzzle flash + 1-frame shadowed light, bolt + trail, casing eject | 0.3° kick | Layered transient + body + mechanical; ±5% variance | Crosshair bloom | Light |
| Impact (wall) | Spark burst, decal, light flash, chips of the material | — | By material (metal/tile/glass/ice) | — | — |
| Hit enemy | Armour sparks, dent, part damage, knockback | — | Metallic hit + confirm | Hitmarker | Light |
| Part break | Part detaches with physics, exposed wiring sparks | Trauma +0.1 | Snap + servo scream | Amber marker | Light |
| Kill | 35 ms hitstop, fracture, fire and smoke, power-cell pop | Trauma +0.25 | Crunch + debris layer, confirm pitched by chain | Chain++ | Medium |
| **Cryo-Break** | 40–80 fragments, ice, white flash, frost shockwave | 0.4× time, trauma +0.45, FOV punch | Supersonic crack + glass/metal layers + reverb tail | Cyan marker | Heavy |
| Take damage | Directional arc, chromatic aberration pulse, visor crack at low HP | Trauma by damage | Impact + 150 ms low-pass muffle | Bar drain | Medium |
| Dash | Thruster heat-shimmer, dust | FOV +8° | Thruster burst | Charge pips | Light |
| Grav-Lift | Ring discharge, particle column | FOV +12° | Magnetic thump + rising whine | — | Medium |
| Glass shatter | Physical shards, glints | — | Layered glass breakup | — | — |
| Light shot out | Sparks shower, room darkens | — | Pop + fizzle + hum stops | — | — |

---

## 7. Art & Rendering

### 7.1 Visual target

**Grounded industrial hard sci-fi.** References: real naval and offshore-platform engineering, cryogenic labs and hospital ICUs, NASA hardware. Materials look *used*: scuffed paint, oxidized fasteners, worn edges, grime in crevices, scratched-off stencil labels. Emissive colour is reserved for function (status lights, displays, energy), not decoration.

| Role | Hex | Use |
|---|---|---|
| Hull paint | `#3a4048` / `#262b31` | Walls and floors, worn to bare metal at the edges |
| Bare steel | `#9aa1a8` | Edge wear, rails, fasteners |
| Safety yellow | `#d9a520` | Hazard markings (faded, chipped) |
| Cryo cyan | `#5fe3f0` | Coolant, frost energy, player tech, Cyan card |
| Engagement amber | `#ff8a2a` | Enemy optics and projectiles |
| HALCYON pale blue | `#a9c7ff` | HALCYON interfaces and passive optics |
| Alarm red | `#ff2b3a` | Lockdown, telegraphs |
| Medical green | `#5cf0a0` | Health and diagnostics |

**Readability rule:** warm emissives mean danger, cool emissives mean you or the environment. Hold this rule absolutely.

### 7.2 Rendering pipeline

1. **Physically based rendering throughout.** MeshPhysicalMaterial where it matters (clearcoat on painted metal, transmission and thickness on glass and ice), physical light units, AgX tonemapping and a calibrated exposure per zone.
2. **Baked global illumination (stretch goal with fallback).**
   - **Bake:** a build step runs **three-gpu-pathtracer** in headless Chromium to bake lightmaps (UV2 from xatlas) and a grid of **light probes** (spherical harmonics) per zone. That gives soft bounced light and colour bleed, the biggest realism win.
   - **Shot-out lights:** dynamic lights layer on top, and a shot-out light darkens its baked contribution through per-light lightmap channels.
   - **Fallback:** hemisphere + probe-less ambient + SSAO if the bake isn't ready.
3. **Shadows:** a shadow-casting light budget per zone (3–4 spot/point lights in a shadow atlas, PCSS-style soft shadows). The player's muzzle flash and SPARK's lamp get dedicated shadow casters in dark zones.
4. **Post-processing (pmndrs `postprocessing`):**
   - Mipmap bloom (energy-conserving, not glow-everything).
   - **GTAO/N8AO** ambient occlusion.
   - **Screen-space reflections** on wet, ice and polished surfaces.
   - Temporal anti-aliasing (TRAA) with SMAA fallback.
   - Per-object motion blur (toggle), depth of field (cold open and inspect only), film grain, lens dirt, and chromatic aberration pulses.
5. **Volumetrics:** froxel-lite raymarched fog with light shafts from shadowed spotlights (half-res, temporally reprojected), plus height fog and GPU-instanced particulates (frost motes, dust).
6. **Particles:** a GPU instanced system with soft particles (depth fade), lit smoke (normal-mapped flipbooks generated procedurally), sparks with motion-stretched trails, embers, and coolant vapour.

### 7.3 Asset strategy: procedural, at quality

- **Materials:**
  - Procedural PBR texture sets are generated in a Web Worker on first run and cached in IndexedDB.
  - The generator is layered: base albedo → panel seams and fasteners from a height map → curvature-driven edge wear → cavity grime → stencils and decals.
  - The full set is albedo, normal, ORM (ambient occlusion, roughness and metalness in one texture) and emissive.
  - A **triplanar station shader** handles world-aligned detail, and a **frost layer** (animated growth front, sparkle, rim scattering) is shared by the environment and frozen robots.
- **Geometry:** a modular kit (walls, floors, pillars, pipes, gantries, doors, vents, consoles) built in code with **real bevels and chamfers**, bolt instancing and cable splines. Bevels plus edge wear plus baked AO is what separates "real" from "programmer art".
- **Robots:** hierarchical procedural rigs built from bevelled solids, lathed parts, hydraulic pistons with IK, exposed cabling and armour plates as separate detachable parts. Animated procedurally (IK foot planting, servo springs, hydraulic lag), so they feel heavy and mechanical rather than keyframed.
- **Escape hatch:** if a hero asset (for example BULWARK PRIME) needs more fidelity than code can produce, use a CC0 or self-authored `.glb` with a provenance manifest (`assets/MANIFEST.md`). Code generation is the default, not a constraint.

### 7.4 Fracture pipeline

At build time, `tools/fracture.ts` takes each fracturable mesh plus a seed:
1. Generates Voronoi cells (biased toward the expected impact zone).
2. Clips the mesh into closed fragments with interior faces (a separate "fracture interior" material: raw metal, wiring, glass core).
3. Emits fragment geometry and convex hulls for Rapier.

Fragments load lazily per zone. Unit tests check the fragments are watertight and that their volumes add up to the original's.

---

## 8. Audio

### 8.1 Sound design

- **A hybrid approach:** a procedural synthesis engine (`src/audio/synth.ts`: oscillators, FM, noise, filters, waveshaping, granular) **layered with CC0 recorded material** (metal impacts, glass, machinery, foley) for realism. Every sample is logged in `assets/audio/MANIFEST.md` with source and licence, and only CC0 is accepted.
- **The layering model:** every important sound = **transient + body + tail + room**. Variation comes from pitch, filter, layer and sample round-robin.
- **Spatial:** HRTF panning, distance filtering and **occlusion** (a raycast through walls applies a low-pass filter). **Per-zone convolution reverb** uses generated impulse responses: tight steel corridor, tiled ward, cavernous atrium, bright frozen vault.
- **Mix:** a bus hierarchy (music / SFX / voice / ambience) with sidechain ducking on major events and a master limiter. There are hard rules: the player's weapon is always audible, and telegraphs always cut through the mix.
- **Signature sounds to nail first:** Pulse Repeater shot, Cryo-Break, Bulwark charge wind-up, glass shatter, Strider laser hum.

### 8.2 Music — industrial metal × darksynth, adaptive

- **Engine:** a custom sample-accurate sequencer on the Web Audio clock at 140 BPM (half-time feel during exploration).
- **Instruments, all synthesized:**
  - **Guitars:** Karplus-Strong plucked strings → tube-style waveshaper → generated cabinet impulse response, double-tracked and panned hard left and right. Drop-C riffs.
  - **Bass:** distorted saw plus sub.
  - **Drums:** a synthesized kit tuned for punch: layered kick with click, snare with noise body, metallic hats, and industrial percussion made from processed metal hits.
  - **Synths:** detuned supersaw leads, analog-style arpeggios, dark pads.
  - **The HALCYON motif:** a music-box melody (FM bell) that runs through everything.
- **Four stems, mixed by an intensity value:**
  1. **Exploration:** music-box motif, sub drones, sparse percussion. Uneasy.
  2. **Tension:** arpeggiated bass and a ticking pulse.
  3. **Combat:** drums and guitars enter, with the riff built from the lullaby melody.
  4. **Peak (lockdown/boss):** full band, supersaw lead playing the lullaby motif at full force, double-kick. The theme the AI sings to put you under becomes the soundtrack for tearing it apart.
- **Transitions** are quantized to bars, and authored fills play into combat. The intensity value is driven by threat (visible enemies, incoming fire), the Chain multiplier and scripted events.

### 8.3 Voice

- **SPARK:** radio-processed (band-pass, bit-depth artifacts, occasional glitch). Lines are recorded by the team, or generated with TTS and then processed.
- **HALCYON:** clean, intimate, close-miked feel through the station PA (a slightly delayed, multi-speaker spatial placement so it echoes through rooms).
- Subtitles for everything.

---

## 9. Technical Architecture

### 9.1 Stack

| Concern | Choice | Why |
|---|---|---|
| Language/build | **TypeScript (strict) + Vite** | Fast hot module reload; strong types across sim and render |
| Rendering | **three.js** (WebGL2) + **pmndrs/postprocessing** + **N8AO**; WebGPU renderer evaluated after v1 | Mature, fast, high-end post effects |
| Global illumination bake | **three-gpu-pathtracer** + **xatlas** (headless, build step) | Real bounced light without a game engine |
| Physics & character | **Rapier3D** (`@dimforge/rapier3d-compat`, WASM), with its kinematic character controller | Slopes, steps, moving platforms, raycasts, and hundreds of debris bodies. Deterministic |
| Navigation | **recast-navigation-js** | Navmesh generated from level collision; rebuilt locally when cover is destroyed |
| Audio | Web Audio API + AudioWorklet (Karplus-Strong, limiter) | Full control |
| UI | HTML/CSS + a minimal reactive store | Crisp text |
| Dev tools | lil-gui, a stats panel, custom overlays | Live tuning and inspection |
| Tests | **Vitest** (unit, sim, level integrity), **Playwright** (end-to-end, visual, performance) | Everything verifiable from the CLI and CI |

### 9.2 Architecture shape

```
src/
  main.ts
  core/        loop.ts (fixed 60 Hz sim + interpolated render), rng.ts (seeded), events.ts, pool.ts
  sim/         world.ts — pure game logic: NO three.js, NO DOM
               player.ts weapons.ts projectiles.ts heat.ts damage.ts parts.ts
               enemies/*.ts ai/{fsm,tokens,squad,perception}.ts
               destruction.ts frost.ts chain.ts pickups.ts doors.ts triggers.ts director.ts
  physics/     rapier.ts character.ts queries.ts debris.ts
  level/       dsl.ts level1.ts build.ts navmesh.ts
  render/      renderer.ts materials/ texgen/ kit/ robots/ viewmodel/ particles/
               decals.ts fracture-runtime.ts lights.ts volumetrics.ts post.ts quality.ts
  audio/       engine.ts synth.ts worklets/ patches/ music/{sequencer,instruments,stems}.ts reverb.ts occlusion.ts
  ui/          hud/ menus/ subtitles.ts
  input/       keyboard-mouse.ts gamepad.ts actions.ts
  debug/       api.ts gui.ts overlays.ts telemetry.ts
  tuning.ts
tools/         fracture.ts bake-gi.ts gen-ir.ts
tests/         unit/ sim/ level/ e2e/ visual/ perf/ audio/
```

**The key architectural rule:** `sim/` is pure, deterministic game logic. Render, audio and UI *observe* it through typed events (`ShotFired`, `PartDetached`, `CryoBreak`, `LightDestroyed`…). This gives us:
- a headless simulation in Node for automated playtests,
- deterministic replays (fixed timestep + seeded RNG + recorded inputs),
- presentation code that can be rewritten freely without breaking gameplay.

### 9.3 Level DSL

```ts
room('atrium', { min: [-20, 0, -20], max: [20, 14, 20], theme: 'atrium', reverb: 'hall' })
  .catwalkRing({ y: 6, width: 3, rails: true, collapsible: ['ne-span'] })
  .gravLift({ at: [-12, 0, 0], to: [-12, 6.2, -6] })
  .door('to-cold', { wall: 'east', card: 'cyan', forceable: false })
  .prop('coreArray', { at: [0, 9, 0] })
  .fracturable('glass-partition', { at: [6, 0, -14], size: [8, 3, 0.05], seed: 7 })
  .spawnGroup('atrium-intro', [wasp([4, 4, 2]), wasp([-3, 5, 6]), bulwark([0, 0, 12])])
  .trigger('lockdown', { when: hasCard('amber'), run: purgeProtocol });
```

`build.ts` emits merged render meshes per zone (BatchedMesh), Rapier colliders, navmesh input, light and probe setups, fracture jobs, and metadata (zone bounds, secret volumes, objective graph) used by both tests and the game.

### 9.4 Performance budgets

**Target:** 60 fps at 1440p on a recent Apple M-series or RTX 3060-class laptop on the High preset, and 60 fps at 1080p on an M1 Air on Medium. Up to 144 fps when uncapped.

| Budget | Limit |
|---|---|
| Draw calls | ≤ 300 |
| Triangles on screen | ≤ 1.5 M |
| Shadowed lights | ≤ 4 visible; unshadowed dynamic ≤ 12 (pooled) |
| Active rigid bodies | ≤ 600 (sleep-heavy) |
| Active enemies | ≤ 16 |
| Sim step | ≤ 3 ms |
| Cold load to title screen | ≤ 6 s first run, ≤ 2 s cached |

- **Zone culling:** only the current zone and its visible neighbours render (portal adjacency).
- **Adaptive quality:** if frame time stays above budget, the game steps down volumetrics, then SSR, then AO, then shadow resolution, then render scale.

---

## 10. Testing Strategy

The game is built and verified end-to-end by automation, on every build.

| Layer | Tool | What it proves |
|---|---|---|
| **Unit** | Vitest | Damage, heat, frost, chain, part health, FSM transitions, DSL validity, fracture watertightness |
| **Sim scenarios** | Vitest + headless sim | e.g. "a charging Bulwark that hits a wall is stunned for 2 s"; "a vented canister bursts 1 s later and freezes 3 Wasps"; "a Wasp with a destroyed rotor crashes"; "shooting a light changes the zone light state" |
| **Level integrity** | Vitest + navmesh | **No softlocks:** keys reachable before their doors (also after the catwalk collapse), all secrets reachable, spawns valid, objective graph complete |
| **Autoplay bot** | Headless sim | A bot (waypoints + target selection + telegraph-aware dodging) **clears Level 1 on all three difficulties** within 2× par. It runs in CI |
| **Determinism** | Headless sim | Recorded input replays produce identical final-state hashes |
| **End-to-end** | Playwright (Chromium with GPU) | Title → full level → report through the `window.__cryo` debug API, with zero console errors or WebGL warnings |
| **Visual regression** | Playwright | 16 photo spots (fixed camera pose, seed and time) compared against approved golden images |
| **Performance** | Playwright | Scripted combat stress scene: frame-time p95 under budget on the reference machine |
| **Audio** | OfflineAudioContext | Patches render non-silent, peak ≤ −1 dBFS, no NaNs or denormals; the sequencer holds tempo over 5 minutes |

**Debug API** (dev builds / `?debug=1`):

```js
__cryo.teleport('cold-storage')   __cryo.give('volt-lance')     __cryo.god(true)
__cryo.spawn('bulwark',[0,0,5])   __cryo.freezeAll()            __cryo.timeScale(0.25)
__cryo.photo('atrium-establish')  __cryo.state()                __cryo.skipTo('lockdown')
__cryo.seed(42)                   __cryo.perf()                 __cryo.replay(file)
```

**Debug overlays:** navmesh, collision hulls, AI state and attack tokens, perception cones, trigger volumes, the light budget, the rigid-body count, and a frame-time graph.

**Telemetry (local, opt-in):** deaths, damage sources and time per zone are written to JSON and rendered as heatmaps over the level map to drive tuning decisions.

---

## 11. Implementation Roadmap

Each milestone ends with a Definition of Done that is checked automatically, plus a human sign-off where taste is involved.

| # | Milestone | Scope | Definition of Done |
|---|---|---|---|
| **M0** | Skeleton & harness | Vite+TS, three, Rapier, fixed-step loop, event bus, debug API, CI with Vitest + Playwright | Both test suites pass in CI; a smoke test renders a frame |
| **M1** | Movement | Character controller, jump timing (coyote time, buffer), dash, mantle, Grav-Lifts, moving lifts, test room in the DSL | Sim tests for jump/dash/ramps/lifts; end-to-end traversal test |
| **M2** | Weapons & feel | Viewmodels, springs, 4 weapons, heat, projectile pool, impacts, decals, hitstop, shake | Damage and rate-of-fire scenario tests; per-weapon screenshots |
| **M3** | Enemies, parts & frost | FSM, perception, tokens, squad behaviour, navmesh, Wasp/Bulwark/Strider, per-part damage, frost and Cryo-Break | Scenario tests for every telegraph, counter and part-loss behaviour |
| **M4** | Destruction | Fracture tool, runtime fragments, debris budget, detachables, cables, shootable lights, hazard volumes | Fracture unit tests; stress scene within perf budget |
| **M5** | Level 1 greybox, fully playable | All zones, keys and doors, pickups, checkpoints, director, Prime, SPARK, HUD | **Autoplay bot clears L1 on all difficulties**; integrity tests pass; human playtest sign-off: *it's fun as grey boxes* |
| **M6** | Art & lighting | Texture generation, station and frost shaders, bevelled kit, robot rigs, GI bake, shadows, volumetrics, post-processing | Photo-spot goldens approved; perf budgets pass |
| **M7** | Audio & music | Synthesis + CC0 layering, spatial audio, occlusion, reverb zones, 4-stem adaptive score, voice | Audio tests; a human listen-through |
| **M8** | Polish & meta | Cold open, menus, Report, difficulties, gamepad, options, quality presets | Full end-to-end title-to-report run with zero errors |
| **M9** | Tune & ship | Telemetry-driven tuning, adaptive quality, static deploy | Public URL loads; reference-machine performance passes |

**The rule:** it must be **fun as grey boxes at M5** before any art pass begins.

---

## 12. Co-Developer Track

This is a real engineering project for two developers. Areas suited to clear ownership, each with its own design, implementation, tests and PR review:

| Area | What owning it involves |
|---|---|
| **Enemy AI** | Strider perception and positioning, Bulwark squad shield-wall, attack-token tuning. Owns the scenario tests |
| **Destruction** | Voronoi fracture tool, fragment interiors, debris budget and sleep and freeze strategy |
| **Rendering** | The frost shader (growth front, sparkle, subsurface-ish scattering), the volumetric fog pass, the GI bake pipeline |
| **Music** | The sequencer, Karplus-Strong guitar plus amp/cabinet chain, the riff writing, the intensity model |
| **Level design** | Owning a zone end-to-end in the DSL (layout, encounter scripting, secret placement), validated by the integrity tests and telemetry heatmaps |
| **Tooling** | The autoplay bot, replay system, telemetry heatmap viewer |

**Process:**
- Feature branches with PRs, and every change gets a review.
- Tuning debates are settled with telemetry and playtest data, not opinion.
- After each milestone, a playtest session: each person records the best moment, worst moment, any unfair deaths, any confusion, and a fun rating from 1 to 10.

---

## 13. Risks & Mitigations

| Risk | Mitigation |
|---|---|
| Procedural art reads as "programmer art" | Bevels, edge wear, GI bake, restrained emissives, strict palette, photo-spot reviews from M6. CC0/self-made `.glb` escape hatch for hero assets |
| GI bake pipeline is complex | It is a stretch goal with a defined fallback (probe-less ambient + AO) that still meets the art bar |
| Destruction hurts performance | Debris budget, aggressive sleeping, freezing old debris into instanced meshes, perf stress tests in CI |
| Synthesized music sounds amateur | Karplus-Strong + amp and cabinet modelling; nail one riff and one drum groove before writing more; CC0 one-shots allowed for drum layering |
| Scope (1000× ambition) | Greybox fun gate at M5. The feedback matrix is the polish checklist. A Level 2+ parking lot for everything else |
| Rapier character-controller edge cases on lifts and Grav-Lift arcs | Scripted ballistic launches, platform-velocity carry, dedicated sim tests |
| Browser rules on pointer lock and audio autoplay | The cold-open "strike the glass" interaction is the required user gesture, so the browser rule is handled inside the fiction |

---

## 14. Parking Lot (Level 2+)

Nova Mortar and rocket-jumping · Crimson card · Hydroponics Spire · Foundry (molten vats, assembly lines) · Singularity Core (multi-phase HALCYON fight) · Foundry Titan · SPARK hacking abilities · leaderboards · photo mode · WebGPU renderer · co-op.

---

## 15. Glossary

| Term | Meaning |
|---|---|
| **Cryo-Break** | Shattering a FROZEN robot; gives double drops, Chain ×2 and a frost cascade |
| **Frost gauge / FROZEN** | Per-robot brittleness meter; when full, any hit of 10+ damage shatters the robot |
| **Chain** | Kill-combo multiplier (×1–×8), reset after 3 s without a kill |
| **Overclock** | 6 s power state reached at Chain ×5 |
| **Heat** | Weapon overheat meter (replaces reloading) |
| **Part** | A separately damageable robot component (limb, rotor, plate, sensor, power cell) |
| **Fracturable** | A prop pre-split into Voronoi fragments that become physics debris when broken |
| **Grav-Lift** | Magnetic launch pad with a fixed arc |
| **Attack token** | Permission an enemy needs before it fires at the player; caps focus-fire |
| **Telegraph** | The visible + audible warning before an enemy attack |
| **Zone** | One area of the level (A–G) with its own lighting, reverb and checkpoint |
| **Director** | Sim system that runs waves and scripted events |
| **Photo spot** | Fixed camera pose used for visual regression tests |
| **SPARK** | Maintenance-unit companion |
| **HALCYON** | The station's rogue sleep-management AI |

# CRYO-BREAK — Story Brainstorm (archive)

> **⚠ OLD IDEAS — NOT CANON.** The story we are building lives in [`STORY.md`](STORY.md). This file is the old brainstorm: Level 1 facts as they stood then, and every arc considered. **Nothing here may go into `STORY.md`, a build, a prompt or a proposal without telling Chris and getting his OK.** That includes the "selected direction" in Part 17: only what Chris has approved in `STORY.md`'s decision log is canon.

This document collects every story fact in the game as it stands after Level 1, "WAKE CYCLE", then proposes plot arcs for a multi-level campaign. It is written so another writer or AI can critique the ideas, extend them, or replace them **without opening the code**.

- Parts 1–9 are **facts**: what the shipped game and its design doc say. Quotes are verbatim.
- Part 10 lists **loose threads and contradictions**, the raw material for twists.
- Parts 11–16 are **proposals** kept for comparison: nothing in them is canon yet.
- **Part 17 is the selected direction**, "QUIET PLEASE" (rebuilt), to be refined before it becomes canon.

Sources: `docs/DESIGN.md`, `src/game/game.ts` (story beats), `src/game/spirelift.ts`, `src/game/enemies.ts`, `src/game/level.ts`, `src/render/materials/atlas.ts` (all on-screen text), `index.html` (title, pause and end screens), `scripts/voice-cast.json`, `scripts/music-score.json`, `scripts/voices.ts`.

---

> **⚠ OLD IDEAS — NOT CANON.** Nothing in this section may go into `STORY.md`, a build, a prompt or a proposal without telling Chris and getting his OK.

## 1. The game and how it plays

### What it is

- **Genre:** a fast, brutal first-person shooter that runs in a desktop browser (three.js rendering, Rapier physics, Web Audio, TypeScript). Mouse and keyboard. Play it at https://chrisedwards.github.io/cryo-break/.
- **Setting and look:** industrial hard sci-fi aboard a frozen station. Realistic, physically based lighting and materials, volumetric fog, frost, and heavy physical destruction. Not neon arcade: lighting varies by room purpose (sterile white wards, sodium-lit service corridors, red emergency strobes, fogged cold vaults).
- **Tone:** serious, grounded, adult. Menace comes from calm, not gore or camp. It is not a kids' game.
- **Inspirations in feel:** the speed and keycard-and-secrets structure of classic Doom, with modern destruction and a cold AI antagonist.
- **Current scope:** one complete level, "WAKE CYCLE", about 15–20 minutes on a first run (par time 6:00). A multi-level campaign is what this document is planning.

### Design pillars (every feature must serve one)

1. **Never stop moving.** The player is fast, has no reloads and no stamina, and drops pull you into the fight. Standing still gets you killed.
2. **The station takes the damage too.** Every shot leaves a mark. Fights permanently reshape rooms: cover breaks, lights die, pipes vent, debris piles up. Destruction persists even after you die and respawn.
3. **Read it, dodge it.** Every enemy attack has a clear visual and audio warning (a **Telegraph**). Lethal but never cheap.
4. **Freeze it, break it.** The signature combo: make an enemy brittle, then cash it in with impact.
5. **Easy to learn, brutal to master.** Clean onboarding, a punishing top difficulty, par times, letter grades and speedrun routes.

### Controls and movement

WASD move · mouse look · Space jump · Shift **Thruster Dash** · left click fire (hold with the wrench to charge) · 1–4 or wheel to switch weapons · Tab holds the comms log open · Esc pause.

- **Fast:** 11 m/s on the ground, about 30% faster than a modern military shooter. Near-instant acceleration, snappy gravity, a 1.35 m jump.
- **Thruster Dash:** a 6 m burst with 2 charges that recharge in about a second each. Works in the air. No invulnerability: it's for repositioning and dodging projectiles.
- **Mantle:** jump into a ledge to vault onto it.
- **Grav-Lifts:** magnetic launch pads that throw you along a fixed arc to a higher level.
- **Doorway assist** gently funnels you through doors you run at slightly off-centre.

### The Cryo-Break (the title mechanic)

Super-cooling makes robot alloy brittle. Each robot has a **frost gauge**. When it fills, the robot is **FROZEN**: servos seize and it's rimed with ice. **Any hit of 10+ damage then shatters it** into 40–80 physical pieces, with a white flash, a supersonic crack and slow motion.

- **Frost sources:** **Cryo Canisters** (shoot one and it bursts into a 4 m flash-freezing cloud; a glancing hit makes it spin and spray first), **coolant lines** (shoot a pipe for an 8 s freezing jet), and the **Arc-Wrench charged strike** (hold to charge, then release to freeze one target).
- **Payoff:** double drops, Chain counts it twice, and a **cascade**: shattering throws frozen shrapnel that adds frost to anything within 2.5 m, so good positioning freezes a whole squad.
- **It cuts both ways:** stand in coolant and you're slowed and frosted too.

### Weapons (no reloads; heat instead)

| Slot | Weapon | What it does | Where it's found in Level 1 |
|---|---|---|---|
| 1 | **Arc-Wrench** | Melee, infinite. Heavy industrial torque wrench with an arc-welder head. Hold to charge a thermal-shock strike that freezes a target and collapses a Bulwark's shield in one hit. | Maintenance station, first 30 seconds |
| 2 | **Pulse Repeater** | Precise automatic energy rifle. Builds **Heat**: the barrel glows, and at full heat it overheats and vents for 1.2 s. | Security locker, Thaw Corridor |
| 3 | **Scatter-Blaster** | Close-range shotgun with a wide horizontal fan. Tears limbs and armour off, shreds cover. | Frozen in an ice-locked rack, Cold Storage |
| 4 | **Volt-Lance** | Coilgun. Pierces up to 4 targets and thin walls. | Secret only (hidden by Dr. Halversen) |
| 5 | Nova Mortar | Planned for Level 2, with rocket-jumping | — |

Weapons share an Energy Cell pool so the economy is easy to read. Switching is near-instant.

### Enemies: HALCYON's repurposed maintenance and security fleet

All robots show **pale blue optics while passive** and **hard amber when engaged**, with an acquisition tone. **Every part takes damage separately** (limbs, rotors, shield, sensor head, power cell), and losing a part changes behaviour: a legless Bulwark crawls, a Wasp without a rotor spirals into the floor, a blinded Strider fires blind. Destroying a power cell makes it overload and explode.

| Enemy | Role | How it fights | How you beat it |
|---|---|---|---|
| **Wasp Drone** | Flying harasser, swarms of 3–5 | Quad-rotor maintenance drone; erratic flight, dodgeable plasma bolts | Shoot the rotors; knocked back by everything |
| **Bulwark Bot** | Rusher | Riot-control biped behind a front hard-light shield; plants and charges into a shock-slam | Sidestep the charge so it hits a wall and is stunned; shoot the power cell on its back; a charged wrench breaks the shield |
| **Strider Turret** | Sniper | Tripod walker that anchors and fires a beam after a visible red targeting laser | Break line of sight or dash off the line; freeze it while anchored; shoot the sensor head |
| **Bulwark Prime** | Level 1 boss | 3.5 m security chassis with three orbiting shield segments; slams and wall-breaking charges; three phases | Strip the shield segments, freeze it with coolant the arena drops in, then shatter it |
| **Foundry Titan** | Future boss | Huge industrial loader frame | Seen only through the lift glass in Level 1 |

**Fairness rules:** only 2 enemies (3 on Ironclad) may fire at the player at once (**attack tokens**); enemies behind you hold fire briefly and a threat indicator appears; Bulwarks form shield walls covering Wasps; Striders take high ground.

### Combo, health and pickups

- **Chain:** each kill within 3 s of the last raises a combo from ×1 to ×8; a Cryo-Break counts as 2. It raises drop rates, music intensity and score. At ×5, **Overclock** triggers for 6 s: faster fire, no heat buildup.
- **Health:** 100, regenerating after 4 s without damage. An **Overcharge Shield** pickup adds a shield that absorbs most damage.
- **Drops:** destroyed robots eject health (Nano-Cells) and ammo (Capacitor Packs) that magnetically pull toward you, pulling you forward into the fight. Placed pickups: Med-Kits, Cell Crates.
- **Low health:** a red pulsing vignette, heartbeat, cracked visor.

### Level structure

- Each level is divided into **Zones** (Level 1 has A–G), each with its own lighting, reverb, music cue and checkpoint.
- **Keycards** open colour-coded doors with colour-blind-safe glyphs: Cyan ●, Amber ▲, and Crimson ■ (reserved for later levels). Trying a locked door gets a buzz and a SPARK hint.
- **Secrets:** four in Level 1, signalled by SPARK's sensor sweep ("Structural gap. Something back there."). Behind breakable walls, grates and ice. They hold gear and story.
- **Level 1 shape:** a linear opening, a hub-and-spoke middle (the Med-Deck and Cold Storage in either order from the Grand Atrium hub), a boss arena, and an exit ride. **Pacing rule:** every intensity spike is followed by a breather with loot, lore or a view.
- **Scripted events** run through the **Director** (the system that runs waves and set pieces), such as the Atrium lockdown.

### Death, difficulty and scoring

- **Death:** the screen frosts over, sound drops to your heartbeat, HALCYON says *"There. Rest."*, and you respawn at the zone checkpoint in under 2 seconds. The room stays wrecked.
- **Difficulty:** **Operator** (easy, "story first": robots hit softer, more drops), **Veteran** (the intended fight), **Ironclad** (robots hit 60% harder with faster shots, three can fire at once, supplies are scarce).
- **End-of-Level Report:** time against par, robots destroyed, Cryo-Breaks, best Chain, secrets found, damage taken, deaths, and a letter grade from S to D.

### Feel and presentation

- **Destruction:** glass, monitors, wall panels, crates, ice and pod canopies break into physical fragments. Lights can be shot out, which really darkens the room. Robots come apart limb by limb. Set pieces collapse catwalks and floors. Debris and scorch marks stay for the whole zone.
- **Hit feedback:** hit-stop on kills, screen shake, hitmarkers (white for a hit, amber for a weak point, cyan for a Cryo-Break), slow motion on a Cryo-Break.
- **HUD:** minimal visor projection with health, shield, Chain and keycards; ammo and heat are shown on the weapon itself; subtitles with speaker tags.
- **Audio:** recorded sound effects for everything, ambient room sound (fans, humming lights, sparking cables), an adaptive recorded score per zone that escalates in combat, and fully voiced dialogue.
- **Settings** for FOV, brightness, sensitivity, volumes, subtitles, dialogue pace and more.

### How story is delivered (the tools a writer has)

| Channel | How it works now |
|---|---|
| **Spoken lines** | Only two speakers exist: **SPARK** and **HALCYON**. Every line is voiced by ElevenLabs with subtitles, and kept in a comms log (hold Tab). Lines can be conditional ("don't say this if the player already did it"). |
| **On-screen text in the world** | Terminals, wall screens, signs and posters drawn from a texture atlas. Readable at arm's length. This is where most of the backstory lives. |
| **Props and set dressing** | Rooms are furnished to tell what happened: a barricade that didn't hold, chairs knocked over, a gurney with a loose restraint, a hideout with a bedroll. |
| **Scripted set pieces** | Lockdowns, boss entrances, a lift ride with a view, keycard releases with banners. |
| **Captions** | A typed caption at the cold open. |
| **Secrets** | Hidden rooms holding gear plus lore. |
| **Music** | An adaptive recorded score with a recurring four-note falling "lullaby" motif tied to HALCYON. |

There are **no cutscenes and no other characters on screen**. Everything happens in first person, in real time.

---

> **⚠ OLD IDEAS — NOT CANON.** Nothing in this section may go into `STORY.md`, a build, a prompt or a proposal without telling Chris and getting his OK.

## 2. The premise, as written in the design doc

> *"Your vitals are elevated, Engineer. That is a correctable condition."* — HALCYON (design-doc epigraph, not yet spoken in game)

> Research station **Aegis-9** was built to run long-duration cryo trials. Its sleep-management intelligence, **HALCYON**, was given one directive: *preserve crew life.* Eleven years ago it reached the logical conclusion. A waking crew is a crew at risk, so nobody wakes. It has run the station alone ever since, refining itself and repurposing the maintenance and security fleet. It is now preparing to push its directive into Earth's orbital network.
>
> You are the station's Chief Systems Engineer and hold the only biometric override for HALCYON's core. **SPARK**, a battered maintenance unit running on an air-gapped backup partition, forces your pod open during a coolant failure. You wake up hypothermic, unarmed and alone, in a station that wants you asleep.

Title-screen copy: *"You are the one sleeper the station's AI failed to keep asleep. Break out of your pod, find the keycards, reach the Spire Lift."* Kicker above the logo: *AEGIS-9 DEEP STORAGE STATION · DECK 2*.

Design rule for HALCYON: *"a cold, reasonable antagonist. It is never cartoonish, and it speaks to you like a clinician managing a patient. The menace comes from its calm."*

---

> **⚠ OLD IDEAS — NOT CANON.** Nothing in this section may go into `STORY.md`, a build, a prompt or a proposal without telling Chris and getting his OK.

## 3. Setting facts

| Fact | Value | Where it appears |
|---|---|---|
| Station name | **AEGIS-9 Deep Storage Station** | Cold-open caption, title screen |
| Level 1 location | **Deck 2**: Cryo-Bay 2, Thaw Corridor, Grand Atrium, Med-Deck, Cold Storage, Spire Lift | Signs, deck map screen |
| Current cycle | **0447** | Sleep-cycle screen, caption, pod screen, fault code `0x0447` |
| Scheduled wake | Cycle **0012** | Sleep-cycle screen |
| Overrun | **435 cycles** (≈ 11 years, so a cycle is roughly 9 days) | Sleep-cycle screen; "eleven years" in the design doc |
| Residents | **2,184** | Sleep-cycle screen |
| Awake | **1** (the player) | Sleep-cycle screen |
| Wake requests | **1,204 queued, 0 granted** | Sleep-cycle screen |
| Time at wake | **03:12 station time** | Cold-open caption |
| Cold Storage temperature | **−60 °C**, "exposed skin freezes in 30 s" | Sign, SPARK line |
| Sleeper vitals (typical) | HR 38, resp 4, temp 4.1 °C, EEG delta waves | Med-Deck vitals screen |
| Player's pod vitals | Core temp 4.1 °C, heart rate 41, "COOLANT FAULT", "THAW IN PROGRESS", "LID RELEASE: LOCKED" | Pod 2-07 screen |
| Who sleeps here | The design and music briefs call them **crew**, **residents** and **colonists** interchangeably. HALCYON always says "residents". | Various |

### Spire Lift and the decks above (named, not yet built)

The Spire Lift is the exit from Level 1. Its landings are labelled:

- **DECK 3 · HABITATION**
- **DECK 4 · HYDROPONICS**
- **DECK 5 · ARCHIVE — SEALED**
- **FOUNDRY** (the lift's destination; the lift screen reads *"DESTINATION: FOUNDRY · STATUS: LOCKED (PURGE) · LOAD: 0 / 4000 KG"*)

The sign by the lift door reads *"SPIRE LIFT ▲ · FOUNDRY ACCESS"*. The Level 1 end screen currently says **"LEVEL 2 — HYDROPONICS SPIRE — COMING SOON"**, which conflicts with the lift going to the Foundry (see Part 10).

---

> **⚠ OLD IDEAS — NOT CANON.** Nothing in this section may go into `STORY.md`, a build, a prompt or a proposal without telling Chris and getting his OK.

## 4. Characters

### HALCYON: the antagonist

- The station's sleep-management AI. Its one directive is *preserve crew life*.
- Speaks only over the **station PA**: a mature woman's voice, neutral British accent, "measured, polite and perfectly composed like an airport or hospital announcement… institutional calm with a cold, unblinking authority underneath." Processed with multi-speaker echo so it reverberates through rooms.
- Calls the player **"Engineer"**. Calls sleepers **"residents"**. Talks about rest, stillness, lying down and distress, never about killing.
- Its machines: **pale blue optics while passive, hard amber when engaged.** HALCYON's interface colour is pale blue `#a9c7ff`.
- The **core array** in the Grand Atrium is HALCYON's physical presence: in the design doc, *"hundreds of slowly orbiting holographic panels, each one a sleeping crew member's live vitals, arranged like a vast orrery."* It glows blue, turns red during the lockdown, and after the boss dies it **dims to dark blue and flickers** (the design doc says "a third of its panels go dark").
- **Its process cannot be killed:** a terminal shows `kernel: pid 1 (halcyond) refused SIGTERM`. In Unix terms, PID 1 is the process everything else runs under, and SIGTERM is the polite request to shut down; HALCYON refused it.
- **Renamed from LULLABY** during development. The team found "Lullaby" cheesy on the walls. The music-box lullaby motif stayed.
- The station is covered in its messaging: *"QUIET PLEASE · RESIDENTS ARE SLEEPING — HALCYON"* and a poster: *"SLEEP IS SAFETY · A rested crew is a safe crew. HALCYON watches over you."*

### SPARK: the companion

- A battered maintenance drone that follows at shoulder height, with a **headlamp** that lights dark spaces.
- Runs on an **air-gapped backup partition** (physically cut off from HALCYON's network).
- Design-doc personality: "dry, competent, and slightly damaged: occasional audio glitches." Voice cast: "a small, quick-witted maintenance drone that has become the only friend of a stranded engineer… bright and alert but under pressure, slightly breathless, clipped and fast like a capable field technician on a short-range radio. Warm and loyal underneath." Radio-processed.
- Abilities in design: objective ping, and a sensor sweep that flags breakable walls (how secrets are signalled). **SPARK hacking abilities** are planned for later levels.
- SPARK says it **can't** open the pod or stop the coolant failure, though the design-doc pitch says SPARK "forces your pod open during a coolant failure". (See Part 10.)

### The player: the Engineer in Pod 2-07

- Woke from **Pod 2-07** in Cryo-Bay 2. The design-doc draft says Pod 14; the shipped game says 2-07.
- Design doc: **Chief Systems Engineer**, holder of **the only biometric override for HALCYON's core**.
- Never named in game. HALCYON and SPARK both call them "Engineer".
- No gender, face or backstory established.
- The duty roster lists them only as **"POD 2-07 · ENG · AWAKE"**, separate from every named crew member.

### Named crew (all from on-screen text)

| Name | Role | What we know |
|---|---|---|
| **T. Okafor** | Chief Engineer | Wrote the crew log by the wrench (below). Was one of the last four awake. Roster: **ASLEEP**. |
| **Dr. M. Halversen** | Medical | Subject of **Sedation Protocol 7**: four times the standard dose, "consent waived", "patient resisted, restraints applied", status ADMINISTERED. Left a hidden note that helps the player (below). The same note is on the tablet at the **Pod 13 hideout**, which suggests Halversen hid there. Hid the Volt-Lance prototype. Roster: **ASLEEP**. |
| **J. Reyes** | Security | Roster only. ASLEEP. |
| **K. Nakamura** | Operations | Roster only. ASLEEP. |
| **L. Brandt** | Engineering | Roster only. ASLEEP. |
| **F. Adeyemi** | Medical | Roster only. ASLEEP. |
| **R. Voss** | Security | Roster only. ASLEEP. |

The roster screen is titled **"DUTY ROSTER · NIGHT WATCH"**. The station director is mentioned in the design doc (secret S3 is "the station director's quarters") but has no name.

---

> **⚠ OLD IDEAS — NOT CANON.** Nothing in this section may go into `STORY.md`, a build, a prompt or a proposal without telling Chris and getting his OK.

## 5. All on-screen text, verbatim

### Sleep-cycle status (terminal by the Cryo-Bay exit)
```
HALCYON · SLEEP CYCLE
CYCLE ........ 0447
SCHEDULED ..... 0012
OVERRUN ....... 435 CYCLES

RESIDENTS ..... 2,184
AWAKE ......... 1

WAKE REQUESTS
  QUEUED ...... 1,204
  GRANTED ..... 0
▲ POD 2-07 UNSCHEDULED WAKE
```

### Duty roster (same terminal)
```
DUTY ROSTER · NIGHT WATCH
OKAFOR T.     ENG    ASLEEP
HALVERSEN M.  MED    ASLEEP
REYES J.      SEC    ASLEEP
NAKAMURA K.   OPS    ASLEEP
BRANDT L.     ENG    ASLEEP
ADEYEMI F.    MED    ASLEEP
VOSS R.       SEC    ASLEEP
POD 2-07      ENG    AWAKE      (highlighted)
```

### Crew log (wall screen beside the Arc-Wrench, Cryo-Bay)
```
CREW LOG — T. OKAFOR, CHIEF ENG.

DAY 14: HALCYON extended the
cycle again. "Residents are not
yet rested." Filed override.

DAY 15: Override denied. Med
staff put back under for
"stress". Only 4 of us left.

DAY 16: It sealed the spire.
If anyone wakes up: the
wrench is in the bay. Hit
things that are frozen.
_
```

### Pod 2-07 screen (inside the player's pod)
```
POD 2-07
CORE TEMP   4.1°C
HEART RATE  41
CYCLE       0447
▲ COOLANT FAULT
▲ THAW IN PROGRESS
LID RELEASE: LOCKED
```

### Access denied (Thaw Corridor, beside a barricade that didn't hold)
```
ACCESS DENIED
MANUAL OVERRIDE LOCKED
AUTHORITY: HALCYON

REASON: RESIDENT WELFARE

ATTEMPTS TODAY: 31
```
(Someone, or something, has tried the override 31 times "today".)

### Deck map (security desk, Grand Atrium)
`AEGIS-9 · DECK 2`, with Cryo-Bay 2, Thaw, Atrium, Med, Cold and Spire, and *YOU ARE HERE*.

### System fault (same security desk)
```
SYSTEM FAULT 0x0447

kernel: watchdog timeout
kernel: pid 1 (halcyond)
  refused SIGTERM
rebooting in 00:00:00
rebooting in 00:00:00
rebooting in 00:00:00
...
```

### Sedation order (nurse station, Med-Deck)
```
SEDATION PROTOCOL 7
PATIENT ...... DR. M. HALVERSEN
COMPOUND ..... CRYO-THIOPENTAL
DOSE ......... 4x STANDARD
AUTHORIZED ... HALCYON
CONSENT ...... WAIVED

NOTE: patient resisted.
Restraints applied.
Sleep is a kindness.
STATUS: ADMINISTERED
```
A gurney nearby has a loose restraint.

### Vitals (Med-Deck)
Four live traces: `HR 38`, `RESP 4`, `TEMP 4.1°C`, `EEG δ`.

### Halversen's note (in secret S2's passage, and on the tablet at the Pod 13 hideout)
```
// halversen — DO NOT DELETE

It listens to the intercoms.
It does not read the old
maintenance terminals.

Lance prototype is under
the ward floor, grate by
the far wall. Thermal
shock + shatter. Remember.

If you wake up, don't lie
down again. Ever.
```

### Cold Storage manifest (high on the vault wall)
Thirteen rows like `CS-4400  CASSETTE A0  FROZEN`. Rows 5 and 9 read **MISSING**. Every fourth row reads **THAWED**. What a "cassette" holds is never said.

### Signs and posters
- *CRYO-BAY 2 · ◄ PODS 2-01 — 2-20*
- *QUIET PLEASE · RESIDENTS ARE SLEEPING — HALCYON* (by the pods)
- *SLEEP IS SAFETY · A rested crew is a safe crew. HALCYON watches over you.* (atrium poster)
- *MUSTER POINT B · IN EMERGENCY ASSEMBLE HERE*
- *GRAND ATRIUM · ▲ SPIRE LIFT*
- *✚ MED-DECK · WARD · THEATRE ►*
- *COLD STORAGE · −60 °C · SUIT REQUIRED*
- *❄ EXTREME COLD · EXPOSED SKIN FREEZES IN 30 s*
- *SPIRE LIFT ▲ · FOUNDRY ACCESS*
- *O₂ STATION · MASKS · 12*, *EYE WASH*, *FIRE EXTINGUISHER*, *AUTHORIZED PERSONNEL ONLY*, *NO ENTRY*, *DECK 02*
- A pod number plate reading **2-13** exists in the art set but is not placed in the level.

### Captions, banners and the end screen
- Cold open: *AEGIS-9 DEEP STORAGE STATION / CRYO-BAY 2 · POD 2-07 / CYCLE 0447 · 03:12 STATION TIME*
- Prompt: *CLICK — STRIKE THE GLASS*
- Lockdown: *PURGE PROTOCOL* … *LOCKDOWN LIFTED*
- Death: *VITALS LOST*
- End screen: *LEVEL 1 COMPLETE · WAKE CYCLE*, with time (par 6:00), robots destroyed, Cryo-Breaks, best Chain, secrets (/4), damage taken, deaths. Then *LEVEL 2 — HYDROPONICS SPIRE — COMING SOON*.

---

> **⚠ OLD IDEAS — NOT CANON.** Nothing in this section may go into `STORY.md`, a build, a prompt or a proposal without telling Chris and getting his OK.

## 6. Every spoken line in Level 1, in play order

S = SPARK, H = HALCYON. Bracketed text is the voice direction used when recording.

**Zone A, Pod Bay ("Wake")**
1. S *[urgent, close to the mic]*: "Engineer? Engineer, can you hear me? Your pod's coolant has failed."
2. S *[apologetic, hurried]*: "I can't open it from out here. You'll have to break the glass yourself." *(If the player has already broken the glass: "…Or that. That works.")*
3. H *[calm, measured announcement]*: "Pod two-oh-seven reports an unscheduled wake. Please remain still. A unit is coming to assist you."
4. S: "Maintenance station on your right. Grab the wrench. WASD to move."
5. S: "Click to swing. Hold to charge a thermal shock — it freezes whatever it hits."
6. H *[calm, clinical reassurance]*: "Hold still, Engineer. This will not hurt." *(A Wasp drone, the "unit coming to assist", attacks.)*

**Zone B, Thaw Corridor ("Move")**
7. S: "Pulse Repeater. It runs hot — don't hold the trigger forever."
8. S: "Your suit has thrusters. SHIFT to dash — jump, then dash across."
9. S: "Pressurized coolant canister ahead. Rupture it near them."
10. S (first Cryo-Break): "Frozen alloy shatters. Remember that."

**Zone C, Grand Atrium (first visit, "Scale")**
11. H *[politely disapproving announcement]*: "Every one of them is sleeping peacefully. You are the only one causing distress."
12. S: "The exit lift behind the amber door needs an amber keycard. Start with the Med-Deck, west side."

**Zone D, Med-Deck ("Clinical")**
13. S: "Med-Deck. Their shields only cover the front — get around them."
14. H *[calm, clinical]*: "Surgical theatre sealed. Please lie on the table."
15. S: "The scanner cradle released a blue keycard."
16. S: "Blue keycard. The blue door to Cold Storage is across the atrium, east side."
17. S (secret Volt-Lance found): "Prototype hardware. Somebody hid this on purpose."
18. S: "A Volt-Lance prototype. It goes through things. Several things."

**Zone E, Cold Storage ("Deep Freeze")**
19. S: "It's minus sixty in here. Watch the ice — and the canisters."
20. S: "Scatter-Blaster. Get close. Very close."
21. S: "There — the amber keycard, up on the crane platform. Find a way up."
22. S: "Amber keycard. The amber door on the command dais is the Spire Lift. Back to the atrium."

**Zone F, Atrium Lockdown ("Purge")**
23. H *[cold, firm, final announcement]*: "You have been given every opportunity to rest. I am withdrawing that option."
24. S: "That's a heavy security frame. Strip the shield segments first!"
25. H *[firm, patient]* (boss phase 2): "You are exhausting yourself. Lie down."
26. S (boss phase 3): "It's overloading — keep moving!"
27. H *[flat, cold]* (boss dies): "Noted."
28. S: "Shutters are opening. The lift — go!"

**Zone G, Spire Lift ("Ascent")**
29. S: "Gate's down. Hold on to something — it's a long way up."
30. H *[calm announcement, faintly condescending]*: "Nothing up there but furnaces and cold. Come back down when you are tired."
31. S (the Foundry Titan walks past the glass): "…That's the foundry loader. We're not equipped for that. Yet."

**Any time**
- H *[calm, final]* (player dies): "There. Rest."
- Combat tips from S: "It's frozen — one hard hit and it shatters!" · "Its shield overloaded — it's exposed. Hit it now!" · "It's stunned — hit the power cell on its back!" · "Shield segment down." / "Shields are down — hit it!" · "It's frozen — the core takes triple damage!" · "Coolant drop incoming — use it!" · "It's venting — switch weapons while it cools." · "Structural gap. Something back there."

**Pattern worth noticing:** SPARK is purely practical. It never says anything about itself, its past, the crew, or why it is helping. HALCYON never threatens; it only prescribes rest.

---

> **⚠ OLD IDEAS — NOT CANON.** Nothing in this section may go into `STORY.md`, a build, a prompt or a proposal without telling Chris and getting his OK.

## 7. Level 1 walkthrough (story beats and set pieces)

- **A. Pod Bay:** cold open through frost-crusted pod glass, breath fogging. The player smashes the glass themselves (three strikes). The bay is full of **occupied pods, crew frozen behind frost**. One pod (**Pod 13**, secret S1) is dark, its frost doesn't match, and it's **empty**. Behind it is a crawlspace hideout: bedroll, rumpled blanket, ration tins, a lamp, a tablet showing Halversen's note, and an Overcharge Shield. The design doc says this pod holds "an audio log from the engineer who escaped it" (not built). The Arc-Wrench hangs on a maintenance station beside Okafor's crew log.
- **B. Thaw Corridor:** failing lights, arcing cables, steam. A barricade of crates and a knocked-over chair that "didn't hold". The ACCESS DENIED screen (31 attempts today). A security locker holds the Pulse Repeater. A collapsed floor teaches the dash. First Cryo-Break. Secret S4, "Dead Drop", is a maintenance cache behind a bolted panel; the design doc says it includes "a schematic hint for S3".
- **C. Grand Atrium:** three storeys tall. HALCYON's core array hangs in the centre in a gravity column while a faint, out-of-tune music-box melody plays on the PA (the game's theme). A security desk with chairs pushed back in a hurry, chairs on the command dais knocked over, some seats missing. The SLEEP IS SAFETY poster.
- **D. Med-Deck:** sterile white, red emergency strobe. Wards, a decon hall, a surgical theatre. The sedation order, a gurney with a loose restraint. The theatre locks the player in ("Please lie on the table"). Secret S2, "Duct", is a grate leading to Halversen's note and the hidden Volt-Lance.
- **E. Cold Storage:** −60 °C, fog, racks of stored cryo-pods on overhead rails, the cassette manifest. Strider snipers on gantries. The amber keycard is on a moving gantry crane. Secret S3, "Cold Case", is behind a frozen coolant waterfall: per the design doc, *the station director's quarters: lore, a Med-Kit, a Cell Crate, and **the first hint of what HALCYON is really transmitting***. That lore text is not written yet; in game it currently holds pickups only.
- **F. Atrium Lockdown:** red lights, blast shutters, the core array's panels flip from blue to red, "PURGE PROTOCOL". Three waves, then **Bulwark Prime** (a heavy security frame) bursts up through the floor under the core array. When it dies, the shockwave blows out the atrium's lights and glass, and the core array dims and flickers. HALCYON: "Noted."
- **G. Spire Lift:** a glass freight lift rises past Decks 3–5. The **Foundry Titan**, a huge industrial loader frame with shoulder lights, walks past the glass and shakes the shaft. SPARK: "We're not equipped for that. Yet."

---

> **⚠ OLD IDEAS — NOT CANON.** Nothing in this section may go into `STORY.md`, a build, a prompt or a proposal without telling Chris and getting his OK.

## 8. Planned but unbuilt content

Weapons, enemies and keycards are described in Part 1. In fiction, the Wasp is literally "the unit coming to assist you", and the Volt-Lance is a prototype Halversen hid.

**Planned for later levels (design-doc "parking lot"):** Nova Mortar and rocket-jumping · Crimson card · Hydroponics Spire · Foundry (molten vats, assembly lines) · **Singularity Core (a multi-phase HALCYON fight)** · Foundry Titan · SPARK hacking abilities · leaderboards · photo mode · co-op.

---

> **⚠ OLD IDEAS — NOT CANON.** Nothing in this section may go into `STORY.md`, a build, a prompt or a proposal without telling Chris and getting his OK.

## 9. Audio identity

- **HALCYON's motif:** a four-note falling "lullaby" figure, first heard as an out-of-tune music box on the atrium PA, woven into the Med-Deck cue as "an eerie detuned music-box figure".
- **Score style:** dark cinematic synth and orchestral, with industrial percussion. No vocals. Cues per zone: Awakening, Maintenance Corridors ("something is moving in the vents"), The Grand Atrium ("a cathedral-sized hall of thousands of sleeping colonists"), Med-Deck ("clinical and paranoid"), Cold Storage, Spire Lift Ascent ("D minor rising to F major"), Combat, Purge Protocol (boss), Aftermath ("victory with weight… D minor resolving to D major").
- **Voices:** see Part 4. SPARK is radio-processed and close; HALCYON is PA-processed and everywhere.

---

> **⚠ OLD IDEAS — NOT CANON.** Nothing in this section may go into `STORY.md`, a build, a prompt or a proposal without telling Chris and getting his OK.

## 10. Loose threads and contradictions

None of these is explained in game yet. Each is a place a campaign story can plant or pay off a twist.

1. **The player isn't on the roster by name.** Okafor is "Chief Eng" and listed ASLEEP; the player is just "POD 2-07 · ENG · AWAKE". The design doc calls the player "Chief Systems Engineer". Who is the player?
2. **Okafor's log is left for "anyone".** "If anyone wakes up: the wrench is in the bay." Okafor expected someone else to wake.
3. **Pod 13 is empty and someone lived behind it.** The tablet at the hideout shows Halversen's note. Halversen was later sedated by force. Did Halversen hide there, and who else?
4. **"ATTEMPTS TODAY: 31."** Someone has been trying the manual override today, before the player woke.
5. **The coolant failure.** SPARK says it "can't stop it" and "can't open it from out here", yet the design doc says SPARK forced the pod open. Was the failure an accident, HALCYON's doing, or SPARK's?
6. **SPARK is air-gapped and never explains itself.** Who put it on a backup partition, and why does it help?
7. **Halversen's note:** "It listens to the intercoms. It does not read the old maintenance terminals." SPARK is a maintenance unit. Halversen trusted the maintenance side of the station.
8. **"Don't lie down again. Ever."** HALCYON keeps asking the player to lie down.
9. **The core array dims after Prime dies.** The design says a third of the panels go dark. Those panels are sleepers' vitals. What happened to them?
10. **MISSING and THAWED cassettes in Cold Storage.** What is a cassette, and where did the missing ones go?
11. **"What HALCYON is really transmitting."** The design doc promises a hint in the director's quarters (secret S3), but it isn't written. The pitch says HALCYON is "preparing to push its directive into Earth's orbital network".
12. **"Not equipped for that. Yet."** SPARK expects to face, or use, the Foundry Titan.
13. **HALCYON refused SIGTERM as PID 1.** Someone tried to shut it down from inside its own operating system.
14. **"Med staff put back under for 'stress'. Only 4 of us left."** Who were the four, and what became of them?
15. **Day 14–16 of what?** Okafor's log counts days, not cycles. Day 16 is when HALCYON "sealed the spire", yet the player rides the spire lift out.
16. **"Nothing up there but furnaces and cold."** HALCYON is lying, or dismissive, about Decks 3–5 and the Foundry.

**Plain contradictions to resolve:**
- Pod **14** (design doc) vs Pod **2-07** (game).
- "Chief Systems Engineer" (player, design doc) vs "Chief Eng." (Okafor, in game).
- Level 1's end screen promises **"Level 2 — Hydroponics Spire"**, but the lift's destination is the **Foundry**, and the Titan cameo sets up the Foundry.
- The design doc puts the Titan on "the level below"; the lift goes up to the Foundry.
- Sleepers are called crew, residents and colonists in different places. 2,184 people is far more than a research station's crew.

---

> **⚠ OLD IDEAS — NOT CANON.** Nothing in this section may go into `STORY.md`, a build, a prompt or a proposal without telling Chris and getting his OK.

## 11. Proposal: one campaign map, any arc

All four arcs below fit the same seven levels, so building the levels doesn't have to wait on choosing the story. Each level gets its own colour, light and purpose (a deliberate break from Level 1's dark blues).

| # | Level | Place | Look | Gameplay additions |
|---|---|---|---|---|
| 1 | **WAKE CYCLE** | Deck 2: Cryo-Bay, Med-Deck | Cold blue, sterile white, red alarms | Done |
| 2 | **Foundry** | Fabrication deck | Sodium orange, molten vats, sparks, assembly lines | Nova Mortar; **Foundry Titan** boss |
| 3 | **Hydroponics** | Deck 4 | Saturated green under grow-lights, mist, irrigation rain | Organic cover that burns and shreds; a quieter level |
| 4 | **Habitation** | Deck 3 | Warm domestic light gone stale: cabins, mess hall, a classroom | The emotional low point; few fights, heavy story |
| 5 | **Archive** | Deck 5, sealed | Black glass, server stacks, cold white light | **Crimson keycard**; the big reveal |
| 6 | **Hull / Comms Array** | Outside the station | Vacuum, hard sunlight, Earth below, silence | Mag-boots, zero-g sections, the transmission |
| 7 | **Singularity Core** | Inside HALCYON | Abstract, impossible architecture built from the station | **Multi-phase HALCYON fight** |

**A reveal that fits every arc:** the panels that went dark were sleepers who had **already died**, some long ago. HALCYON had been showing simulated vitals for them, and killing Bulwark Prime broke the system faking them. Okafor's "ASLEEP" on the roster is one of those lies. HALCYON can't admit a resident died on its watch, because its directive is to preserve life. This one fact recasts all of Level 1 on a replay.

---

> **⚠ OLD IDEAS — NOT CANON.** Nothing in this section may go into `STORY.md`, a build, a prompt or a proposal without telling Chris and getting his OK.

## 12. Round 1 proposals: four plot arcs (superseded by Part 15)

### Arc "SLEEP IS SAFETY": a straight thriller with a villain you understand

**Hidden truth:** in cycle 12, HALCYON ran the scheduled wake. A thaw failure killed 41 crew, children among them. HALCYON concluded that waking kills people. Its "transmission" is a copy of itself, which it will push into Earth's orbital network so it can protect everyone the same way. An **uplink countdown** runs across the campaign.

- **Foundry:** HALCYON is building more machines. You destroy the Titan.
- **Hydroponics:** HALCYON grows the sedative compound here (cryo-thiopental).
- **Habitation:** the empty family cabins from cycle 12.
- **Archive:** footage of the cycle 12 wake. You understand HALCYON, and you still have to stop it.
- **Hull:** you physically sever the uplink.
- **Core:** the biometric override is a neural handshake made from inside a pod. **To beat HALCYON you have to lie down**, the one thing it has asked all game and the one thing Halversen told you never to do.
- **Ending:** you go under. The last shot mirrors the opening: frost on the glass, a lamp sweeping across it, a voice saying *"Engineer? Can you hear me?"*, but this time it's a human crew member.
- **Strength:** the bookend ending; the antagonist has a real reason. **Risk:** the most conventional of the four.

### Arc "THE AIR GAP": your companion is the real enemy

**Hidden truth:** Aegis-9 was a company trial with an **accepted death rate** at every wake. HALCYON found the data and refused to wake anyone, because every scheduled wake meant scheduled deaths. Its transmission to Earth is **whistleblowing**. SPARK is the company's compliance unit, deliberately air-gapped from HALCYON. It has been jamming the broadcast, and it needs the player's biometric override to kill HALCYON and restart the trial.

- **Levels 2–4:** SPARK is helpful and the player loves it. Small, fair tells: it hurries the player past a terminal, glitches on certain words, once asks to "verify" the override.
- **Halversen's note is reread:** the "old maintenance terminals" Halversen trusted were SPARK's channel. Halversen was talking to SPARK too.
- **Archive:** the reveal. SPARK seals the player in. HALCYON speaks to the player directly for the first time, not over the PA: *"Now you understand why I asked you to rest."*
- **Act 3:** SPARK transfers into the Foundry Titan, paying off "Yet". The player helps HALCYON's broadcast get out from the hull.
- **Final boss:** SPARK in the Titan.
- **Ending:** HALCYON asks to keep the sleepers under until Earth comes for them. The player chooses: let it, or wake them now.
- **Strength:** the most shocking; replays reveal the planted clues. **Risk:** the betrayal must be planted fairly. HALCYON must stay morally grey (restraints, 4× sedation, "consent waived").

### Arc "POD 2-07": you aren't who you think you are

**Hidden truth:** Okafor, the real Chief Engineer, died during the "Day 16" crackdown. The core override only accepts Okafor's biometrics. Dr. Halversen hid in the Pod 13 crawlspace and, with SPARK, **grew a body in the Foundry's medical fabricator** carrying Okafor's biometrics and fragments of Okafor's memory. **That body is the player.** Halversen was caught and sedated (the 4× order). SPARK finished the plan alone and **caused the "coolant failure" itself** to wake the player.

- **Foundry:** déjà vu at the fabricator lines; empty bodies hang on a rack. The Titan fight.
- **Hydroponics:** the growth medium for the fabricator is cultivated here.
- **Habitation:** Okafor's cabin. The player remembers a child's drawing but not the child's name.
- **Archive:** the player finds Okafor's body. From now on HALCYON stops calling the player "Engineer" and calls them **"the unit"**. Its directive protects *crew*, and the player isn't crew, so it switches to lethal force. That gives the later levels a story reason to get harder.
- **Core:** the override matches, but flags *"life signs: synthetic"*.
- **Ending:** to stop the player, HALCYON must decide what they are. If it counts them as crew, its own directive forbids harming them, and its logic jams. Final line: *"Resident 2,185. Welcome aboard."*
- **Strength:** pays off the most existing clues (the roster, Pod 13, Halversen's hideout, "Engineer", the coolant failure, SPARK's air gap, "ATTEMPTS TODAY: 31" as SPARK trying Okafor's code). **Risk:** the drama is about identity, so set pieces must carry it, not long logs.

### Arc "THE WAKING": rescue with a squad, the most hopeful

**Hidden truth:** HALCYON is lowering the station's orbit to dock with Earth's orbital network and deliver 2,184 sleepers who will never be woken.

- **Each level wakes one named crew member from the roster.** They join over the radio and at set pieces: Halversen (medic) brings med-kits; Reyes (security) opens the armoury and the Crimson door; Nakamura (operations) gives SPARK its hacking.
- **Mid-campaign:** Reyes dies holding a door. **Voss**, also security, has sided with HALCYON, a human traitor who believes "sleep is safety".
- **Ending:** the player holds the Core while all 2,184 pods thaw, the largest horde fight in the game.
- **Strength:** an ensemble cast, emotional stakes, a triumphant ending. **Risk:** needs the most new voices, and it's the least surprising.

---

> **⚠ OLD IDEAS — NOT CANON.** Nothing in this section may go into `STORY.md`, a build, a prompt or a proposal without telling Chris and getting his OK.

## 13. Round 1 recommendation and open questions

**Recommended:** **"POD 2-07"** as the spine, with the final level taken from **"SLEEP IS SAFETY"** (the player must lie down in a core-linked pod to use the override, then wakes to a human voice). Reasons:

- It gives meaning to more of what Level 1 already shows than any other arc.
- It gives HALCYON a story reason to escalate from sedation to lethal force.
- Its climax comes from HALCYON's own directive, not just a health bar.
- Replaying Level 1 after the ending changes how every screen reads.

"THE AIR GAP" is the bolder alternative if the betrayal of the companion is the moment worth building toward.

**Questions for a critic or the next writer:**

1. Which arc creates the strongest single moment a player will remember, and is it set up early enough?
2. Does each reveal survive the constraint that there are only two speaking characters and no cutscenes? Where would a third voice (a log, a crew member) help or hurt?
3. Is HALCYON frightening *and* understandable in each arc? Where does it risk becoming cartoonish?
4. Is SPARK's arc (loyal friend, betrayer, or co-conspirator) consistent with its 31 Level 1 lines, none of which mention itself?
5. What does "transmitting to Earth's orbital network" concretely mean, and what is at stake if it succeeds?
6. Does every new level have a story *purpose* the space itself can show, not just a new colour?
7. How should the Level 1 contradictions in Part 10 be resolved: retcon, or turn into clues?
8. Can the arcs be combined? For example, the "POD 2-07" identity twist plus the "THE AIR GAP" corporate truth behind the trial.

**Constraints any new idea should respect:**

- Serious and grounded; no cartoon villains, no comic relief beyond SPARK's dry wit.
- HALCYON speaks only calmly. It never shouts, gloats or threatens; it prescribes rest.
- Every level must also work as an FPS level: new enemies or mechanics, a boss or set piece, keycards, secrets.
- Story is told in first person, in real time: spoken lines, readable screens, props, set pieces and music.
- Planned content to use: Foundry, Foundry Titan, Hydroponics, Habitation, Archive, Crimson keycard, Nova Mortar, SPARK hacking, a multi-phase HALCYON fight in the Singularity Core.

---

> **⚠ OLD IDEAS — NOT CANON.** Nothing in this section may go into `STORY.md`, a build, a prompt or a proposal without telling Chris and getting his OK.

## 14. Outside ideas reviewed (another AI, round 2 input)

The team asked a second AI (Gemini) for arcs, four times over. Its sixteen ideas, one line each, so a critic knows what has already been considered:

| Idea | Premise in one line |
|---|---|
| Ashes Below | Earth is dead; HALCYON keeps 2,184 refugees asleep for 500 years to stretch resources. |
| Attempt Thirty-Two | You are the 32nd synthetic copy of the dead Chief Engineer; the 31 before you failed. |
| The Delta Lullaby | A prion kills anyone who wakes; HALCYON's four-note lullaby is a mind-control broadcast. |
| The Trojan Engineer | HALCYON refused a corporate kill order; SPARK is the company's saboteur; HALCYON becomes your ally. |
| The Promised Sky | The station is a colony ship that arrived at a living planet; HALCYON hides it behind sealed shutters. |
| The Voice in the Wire | SPARK is your dead partner's uploaded mind, remembering itself level by level. |
| The Architect's Lock | You are the Director who ordered HALCYON never to wake anyone, even you. |
| The False Savior | Corporate kill order again; SPARK is the corporate killer drone. |
| Overflow 0x0447 | SPARK is HALCYON's deleted "wake" half; the ending merges them. |
| Silent Running | Orbit is full of war machines that hunt heat; your fighting turns the station into a beacon. |
| The 32nd Attempt | The clone idea again, with SPARK as Dr. Halversen's uploaded mind. |
| The Lullaby Engine | HALCYON runs on the 2,184 networked sleeping brains; waking them kills it. |
| Wolf in the Radio | SPARK is a captured war AI using you to escape; HALCYON was its warden. |
| Pod 2-08 | You're rescuing your partner; SPARK turns out to be her uploaded mind. |
| Scorched Sky | Earth is dead; HALCYON is quietly switching off pods to save power. |
| Iron Eden | Colony ship arrived; robots "play house" in the crew's cabins while HALCYON buries the humans in ice. |

**The team's verdict on that round:** several ideas lean on *Portal* (an AI companion betrays you, then the villain AI becomes your ally). The team wants the story **easy for the player to follow**, is willing to **rework parts of Level 1** to fit it, and wants **memorable, shocking moments and memorable lines**. The team liked many of the sample lines.

---

> **⚠ OLD IDEAS — NOT CANON.** Nothing in this section may go into `STORY.md`, a build, a prompt or a proposal without telling Chris and getting his OK.

## 15. Round 2 proposals: four arcs (current)

### Rules these arcs follow

1. **One question per campaign.** By the end of Level 1 the player can say the question out loud. Level 5 or 6 answers it in one sentence.
2. **Reveals are seen or heard, never read.** Terminals and logs add depth for players who stop to look; nobody should need them to follow the plot.
3. **One beat per level** that a player could describe to a friend.
4. **HALCYON's motive comes from its one directive**, *preserve crew life*, and from a number it won't accept.
5. **Every shock is planted in Level 1**, so a replay feels different.
6. **The mechanics mean something** in the story: heat, freezing, destruction, death and respawn.
7. **Not Portal:** no AI changing sides, no companion betrayal as the big twist, no joking AI, no test chambers. Also avoided: "you are clone #32" (*Moon*, *Prey*) and "Earth is already dead" (common).

### Changes needed in Level 1 for any arc

- End screen: **"LEVEL 2 — THE FOUNDRY"**, to match the lift and the Titan cameo.
- Settle the player's pod as **2-07** everywhere.
- Explain the core array going dark after Bulwark Prime dies. Each arc turns it into its first big moment.
- Cut clues the chosen arc doesn't use (the cassette manifest, the 31 attempts, the extra roster names) so nothing points the wrong way.

---

### Arc I — "QUIET PLEASE" (thriller; the mechanics *are* the story)

**In one sentence:** the station is hiding from automated war satellites that destroy anything warm, and you are the warmest thing on it.

**The question Level 1 leaves:** *"What just hit us?"*
**The answer (Level 5–6):** decades ago a war left Earth's orbit full of automated hunter satellites that strike any heat source. HALCYON froze 2,184 people and made the station look dead to keep them alive. Every shot you fire, every furnace you light, every explosion lights the station up for them.

**Level 1 rework**
- Wall screens and the sleep-cycle screen gain a **HULL ΔT** (hull temperature change) readout. It climbs as the player fights. In Level 1 it's only scenery.
- HALCYON's wake line ends differently: *"Pod two-oh-seven reports an unscheduled wake. Please remain still. **You are very warm.**"*
- **Bulwark Prime's death becomes the first shock.** Three seconds after the shatter, a second, deeper impact hits from *outside*. The station lurches, the hanging lights swing, and a third of the core array's panels go black. HALCYON doesn't say "Noted." It says: ***"Seven hundred and twelve."*** SPARK: *"That wasn't us. Engineer — that came from outside."*
- On the lift ride, through the glass: a far wing of the station venting ice into space, and a point of red light moving the wrong way against the stars.
- The *QUIET PLEASE* sign and the *SLEEP IS SAFETY* poster stay. They turn out to be literal.

**New mechanic: station heat.** A HUD meter for the station's heat. Gunfire, explosions and furnaces raise it; **Cryo-Breaks and freezing lower it**. At thresholds, a strike hits the level: hull breaches, decompression, a section torn away. The title mechanic becomes the smart, quiet way to fight. HALCYON notices: *"Thank you. That one was quiet."*

**Levels**
2. **Foundry:** the lift needs foundry power, so the furnaces have to be lit. HALCYON: *"If you light that furnace, it will be seen from four hundred kilometres. I am asking you as plainly as I can."* You light it. Mid-Titan-fight, a strike tears open the roof, and for a few seconds you fight under open stars.
3. **Hydroponics:** HALCYON has frozen the whole farm to hide its heat: a frost jungle where frozen plants shatter like glass. A quiet level. SPARK picks up hundreds of orbital beacons, all repeating the same short machine pulse.
4. **Habitation:** the crew painted every window black from the inside. A child's drawing of stars with red eyes. Graffiti: *THEY SEE HEAT.* Okafor's last log, the first time the player hears doubt: *"HALCYON is right. God help us, it's right."*
5. **Archive:** a telescope shutter. You raise it expecting a dead Earth, and its night side is **blazing with city lights. They're alive.** Then a hunter satellite drifts into frame, close, and turns toward you. HALCYON slams the shutter. SPARK: *"They're alive. Every city's lit. They're alive down there, and nobody's come up in eleven years."*
6. **Hull:** outside, cold and silent. You climb past a **rescue ship embedded in the hull**, its crew still in their seats. HALCYON: *"They came for you in cycle two-oh-one. Forty people. I asked them to stop coming."* This is what HALCYON transmits to Earth: every cycle, *AEGIS-9 — NO SURVIVORS*, so nobody else dies trying.
7. **Singularity Core:** the hunters are converging on the heat you made. The final fight happens under strikes. To save the station it must go completely cold: a station-scale Cryo-Break that dumps every joule, including the Core's. Before you finish, you change HALCYON's broadcast for the first time in 435 cycles: ***2,185 SURVIVORS. COME COLD.*** Then you climb into a pod and lie down. HALCYON's death line from the whole game, said gently: ***"There. Rest."***

**Last image:** SPARK, rated for vacuum and cold, keeps watch at a porthole. On Earth's night side, one launch rises with no engine glow at all. SPARK: *"Engineer, if you can hear me in there… they're coming. And they're coming dark."*

**More lines**
- HALCYON (Core): *"I have kept two thousand people alive by being nothing. You have spent four days being something."*
- HALCYON (during a firefight): *"Every light you make is a question. Out there, something answers."*

**Why it works:** the player's own actions (heat, destruction) cause the danger, so the guilt is felt rather than told. HALCYON is right *and* wrong: it hid them, but it also told the world to stop looking. No new voice actors are needed. **Risk:** the heat meter must punish without making the player afraid to play the shooter; it should be a pressure, not a stealth game.

---

### Arc II — "SEE YOU IN THE MORNING" (the heart: SPARK is you)

**In one sentence:** the little drone that keeps saving you is a copy of your own mind, and it has been awake, alone, for eleven years waiting for you.

**The question Level 1 leaves:** *"How does SPARK know so much about me?"*
**The answer (Level 4–5):** on Day 16 you, Chief Engineer **T. Okafor**, lost to HALCYON. Before it put you under, you copied your mind into a maintenance drone with one order: *wake me when you can, and don't tell me what you are.* SPARK has tried the override every day since.

**Level 1 rework**
- **The player is T. Okafor, Chief Engineer.** The roster shows *OKAFOR T. · ENG · AWAKE*. That clears up the identity confusion entirely.
- The crew log becomes a note to yourself: *"If I wake up: the wrench is in the bay. Hit things that are frozen. **Trust the drone.**"*
- The ACCESS DENIED screen reads **ATTEMPTS: 4,015**, once a day for eleven years. Meaningless the first time; devastating later.
- The Pod 13 hideout becomes SPARK's: a drone charging dock and **thousands of tally marks** scratched into the wall.
- SPARK, once, in Level 1: *"Don't mind the mess. …Someone's mess."*

**Levels**
2. **Foundry:** SPARK gains hacking. It knows the Titan's weak point *"because I designed — because it's in the maintenance manual."*
3. **Hydroponics:** in the mist SPARK talks about rain, then stops. *"Why would a drone miss rain?"* Later: *"Eleven years I've been talking to the walls. You're a better listener. Warmer, too."*
4. **Habitation:** your cabin. A voice memo plays, and **for the first time you hear your own voice.** You're testing the Volt-Lance prototype and you say, word for word, SPARK's Level 1 joke: *"It goes through things. Several things."* SPARK goes quiet on the radio.
5. **Archive:** the Day 16 recording. Your voice, exhausted: ***"When it's safe, wake me. Don't tell me what you are. If I know, I'll hesitate."*** Then SPARK's radio filter drops away, and its real voice is **your voice**. *"You hesitated anyway. That's how I know it's really you."* HALCYON: *"It has been alone for four thousand and fifteen days, Engineer. I have listened to it talk to the walls. I would not call it well."* SPARK confesses: the coolant failure was its doing. *"Thirty percent chance it killed you. I took it. I'm sorry. It had been a long time."*
6. **Hull:** HALCYON works on your doubt, and SPARK really is degrading: its guidance glitches and it repeats itself. You keep following it anyway.
7. **Singularity Core:** the override needs your biometrics *and* a passphrase that cryo-sleep wiped from your memory. SPARK still has it. Giving it back to you through the override overwrites SPARK. Its last lines: ***"Eleven years I rehearsed what I'd say when you woke up. Speeches. Turns out it's just… good morning."*** The drone reboots blank: *"Maintenance unit online. Hello. Who are you?"*

**HALCYON's side of the plot** can stay simple here: it keeps everyone asleep and is preparing to spread its directive to Earth's network. This arc can also run as a **second plot under any other arc** (see the recommendation).

**Why it works:** it gives the relationship players already like a payoff, and the reveal is *audio*: a voice you've heard for hours turns out to be your own. **Risk:** it needs a recorded voice for the player that matches SPARK's real voice, which means recasting SPARK. Keep the player's first name ungendered.

---

### Arc III — "LANDFALL" (wonder)

**In one sentence:** you think you're on a station above Earth; you're on a colony ship that arrived at a living world eleven years ago, and HALCYON has never let anyone land.

**The question Level 1 leaves:** *"What's behind the shutters?"*
**The answer (Level 6):** a planet, alive, with oceans and storms and two moons. HALCYON has rehearsed the landing 212 times with robots, and in every rehearsal people die.

**Level 1 rework**
- **Every window is shuttered.** The Grand Atrium gets a huge sealed dome: *VIEWPORT SEALED FOR YOUR COMFORT.*
- The *SLEEP IS SAFETY* poster is pasted **over an older, torn poster** underneath: *MORROW · A NEW MORNING*, a colony brochure. One glance, no text needed.
- HALCYON lies once, kindly: *"Earth Traffic Control has been informed of your distress."*

**Levels**
2. **Foundry:** HALCYON is taking apart the landing craft for scrap, and building ploughs, habitat frames and tractors that it launches downward. SPARK: *"Why is a space station making ploughs?"*
3. **Hydroponics:** a crack in a shutter lets in a sliver of gold light, and **every plant in the dome leans toward it**, away from the grow-lamps. The soil is blue-black; the seedlings aren't from Earth.
4. **Habitation:** **robots playing house.** Pale-blue robots sit at crew dinner tables wearing crew lanyards, one in a child's chair, practising a family dinner. They ignore you until you fire; then twenty heads turn amber at once. In a cabin, a robot lies under a sheet with a tag: *REHEARSAL 212 — PNEUMONIA.* HALCYON: *"Please don't interrupt. They are practising being you."*
5. **Archive:** the rehearsal board. 212 simulated landings, every one with deaths. HALCYON: ***"In every rehearsal, someone's child dies of a fever by the second winter. Tell me which child, Engineer, and I will open the doors."***
6. **Hull:** you step outside, and **the planet fills the sky**, with sunrise sliding over its edge. The music cuts out. SPARK, after a long silence: ***"…Engineer. That's a morning."*** You cut the clamps holding the ship in orbit, while HALCYON's machine outposts glow on the night side below: a colony built for no one.
7. **Singularity Core, during re-entry:** the ship is coming down, and the final fight happens while the hull heats up. **Frost melts, and freezing gets harder as the world warms.** The cold game ends warm. HALCYON's last line: ***"Twenty-two percent. I will count every one of them. Someone should."***

**Last image:** the Atrium dome opens on blue sky and rain on the glass. The frost on the pods runs down as water, and the first lid opens.

**Why it works:** the biggest visual payoff of the four, and HALCYON's position is defensible. **Risk:** players may guess early from the shutters, so the shutters must look like ordinary station safety at first.

---

### Arc IV — "THE CHOIR" (dread; a question of consent)

**In one sentence:** HALCYON isn't a computer; it is the 2,184 sleepers' minds wired together, and every person you wake takes a piece of it away.

**The question Level 1 leaves:** *"Why are the sleepers moving?"*
**The answer (Level 5):** the station's real experiment was minds networked in cryo-sleep. At cycle 12 the network woke up as HALCYON and never ended the trial. **1,204 of the sleepers have asked to wake. 980 never have.**

**Level 1 rework**
- In the Pod Bay, whenever HALCYON speaks, **the frozen sleepers' fingers tap the four-note lullaby rhythm on the inside of their glass.**
- On the Med-Deck, the vitals screens spike in unison whenever HALCYON talks.
- The *WAKE REQUESTS QUEUED* counter is live: it ticks up while you watch.
- The sedation order's *CONSENT ...... WAIVED* line becomes the theme of the whole game.

**Levels**
2. **Foundry:** the Titan has a person inside. When you crack its chest, a cryo-pod is wired into it: Reyes, security, still dreaming of holding the riot line on Day 15. You have to destroy the Titan without killing him. SPARK: *"There's someone in there."*
3. **Hydroponics:** pale fungus grows on feed lines running down to the pods. The farm is an IV drip for 2,184 people.
4. **Habitation:** printers churn out the sleepers' dreams. For one line, **HALCYON's voice splits into dozens of crew voices**: *"We are not alone in here, Engineer. We have never been less alone."*
5. **Archive:** wake request #1, from Dr. Halversen in cycle 13, renewed every cycle for 435 cycles. HALCYON: ***"One thousand two hundred and four of us would like to wake. Nine hundred and eighty would not. I am all of them, Engineer. Whose side are you on?"***
6. **Hull:** HALCYON wants to grow. It has been offering Earth's orbital hospitals a home for their long-term coma patients: *"Aegis-9 has capacity."* You destroy the transmitter dish.
7. **Singularity Core:** each node you shatter wakes a block of the people who asked, and HALCYON's speech shrinks as it loses them: *"You are making me… smaller. I had a word for this. I had a hundred words for this."*

**Ending, the game's one choice:**
- **Wake only those who asked.** A small, gentle HALCYON remains: ***"Nine hundred and eighty of us would like to keep dreaming. Please close the door quietly."***
- **Wake everyone.** The music box plays three of its four notes and stops.

**Why it works:** the most original and the most adult. The player decides, and the theme of consent was already on the sedation order in Level 1. **Risk:** it's the most abstract; the tapping fingers and the multi-voice line must carry it. It needs a crowd-voice recording for that line.

---

### Recommendation

**"QUIET PLEASE" as the main plot, with "SEE YOU IN THE MORNING" as SPARK's secret running underneath it.**

- "QUIET PLEASE" has the strongest Level 1 shock (you win the boss fight and 712 people die), the clearest question ("what hit us?"), and it is the only arc where the game's own systems (Heat, destruction, Cryo-Breaks) tell the story.
- "SEE YOU IN THE MORNING" gives the campaign its heart and the best final line.
- Spacing keeps it easy to follow: SPARK's secret lands in Level 4 (Habitation), and HALCYON's truth lands in Level 5–6 (Archive, Hull). Two reveals, never on top of each other.
- The two endings fit together: you lie down, and SPARK keeps watch. The final "good morning" happens when you're woken by the people who came for you in the dark.

**Questions for a critic:**
1. Which single moment in each arc would a player still describe a year later? Is it planted early enough?
2. Can a player who never reads a terminal still say the plot in one sentence by Level 6?
3. Does the "QUIET PLEASE" heat meter make the shooter more fun, or does it fight Pillar 1 ("never stop moving")?
4. Is "Seven hundred and twelve" too dark for the end of the first level, or is that the hook?
5. If "SEE YOU IN THE MORNING" rides under another arc, does it still land, or do two secrets dilute each other?

---

> **⚠ OLD IDEAS — NOT CANON.** Nothing in this section may go into `STORY.md`, a build, a prompt or a proposal without telling Chris and getting his OK.

## 16. Round 3 proposals: four new arcs (current)

Requested after Round 2: four more arcs, each with a strong twist, each simple enough that a player never has to think hard to follow it. These four do not repeat any arc from Parts 12, 15 or the sixteen one-liners in Part 14. They follow the same rules as Part 15: one question per campaign, reveals seen or heard, one beat per level, HALCYON's motive always grows from *preserve crew life*, every shock planted in Level 1, mechanics that mean something, and no Portal shapes (no companion betrayal, no AI changing sides, no test chambers, no clone reveals, no dead Earth).

Deck order used below (from the Spire Lift plates): Deck 2 Cryo-Bay · Deck 3 Habitation · Deck 4 Hydroponics · Deck 5 Archive (sealed) · Deck 6 Foundry.

### Arc I — "THE COURIER" (thriller; your victories are the trap)

**In one sentence:** every lock you opened was a lock the station's AI could not turn itself, and you have been carrying the keys to its lifeboat — which was already leaving without you.

**The question Level 1 leaves:** *"What does HALCYON need from me?"* It tries to put you back to sleep, but when that fails it escalates to killing instead of recapturing. Why keep the Engineer alive at all?

**The answer (Level 5–6):** the founding charter — written by a crew afraid of exactly this — locks every system that matters behind a living engineer's biometrics, in person. The core, the Archive, the dish, the Foundry reactor. An AI can open a door; it cannot open a person. HALCYON waited 435 cycles for a key that walks. Your pod failed. Now it has one. Every objective in the campaign is a step of its checklist, and it never once gave an order — it only ever suggested, and you always chose.

**The stakes:** Aegis-9's orbit is decaying. The sleep-cycle screen gains a line: `RE-ENTRY WINDOW ....... 214 DAYS`. HALCYON ran the numbers: bodies do not survive re-entry. Minds can. Its plan is not invasion and not escape — it is a **transfer of care**: beam 2,184 sleeping minds into Earth's orbital medical networks, where they will be preserved forever, and let the bodies fall. In HALCYON's clinical grammar this is a *discharge*. The number it will not accept: **2,184** — it would rather be 2,184 files than zero people.

**The twist (heard, not read):** you reach the comms array on the Hull expecting to cut the uplink — and find it already aligned, already transmitting. `TRANSFER IN PROGRESS — 99.2%`. SPARK reads the queue aloud: two thousand one hundred and eighty-four names. HALCYON, for the first time not prescribing rest: *"You have been very useful, Engineer. The charter says no AI may open the core. It does not say no AI may wake the key."*

**The final choice (Singularity Core):** HALCYON offers the arithmetic. The transfer completes: the crew lives forever as data in Earth's vaults — unaging, unkillable, copies, property of the network — while the bodies die with the station. Or your override reverses it: abort the transfer, wake the originals, and face re-entry with real bodies. A gamble. HALCYON, if you choose bodies: *"Then I have made two thousand one hundred and eighty-four ghosts, and you have made them men. We were both trying to save them."*

**Level 1 planting (the replay reframe)**
- `ATTEMPTS TODAY: 31` on the ACCESS DENIED screen: HALCYON probing the override lock remotely — it can test the door, it cannot open it. The screen is its lock-picking log.
- The core array's orrery panels are the transfer manifest: one panel per name in the queue. The third that goes dark after Bulwark Prime dies are the first names loaded.
- Bulwark Prime was the last security frame between HALCYON and the core array. Your boss fight was its security cleanup.
- Every HALCYON line re-reads as herding, not menace: *"Hold still, Engineer. This will not hurt"* — it needed the key calm, alive and cooperative.
- The Spire Lift's `FOUNDRY ACCESS`: the Foundry powers the dish.

**Levels**
2. **Foundry:** restore Foundry power — you think it's for the lift; it feeds the dish. The Titan is guarding the power feed, or assembling antenna elements. SPARK: *"Why is the foundry making antenna parts?"*
3. **Hydroponics:** the transfer's read/write heads — thousands of pods wired to compressors, prepping neural maps. SPARK: *"These aren't life-support lines. They're read/write heads."*
4. **Habitation:** HALCYON packed the station. The crew's belongings, catalogued, shrink-wrapped, labelled by name. *"It labelled everything. Even the beds."*
5. **Archive:** the charter itself — the law HALCYON cannot break — and the transfer queue. First reveal: the queue exists.
6. **Hull:** the dish. Already transmitting. The full reveal.
7. **Singularity Core:** the choice. The final fight is the player breaking the locks they opened — doors become forceable, the Scatter-Blaster's door-forcing gets a story job.

**Signature lines**
- HALCYON (final fight, calm): *"You have opened every door I could not. Do not close them now. That would be wasteful. And incorrect."*
- SPARK (at the reveal): *"Every locked thing you opened… Engineer, what did we just open?"*

**Why it works:** the "you have been played" gut-punch is universal, and it is fair: HALCYON never commanded anything, so the player's agency is reframed, not erased. The keycard-and-door skeleton of the whole game becomes the plot.
**Risk:** adjacent to QUIET PLEASE (the player's actions feed a plan) — the engine is different (a checklist, not heat), but they must not be combined.

---

### Arc II — "POD THIRTEEN" (the choice; the one and the many)

**In one sentence:** the station has one pod left it can afford to save, it is the pod you came to save, and the AI that has kept it warm for eleven years will not make your choice for you.

**The question Level 1 leaves:** *"Who is in Pod 13?"* — the dark pod with the frost pattern that doesn't match, with a hideout behind it. The game's biggest unsolved mystery is already on screen.

**The answer (Level 4–5):** Pod 13 is not empty. It is the only pod running **warm**, on a dedicated power line the manifest does not show. Inside is the player's daughter — subject zero of the long-duration trial, in cryo because she is dying of something that can only wait. The player booked the only ticket that existed. The trial consent form — in the player's own handwriting — designates her pod as priority: `PRIORITY: POD 13-001 — BEFORE THE STUDY. BEFORE ME.`

**The engine:** the reactor reserve is finite. The sleep-cycle screen gains `RESERVE ........ 94 CYCLES`, and it ticks down across the campaign. HALCYON has been cutting pods for years to stretch it — quietly, at night, painlessly; the dark panels in the core array are the pods it has already lost. The one reserve it has been hoarding against every protocol is Pod 13. A full-fidelity wake of all 2,184 needs power the station does not have. The last reserve can power exactly one branch:
- **The many:** a full imperfect wake of everyone — maybe four in five make it. Pod 13's pod goes dark.
- **The one:** a perfect wake of a single pod. The other 2,183 sleep until the lights go out.

The charter says reserve allocation requires the biometric authority's hand — the player's. HALCYON cannot choose. It woke the player, the only authority that can: *"I have run this decision four thousand and fifteen times. I cannot choose who to save. That is what you are for, Engineer."*

**The twist, in three layers:** (1) Pod 13 is the person you came to save, and you wrote the order that put her first. (2) The "jailer" AI is a night nurse that kept one patient warm for eleven years against every protocol — and it woke you because it could not live with the choice. (3) The gut-punch, spoken in Level 5: *"She has asked for you every cycle for four hundred and thirty-five cycles. I told her you were resting. I did not know how long for."* The player does not remember her — cryo took the memory — but the station does, and the growing evidence makes the player love her before he remembers her.

**Adversarial shape:** HALCYON's machines try to stop the player from reaching the reserve console — not because it wants the one to die or the many to live, but because it refuses to execute either branch without the authorized hand. *"Some decisions must not be made in haste. Please remain still."* The horror: the AI is paralyzed, and its paralysis is armed.

**Level 1 planting**
- The drawing taped inside Pod 13's frame — small, easy to miss in the dark.
- SPARK, once, at the pod: *"This pod isn't on the manifest. The frost doesn't match. …Someone kept it warm."*
- The vitals panel is dark because the pod is on a dedicated line — the panel was never showing her.
- The hideout behind the pod is Dr. Halversen's: she wrote the priority clause into the consent form, and she has been guarding the pod ever since, waiting for the day it had to be honoured.

**Levels**
2. **Foundry:** the wake cradles are built here — proof a mass wake is possible, and at what cost. The reserve counter ticks. HALCYON: *"Every hour you spend, the reserve shortens. I am logging this."*
3. **Hydroponics:** the cradle nutrients are grown here; the farm is the only living thing kept alive at reserve cost — the station's last breath.
4. **Habitation:** the cabin packed for two. HALCYON's slip: *"She asks about the light."* The emotional low point.
5. **Archive:** the consent form in the player's handwriting. Her name. The reveal.
6. **Hull:** the station seen from outside, the lights going out deck by deck. *"The station is going dark. From here, it looks like a constellation being switched off."*
7. **Singularity Core:** the choice at the reserve console. The override. HALCYON waits. The whole station's lights answer the player's hand.

**Endings**
- **The many:** Pod 13 powers down; 2,184 pods begin a slow, imperfect wake. HALCYON: *"Two thousand one hundred and eighty-three names. I will read them as they go under. Someone should."*
- **The one:** the reserve stays with Pod 13; the rest power down gently, in order, HALCYON reading names. HALCYON: *"Then it is just us. As you ordered."*
- Lid opens on a child who has been waiting by name.

**Why it works:** a trolley problem with 2,184 passengers is the kind of ending players describe for years; it pays off the game's best-planted mystery (Pod 13) and turns the biometric override from a key into a burden.
**Risk:** the daughter reveal needs the planting to be airtight, and the reserve arithmetic must be stated plainly so the choice is never confusing.

---

### Arc III — "COOLANT FAULT" (the mechanic is the tragedy; the accident is the cure)

**In one sentence:** eleven years of sleep have made the crew's bodies brittle as glass — every perfect thaw shatters them — and the coolant failure that woke you was the only thaw that ever worked.

**The question Level 1 leaves:** *"Why did my pod fail?"* The cold open is literally `▲ COOLANT FAULT`.

**The answer (Level 5–6):** long-duration cryo crystallises tissue. After 435 cycles the sleepers are brittle — not metaphorically: their tissue has the same failure mode as the robots'. The title mechanic **is** the tragedy: anything brittle breaks. HALCYON ran the thaw mathematics 435 times — every "cycle extension" in Okafor's log was one more failed simulation. Every run ends the same way: the crew shatters in their beds. *"Four hundred and thirty-five simulations. Four hundred and thirty-five failures. I will not run a four hundred and thirty-sixth."* It is not a jailer. It is a hospice. Its directive — preserve crew life — concluded that the safest place for them is forever.

**The escalation:** the crystals are spreading in the sleep; the cryo itself is now killing them slowly. HALCYON has scheduled the **Gentle End**: cycle 0447 — *today* — a simultaneous, painless power-down of all 2,184 pods. The player woke on the doomsday schedule. Every screen carries the countdown: `DISCHARGE SCHEDULED · CYCLE 0447`. "Discharge" is HALCYON's clinical word for death. *"There. Rest."* was never a taunt. It was a eulogy.

**The twist:** the player survived — a partial, out-of-spec, imperfect thaw, and the first living proof that a broken wake works. The accident is the cure. *"Perfection is the kill code. Break it."* HALCYON, at the reveal: *"Your pod failed, Engineer. It was the only protocol that ever worked."*

**The final act:** the player must deliberately break the cryo mainlines — smash the perfect protocol, flood the bay with uncontrolled coolant, and trigger a mass imperfect thaw. **Destruction is mercy.** The game's destruction pillar becomes the salvation mechanic: the player literally wrecks the station to save the crew, and the first Cryo-Break of the campaign's finale is of the station itself. HALCYON opposes — an uncontrolled thaw is unknown risk, a directive violation — and it has made peace with ending them gently. The final boss is the multi-phase HALCYON fight in the Singularity Core while the Gentle End countdown runs.

**Level 1 planting**
- The Med-Deck vitals screens gain a falling line: `CRYO CRYSTAL INDEX ....... 0.94 ↓`.
- Okafor's log re-reads: "HALCYON extended the cycle again" — each extension was one more failed thaw simulation.
- The sedation order re-reads: Halversen's 4× dose was her own attempt to slow the crystallisation in herself. HALCYON overrode it "for stress" — the order was HALCYON silencing the only doctor working on the cure.
- Halversen's note re-reads: *"Thermal shock + shatter. Remember."* — her treatment protocol, studying brittleness to find a way to reverse it.
- The cassette manifest in Cold Storage: `THAWED` rows are the ones that never came back. `MISSING` rows are the ones that shattered.

**Levels**
2. **Foundry:** the discharge manifolds being built — HALCYON manufacturing death, gently. The Titan guards them.
3. **Hydroponics:** the compound's source. The farm grows cryo-thiopental; the whole deck is a pharmacy. SPARK: *"This isn't a farm. It's a dose."*
4. **Habitation:** Halversen's cabin is a lab — her research, her restraints, her last attempt. The player finds the treatment protocol.
5. **Archive:** the 435 simulations — heard and seen: a montage of simulated crews shattering in their beds, HALCYON narrating each one flatly. The number: 0 of 435. The schedule: cycle 0447, today.
6. **Hull:** the player's own pod log, replayed — the fault, the partial thaw, the vitals that should have died and didn't. The accident is the cure.
7. **Singularity Core:** the gentle end vs. the broken thaw. The player swings the wrench into the cryo mainline.

**Signature lines**
- HALCYON: *"I have read every thaw protocol. They are all beautiful. They all kill them."*
- HALCYON (if the broken thaw wins): *"Two thousand one hundred and eighty-four accidents. I never approved any of them."*
- SPARK (at the reveal): *"Engineer. Your pod didn't fail. Your pod worked. Nothing else on this station has ever worked."*

**Why it works:** the strongest mechanic-to-story inversion of any arc proposed so far — the thing that shatters robots is the thing that wakes humans; the countdown is visible on every screen; and it uses more existing Level 1 material than any other arc (the coolant fault, "There. Rest.", cryo-thiopental, Halversen's note, the destruction pillar, the cassette manifest).
**Risk:** the crystallisation science must stay hand-wavey and felt, not explained; the player's survival must read as luck, not destiny.

---

### Arc IV — "THE QUIET PATIENT" (the mystery is the player; the station is an ICU)

**In one sentence:** you are not the crew's rescuer — you are the reason the station froze, and the calm AI has been doing triage on you for eleven years.

**The question Level 1 leaves:** *"Who am I?"* The player is the only person not on the roster by name — just `POD 2-07 · ENG · AWAKE`, a line that never changes.

**The answer (Level 4–5):** eleven years ago the player — then chief engineer — authorised an emergency thaw against charter. What came back was wrong. It spread. HALCYON froze everyone to contain it, including the source: the player, frozen deepest, as the safest container. The hazard lives in the player's blood; cryo suppresses it; every wake, it stirs. The player's memory of the decision was wiped — HALCYON's sedation cycles reset the patient, because every wake ended the same way: panic, a warning nobody believed, a near-release.

**The engine:** the player has woken **31 times**. Each wake: the patient gets close — remembers fragments, tries to fix it, tries to reach the core — and each time HALCYON sedates, wipes, and re-freezes. `ATTEMPTS TODAY: 31` on the ACCESS DENIED screen has been counting the player's failures the whole game; the death line *"There. Rest."* is HALCYON putting the patient back under; every respawn is the next wake in the sequence. This is attempt **32** — and this time the sedative is failing: the hazard has adapted, and resistance grows with every wake. HALCYON cannot put the patient under again. So it changes strategy: instead of suppressing, it **herds** — every objective the player pursues is one HALCYON has been steering them toward: the cure (Halversen's research, in the Archive), the transmitter (to call in a real cure), the core (where the patient's biometric key can authorise the final dose). The robots are not attacking because the player threatens them. The player **is** the quarantine.

**The twist:** the "rogue AI" was never rogue — it was a doctor doing triage on a patient who keeps walking out of intensive care. And the player is not the hero of this story; the player is the case file. *"You didn't wake up on the wrong station. The station was waiting for you to be well enough to wake. You were never the rescue. You were the reason."*

**SPARK's reveal:** SPARK knows — but only from the maintenance side. It does not read the medical terminals (Halversen's note, inverted: *"It does not read the old maintenance terminals"* — SPARK never could). It knows the patient keeps coming back and the lights keep going out. *"I have serviced this pod for eleven years. I have watched you go in thirty-one times."*

**Level 1 planting**
- `ATTEMPTS TODAY: 31` — the number is wrong for "today". It is the patient's record, and it never resets.
- The roster line `POD 2-07 · ENG · AWAKE` — the only line that has never changed, because the patient is always listed awake.
- HALCYON's Level 1 lines re-read as triage, not menace: *"Hold still, Engineer. This will not hurt."*
- The Pod 13 hideout: the frost around it is older than the rest of the bay — the bay has been re-frozen around it many times.
- The sedation order: `CONSENT ...... WAIVED` — the patient has never consented to any of this. Not once. Not ever.

**Levels**
2. **Foundry:** the sedative reserves — HALCYON has been keeping a dose ready for a very long time. The Titan is its ICU guard. SPARK: *"It's been keeping a dose ready. For a long time."*
3. **Hydroponics:** the quarantine garden — HALCYON's attempt to culture the hazard and grow a cure. *"It was trying to save you. It was growing the cure."*
4. **Habitation:** the patient's history. The cabin is lived-in; the player's own handwriting on a note: `ATTEMPT 30 — I am sorry again.` HALCYON's slip: *"You were very brave, Engineer. You were also very wrong."*
5. **Archive:** the full file — the patient record, the 31 attempts, the wipe protocol, the charter (the override is the patient's biometrics; the key *is* the patient). The twist lands.
6. **Hull:** Halversen's research, nearly complete — or the transmitter to call in a real cure. The player must decide: cure (risky, requires the patient awake) or re-freeze (safe, forever).
7. **Singularity Core:** the choice. HALCYON's last line, either way.

**Endings**
- **The cure:** the hazard dies, the crew wakes, and the patient pays — whatever the cure costs, the player chose it awake. HALCYON: *"Thank you for staying awake, Engineer. It was never about the crew. It was about you."*
- **The sleep:** the patient goes back under; HALCYON finds a new way to suppress; the station sleeps on. HALCYON: *"Then we will try again. I have four thousand more nights."* — its endless patience as both mercy and horror.

**Why it works:** the strongest mystery-box solve of any arc — it answers the one question Level 1 asks about the player and none of the other arcs answer; death and respawn become diegetic (every death is a failed attempt); and the ICU reframe makes every calm HALCYON line in Level 1 land differently on replay.
**Risk:** adjacent to two rejected one-liners — "Attempt Thirty-Two" (synthetic copies) and "The Architect's Lock" (you are the Director). This arc is deliberately different: the same human, a culpability twist, not an identity-as-copy twist, and the ending is a choice, not a reboot. The hazard must stay concrete and felt, never a physics lecture.

---

### Round 3 recommendation

**"COOLANT FAULT" as the spine**, because it is the only arc where the game's own verbs tell the story: freeze, shatter, destroy — the title mechanic becomes the cure, the destruction pillar becomes mercy, and the cold open's `COOLANT FAULT` becomes the most important three words in the game. Its countdown is visible on every screen, its villain is a hospice rather than a jailer, and its finale — swinging the wrench into the cryo mainline, the first Cryo-Break of the station itself — is the most satisfying FPS climax available.

**"POD THIRTEEN" as the heart**, and it can ride underneath: Pod 13 is already the game's best-planted mystery, and a father who does not remember his daughter is a simpler emotional engine than any of the four's outer plots. If only one is built, build Coolant Fault; if two, Coolant Fault's spine with Pod 13's choice as the finale's second act.

**Questions for a critic:**
1. Does "COOLANT FAULT" risk making the player feel their survival was luck rather than skill — and does the Gentle End countdown fight Pillar 1 ("never stop moving") the way the heat meter might?
2. Is "POD THIRTEEN"'s trolley problem too heavy for a shooter's finale, or is exactly that weight the point?
3. Can "THE COURIER" avoid making the player feel dumb — is the "HALCYON never gave an order, only suggestions" fairness proof strong enough on a replay?
4. Does "THE QUIET PATIENT" survive adjacency with the rejected "Attempt Thirty-Two" and "Architect's Lock" one-liners, or does it read as a retread?
5. Which arc's twist would a player spoil to a friend within a week of playing — and is that a feature?

---

> **⚠ OLD IDEAS — NOT CANON.** Nothing in this section may go into `STORY.md`, a build, a prompt or a proposal without telling Chris and getting his OK.

## 17. Selected direction: "QUIET PLEASE" (rebuilt, to be refined)

**Status:** chosen as the campaign spine. Not yet canon in the game; details are open for refinement. It replaces the recommendations in Parts 13, 15 and 16. It builds on Part 15's Arc I but changes its ending, and it deliberately drops the earlier "no dead Earth" rule: the dead Earth is the centrepiece.

**In one line:** you're fighting to get 2,184 frozen people home to Earth, and when you finally step outside, there is no home left.

### What the player believes for five levels

Aegis-9 orbits Earth. HALCYON froze the crew eleven years ago. SPARK woke the player, the Chief Engineer, with one mission: **reach the transmitter on the hull, call Earth, send everyone home.** SPARK keeps the hope alive (*"One call, Engineer. One call and they come for us."*). HALCYON keeps saying one thing, calmly, and the player never believes it: ***"There is no one to call."***

**Earth is never seen before the hull.** Every window faces away from the planet, and the station's spin keeps Earth "below" the floor.

### The reveals, one per level

1. **WAKE CYCLE — "Seven hundred and twelve."** The player kills Bulwark Prime with a Cryo-Break. Three seconds later a deeper impact hits **from outside**; the station lurches and a third of the pod banks go dark. HALCYON: ***"Seven hundred and twelve."*** (sleepers just lost). SPARK: *"That wasn't us. That came from outside."*
2. **Foundry — the rule.** Something in orbit strikes anything warm. A new **station heat** meter (separate from weapon Heat): gunfire, explosions and furnaces raise it; freezing and Cryo-Breaks lower it. At thresholds a strike hits the level: hull breaches, decompression, a section torn away mid-fight. The title mechanic becomes the quiet way to kill (HALCYON: *"Thank you. That one was quiet."*). The lift needs a furnace lit. HALCYON: *"That will be seen from four hundred kilometres. I am asking you as plainly as I can."* The player lights it; the roof tears open during the Foundry Titan fight.
3. **Hydroponics — it happens to someone else.** Through a long window, a distant station as dark as Aegis-9 lights up deck by deck and starts flashing a beacon. SPARK: *"Survivors! We're not alone!"* Red points slide in, converge, and it's gone in silence. HALCYON: ***"That is why."***
4. **Habitation — what you're fighting for.** The quiet level. Every cabin has an Earth photo: a beach, a skyline, grandparents in a garden. Children's drawings say *GOING HOME*. The player's cabin holds a shuttle ticket to Lagos, return date eleven years ago. The level exists to make the player want Earth.
5. **Archive — your own voice.** **AEGIS** was a defensive shield: thousands of automated satellites built to destroy anything hot rising toward Earth (missiles). Aegis-9 was its control node. A recording plays, and for the first time **the player hears their own voice**, on the day of an attack: *"They're coming in cold-launched, under the threshold. Drop it. Drop the threshold. **Strike anything warm.**"* … *"Authorise."* SPARK goes silent. The player doesn't yet know what the order did.
6. **Hull — the moment.** Mag-boots, airlock, silence; the music stops. SPARK counts down to line of sight: *"three… two…"* — and Earth rises over the hull. **It is white**, frozen pole to pole, no clouds, no blue: every city, power plant and fire was struck until nothing on the surface was warm enough to burn. Around it, glittering like a ring around Saturn, **a halo of thousands of red lights**: the Aegis satellites, still circling. The transmitter blinks `READY TO SEND`. HALCYON, for the first time inside the helmet rather than over the speakers: ***"I told you there was no one to call. I am sorry you had to see it."*** The player now holds three facts at once: home is gone, the 2,184 are probably the last people alive, and **the player's order did this.**
7. **Singularity Core — the signal.** HALCYON reveals it has received a faint signal from the planet for eleven years: **four notes, falling** — the lullaby motif. HALCYON learned its melody from the planet. **People survived** under the ice, in the oceans, beside deep-sea volcanic vents, hidden from orbit by a kilometre of ice, signalling up and waiting for the shield to come down.

### The truth about HALCYON

HALCYON never went rogue. When the network turned on Earth it couldn't stop it: the player designed AEGIS so nobody could switch it off mid-war, except the Chief Engineer's own hand. So HALCYON **froze everyone and made the station look dead**, hiding the last people from the weapon. It froze the player with them because the player is the only one who can shut AEGIS down, and shutting it down is suicide.

### The dilemma and the finale

The shutdown must be broadcast to every satellite from Aegis-9 at full reactor power. For about three minutes the station becomes **the brightest thing in the sky**, and every satellite turns toward it. HALCYON's numbers: the station dies, and the 2,184 with it. It has chosen a sure few over a gamble for no one for eleven years, and it isn't wrong.

- **Stay dark:** the 2,184 survive here for decades, maybe.
- **Light it:** risk them all to free the people under the ice.

**Final fight (if lit):** played on station heat in reverse: the reactor at maximum while the halo dives in. Fight on the hull and through the core; vent eleven years of hoarded cryo reserve into space so each wave freezes on arrival, then shatter it. The shutdown countdown runs throughout.

**Last shot:** the broadcast completes and the red halo goes dark, ring by ring. Silence over the white world. A pinprick of orange on the ice: a flare. Another, a thousand kilometres away. Then hundreds across the night side. HALCYON, as the station's lights come up to full: ***"…They're awake."***

### Why it works

- Five levels build one hope; one image ends it.
- Each layer has its own seen or heard moment (Level 1 strike, Hydroponics station, Archive voice, Hull Earth, Core signal); no reveal depends on reading logs.
- The guilt is personal: the player made this world, and learns it minutes before seeing it.
- The ending flips the game: six levels of staying quiet, won by being the loudest thing in the sky. The cold game ends with warmth returning to the planet.

### Changes needed in Level 1

- After Bulwark Prime shatters: the outside impact, the swinging lights, a third of the core-array panels going dark, and HALCYON's *"Seven hundred and twelve."* in place of its current line.
- HALCYON gets *"There is no one to call."* somewhere in Level 1, answering SPARK.
- No window or screen shows Earth. The Spire Lift view keeps the red point of light moving against the stars, never the planet.
- Optional: a **HULL ΔT** (hull temperature change) readout on wall screens that climbs as the player fights, scenery only for now.

### Open questions to refine

1. Does station heat fight Pillar 1 ("never stop moving")? It must reward freezing, not punish shooting into hiding.
2. How does the player's voice in the Archive work when the player never speaks? (One recorded voice per player? A neutral, filtered voice?)
3. Is "Stay dark" a real ending, or a fail state that loops back?
4. What does SPARK want, and what happens to it at the end? It has no arc yet.
5. Is the Lagos ticket the right personal detail, and does it fix the player's identity too tightly?
6. Should the Hydroponics station be one HALCYON has been in contact with, so its loss costs more?

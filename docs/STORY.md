# CRYO-BREAK — The Story

This is the story we are building: the working canon. Expand and change it here. The brainstorm that led to it, and the Level 1 facts as shipped, are in [`STORY-BRAINSTORM.md`](STORY-BRAINSTORM.md).

**The brainstorm is old ideas, not canon.** Never carry an idea from it into this file, a build or a proposal without telling Chris and getting his OK.

**Picking up a session?** Read Part 1 for the shape, then **Part 12 (Where we left off)** for where we are and what's next. [`DECISIONS.md`](DECISIONS.md) logs every decision and rejected idea with the reasoning behind it, including Chris's own notes. The station's outside is drawn in [`img/station-schematic.png`](img/station-schematic.png).

**How Chris reviews [locked]:** he objects to everything he doesn't like. Anything proposed that he didn't say no to is **kept** by default.

Status tags:
- **[locked]** — decided; change only on purpose.
- **[draft]** — current best idea; expect refinement.
- **[open]** — undecided; see Part 12.
- **[deferred]** — parked on purpose; revisit later.
- **[implemented]** — already built into the game (the level is named). Built is not the same as decided: anything built that isn't also **[locked]** is tagged **[implemented — NOT LOCKED]** and can still change, with the build refitted to match.

---

## 1. The pitch **[locked]**

**In one line:** you're fighting to get 2,184 frozen people home to Earth, and when you finally step outside, there is no home left.

**In one paragraph:** you wake from a failed cryo-pod aboard Aegis-9, a station high above Earth. HALCYON, the AI that runs the station's cryo vault, has kept everyone asleep for eleven years and wants you asleep too. SPARK, a battered maintenance drone, gives you a mission: reach the transmitter, call Earth, send everyone home. Fighting your way up, you set off a fire that brings something down on the station from outside, and HALCYON stops asking nicely. When you finally step onto the hull, Earth's day side is grey under smoke, and its night side is completely black: no city lights at all. The orbital shield that was meant to protect Earth started the war that killed it, and it still destroys anything warm that tries to leave the planet. You gave the order that unleashed it. Only your body can unlock the key that stands it down. The ending costs SPARK everything and puts you back in a pod, until, years later, a human voice wakes you.

---

## 2. The truth (what really happened)

The player learns this in pieces. This is the whole picture, in order.

1. **AEGIS** was Earth's orbital missile shield: thousands of small satellites that spot a missile by the heat of its rocket motor in the first minutes after launch, and ram it. (Grounded in the real 1980s "Brilliant Pebbles" concept.) It could also hit warm things already in orbit, because the enemy parked warheads there (also a real Cold War idea). **[locked]**
2. **Aegis-9** is one of nine AEGIS control stations, Aegis-1 to Aegis-9. Its military command section is hidden inside a real civilian cryo-research station (Part 3). **[locked]**
3. **Friend keys.** AEGIS never fires on anything broadcasting a valid "I'm a friend" code. Those codes rely on keys that were reissued regularly from the ground. **[locked as background]** Chris: this needn't be explained in the order itself, but it should be in the story because it's useful as an explanation somewhere.
4. **The player** was AEGIS's **Chief Systems Engineer** and its designer. They built it so nobody could hijack it: only the Chief Systems Engineer's own body can unlock the master key (Part 3). **[locked]**
5. **The day of the war.** The enemy found a way to launch with motors too cool for AEGIS to see. The player ordered the infrared detection threshold dropped to the floor and AEGIS set to **weapons free** (the real military term for firing at anything not confirmed as friendly). AEGIS began destroying the enemy's missiles and satellites. **[locked]** *(Background: the war-room memory in Level 4 uses Chris's lines and never says* weapons free.*)*
6. **Why the player is guilty, but not a monster.** Watching its weapons being destroyed, the enemy did what real strategists always feared a missile shield would provoke: **it launched everything before it could lose everything.** AEGIS couldn't stop it all. **The nuclear war, through the missiles AEGIS missed, killed Earth.** AEGIS did not do it directly. **[locked]**
7. **The shield became a cage.** The people who reissued the friend keys died. Every key on every station and satellite expired. With no valid friends left, AEGIS treats everything warm as an enemy, still on its most sensitive setting. Nothing warm can leave Earth. Nothing warm survives in orbit. Aegis-1 to Aegis-8 are gone. **[locked]**
8. **The evacuees [locked].** In the weeks before the war, as it began to look likely, families were flown up to Aegis-9, because it was the safest place off the planet. They came in at the Foundry's docks and up on its freight lift, and lived awake in Habitation (hence your daughter's bunk in your quarters). When the war began, HALCYON put everyone under as a planned shelter, with the wake set for cycle 12, about three and a half months. Not *during* the war: an all-out launch takes hours, with no time to fly 2,000 people up.
9. **HALCYON hides everyone.** It worked out the only rule it could see: warm things get destroyed, cold things don't. The freeze itself was the planned shelter; what HALCYON decided on its own was **not to wake them until it is safe**. It has always meant to (Level 2's garden is *"for the day they wake"*), but everything warm still dies, so that day never comes. It let cycle 12 pass, cut the station to minimum heat, and made Aegis-9 look dead. It never knew why the rule existed (Part 4). **[locked]**
10. **Chief Briggs knew.** The station's Chief Engineer had clearance for the command section. He worked out that AEGIS was stuck on weapons free with expired keys, and that only the Chief Systems Engineer could fix it. He tried to wake the player, and HALCYON stopped him, because waking meant heat. Before going under, he gave SPARK one order: *wake the Systems Engineer, get them to the transmitter.* **[locked]**
11. **Cycle 0447. SPARK breaks the player's pod on purpose.** **[locked]** HALCYON keeps every lid locked, so SPARK can't open a pod. But a pod losing coolant must thaw its sleeper or kill them, and HALCYON can't refuse a thaw without breaking its own directive. So SPARK cuts the coolant to Pod 2-07, turning HALCYON's rule against it; HALCYON's answer is to try to re-sedate the player. SPARK took eleven years because breaking a pod could kill the person inside, and it's built to fix things: it tried everything else first (Chief Briggs's expired badge at the command door, 31 times that day alone). The existing pod screen (*COOLANT FAULT · THAW IN PROGRESS · LID RELEASE: LOCKED*) needs no change.

---

## 3. The world

### Aegis-9: two halves **[locked]**
- **The civilian half, HALCYON's:** cryo bays, Med-Deck, Habitation, Hydroponics, Foundry. HALCYON's core lives **in the cryo vault, with the sleepers**; the glowing core array over the pods in Level 1 is its physical body.
- **The military half: the AEGIS command section.** Sealed decks, records, the transmitter dish, the **master-key vault**. Walled off from the civilian systems by design, the way real militaries separate weapons systems and restrict knowledge by clearance. HALCYON was never allowed in and never told what AEGIS is.
- **Command-section security:** its own automated defences. **No voice, no personality**: black military robots that guard doors. A different look from HALCYON's white-and-blue machines.
- **In the finale only the military command section detaches [locked]**, as a hot decoy, leaving a fully working station behind (Station layout, below).
- **The only way into the military half is outside, across the hull [locked].** It's sealed from the civilian side, and with every key expired there's no way through from inside. You climb out through the reactor room's torn-off roof, walk down the hull, and re-enter the military side (Levels 6–7).

### Station layout **[locked]**
**Shape, sizes, pictures and what each level needs from the outside: [station.md](station.md).** Schematic, to scale: [`img/station-schematic.svg`](img/station-schematic.svg).

A great wheel with a tower on it, the same all the way round. Its bottom end always faces Earth. (Chris, 2026-12-29; before that, a plain stack.)
- **Bottom, facing Earth:** the **military command section**, docked to the station, its transmitter dish pointing down at the satellites, which orbit below the station. The **cryo vault** is right above it, and is the widest part of the station all the way round: six wings, of which Level 1 is one.
- **Going up:** Hydroponics, the Foundry, Habitation.
- **Top, as far from the sleepers as possible:** the **reactor**, out at the end of a long boom with its radiators. Real designs keep a reactor as far from people as they can.
- **So the campaign climbs, then comes back down the outside:** Levels 1–5 go up from the vault to the reactor. In Level 6 you walk back *down* the outside of the hull, and Earth rises bigger beneath you as you near the Earth-facing end, to the command section below the vault where you woke. In Level 8 you jump from the departing command section back onto the station. The journey is a loop: you end where you woke.
- Changes to the build: Level 1's Spire Lift labels; the Foundry's freight lift goes up, not down.

**Only the command section detaches [locked] (Chris's direction).** It stays at the Earth-facing bottom.
- **Why it detaches:** after the order goes out, the dish must keep transmitting while satellites come over the horizon, so the update can spread from one to the next. Transmitting at full power makes the command section the hottest thing in orbit, so every out-of-date satellite on its way aims at it. While it's attached, those strikes hit the station and the sleepers. So it's cut loose, still transmitting, and drifts away as a decoy, drawing the strikes off the station.
- **What it powers:** the transmitter runs on the batteries charged in Level 5. The reactor is already shut down.
- **Plausible:** the command section is effectively its own spacecraft docked to the civilian station, the way real military modules were. Undocking is routine. HALCYON controls the civilian side's clamps, so she can release them, and hold the last ones for you.
- **SPARK rides it away**, holding the dish on target by hand as it tumbles, until it's destroyed.
- **The jump reverses:** you run out across the command section's hull and jump the widening gap **back to the station**.
- **What it changes:** no lifeboat; the vault and Hydroponics stay put; the station survives whole, so there's no need for the vault's implied solar panels; you watch the command section die from the station's hull; the rescuers find the station.

**Levels are not decks [locked]:** a *Level* is a chapter of the game, numbered in play order. A *Deck* is a floor of the station. They don't correspond. Chris: the lift tied them together at first; it's not like that any more.

### Station power **[locked]**
- Aegis-9 runs on a **reactor** that HALCYON keeps idling, because power is heat.
- At full power a reactor in space has to shed its waste heat through **radiator panels**, and hot radiators are exactly what infrared satellites see.
- The **transmitter's batteries** in the military half have run flat. Bringing the reactor up charges them. It only has to run hot for a short burst; the batteries hold the charge until the transmitter is used at the end.
- A furnace can't charge anything (it uses power, it doesn't make it), so the reactor, not the Foundry's furnace, is the power source.

### Why a military station has a cryo vault **[locked]**
The cover story was real: Aegis-9 is a genuine civilian cryo-research station built around the secret command section. The vault was built for long-duration sleep trials. That explains the vault's size, HALCYON, the hospital feel of Level 1, and why evacuees were brought here. Real precedent: the first US spy satellites (CORONA) flew under a public science programme (*Discoverer*), and Soviet military stations (*Almaz*) flew under the civilian *Salyut* name. Evacuees came here because, while the friend keys were still valid, AEGIS protected its own stations: the safest place off the planet.

### Orbit **[locked]**
About **1,200 km up**, where an orbit lasts centuries without engine burns. (At 400 km it would have fallen within a few years, and engine burns are warm.) A control station sits above its own satellites, so they look *up* at it against cold black space, where anything warm stands out. Background only: no line needs the number. Chris: "I don't care how high it is… 1200 sounds fine."

### Master key and friend keys **[locked]**
- Everyday keys expired, including **the player's badge**, so command-section security treats the player as an intruder.
- The **master key** never expires. It's kept offline in a vault at the heart of the command section, and it unlocks for one thing: **the Chief Systems Engineer's hand and eye, in person.**
- The satellites don't recognise the player. They recognise **new keys made by the master key**, and only the player's body can unlock it.
- The "weapons hold" order (fire only in self-defence) is a **computer command** sent with the new keys, not a voice command.

### Earth **[locked]**
- **Not frozen white, not destroyed.** Eleven years after a nuclear winter, realistically: a thinning brown haze softens everything; the polar ice reaches far past where it belongs, into the mid-latitudes (not to the equator: people live there); oceans dull and grey; continents brown and grey where forests and farms died; a narrow band of muted green near the equator, where the survivors are. **The night side is completely black**, with no city lights at all. (Revised 2026-12-09, Chris: realistic and most impactful.)
- People survived, and they have been trying to reach orbit for years. AEGIS kills every launch.
- **The rising flare** **[locked]** (Level 6 script): on the hull, a tiny flare rises from the black night side. A glint closes in, and it's gone. HALCYON: *"Forty-one."* That's the proof that people are alive.

### AEGIS strikes in play **[locked]**
A satellite rams the station at orbital speed: a huge impact, the structure lurches, a section is torn away. No beams. Satellites take a few minutes to arrive after spotting heat, so a strike lands minutes after its cause.

**[implemented — the archived Foundry build; it moves to Level 5 with the furnace hall]** The strike is a reusable Director event (`src/game/strike.ts`): impact, lurch, swinging lights, alarms, a hull section blown out, decompression that drags loose debris and small robots out, then breach curtains seal it. In the archived build it lands 2–3 minutes after the furnace is lit; it moves with the furnace hall to the Reactor (Level 5).

### Time
Cycle 0447. A cycle is about 9 days; the station has been frozen about **eleven years** (435 cycles past the scheduled wake at cycle 12).

---

## 4. Characters

### The player — Chief Systems Engineer, Pod 2-07
- **Speaks rarely, from the very start.** **[locked]** A line or two per level, short and practical, mostly answering SPARK. Never chatty.
- **First line**, in the cold open: SPARK: *"Engineer? Can you hear me?"* — Player, hoarse after eleven years: ***"…Yeah. I hear you."*** **[locked]** The voice is hoarse only in the cold open; from the next scene on it's his own.
- **Last line**, at the rescue: ***"…Yeah. About that."*** **[locked]**
- **One voice, male [locked; Chris, 2026-12-09].** No voice choice at New Game; a female option may be added later, not now. The war room calls the player *sir*.
- **Why the player has a voice:** the war-room memory (Level 4) only works if the player instantly recognises their own voice. Three levels of hearing it come first.
- **The thaw fog covers everything, and memory returns through the game [locked].** The player wakes knowing almost nothing about who they are. Identity comes back in pieces, and the memories tell the story (Part 7). Chris: "It allows the player to discover their identity over time, which is a deep part of the story." Until the hull, the player believes their order was the right call in the war. Replaces the earlier rule that the fog blurred only the last day.
- **How memories surface [locked]:** mostly through the player's own short lines, triggered by something they see. Chris is open to voices from the past, or in-world video footage, where one really makes a difference to the story; propose it when it does. Still no cutscenes.
- **Level 4 is the exception to "speaks rarely" [locked]:** the player says more there (distress, comforting SPARK, resolve) than anywhere else. Lines kept short.
- **No name, no callsign: just the title [locked].** Everyone calls the player "Engineer". The rescuers can read it off the pod, and the scanner greets the player by the job that started the war.
- **The hardsuit [locked as background; needn't be explained in the game]:** the player wears a hardsuit from waking (helmet, visor HUD, thrusters for the Thruster Dash; already in Level 1). Everyone aboard sleeps suited, because a station that could be hit at any moment freezes its people ready for a breach, and the station runs too cold for anyone to go without one. It's why decompression doesn't kill you: the danger is being dragged out. **[implemented — Levels 1–2]**
- **Worked in the military half, lived in the civilian half [locked]:** the player's quarters, with family, are in Habitation.
- **The family [locked]: his wife and daughter** (Chris), asleep in the vault in pods 2-08 and 2-09, beside his own, among the 2,184. The player doesn't know whether they were among the 712 until HALCYON says so.
- **The family thread [locked]:** three beats. Level 4: something of theirs in your quarters brings them back, and the question lands: *where are they?* The ending: back in the vault, HALCYON tells you they're alive, asleep beside your pod, and you lie down near them (moved from Level 5, Chris 2026-12-09; Part 8).

### HALCYON — the cryo vault's AI **[locked]**
- Directive: *preserve crew life*. Speaks over the station PA: calm, clinical, prescribes rest.
- **Knows only what it can see:** Earth is dark, warm things get hit, other stations died. It does **not** know what AEGIS is, that the player built it, or that it can be switched off. *"There is no one to call"* is the truth as far as it knows: she knows people are alive (she counts their launches), but nothing they send up survives, so **no one can come**. That's what *no one to call* means to her. Its exclusion from the command section gives it real innocence.
- **Its robots:** at first they try to **re-sedate** the player (*"Hold still. This will not hurt."*). After the strike kills 712 sleepers, HALCYON does the triage maths, one person making heat against the 1,472 left, and authorises force.
- **Changes sides in three steps [locked; Chris, 2026-12-09]:**
  1. **Told, and declines (end of Level 4):** right after you remember the master key, you tell her the satellites are yours and you can stand them down. She believes you, but the plan needs the reactor, and she says no.
  2. **Fights you on the odds (Level 5):** her arithmetic: four percent you finish the charge, ninety-six that something answers the heat. She's right: the charge stops at 52%.
  3. **Convinced on the hull (Level 6),** mid-fight with her robots: you argue the heat is already spent and the charge is in the batteries, so stopping you now wastes it all. *"You are right. …The arithmetic has changed."* She stands her robots down. Then, after Earth rises, she apologises (she told you there was no one to call) and proposes the decoy plan: cut the command section loose while it transmits, so the strikes follow it away from the sleepers. She can release the station side's clamps; the plan only exists *because* the player will send the order.
- **Warns you in Level 1, cryptic the first time, plain on a replay [locked; wording draft]:** a chain of lines: a first warning, *"You are the warmest thing aboard, Engineer. Warm things are easy to see."* (locked, decision 84), then *"Please do not do that. It will be seen."* and *"It has been seen."* (both **[locked]**). On a first play they read as the jailer watching you on its sensors; on a replay they mean *seen from orbit*. HALCYON never lies; you just don't know who is watching. The strike then makes the meaning plain (Part 7, Level 1).
- **Calls SPARK *it*, until the end [locked]:** its last line about SPARK (Level 7) is the first time it says *he*. One word shows it now sees him as a person.
- **Fights you the whole way to the reactor [locked]:** it works out from your route where you're going, and says so as the Foundry's freight lift rises: *"There is only one thing up there warm enough to matter. I will not let you near it."* (Level 3)
- **Preserving life is her job, and she says so [locked]:** once she has turned, she states it plainly, so the player understands her for the first time. On the hull, closing the decoy plan: *"For eleven years, keeping them alive meant keeping them cold. Now, if you succeed, it means letting them wake."*
- **She counts things [locked]:** a trait, not a habit in every line (Chris: "She doesn't ALWAYS count"). 712, 1,472, *"Forty-one,"* the clamp countdown. When she's moved she tends to give a number instead of a feeling, so the lines where she doesn't stand out.
- **Survives.** It stays with the sleepers and puts the player to sleep: ***"There. Rest."*** Chris's idea: SPARK makes the sacrifice instead, so HALCYON can be the one who puts you to sleep.

### SPARK — the maintenance drone **[locked]**
- **What SPARK and the player call HALCYON [locked]:** until her turning point (Level 6), her name, or *it* where it's clear who's meant; never *she*. After the turn, *she*, subtly. It mirrors her own shift from *it* to *he* for SPARK. (Her voice is cast as a mature woman; this doc still says *it* for HALCYON as shorthand.)
- **He [locked].** The player and the story call SPARK *he* (his voice is cast young adult male). HALCYON calls him *it* until the very end (Level 7).
- **The game's user manual, in character [locked; Chris's design goal].** SPARK tells you how to play and explains every mechanic, as part of the story: helpful, short, never a tutorial screen.
- **The game's humour [locked; Chris's design goal].** SPARK is witty, including puns on *heat* and AI jokes (*"You're absolutely right!"* and the like). Chris: "I want some good humor in here. Spark is perfect for it."
- Cut off from HALCYON's network by design. Carries Briggs's order without knowing the reason. Its hope is genuine.
- Talks over the radio throughout, so it can speak from anywhere, including from the dish in the finale.
- **Arc:**
  1. **The eager helper.** SPARK proposes the Cold Storage fireball in Level 1.
  2. **Guilt [locked].** *Starts in Level 1:* the strike proves HALCYON's warning, so SPARK knows its fireball killed the 712. *Shared in Level 4:* the player learns their own order is why the satellites strike at all, and comforts SPARK; the shared guilt bonds them. *Drives it on the hull:* he patches HALCYON into your helmet, though he's never once talked to her. *Deepens on the hull:* seeing Earth, it understands those 712 may have been among the last people alive.
  3. **Sacrifice.** It stays behind to steer the dish by hand.
- **The confession, in Level 2 [locked; dialogue open]:** after the 712, SPARK tells you why you were woken: Chief Briggs's order, and that it broke your pod on purpose. A lot of story can come out here; the level can be built to give it room.
- **His last words [locked]:** written in the Level 8 script, ending cut off mid-joke: *"Tell Chief Briggs his coffee's still terr—"*. (The rejected draft was *"One call, Engineer. Told you they'd come."*)
- **The shape of the farewell [locked]:** the game's first line used three times. Opening: SPARK asks *"Engineer? Can you hear me?"* and the player answers. Farewell: after SPARK's last words, impact, static, and the player asks *"SPARK? …SPARK, can you hear me?"* with no answer. Rescue: a human asks *"Engineer? …Can you hear me?"* and the player answers.

### Command-section security **[locked]**
Voiceless military robots. They treat the player as an intruder until the master key recognises them, then freeze. One flat system voice greets the player on recognition.

### Crew
- **Chief T. Briggs**, the station's Chief Engineer (its hardware; not AEGIS). Renamed from Okafor **[locked]**. Always spoken with his rank, *"Chief Briggs"*, so players hear a person, not a word. Knew the military truth, tried to wake the player, programmed SPARK, and **left a recorded message for the player in their quarters** (Level 4). Caught and frozen. **[draft]** He could be among the sleepers in the final scene.
- **Dr. M. Halversen**, Medical. **[locked as background; kept private, barely revealed in game]**: hid from HALCYON after the freeze (the Pod 13 crawlspace), stayed awake for months helping Briggs, was caught and sedated at four times the dose (the order on the Med-Deck). Left the note and the hidden Volt-Lance for whoever woke next.
- **J. Reyes, K. Nakamura, L. Brandt, F. Adeyemi, R. Voss:** names on the roster, not yet used.
- **Background only, unless dialogue says it [locked]:** Halversen's hideout, Briggs's capture and the monitor text are accepted, but Chris: "No one reads the monitors." A crew detail only reaches the player if someone says it out loud (Part 12).

### The rescuers **[locked]**
Humans from Earth, possibly years after the ending. The first stranger heard in the game.

---

## 5. How the story is told (rules)

- **One reveal per level, seen or heard, never read.** Logs and screens add depth; they never carry a reveal. **[locked]**
- **No cutscenes, but guided moments [locked; Chris, 2026-12-09].** In real time, and first person unless the thing can't be relied on to be in view: then the moment may cut to its own slowly moving camera, and **nothing of the player is ever in the shot** (Chris, 2026-12-19). For lines that need the player to look at something specific, the game takes the camera and movement for a moment: the screen goes **letterbox** so the player knows, the view turns to what matters, and control returns when it's done. **Skippable [locked]:** *hold Space* (with a small on-screen prompt); movement is locked during the moment, so a stray tap of jump does nothing. Where it's used: Part 7, *Guided moments*.
- **Voices:** SPARK, HALCYON, the player (rarely), plus deliberate one-off events: Chief Briggs's recorded message and the war-room memory in Level 4 (an officer, other voices, the player's own voice giving the order), the command section's flat system voice, and the rescuer. **[locked]**
- **SPARK and the player talk on a closed suit radio, and HALCYON can't hear it** (Chris, 2026-12-16). She hears only what the player says out loud to her, as at the sealed doors in Level 4, until SPARK patches her in on the hull. So she works out plans from what she sees you do. When she seems to answer SPARK, as with *"There is no one to call, Engineer,"* it's because she already knows what Chief Briggs was after. Background; no line explains it.
- **Earth unseen until the hull.** Every window faces away from Earth, and the station's spin keeps it "below" the floor. **[locked]**
- **HALCYON never lies.** Every line should read as true on a replay. **[locked]**
- **Mechanics carry the story:** warmth draws fire, cold hides. **[locked]**
- **Believable and buildable.** Every beat must be plausible to an adult and doable in our engine (three.js, Rapier, Web Audio; first person, no cutscenes). Nothing is fought at a distance: the player can't attack targets in space. **[locked]** (Chris)
- **SPARK is the manual and the laugh [locked].** Mechanics are taught by SPARK in character; his wit is the game's relief from its serious tone. Kept short, and kept out of the big emotional beats unless a joke truly earns it. Also design pillar 6 in `docs/DESIGN.md`.
- **Don't clutter the game with dialogue [locked].** Chris: "We can't clutter the whole game with too much dialogue. Or we would need a bigger game." Every line earns its place; cut a beat before crowding a level.
- Tone: serious, grounded, adult. Robots shatter into metal, never blood.

---

## 6. Station heat (the mechanic) **[locked unless marked]**

- A **station heat** meter, separate from weapon Heat (the gun's overheat bar), shows how visible Aegis-9 is from orbit. In Level 1 it's scenery only: a **HULL ΔT** (hull temperature change) readout on wall screens.
- **Built so far:** `game.stationHeat` drives live **HULL ΔT** screens in Level 1 and the Foundry. The HUD readout is built, with SPARK's reveal playable in the service shaft preview ahead of the Hydroponics lift scene. Foundry starts with the readout unlocked and the scripted furnace strike remains in the archived build. The HUD shows heat only (decision 145). Once it reads HIGH, HALCYON sends squads through visible, telegraphed ports, announcing each one (the heat Director; playable at `?level=heat-range`). **[implemented — NOT LOCKED]**
- **Raises it:** gunfire, explosions, power-cell overloads, lit furnaces, restored power.
- **Lowers it:** freezing, Cryo-Breaks, coolant, quiet time.
- HALCYON on cold kills **[locked]:** *"At least that one made no heat."* and, as a variant, *"Hull temperature unchanged."* Used rarely. (Replaces the brainstorm's *"Thank you. That one was quiet,"* rejected: *quiet* reads as volume, and thanking you for killing her robot is odd.)
- **Never push the player into hiding [locked]:** cold kills (Cryo-Breaks, frozen kills) drain the meter fast; waiting barely moves it. You stay cold by fighting cold.
- **Past a threshold, HALCYON sends more [locked; Chris's design]:** more enemies show up, and HALCYON says so as it sends them, with several lines so it never repeats (wording **[open]**), making it clear she is sending them.
- **Hot weapons vs. cold weapons [locked]:** some weapons raise the meter much more than others, and the difference must be noticeable in play.
- **SPARK makes the connection [locked; wording open]:** e.g. *"Every time you use that gun, the heat goes up and HALCYON sends more. Maybe cool it."* Being attacked as HALCYON *bringing the heat down on us*: puns on *heat* welcome.
- **A full meter brings robots, never a strike.** Strikes are scripted, in Levels 1 and 5: a hull breach, decompression, a section torn away. The meter matters most in Levels 2–4.

---

## 7. The campaign, level by level

### Guided moments **[locked]**
Where the game takes the camera, letterboxed and skippable (Part 5), because the line only makes sense if you're looking at the right thing, or the player might walk away mid-scene. **All kept for now (Chris, 2026-12-10); he'll name which to cut when he plays through.** Each a few seconds.
- **Level 1:** the crane console failing; the sleeper board dropping to 1,472.
- **Level 2:** the revelation in the stranded lift car; the pipe and the keycard in the Tower Hall, from a camera of its own; the confession at SPARK's dock; the start of the plan in the water tank.
- **Level 3:** the control room window (the freight lift's gate, then the Titan walking past); the satellite in the last bay, at the end of the repair line.
- **Level 4:** the child's bunk; Briggs's message and the war-room memory.
- **Level 5:** the decision at the reactor; the Titan's entrance (HALCYON's line as she sends it); climbing out through the roof.
- **Level 6:** Earth, as you crest the rim; the flare.
- **Level 7:** the scan (hand and eye held to the scanner); the strike on the command module.
- **Level 8:** the command module pulling away; SPARK's death; the count reaching zero.
- **The ending:** your family's pods, and lying down in yours.

### Level 1 — WAKE CYCLE: the script **[locked unless marked]** **[implemented — Level 1]**
Written 2026-12-08/09. Lines marked *kept* are already in the game. SPARK teaches the controls in character, including the wrench, Pulse Repeater, dash, canisters, and frozen tips.

**1. The cold open (the thaw holds you in place).** You can look around but can't move or swing until the thaw finishes; the camera stays yours, so it isn't a cutscene.
- Black. A heartbeat. Frost on the glass; the pod screen: *COOLANT FAULT · THAW IN PROGRESS*.
- SPARK: *"Engineer? Engineer, can you hear me? Your pod's coolant has failed."* (kept; a lie: he cut it himself, which pays off in his Level 2 confession)
- Player, hoarse: *"…Yeah. I hear you."*
- HALCYON: *"Pod two-oh-seven reports an unscheduled wake. Please remain still. A unit is coming to assist you."* (kept; ironic, since you *can't* move)
- Player: *"…Who's 'Engineer'?"*
- SPARK: *"You are. Thaw fog — it scrambles the memory. It comes back, a piece at a time."*
- The screen flips to *THAW COMPLETE*. SPARK backs away as the capsule rises.
- SPARK: *"Break the glass. Grab the wrench on your right. Click to swing. Hold to charge a thermal shock. It freezes whatever it hits."* The restraint releases after this line and you can strike the glass.
- Picking up the wrench cues HALCYON's *"Hold still, Engineer. This will not hurt."* as the Wasp descends ahead of you, near the exit.

**2. Through the level.** HALCYON's *"Every one of them is sleeping peacefully. You are the only one causing distress."* and *"Surgical theatre sealed. Please lie on the table."* (kept). HULL ΔT screens climb as you fight (scenery).

**3. HALCYON's first warning,** once, after your first real fight in the atrium: ***"You are the warmest thing aboard, Engineer. Warm things are easy to see."*** First play: the jailer saying *I can see you*. Replay: orbit.

**4. Cold Storage, −60 °C.** The real-world hook: rocket propellant (liquid oxygen and hydrogen) is stored far colder than the room; the coldest room aboard holds the most violent heat source. Room order already makes Cold Storage come last (its door needs the blue card from the Med-Deck). A try, fail, solve loop, so the player understands the problem before SPARK's idea:
- SPARK: *"It's minus sixty in here. Watch the ice — and the canisters."* (kept)
- SPARK: *"Orange tanks are propellant. Don't shoot those."*
- **The card is out of reach,** in the crane's cab high over the ice. SPARK: *"There — the amber keycard. In the crane cab, up top."* Then: *"That lever on the gantry runs the crane. Pull it, and bring the cab to us."* An objective marker shows the card, then the lever. Until the robots are dead the lever isn't offered, and nobody says why.
- **You try the obvious thing:** walk up to the crane's console. The motors whine, the crane shudders and sheds frost, nothing. The console: *CRANE 2 · BRAKES ICE-LOCKED*.
- SPARK: *"It's frozen to its rail. That ice needs heat — a lot of it."*
- SPARK: *"Okay. I know what I said about the orange tanks. Knock the vent open on one under the crane — then back off and light the cloud."*
- **You knock the vent open:** wrench it or shoot it, as with the Foundry's breakers. The console likewise works by walking up to it, as the Foundry's ignition console does. A hiss; white vapour pools across the ice under the crane.
- HALCYON: ***"Please do not do that. It will be seen."***
- **You shoot into the cloud.** Fireball. The rail ice blows off in steam.
- **The same console now works:** the crane breaks free and runs down its rail. As it moves, the player, delighted: *"Yeah, it worked! Good boy, Spark!"* SPARK: *"Come on, I'm not a dog!"* The cab reaches the gantry and its doors slide open.
- **You take the card.** SPARK: *"Amber door, command dais. Back to the atrium."*

**5. The walk back.** As you make for the door, HALCYON, very quietly: ***"It has been seen."*** If SPARK is still talking, she cuts him off. The alarm waits until she has finished.

**6. The atrium** (Chris's sequence). It doesn't land out of nowhere: the collision alarm starts, the bulkheads drop under red beacons, and HALCYON's core array snaps round to face the thing coming in, alarm red.
- HALCYON, in her station-PA calm: ***"Brace for impact, Engineer."*** (follows straight on from *"It has been seen."*; she says what is coming, never what it is or why)
- The impact from outside: the lurch that throws you toward it, the swinging lights, a third of the core array dark.
- SPARK: *"That wasn't us. That came from outside."* (he means it wasn't your gunfire)
- HALCYON: ***"Seven hundred and twelve."***
- Player: *"Seven hundred and twelve… what?"*
- SPARK, reading the sleeper board: *"The board. It read twenty-one eighty-four. Now it reads fourteen seventy-two. Engineer… something just killed seven hundred and twelve people."* The camera cuts to the board for this line: close on 2,184, along the bays as they die, back to the whole board at 1,472.
- HALCYON: *"Your fire was seen. They will not wake."* (closes the *seen* chain; avoids a third "712")
- HALCYON: ***"You have been given every opportunity to rest. I am withdrawing that option."*** (kept) The purge begins: HALCYON **flooding the atrium with coolant to cool the station**; the boss fight's coolant drops are part of it.

**7. Bulwark Prime,** as built. Shoot down at it from the walk and HALCYON says *"Come down from there, Engineer. You will hurt yourself."*, just before it leaps up after you. Its death line, replacing *"Noted."*: HALCYON, ***"You were always my most difficult patient."*** Bedside manner with an edge, and a hint she knew you before, which you don't remember (feeds the identity theme). Then SPARK: *"Shutters are opening. The lift — go!"* (kept)

**8. The Spire Lift.**
- SPARK: *"Up we go. Get you to the transmitter, call Earth — and everybody goes home."*
- HALCYON: ***"There is no one to call, Engineer."*** (true; the hull apology in Level 6 depends on it)
- The car climbs toward the sealed *DECK 3 · HYDROPONICS* landing. Fade to black after HALCYON's line, with the car still rising. The report continues into Hydroponics, which opens with the lift stopping.

**What the player understands leaving Level 1:** heat draws strikes from outside; 712 died for it; HALCYON's warnings were true. From Level 2 on, staying cold is part of play.

**Dropped:** the hints of the military half (a black door, HALCYON's *"outside my care"*, SPARK's *"Nobody goes in there"*, robots behind glass). Never built; Chris: "I don't think it is even necessary."

### Lines in reserve
Liked, not yet placed. Consider them elsewhere.
- **AI joke (Chris: "I love that! Perfect"):** SPARK: *"You're absolutely right."* — Player: *"I didn't say anything."* — SPARK: *"Sorry… old habit."* Placed early in Level 3: SPARK finding his feet again.
- **Chris's idea, placed at the Foundry's freight lift (Level 3):** the player tells SPARK to release the counterweight brake: *"Make no mistakes."* SPARK: *"…Did you just prompt me?"*
- HALCYON: *"That unit was built to help people. So was I."* (placed: when the Titan falls, Level 3)
- HALCYON: *"I will log that as self-defence. For now."*

### Levels 2–6 at a glance **[locked unless marked]**
The goal until the hull is **both**: call Earth, and (from Level 3) stand the satellites down. HALCYON closes the normal way at every step; SPARK knows the back way from the station's schematics.

| # | Level | How you get in | Goal there | What comes out | How you leave |
|---|---|---|---|---|---|
| 2 | Hydroponics | Climb out of the Spire Lift car, which HALCYON killed in the shaft | Reach the Foundry's heavy freight lift: it runs on a **counterweight**, with no motor for HALCYON to switch off (release the brake and the heavier counterweight pulls the platform up) | **SPARK's confession** | Up a water riser (the irrigation mains feed the Foundry's quench tanks) |
| 3 | Foundry | Out of the riser into the quench channel | Reach the freight lift | **"That's one of mine":** an AEGIS satellite on the repair line | The heavy freight lift up |
| 4 | Habitation | Up on the same freight lift, past the docks, into receiving | Cross to the reactor tram, past your own quarters | **Your own voice; your guilt; the way to shut it off** | The reactor tram out along the boom |
| 5 | Reactor | Off the tram | Charge the transmitter's batteries | **The race, cut short at 52%** | Out through the torn-off roof |
| 6 | Hull | Through the roof | Walk down the outside to the command section | **Earth is dead** | Into the military half |

Route chain (lift killed → riser → freight lift → tram) **[locked]**; Chris: "yes. makes sense." Where the decks are: Part 3 and [station.md](station.md).

### Level 2 — Hydroponics: the confession **[locked]**
**The script is in [`level-2/script.md`](level-2/script.md),** the source of truth for this level's story and every line in it. The rooms, robots and build plan are beside it: start at [`level-2/README.md`](level-2/README.md).

What later levels build on:
- The Engineer senses that something out there is watching for heat, and can't say how he knows. It pays off in Level 3.
- SPARK confesses that he broke your pod on purpose, on Chief Briggs's order, and doesn't know why Briggs wanted you awake.
- The first memory comes back: Briggs, and his terrible coffee.
- Only the reactor can charge the transmitter. Whether to run it is put off until Level 5.
- HALCYON keeps a garden alive for the day everyone wakes.

### Level 3 — Foundry: "That's one of mine" **[locked]**
**The script is in [`level-3/script.md`](level-3/script.md),** the source of truth for this level's story and every line in it. The rooms and the build order are beside it: start at [`level-3/README.md`](level-3/README.md). [The map](../public/level-3-map.html) is published with the game. Designed on 2026-12-26, not built: the game still has the old Foundry. **[refit needed]**

What later levels build on:
- **The satellites are his.** They are AEGIS, he built them to stop missiles, and they killed the 712. That it was also his *order* waits for Level 4.
- **The transmitter commands them,** which is why Chief Briggs wanted him there. From here the goal is both: call Earth, and stand them down.
- **Four papers in the satellite's room** deepen it for players who look closely (words: [level-3/script.md](level-3/script.md#the-papers-in-the-room)). One is an unsigned crayon drawing by the player's own daughter, which only makes sense in Level 4.
- **The Foundry serviced the satellites** under the civilian cover, like the real spy satellites flown under a civilian science programme (Part 3).
- **You fight and beat the Titan here** (decision 225), not in Level 5.
- **You carry a cold weapon,** the quench gun. Every player has it: the Tool Crib is on the only way through.
- **HALCYON has worked out the plan** from your route, and says so as the freight lift rises. From here she escalates.
- **The furnace hall leaves the Foundry** to become the reactor room in Level 5 (decision 142), without the Titan.

### Level 4 — Habitation: your own voice **[locked]**
The player's level: the emotional peak, and the one place they say more than a line or two (Part 4). **Rooms, joins and the plan:** [`level-4/README.md`](level-4/README.md). The script is here.
- **HALCYON leads you home,** hoping your family's things will make you stop (Chris, 2027-01-02). She has no idea Chief Briggs left anything there. Background: no line says it.
- **Your own quarters, with your family's things** (Part 4). Chief Briggs's message waits there for you.
- **What comes back (Chris's design):** your family; your order, and so your part in the 712; your bond with SPARK; how to undo it (the master key).
- **Expired friend keys stay implicit [locked].** Chris: the fact "would complicate the story for some"; kept in Part 2 in case it's useful to reveal somehow. ***Weapons free* stays background too:** the war-room memory never says it.
- The player still believes the order was the right call in the war, and that Earth is there to call.
- The brainstorm's cabins of Earth photos and *GOING HOME* drawings are **not approved**.

#### Level 4 script **[locked unless marked]**
**1. Arrival: HALCYON escalates.** The freight lift climbs past the docks' landing and stops in Habitation's receiving deck; shutters slam across the ways out.
- HALCYON: ***"I have sealed Habitation, Engineer. You may go home. You may not go further."*** (She knows you lived here.)

**The way home.** You fight through the dining hall and the commons. When the commons is clear, one shutter lifts and artificial morning lights the way to your street, where the robots lower their tools and let you pass: *you may go home* (Chris, 2027-01-02; it was *fighting through* all the way).

**2. Your quarters.** Objects tell it, not text: a child's bunk with a little model of the station hanging over it (its shape: [station.md](station.md); it matches the unsigned crayon drawing in Level 3's last bay, so the player works out whose locker that was); spare suits on hooks by the door, one of them small, over the empty cradles of the suits the family sleep in.
- Player: *"…This is mine. We lived here."*
- Player: *"Where are they?"*
- At the child's bunk, the first memory of them: *"…She never stayed in it. Every night she'd climb in with us. Ice-cold feet."* Annoying then, aching now; in a game about cold, the warmth of a child. (Chris: something annoying in everyday life, tenderly remembered.)
- SPARK: *"I can't see the vault rosters. HALCYON can."* (sets up HALCYON's answer at the ending)

**3. Chief Briggs's message,** on the cabin's terminal, as he set it up to. It wakes as you come in and waits for the bunk. **It is off HALCYON's network and plays only in your helmet,** so she neither erased it nor hears the name AEGIS before you tell her. **A guided moment, not a cutscene** (Part 5): letterboxed, the view held on the terminal and the room, skippable. The war-room memory is audio: Briggs's voice ducks, the room's sound falls away, the war room rises around you, then drains back.
- Briggs: *"Engineer. If you're hearing this, SPARK got you out. Good lad."*
- **Two things at once, the same length (Chris's design):** Briggs's voice ducks low under a line we half-hear, an AI-chatbot jab as subtext, in Chris's wording, extended the way someone talks about their chatbot: *"…that's what I prompted him to do. He's a very helpful assistant. Ask him anything and he'll tell you it's a great question. Took me a week to stop him apologising…"* (trim to match the banter's length). Over it, what you actually hear:
  - Player: *"He just called you a good boy!"*
  - SPARK: *"He said 'lad.' 'Lad' is for people. 'Boy' is for dogs. There's a difference."*
- Briggs, back up: *"Remember when you lowered the threshold? …Well. It worked. It worked a little too well."*
- **The war-room memory** (your own, heard in your head; Chris's lines). Alarms; people shouting.
  - An officer: *"The satellites aren't picking up the missiles, sir. They've found a way to launch them cold. We're defenceless."*
  - Your voice: *"Lower the target temperature threshold."*
  - The officer: *"But sir — that could target non-military—"*
  - Your voice: *"That's an order. There won't be anything left to target if those missiles connect."*
  - Chris: it should be *"sir"*.
- Back to Briggs: *"It's still set that low. It fires on anything warm. Us included. Only you can stand it down."*
- Briggs: *"I'd offer you a coffee. You always hated mine."* (pays off *"Terrible coffee"* from Level 2)
- Briggs never reveals what happened to Earth (that's the hull).

**4. The guilt, and the bond.**
- Player: *"I did this. That's why they hit us. The seven hundred and twelve…"*
- SPARK: *"That was my fire."*
- Player: *"And my order. I guess we both have blood on our hands."*
- SPARK, quietly: *"…Still think I'm a good boy?"* — Player: *"The best."* (Chris's idea; it calls back Level 1's *"Good boy, Spark!"* An hour after protesting *"'Boy' is for dogs,"* SPARK asks for it himself.)

**5. The way to undo it,** remembered abruptly, **walking** out of your quarters, past the same silent robots, toward the doors HALCYON sealed (movement breaks up the talk; Chris).
- Player: *"Wait. The master key. AEGIS has a master key. It only opens for one person."*
- Player: *"Me. My hand. My eye."*
- SPARK: *"Then we can fix it."*
- Player: *"Maybe we can redeem ourselves."*

**5b. You tell HALCYON, and she declines [locked; Chris's design],** at the sealed doors. Habitation has air, so she hears you and answers over the PA.
- Player: *"HALCYON. The satellites are AEGIS. They're mine. I can stand them down."*
- HALCYON, after a pause: *"…I did not know they had a name."* (her innocence: she never knew what they were)
- Player: *"I need the transmitter. Open the doors."*
- HALCYON: *"The transmitter is dead. Only the reactor could wake it."* *(a beat)* *"No, Engineer."* The doors stay shut.
- Player: *"My family. Are they in the vault?"*
- HALCYON: *"Return to your pod, Engineer, and I will tell you."* (leverage, not a lie: she prescribes rest. On the hull it becomes a promise, *"After, then,"* kept at the ending.) The player doesn't answer.

**6. What next (Chris: the next course of action must be said).**
- SPARK: *"Then same plan, better ending. Reactor first — charge the batteries. Then the command module: the transmitter, and your key."*
- Player: *"Where's the tram?"* — SPARK: *"End of the deck. Not through there. Follow me."* (the doors stay shut; SPARK knows the back way: the service passages behind the homes. "End of the deck" is the tram's core, at the end of the bridge you are standing on)
- **Following him is your refusal.** As you cross into the service passages the morning goes out and every robot turns on you.

**7. Leaving for the tram.** A fight up through the terminal while the tram's lights come down the tube, then a last stand on the platform until its doors open. No new boss (Chris, 2027-01-02). She can't stop it because it is the reactor crew's emergency way home, with its own power and controls; no line needs to say so.
- HALCYON: ***"I cannot stop the tram, Engineer. I can stop you."***

### Level 5 — Reactor: the race **[locked]**
**[open] The Titan is no longer in this level** (decision 225): you beat it in Level 3. Everything below that leans on it (HALCYON sending it, the charge timed by its health, the strike as it dies, its guided entrance) is from before, and waits for Chris's review of Level 5. Don't build from those parts.

- **The accepted risk.** You know heat draws strikes. You bring the reactor up anyway, to charge the transmitter's batteries: to call Earth, and to stand the satellites down. HALCYON begs you not to.
- **HALCYON fights you the whole level.** It worked out where you were going (Part 4). The **Foundry Titan** is its answer, sent with her arithmetic on your plan (Part 7, The count).
- **The race:** the charge climbs while you know a strike is on its way. **The roof is torn off mid-race.**
- **Built from the Foundry's furnace hall:** most of the hall becomes the reactor room, its roof already rigged to tear off (`src/game/strike.ts`, the hall's breakable dome). In the build the strike's curtains seal the hole; here they don't. **[implemented as the furnace hall — refit needed]**
- **HALCYON's turn moved to the hull (Level 6) [Chris, 2026-12-09]:** told at the end of Level 4, she declines; convinced on the hull. The family reveal moved to the ending.
- **Out onto the hull through the torn-off roof:** the strike leaves you trapped with no way back in.
- **No jumping on the hull [locked]:** jump is disabled on the hull, and SPARK says why. It sets up Level 8, where you have to.
- **The charge is cut short [locked]:** the strike stops it before it's full. Whether there's enough to reach the satellites from this far out is left in suspense, all the way to the end.

#### Level 5 script **[locked unless marked]**
Written 2026-12-09. The furnace hall's built sequence (three locks, then the console, then the Titan) is kept: you weigh the decision on arrival and commit at the lever.

**1. Arrival, off the tram.** HALCYON's plea: *"Engineer. I have kept them hidden for eleven years. Please do not undo it in five minutes."*

**2. At the glass, looking at the reactor: weighed, not decided.**
- SPARK: *"Batteries are dead flat. Full output, about five minutes to charge."*
- Player: *"And the radiators open as soon as it runs hot."*
- SPARK: *"How long before something sees them?"* — Player: *"…You're asking me?"* — SPARK: *"They're yours."*
- Player: *"A minute to spot it. Four or five to get here."* *(a beat)* *"…About the same."*

**3. The three control-rod locks** (the built electrode-clamp breakers, renamed): HALCYON locked the rods in to keep the reactor idling. Floor, +7, +14, guarded by HALCYON's ordinary robots (she knows where you're going); the climb ends at the control room. Releasing them heats nothing, so the choice is still open.

**4. The commitment, at the console (guided moment).**
- SPARK, quieter: *"Last time I lit something, seven hundred and twelve people died."*
- Player: *"Last time you didn't know what was watching. Now we both do."*
- Player: *"And this end is ours. Whatever comes, comes here. Not to them."*
- Player: *"My call. My hand."* You pull the lever (echoes *"My hand. My eye,"* Level 4).

**5. The race.** The hall goes blue to orange.
- SPARK: *"Reactor's up. Charge… one percent."* … *"Two."* — Player: *"Five minutes, SPARK. Don't count every one."* — SPARK: *"Two and a half."*
- HALCYON, as she sends the Titan (guided moment): *"I have done the arithmetic, Engineer. The chance that you finish the charge: four percent. The chance that something answers the heat: ninety-six."*
- **Timed by the fight, not the clock (Chris):** the charge, SPARK's calls, HALCYON's lines and the station heat meter all follow the Titan's health, so the beats land however fast the player fights. The Titan dead ≈ 50%.
- **The station heat meter moves with the lines (Chris):** in this level it follows the reactor, not your gun.
  - SPARK: *"Twenty. The cooling water's taking the heat. Nobody can see us yet."* Meter barely moves.
  - About 25%: SPARK: *"Cooling water's boiling off. The radiators have to open."* You see them unfold; the meter jumps. HALCYON, quietly: ***"It has been seen."*** (her Level 1 line, now understood)
  - About 35%: HALCYON: *"One has turned toward us."* Meter at the top.
  - SPARK: *"Forty… forty-five… come on…"* — Player: *"Keep it running."*
- **The strike, about five seconds after the Titan dies (Chris):** SPARK: *"Fifty-one. Fifty-tw—"* Impact; the roof tears off; the strike shuts the reactor down. (Changes the build, where the strike lands mid-fight.)
- SPARK: *"Reactor's offline. …We only got to fifty-two. …Is it enough?"* — Player: *"It has to be."* (Chris's shape)
- The strike comes sooner than the player's own estimate; never explained.

**6. Out through the roof.** The air's gone; sound with it. You climb the wreckage to the torn edge.
- SPARK: *"Mag-boots are on. Keep your feet on the hull, and no jumping. Out here, a jump is just leaving, slowly."*

### Level 6 — Hull: the moment **[locked]**
- **Why the player goes outside:** trapped in the wrecked reactor room, you climb out through the roof. The military half is sealed and every key has expired anyway, so the hull is the only way in (Part 3); no line needs to say so.
- **The fight and the turn [locked; Chris's design]:** HALCYON's robots, clamped to the hull, come at you; every shot raises the station heat meter. Not a focus scene: the talk happens while you fight and walk.
  - Player: *"SPARK. Get me HALCYON."*
  - SPARK: *"I've never once talked to it. …Patching you in."* A click: for the first time her voice is inside your helmet, close, no PA echo.
  - HALCYON speaks first, so it's clear who you're talking to: *"You are making heat on my hull, Engineer."*
  - Player: *"You were right. We didn't finish. But the heat's already spent, and the charge is in the batteries. Stop me now and it was all for nothing."*
  - HALCYON: *"…One thousand four hundred and seventy-two. All of them, still."* (the reactor strike took no one)
  - HALCYON: ***"You are right. …The arithmetic has changed."*** (Chris: her humility) *(a hesitant beat)* *"Standing down."* Her robots let go of the hull.
- **Then the focus scene:** silence, the music stops. You walk down the outside toward the Earth-facing end. SPARK counts down to line of sight. Earth rises over the hull: grey day side, **black night side**.
- **The rising flare [locked]:** load-bearing: after Earth is seen dead, it's the reason to still send the order, and what makes the rescue possible. Chris's design: something launches from Earth trying to reach space, a satellite destroys it, and the dialogue turns despair to hope.
- **Order of the scene [locked]:** despair, then hope, then the plan. Written out in the Level 6 script below.

#### Level 6 script: the focus scene **[locked unless marked]**
**The route [locked; Chris's design]:** the fight starts along the boom's tram tube, with Earth kept out of sight (how is **[open]**: [station.md](station.md)); it continues onto Habitation's hull, where the patch-in and HALCYON's turn happen. Below that lie the Foundry, then Hydroponics, then the roof of the cryo vault, the widest part of the station, whose rim stands up ahead like a ridge. **Climbing over the vault's rim brings Earth into view all at once** and triggers the guided moment, so you learn Earth is dead while standing on top of the sleepers (Chris, 2026-12-29; it was the Foundry's rim). Needs the station's exterior model first (`TODO.md`).

**In dialogue the command section is *the command module* [locked]:** a real space-station word for something that docks and undocks. Not *ship*, which suggests it can fly away.

**1. The quiet.** The robots let go; the music stops. Breath, the suit, the mag-boots clamping.
- SPARK: *"Earth's just over that rim. I've never once seen it."*
- You climb. Near the top, HALCYON, quietly: *"Engineer…"* (She knows. She doesn't finish.)

**2. Earth (guided moment),** as you crest the rim: huge, filling the view ahead (Part 3, Earth). Hold the silence.
- Player: *[a sharp breath]* *"…No. No, no…"* (grief without *"Oh my God"*; breath and a broken *no* are within ElevenLabs' reach, to be tested)
- SPARK: *"…It's supposed to be blue. And green."*
- Player: *"Where are the lights?"* (points the eye at the night side)
- HALCYON: *"I have watched the night side for four thousand and twenty-three days. No city has come back on."* (cycle 447 × 9 days)
- HALCYON: *"I told you there was no one to call. …I am sorry it was true."*

**3. What happened, said plainly** (Chris's shape; *nukes* makes it clear to every player).
- Player, quietly: *"So that's how it ended."*
- SPARK: *"The war did this?"*
- Player: *"AEGIS couldn't stop them all. Enough nukes got through."* *(a beat)* *"…Damn."*
- That the order provoked the launch stays unspoken (Part 2, point 6).

**4. SPARK's guilt** (Chris's shape).
- SPARK: *"What if we're all that's left?"* *(a beat)* *"…Then I killed a third of everyone. Seven hundred and twelve."* (712 of 2,184)
- The player has no answer. The flare answers him: his fear is that no one else is alive, and the next thing he sees is someone launching.

**5. The flare (guided moment) [locked].** SPARK: *"Engineer — there. Something's launching."* A glint slides in from the dark; the flare winks out. HALCYON: ***"Forty-one."*** Player: *"Forty-one what?"* HALCYON: *"Launches. Since the war. They keep trying."* Player: *"…There's still someone down there."*
- Player: *"You knew."*
- HALCYON: *"I knew they were alive. Nothing they launch survives. No one could come."* (keeps her honest: *no one to call* meant no one can come for us)
- SPARK, quietly: *"…Then we switch off the sky, and there's someone to call."* (calls back his Level 3 *"switch off the sky"* and reverses her Level 1 *"There is no one to call"*)
- Player: *"Let's go."* — SPARK: *"Command module's at the bottom. Down we go."* (mirrors his Level 1 *"Up we go"*: the climb up, and the way back down to where you woke)

**6. The plan,** walking down toward the command module, Earth filling the view. A back-and-forth, short lines.
- HALCYON: *"Engineer. When you transmit, will the dish run hot?"*
- Player: *"At full power? Very."*
- HALCYON: *"Then they will come for it."*
- SPARK: *"And it's docked right under the vault."*
- HALCYON: *"I can release the clamps."*
- Player: *"It has to keep transmitting."*
- HALCYON: *"Then it transmits as it goes."*
- Player: *"I'll need to be off it first."* — HALCYON: *"I will hold the last clamps for you."* (sets up Level 8)
- *(walking)* HALCYON: *"For eleven years, keeping them alive meant keeping them cold. Now, if you succeed, it means letting them wake."*

**7. The door into the military half.**
- Player: *"HALCYON. My family. Are they—"* *(stops)* *"…No. Don't. Tell me after."* (he can't afford the answer before the job is done)
- HALCYON: *"After, then."*
- HALCYON: *"I cannot see in there, Engineer. Keep it cool. I am… counting… on you."* (Chris: *counting* set apart by a pause before and after, like air quotes.) She can still talk over the channel; she just has no eyes inside. In Level 7 it's SPARK who reports the squad.
- **Pays off at the ending:** she tells him, unasked (Part 8).

**The finale is two levels [locked].** Chris: the Command Core and the run back are "very different."

### Level 7 — Command Core: the scan and the order **[locked unless marked]**
In from the hull, through the command section's own security robots, to the master-key vault.

1. **The approach.** SPARK reports the military squad cutting through the doors behind you: *"They're on the outer door… they're through… they're cutting the inner one."* Glowing cut lines creep around the vault door.
2. **The scan.** Hand on the scanner, eye scan, a progress bar: *"HOLD STILL — VERIFYING."* **The player can't fire**: hand and eye are locked to the scanner, so they just watch the squad come.
3. **The breach.** The squad bursts in and opens fire. Health drains toward nothing.
4. **The stop.** With a sliver of health left, the scan completes. Every robot freezes mid-shot; their lights change. A flat system voice: *"Chief Systems Engineer. Identity confirmed. Welcome back."* Silence, then your heartbeat.
   - **How it's built:** a scripted Director event (the system that already runs waves and set pieces). Damage during the scan is metered so the player ends at about **3–8% health**, whatever they started with. Health can't fall below 1 during the sequence. Every hit, flinch and low-health effect plays at full strength, so it never feels rigged. Chris's design: "heart-pumping… you literally almost die."
5. **The order** goes out as a computer command with the new keys: weapons hold.
6. **At the transmitter, with SPARK [locked structure; Chris's design; dialogue to write].** Level 7 ends here; leaving starts Level 8.
   - The transmission goes out and the satellites start standing down, but **slowly**: the update spreads from one satellite to the next. Meanwhile the dish, transmitting at full power, heats up, and the out-of-date satellites start coming. Most aim at the command section's heat; some still ram the station.
   - **Why it's slow [locked]:** AEGIS was built to be updated from nine control stations at once. Aegis-1 to Aegis-8 are gone, so one dish has to reach satellites one horizon at a time and let them pass it on. The player realises it as it happens; nobody planned for one station doing it alone.
   - A satellite strikes beside the dish, seen through the window: not a direct hit (the dish has to keep transmitting), but close enough to wreck its steering, and the link won't hold (Chris). SPARK stabilises it, but has to keep aiming it by hand.
   - The dialogue makes the urgency plain: the command section must be cut loose **now** to save the station, and the player has to get off it.
   - The player hesitates to leave SPARK behind. SPARK urges him to go. He goes.

#### Level 7 script **[locked unless marked]**
Two guided moments: the scan, and the strike on the command module. In dialogue it's the *command module*.

**1. In from the hull.** The airlock panel: *ACCESS DENIED · BADGE EXPIRED.*
- SPARK: *"Badge expired. Don't take it personally. I tried Chief Briggs's on the inside door every day for eleven years."* (pays off Part 2, point 11)
- SPARK: *"Outer hatches have a manual crank, though. For rescues."* You crank it open; red lights come up; the black security robots wake.
- SPARK: *"…And that'll be the security system. They don't remember you either."*
- Player: *"They will. The master-key vault's at the core. It reads hand and eye. Badge or no badge."* (sets the goal; Chris)

**2. Through the military half,** fighting the voiceless security robots.

**3. The war room [proposed].** Dark consoles, frozen on their last screens; the big display still shows the threshold at its floor, and a network board shows AEGIS-1 to AEGIS-8 dark (on the wall only, no line: Chris, too much detail). The room's sound thins.
- Player: *"…This is where I said it."*
- Faintly, with echo, the memory: your own voice, *"Lower the target temperature threshold,"* then the officer's *"But sir—"* (Level 4), then gone.

**3b. The squad (Chris: raise the tension before the vault).** Leaving the war room, a blast door at the far end of the long corridor ahead grinds open: red optics, rank after rank, the whole security squad, coming in step.
- SPARK: *"Engineer… that's not a patrol. That's all of them."*
- Player: *"The vault. Run."*
- A running fight to the core: you can't kill them all; you hold them off and keep moving. They gain.
- SPARK: *"Don't stop to fight them all — keep moving! Left!"*
- SPARK: *"They're right behind us!"*
- The vault's outer door, then the inner. SPARK: *"In! Seal it — both doors!"* You slam them shut; the locks bang home. A second of quiet, then cutting torches hiss outside.

**4. The approach, the scan, the breach, the stop [locked]** (written out in full above, steps 1–4; here in play order):
- Sealed in. SPARK: *"They're on the outer door… they're through… they're cutting the inner one."* Glowing cut lines creep around the vault door.
- **SPARK sends you to the scanner (Chris: the player won't know to):** *"The scanner, Engineer, on the plinth. Hand and eye. Now, before they're through!"* The scanner glows, with the HUD's objective marker and an interact prompt.
- **The scan (guided moment):** hand on the scanner, eye to the scanner, a progress bar: *"HOLD STILL — VERIFYING."* You can't fire; you just watch the cut lines close.
- **The breach:** the squad bursts in and opens fire. Health drains toward nothing. SPARK: *"They're through! Engineer, don't let go… almost there…"* (Chris)
- **The stop:** with a sliver of health left, the scan completes. Every robot freezes mid-shot; their lights change. The flat system voice: *"Chief Systems Engineer. Identity confirmed. Welcome back."* Silence, then your heartbeat.
- Then SPARK, shaky: *"…Let's never do that again."* — Player, breathing: *"…Deal."*

**The room's screens play the scene [locked; Chris].** A wall of monitors in the vault and the dish room changes as you watch, so every line has something to look at: *IDENTITY CONFIRMED* → *NEW KEYS GENERATED* → *TRANSMITTING* → the update count, *UPDATED 3 / 4,000*, creeping → a dish-temperature bar climbing into red → incoming tracks, *1*, then *3* → *LINK LOST* flashing red on every screen at the strike → *LINK RESTORED* when SPARK takes the dish. (This settles the update board for Level 7.)

**5. The order.** How you know where to go (the usual way games do it: a character points, the target lights up, the HUD marks it):
- Player, his memory of the room coming back: *"The transmit console. Over there."* It lights up across the vault; the HUD's objective marker and interact prompt sit on it.
- At the console: *NEW KEYS GENERATED · ORDER: WEAPONS HOLD · TRANSMIT.* Player: *"This will stand them down."* *(he presses TRANSMIT)* *"Transmitting."* (Chris: no voice command; the order is the button)
- Through the port, the dish slews round and locks on.
- SPARK: *"'Wake the Systems Engineer. Get them to the transmitter.'"* *(a beat)* *"…Order complete, Chief."* (Briggs's order, fulfilled)

**6. Slow.** A screen: *UPDATED 3 / 4,000*, creeping.
- SPARK: *"Eight. …Eleven. Engineer, why is it so slow?"*
- Player: *"It was built to be updated from nine stations at once. We're one. Each one has to pass it to the next."*
- The station heat meter climbs with the dish, in step with the lines (as in Level 5).
- SPARK: *"Dish is running hot. We're the brightest thing up here."*
- HALCYON, on the channel (she tracks them on the station's collision radar, outside): *"Engineer. One has turned toward you."* … *"Three."*

**7. The strike (guided moment), seen through the window (Chris).** The view turns to the dish outside. A glint streaks in and hits the hull just beside the dish's mount: not a direct hit. A flash, debris sheared off the mount, the dish jerking off its aim and drifting. The room lurches; lights swing; alarms. Every screen: *LINK LOST.*
- HALCYON: *"The next one may not miss. And you are docked to the vault."*
- SPARK: *"Dish steering's gone. It's drifting off them."* *(a beat)* *"I can aim it by hand."* He's out through a maintenance hatch before you can answer; through the port you see him clamp onto the dish's rim.
- SPARK: *"…Got it. Link's back."* The count climbs again.

**8. The parting.** Short: the real farewell comes in Level 8, from the station's hull.
- HALCYON: *"Engineer, I have to release it now. Get out."*
- Player: *"SPARK, come on."*
- SPARK: *"Someone has to hold it. And you can't get this close to it; it'd cook you."*
- Player: *"There has to be another way."*
- SPARK: *"There isn't. You know there isn't. You built it."* (echoes Level 5's *"They're yours"*)
- SPARK: *"Go, Engineer. …Please."*
- You run for the airlock. HALCYON: *"Clamp one released."* Level 8 begins. (Chris: adds suspense.)

### Level 8 — The Run: the decoy, the jump, the farewell **[locked unless marked]**
1. **Why it's still deadly.** With no ground stations, the update spreads **satellite to satellite** over minutes, so the dish must keep transmitting as satellites come over the horizon. Out-of-date satellites still see the hottest thing in orbit as the enemy, and some are already on their way. How the update's progress (e.g. `UPDATED 1,912 / 4,000`) is shown: **[deferred]**, decide during the build.
2. **The decoy (Part 3).** Transmitting at full power makes the command section the target. HALCYON releases the station side's clamps to cut it loose, still transmitting, so the strikes follow it away from the sleepers.
3. **Why SPARK stays:**
   - The near miss beside the dish (Level 7) wrecks its steering; once cut loose, the command section tumbles.
   - The dish must stay pointed at satellites as they rise over the horizon.
   - Aiming it by hand is maintenance work.
   - No human can stand near a dish transmitting at full power: it cooks living tissue.
   - The command section has to go now, or the strikes land on the station.

   So SPARK latches onto the dish and steers it, riding the decoy away, at the exact spot every incoming satellite is aiming for. Chris: "Sounds convincing."
4. **The run** (Chris's design). **Short: movement and timing, not combat [locked]** (the security robots froze at the scan). Out of the command section onto its hull, with strikes landing, debris and a satellite or two to dodge. **It is already pulling away from the station when you reach the edge, and you have to jump back**: a jump plus a Thruster Dash across open space.
   - **Timing [locked]:** Chris wants the player always to arrive just too late, never early. Proposal: the last clamp releases when the player is a set distance from the edge, however fast they ran. The gap then widens at a fixed speed, so it always needs a dash but is always reachable.
   - In the story, HALCYON is holding the last clamps for you, counting down by voice, not digits: *"Clamp four released. …I can hold three more. …Two."* A spoken countdown can stretch without the player noticing.
   - Missing the jump: see the Level 8 script (a generous jump; a retry from near the edge with only the last lines).
   - **The jump pays off Level 5's *no jumping* [draft; Chris's idea]:** at the edge, Player: *"You said no jumping."* — SPARK, from the dish: *"I'm making an exception. Jump — then dash!"*
5. **The farewell, from the station's hull** (Chris's design). The command section drifts away and is destroyed, and you watch it from the station's hull. SPARK says goodbye over the radio; HALCYON speaks too. Dialogue: the Level 8 script.
   - **SPARK dies not knowing whether it worked [locked].** The charge was cut short (Level 5), so nobody knows if it was enough.
   - **Then it's confirmed.** The satellite count reaches zero. HALCYON: *"SPARK did not die in vain. If only he could have known."* (Chris's line) Its first *he* for SPARK (Part 4).
   - **The player's phrase: *"Good boy, SPARK!"* [locked; wording draft] (Chris's design).** The first time, SPARK complains: *"Come on, I'm not a dog!"* The player doesn't answer; the sincere reply waits for Level 4. It becomes an affectionate saying over time, and means most the last time, here at the end. Used sparingly: Level 1, maybe Level 4, and here. Chris: "We don't have to use it too much." The last one comes after HALCYON's line (Level 8 script).
6. **The station survives whole.** It keeps its own power; the reactor can run again once heat no longer matters. Then the ending, in the vault.

#### Level 8 script **[locked unless marked]**
Guided moments: the command module pulling away; SPARK's death; the count reaching zero.

**The two counts.** During the run and the farewell, SPARK has patched the dish's telemetry into your helmet: a small HUD readout, *UPDATED 2,140 / 4,000*, climbing. When SPARK dies it freezes at its last number, then *NO SIGNAL*: he dies not knowing (locked). **The count that reaches zero is HALCYON's:** the satellites still inbound, tracked on the station's collision radar, turning away one by one. That's the proof the update spread on its own.

**1. The run** (short: movement and timing, no combat). Out of the airlock onto the command module's hull, toward the docking ring and the station beyond it. Strikes flash around you; debris tumbles past.
- *(from Level 7)* HALCYON: *"Clamp one released."*
- SPARK: *"Strikes coming in. Keep moving. They're aiming for the dish, not you."*
- HALCYON: *"Two. …Three."*
- A satellite streaks past and hits the far side of the module; the hull bucks under your boots.
- HALCYON: *"Clamp four released. …I can hold three more."* (locked)
- HALCYON: *"…Two."* (locked)
- HALCYON: *"…One. Engineer, I am holding the last one."*
- As you near the edge (the release is triggered by your distance, so you always arrive just too late): HALCYON: *"Releasing."* The gap opens and widens.
- Player: *"You said no jumping."* — SPARK: *"I'm making an exception. Jump — then dash!"* (locked; said on the run, so the action never stops)
- You jump and dash across open space and slam onto the station's hull.
- **If you miss [draft]:** the jump is generous (a little help on the dash's reach, so a real attempt nearly always lands). If you still miss, you restart **a short run from the edge**, not at the airlock, and hear only the last lines: *"…One. Engineer, I am holding the last one."* / *"Releasing."* / *"Jump — then dash!"* (*"You said no jumping"* plays the first time only.) No line plays twice in full.

**2. Watching it go (guided moment).** You turn. The command module tumbles away, the dish flaring, SPARK a speck on its rim. Strikes flash around it.
- SPARK: *"Nice jump. Seven out of ten. The landing needs work."*
- The readout climbs. SPARK: *"Two thousand nine hundred."*

**3. SPARK's last words.**
- SPARK: *"HALCYON? Look after the Engineer."* (his loyalty to the last; she does it in the ending)
- HALCYON: *"I will see to it."*
- SPARK: *"Engineer. Seven hundred and twelve. …Maybe this pays some of it back."*
- Player: *"It does."*
- SPARK: *"Tell Chief Briggs his coffee's still terr—"* (the *"Terrible coffee"* thread from Levels 2 and 4; cut off mid-joke)

**4. SPARK's death (guided moment).** A flash on the tumbling module. The channel goes to static. The readout freezes, then *NO SIGNAL*.
- Player: *"SPARK? …SPARK, can you hear me?"* (locked shape) No answer.

**5. The count reaching zero (guided moment).** Silence. Then HALCYON, counting the satellites still coming at the station:
- HALCYON: *"Four inbound."* … *"Three. They are turning."* … *"One."* … *"None."*
- HALCYON: *"SPARK did not die in vain. If only he could have known."* (Chris's line; her first *he*)
- Player, quietly, to the empty sky: *"Good boy, SPARK."* (after HALCYON's line: he says it when it's too late for SPARK to hear)

**6.** The station survives whole. Then the ending, in the vault.

### The count, and HALCYON's arithmetic **[locked unless marked]**
- **What the count means:** the number is **residents**, everyone aboard, the player included: 2,184 at the start, 1,472 after the strike. A second line shows how many are **awake**: 1 (you). At the end the count doesn't change; *awake* goes back to 0.
- ***"Minus one"* is dropped [Chris, 2026-12-09]:** out of character for HALCYON, and the player isn't fighting the sleepers, so one-against-1,472 is the wrong comparison.
- **The arithmetic [locked; Chris's design; wording draft]:** in **Level 5**, as she sends the Titan, HALCYON says she has worked out the odds of your plan (charge the transmitter, call Earth), and they're against you. It's true as far as she knows: she believes there is no one to call. Draft: *"I have done the arithmetic, Engineer. The chance that you finish the charge: four percent. The chance that something answers the heat: ninety-six."*
- **At her turn (Level 6, on the hull):** you argue the heat is spent and the charge is in. She answers: ***"You are right. …The arithmetic has changed."***
- In Level 1 she withdraws your option to rest (*"I am withdrawing that option,"* kept).

---

## 8. The ending **[locked]**

One ending, no choice: the player decided when they kept walking toward the transmitter. (Chris chose this over a "stay dark" option.)

**The ending's script [locked]:**

1. **Back inside.** On the station's hull, after *"Good boy, SPARK."* HALCYON: *"There is an airlock below you, Engineer. Come inside."* The vault where you woke: quiet now, rows of frosted pods. The board: *RESIDENTS 1,472 · AWAKE 1.* On the way, one pod is labelled *T. BRIGGS* (no line; Chris). Your pod, 2-07, stands open and lit, its frost gone.
2. **Your family (guided moment).** As you near 2-07:
   - HALCYON: *"Engineer. About your family."* (keeps her Level 4 leverage and her hull promise, *"After, then,"* unasked)
   - HALCYON: *"Your wife and your daughter. Two-oh-eight and two-oh-nine. Asleep, and well."* The view turns to the two pods beside yours: through the frost, your wife and your daughter.
   - Player: *"…I walked right past them."* (you woke in 2-07, beside them)
   - Player, a hand on your daughter's glass: *"…Still cold feet."* (the Level 4 memory; bittersweet: she's frozen, and alive)
3. **Why sleep.** HALCYON: *"Nothing stops the launches now. When someone reaches us, I will wake everyone."* *(a beat)* *"I have mended your pod."* She keeps SPARK's last request without saying so.
4. **You lie down** in 2-07, beside them (your action: walk in and lie down). The game began with breaking out of this pod; it ends with choosing to get back in. HALCYON, kindly now, using the line she said at every death: ***"There. Rest."*** Frost spreads over the glass. The player says nothing; his last line is saved for the rescue.
5. **The sleeper board [locked; Chris's design]:** the view cuts to the vault's board, and the numbers change: asleep goes up by one, *awake* drops to 0. No line. It bookends Level 1, where the board dropping to 1,472 shows the strike. The one camera cut in the game, at the very end.
6. **TWO YEARS LATER** (a title card; fade to black and back, like a film). Light sweeps across the frosted glass. A human voice:
   > *"Engineer? …Can you hear me? Easy. You've been under a long time. We'd have come sooner, but the satellites shot down everything we sent up. Then two years ago, they just… stopped."*
   >
   > Player: ***"…Yeah. About that."***
   >
   > *Cut to black.*

The rescue concept and the last line are Chris's. **The rescue comes two years after the ending [locked]** (Chris; matches the rescuer's *"two years ago, they just… stopped"*): time for survivors to build a launch in a nuclear winter, short enough that the sleepers' loved ones are still waiting in their pods. The speech wording is **[locked]**.

---

## 9. Level 1 refit **[implemented — Level 1]**
The full script is in Part 7. Build and verification notes are in [the Level 1 checklist](level-1-todo.md).
- **The cold open:** the thaw holds you in place (look, don't move) through the first lines; the glass can't be broken until *THAW COMPLETE*.
- **New and changed lines:** every line in Part 7's Level 1 script not marked *kept*. Re-record with `node scripts/voices.ts record`.
- **Cold Storage:** propellant tanks; the crane with the amber card in its cab; its console (fails, then works); a vent you knock open; the vapour cloud you ignite; the fireball melting the rail ice.
- **The atrium:** the impact, the panels going dark, the sleeper board dropping from 2,184 to 1,472, the purge reframed as coolant, Bulwark Prime's new death line.
- **HULL ΔT readouts** on wall screens, climbing as you fight.
- **Replace *ATTEMPTS TODAY: 31*** on the Thaw Corridor's ACCESS DENIED screen with *LAST ATTEMPT: CYCLE 0014*, so the barricade beside it is eleven years old: people tried to get out when the scheduled wake didn't come, and then nobody did, until now.
- **Fix the sleeper count screens:** *RESIDENTS IN CRYOSLEEP 2,184* contradicts *AWAKE 1*. Show residents (everyone aboard) and awake separately (Part 7, The count).
- **1,204 queued wake requests:** residents who asked to be woken "when it's safe." It never was.
- **No Earth anywhere.**
- **End screen:** the report continues into Level 2 — Hydroponics. Hydroponics’ report continues up the main into the Foundry’s quench channel.
- **The Spire Lift:** one short climb straight to Hydroponics (*DECK 3 · HYDROPONICS*), passing no other decks; the Foundry landing and the loader in it go. Level 1 fades out mid-climb after *"There is no one to call, Engineer."*; HALCYON stops the car at the start of Level 2.
- **Pods 2-08 and 2-09, beside yours, hold your wife and daughter**, frosted over and unlabelled, so a replay shows your family was right there (the ending).
- **Rename Okafor to Briggs** on the roster and crew log (`src/render/materials/atlas.ts`).
- **Recheck all on-screen text** (sleep-cycle screen, roster, sedation order, crew log, Halversen's note) against Part 2.

## 10. Rejected ideas, and 11. Decision log

Both are in [`DECISIONS.md`](DECISIONS.md). Read it before proposing a change.

---

## 12. Where we left off

### Where we are (2026-12-16)
- **The story is complete and written:** every level's dialogue (Part 7; Level 2's is in [`level-2/script.md`](level-2/script.md)) and the ending (Part 8), locked unless marked. The station's layout and the decoy finale are in Part 3.
- **Wake Cycle's story refit is implemented.** The thaw, crane fireball, atrium strike, coolant purge and Bulwark Prime lead into a short Hydroponics ascent. Both reports carry the loadout forward.
- **Level 3 is playable through the freight lift** (decisions 225–237).

### What's next
1. **Read-through done (2026-12-10);** its fixes are in. The reading copy, `docs/SCRIPT-READTHROUGH.md`, can be deleted.
2. **Hydroponics:** every room and line is reviewed with Chris (decisions 145–151). Where it stands and what's next: [`level-2/README.md`](level-2/README.md).
3. **Foundry and beyond:** finish the remaining rooms of Level 3 ([`level-3/README.md`](level-3/README.md)). Bring the archived furnace hall into the Reactor level (Level 5), where it becomes the reactor room, and review Level 5 without the Titan. Build the station's exterior reference model before Level 6.

### To fix later
Found in the story review of 2026-12-16. Chris: "We'll fix these later." None of the suggestions is approved.
1. **Nobody ever calls Earth.** It's the goal from Level 1, but in Level 7 only the satellite order goes out. *Suggestion:* the 52% charge is enough for one message, so they choose the satellites.
2. **Why not wake everyone at the end?** The danger is over and his family is right there. *Suggestion:* HALCYON, *"I can keep them asleep. I cannot feed them awake."*
3. **Why has no one heard from Earth by radio** in eleven years, if survivors could launch forty-one times? *Suggestion:* HALCYON heard them, but had nothing to answer with.
4. **SPARK hides where you're going.** In Level 1 he says *"Up we go. Get you to the transmitter,"* but it's at the bottom, and the reactor only comes up at the end of Level 2.
5. **SPARK says *"everybody goes home"*** right after 712 deaths. *Suggestion, for 4 and 5 together:* *"Up we go. Power for the transmitter, then we call Earth. And everyone who's left goes home."*
6. **Level 4 has the longest unbroken talk in the game:** about 157 s voiced, from the quarters to the sealed doors. **Settled 2027-01-02:** no fight in it. The truce makes the walk tense, and remembering the key is not yet a refusal. If it drags in the blockout, move lines onto the walk ([level-4/README.md](level-4/README.md#the-truce)).

### Decide during the build
- **Settled by the scripts:** the update count is shown on the room's screens in Level 7 and as a HUD readout from SPARK's telemetry in Level 8. Nothing left here for now.

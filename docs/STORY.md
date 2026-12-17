# CRYO-BREAK — The Story

This is the story we are building: the working canon. Expand and change it here. The brainstorm that led to it, and the Level 1 facts as shipped, are in [`STORY-BRAINSTORM.md`](STORY-BRAINSTORM.md).

**The brainstorm is old ideas, not canon.** Never carry an idea from it into this file, a build or a proposal without telling Chris and getting his OK.

**Picking up a session?** Read Part 1 for the shape, then **Part 12 (Where we left off)** for where we are and what's next. Part 11 logs every decision with the reasoning behind it, including Chris's own notes. The station's outside is drawn in [`img/station-schematic.png`](img/station-schematic.png).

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
8. **The evacuees [locked].** In the weeks before the war, as it began to look likely, families were flown up to Aegis-9, because it was the safest place off the planet. They lived awake in Habitation (hence your daughter's bunk in your quarters). When the war began, HALCYON put everyone under as a planned shelter, with the wake set for cycle 12, about three and a half months. Not *during* the war: an all-out launch takes hours, with no time to fly 2,000 people up.
9. **HALCYON hides everyone.** It worked out the only rule it could see: warm things get destroyed, cold things don't. The freeze itself was the planned shelter; what HALCYON decided on its own was **never to wake them**. It let cycle 12 pass, cut the station to minimum heat, and made Aegis-9 look dead. It never knew why the rule existed (Part 4). **[locked]**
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
Reference drawing: [`img/station-schematic.svg`](img/station-schematic.svg).

A long stack whose bottom end always faces Earth.
- **Bottom, facing Earth:** the **military command section**, docked to the station, its transmitter dish pointing down at the satellites, which orbit below the station. The **cryo vault** is right above it.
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

**[implemented — the Foundry build, today's Level 2 slot]** The strike is a reusable Director event (`src/game/strike.ts`): impact, lurch, swinging lights, alarms, a hull section blown out, decompression that drags loose debris and small robots out, then breach curtains seal it. In the Foundry build it lands 2–3 minutes after the furnace is lit; it moves with the furnace hall to the Reactor (Level 5).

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
- **The hardsuit [locked as background; needn't be explained in the game]:** the player wears a hardsuit from waking (helmet, visor HUD, thrusters for the Thruster Dash; already in Level 1). Everyone aboard sleeps suited, because a station that could be hit at any moment freezes its people ready for a breach, and the station runs too cold for anyone to go without one. It's why the Foundry's decompression doesn't kill you: the danger is being dragged out. **[implemented — Levels 1–2]**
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
- **What SPARK and the player call HALCYON [locked]:** until her turning point (Level 5), her name, or *it* where it's clear who's meant; never *she*. After the turn, *she*, subtly. It mirrors her own shift from *it* to *he* for SPARK. (Her voice is cast as a mature woman; this doc still says *it* for HALCYON as shorthand.)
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
- **No cutscenes, but guided moments [locked; Chris, 2026-12-09].** Always first person, in real time, never a camera cut. For lines that need the player to look at something specific, the game takes the camera and movement for a moment: the screen goes **letterbox** so the player knows, the view turns to what matters, and control returns when it's done. **Skippable [locked]:** *hold Space* (with a small on-screen prompt); movement is locked during the moment, so a stray tap of jump does nothing. Where it's used: Part 7, *Guided moments*.
- **Voices:** SPARK, HALCYON, the player (rarely), plus deliberate one-off events: Chief Briggs's recorded message and the war-room memory in Level 4 (an officer, other voices, the player's own voice giving the order), the command section's flat system voice, and the rescuer. **[locked]**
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
- **Built so far:** `game.stationHeat` drives live **HULL ΔT** screens in Level 1 and the Foundry. The HUD readout is built, with SPARK's reveal playable in the service shaft preview ahead of the Hydroponics lift scene. Foundry starts with the readout unlocked and its strike stays scripted. The HUD shows heat only (decision 145). Once it reads HIGH, HALCYON sends squads through visible, telegraphed ports, announcing each one (the heat Director; playable at `?level=heat-range`). **[implemented — NOT LOCKED]**
- **Raises it:** gunfire, explosions, power-cell overloads, lit furnaces, restored power.
- **Lowers it:** freezing, Cryo-Breaks, coolant, quiet time.
- **At thresholds:** a strike, a few minutes later: a hull breach, decompression, a section torn away.
- HALCYON on cold kills **[locked]:** *"At least that one made no heat."* and, as a variant, *"Hull temperature unchanged."* Used rarely. (Replaces the brainstorm's *"Thank you. That one was quiet,"* rejected: *quiet* reads as volume, and thanking you for killing her robot is odd.)
- **Never push the player into hiding [locked]:** cold kills (Cryo-Breaks, frozen kills) drain the meter fast; waiting barely moves it. You stay cold by fighting cold.
- **Past a threshold, HALCYON sends more [locked; Chris's design]:** more enemies show up, and HALCYON says so as it sends them, with several lines so it never repeats (wording **[open]**), making it clear she is sending them.
- **Hot weapons vs. cold weapons [locked]:** some weapons raise the meter much more than others, and the difference must be noticeable in play.
- **SPARK makes the connection [locked; wording open]:** e.g. *"Every time you use that gun, the heat goes up and HALCYON sends more. Maybe cool it."* Being attacked as HALCYON *bringing the heat down on us*: puns on *heat* welcome.
- **Strikes stay scripted** in Levels 1 and 5; a full meter brings robots, not random strikes. The meter matters most in Levels 2–4.

---

## 7. The campaign, level by level

### Guided moments **[locked]**
Where the game takes the camera, letterboxed and skippable (Part 5), because the line only makes sense if you're looking at the right thing, or the player might walk away mid-scene. **All kept for now (Chris, 2026-12-10); he'll name which to cut when he plays through.** Each a few seconds.
- **Level 1:** the crane console failing; the sleeper board dropping to 1,472.
- **Level 2:** the revelation in the stranded lift car; the confession at SPARK's dock.
- **Level 3:** the satellite on the repair line; the Titan's cameo.
- **Level 4:** the child's bunk; Briggs's message and the war-room memory.
- **Level 5:** the decision at the reactor; the Titan's entrance (HALCYON's line as she sends it); climbing out through the roof.
- **Level 6:** Earth, as you crest the rim; the flare.
- **Level 7:** the scan (hand and eye held to the scanner); the strike on the command module.
- **Level 8:** the command module pulling away; SPARK's death; the count reaching zero.
- **The ending:** your family's pods, and lying down in yours.

### Level 1 — WAKE CYCLE: the script **[locked unless marked]** **[implemented — Level 1]**
Written 2026-12-08/09. Lines marked *kept* are already in the game. SPARK teaches the controls in character, including the wrench, Pulse Repeater, dash, canisters, and frozen tips.

**1. The cold open (the thaw holds you in place).** You can look around but can't move or swing until the thaw finishes; the camera stays yours, so it isn't a cutscene (the Foundry's lift arrival already works this way).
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
- **The card is out of reach,** in the crane's cab high over the ice. SPARK: *"There — the amber keycard. In the crane cab, up top."* An objective marker shows it.
- **You try the obvious thing:** walk up to the crane's console. The motors whine, the crane shudders and sheds frost, nothing. The console: *CRANE 2 · BRAKES ICE-LOCKED*.
- SPARK: *"It's frozen to its rail. That ice needs heat — a lot of it."*
- SPARK: *"Okay. I know what I said about the orange tanks. Knock the vent open on one under the crane — then back off and light the cloud."*
- **You knock the vent open:** wrench it or shoot it, as with the Foundry's breakers. The console likewise works by walking up to it, as the Foundry's ignition console does. A hiss; white vapour pools across the ice under the crane.
- HALCYON: ***"Please do not do that. It will be seen."***
- **You shoot into the cloud.** Fireball. The rail ice blows off in steam.
- **The same console now works:** the crane runs down its rail and lowers the cab to the gantry. The doors slide open.
- Player, delighted: *"Yeah, it worked! Good boy, Spark!"* SPARK: *"Come on, I'm not a dog!"* Player: *"No. You're way better than that."*
- **You take the card.** SPARK: *"Amber door, command dais. Back to the atrium."*

**5. The walk back.** HALCYON, very quietly: ***"It has been seen."***

**6. The atrium** (Chris's sequence). The impact from outside: the lurch, the swinging lights, a third of the core array dark.
- SPARK: *"That wasn't us. That came from outside."* (he means it wasn't your gunfire)
- HALCYON: ***"Seven hundred and twelve."***
- Player: *"Seven hundred and twelve… what?"*
- SPARK, reading the sleeper board: *"The board. It read twenty-one eighty-four. Now it reads fourteen seventy-two. Engineer… something just killed seven hundred and twelve people."*
- HALCYON: *"Your fire was seen. They will not wake."* (closes the *seen* chain; avoids a third "712")
- HALCYON: ***"You have been given every opportunity to rest. I am withdrawing that option."*** (kept) The purge begins: HALCYON **flooding the atrium with coolant to cool the station**; the boss fight's coolant drops are part of it.

**7. Bulwark Prime,** as built. Its death line, replacing *"Noted."*: HALCYON, ***"You were always my most difficult patient."*** Bedside manner with an edge, and a hint she knew you before, which you don't remember (feeds the identity theme). Then SPARK: *"Shutters are opening. The lift — go!"* (kept)

**8. The Spire Lift.**
- SPARK: *"Up we go. Get you to the transmitter, call Earth — and everybody goes home."*
- HALCYON: ***"There is no one to call, Engineer."*** (true; the hull apology in Level 6 depends on it)
- The car climbs toward the sealed *DECK 3 · HYDROPONICS* landing. Fade to black after HALCYON's line, with the car still rising. The report currently continues into the existing Foundry level. Hydroponics will open with the lift's stop when that level is built.

**What the player understands leaving Level 1:** heat draws strikes from outside; 712 died for it; HALCYON's warnings were true. From Level 2 on, staying cold is part of play.

**Dropped:** the hints of the military half (a black door, HALCYON's *"outside my care"*, SPARK's *"Nobody goes in there"*, robots behind glass). Never built; Chris: "I don't think it is even necessary."

### Lines in reserve
Liked, not yet placed. Consider them elsewhere.
- **AI joke (Chris: "I love that! Perfect"):** SPARK: *"You're absolutely right!"* — Player: *"I didn't say anything."* — SPARK: *"…Habit."* Placed early in Level 3: SPARK finding his feet again.
- **Chris's idea, placed at the Foundry's freight lift (Level 3):** the player tells SPARK to release the counterweight brake: *"Make no mistakes."* SPARK: *"…Did you just prompt me?"*
- HALCYON: *"That unit was built to keep people safe. So was I."* (proposed: when the Titan falls, Level 5)
- HALCYON: *"I will log that as self-defence. For now."*

### Levels 2–6 at a glance **[locked unless marked]**
The goal until the hull is **both**: call Earth, and (from Level 3) stand the satellites down. HALCYON closes the normal way at every step; SPARK knows the back way from the station's schematics.

| # | Level | How you get in | Goal there | What comes out | How you leave |
|---|---|---|---|---|---|
| 2 | Hydroponics | Climb out of the Spire Lift car, which HALCYON killed in the shaft | Reach the Foundry's heavy freight lift: it runs on a **counterweight**, with no motor for HALCYON to switch off (release the brake and the heavier counterweight pulls the platform up) | **SPARK's confession** | Up a water riser (the irrigation mains feed the Foundry's quench tanks) |
| 3 | Foundry | Out of the riser into the quench channel | Reach the freight lift | **"That's one of mine":** an AEGIS satellite on the repair line | The heavy freight lift up |
| 4 | Habitation | Off the freight lift | Cross to the reactor tram, past your own quarters | **Your own voice; your guilt; the way to shut it off** | The reactor tram out along the boom |
| 5 | Reactor | Off the tram | Charge the transmitter's batteries | **The race, cut short at 52%** | Out through the torn-off roof |
| 6 | Hull | Through the roof | Walk down the outside to the command section | **Earth is dead** | Into the military half |

Route chain (lift killed → riser → freight lift → tram) **[locked]**; Chris: "yes. makes sense." Where the decks are: Part 3 (proposed).

### Level 2 — Hydroponics: the confession **[locked]**
- **Exhilarating, with room for the dialogue.** Chris: not calm. Enemies are fine; traversal (climbs, the riser) carries the talk.
- **The look [locked]:** a vertical farm of frozen grow towers, pumps and water tanks. **Not three rooms with a green one in the middle (Chris):** many compartments of different sizes and shapes, and an interesting path through them, all surrounding the one warm compartment at the centre.
- **One warm, green compartment [locked].** A single compartment is lush and green, with gorgeous 3D plant life. Every other compartment is frozen and shut off to save energy. The warm one is **in the middle**, so the cold ones around it hide its heat. One is enough: sleepers in cryo barely breathe.
- **HALCYON's seed stock [locked]:** the garden is kept alive for the day everyone wakes. HALCYON has been planning a wake all along.
- **SPARK's home [locked]:** SPARK has tended the garden for eleven years. The confession happens where it lives.
- **The confession:** SPARK names Chief Briggs, tells you his order (wake the Systems Engineer, get them to the transmitter) and admits it broke your pod on purpose. SPARK doesn't know why Briggs wanted it.
- The brainstorm idea (a distant station lights up and dies, *"That is why."*) is **not approved**.

#### Level 2 script **[locked unless marked]**
SPARK calls HALCYON by name, or *it* where clear; never *she* before her turn.

**1. The revelation, in the stranded lift car.** The first quiet since the strike: the car hangs dark in the shaft, emergency light only, no music; cables creak, frost forms on the glass. No window onto space (decision 143). Silence does most of the work. Chris: "very tactful and thought through VERY well."
- HALCYON: *"I have stopped the lift. It is cold where you are, Engineer. Rest there."*
- *Silence. The cables creak.*
- Player: *"SPARK… HALCYON said our fire was seen. Something out there is watching for heat."*
- SPARK: *"How do you know?"*
- Player: *"…I just do."* (puzzled, not knowing: he built it and doesn't remember. Pays off at *"That's one of mine,"* Level 3)
- SPARK: *"…And I lit a fireball."*
- Player: *"We both did."* (shares it lightly; the full *"blood on our hands"* waits for Level 4)
- SPARK: *"Seven hundred and twelve people."*
- *Silence, three or four seconds.*
- Player: *"So if we run hot again, it could come back."*
- SPARK, steadying himself by being useful (no joke here): *"…Then we stay cold. Check your HUD. That's how hot we look from out there."* The heat meter appears: heat only, nothing about HALCYON.
- SPARK: *"Roof hatch. I'll light the way."*

**2. Through the level,** in play order:
- **The landing above the quarantine ramp,** walking. SPARK: *"HALCYON runs everything with a motor. But the Foundry's freight lift runs on a counterweight. No motor, nothing to switch off. And the Foundry's right above us."*
- **The nursery,** after the first crawler goes down. SPARK: *"Freeze them. Don't burn them."*
- **The Tower Hall, the Harvester's first swing.** SPARK: *"Harvester. It climbs the towers. Look up."*
- **The first time you pass the heat threshold,** wherever that is, but never before the Harvester's entrance. HALCYON: *"You are running hot, Engineer. I am sending help."* Her squad lines rotate after that (decision 144).
- **The first quiet after that squad,** if a gun caused it, his wit coming back. SPARK: *"Every time that gun runs hot, HALCYON sends more. Cool it. Literally."*
- **The garden door, once the Tower Hall is clear.** The irrigation main rises through the garden to the Foundry, and it's full of water (decision 147).
  - SPARK: *"That pipe goes straight up to the Foundry. It's our way out."*
  - Player: *"It's full of water."*
  - SPARK: *"So we empty it. Shut the supply in the pump hall. Open the drain in the coil vault."*
  - Player: *"And this door?"*
  - SPARK: *"The hatch is through there. It's warm inside, so I'm only opening it once."*
  - Player: *"What's in there?"*
  - SPARK: *"…You'll see."*
- **The Pump Hall.** As you enter, SPARK: *"There's the supply valve. Middle of the ice."* You shut it: the main's roar dies across the deck, a beat of silence, then a rattle in the walls. SPARK: *"That's not water. Something's in the pipes."* The Eels.
- **After your first valve and its fight,** whichever valve it is. SPARK: *"One down. Coil vault next."* (or *"Pump hall next."*)
- **The Brine Gallery,** between the two valves. Seeing the crawlers in the bay, SPARK: *"Brine pipe, right above them. Hit the joint."* (skipped if you already have) After the fight he stops at a screen reading RESIDENTS 1,472, his lamp on the number:
  - SPARK: *"Fourteen seventy-two."* *(a beat)* *"My last idea was fire."*
  - Player: *"This one's water."* Then quiet until the next room. (If you double back instead, it plays in the passage you take.)
- **The Coil Vault.** As you enter, SPARK: *"There's the drain valve. Up on the landing."* You fight a few crawlers on the way and turn it; water roars through the pipes.
- **After your second.** SPARK: *"That's both. Back to the tower hall."*
- **The Jacket Lane and the Seed Archive:** no lines. A breather.
- **Back in the Tower Hall,** as the main empties and the last fight starts. HALCYON: *"There is no rest for you up there, Engineer."* When the last robot falls, SPARK: *"Pipe's empty. Door's open. Inside, quick, before the heat gets out."*

**3. The garden.** SPARK, quieter: *"Welcome to my place. I've watered these plants for years. Terrible listeners."* (a joke that stands on its own) On the way down, HALCYON: *"Please be careful in here, Engineer. It is for the day they wake."* Every player hears it: it shows she has always planned to wake them.

**4. The confession,** at SPARK's dock, in a quiet stretch after a fight.
- SPARK: *"Engineer. I have to tell you something. Your pod didn't fail. I broke it."*
- Player: *"…You what?"*
- SPARK: *"All those people died because of my idea. I'm not lying to you on top of that."*
- SPARK: *"Chief Briggs gave me one last order: 'Wake the Systems Engineer. Get them to the transmitter.' Then HALCYON put him under."*
- Player: *"You could have killed me."*
- SPARK: *"HALCYON keeps every pod locked. But if one breaks, it has to wake you. It won't let you die."*
- SPARK: *"Eleven years I tried everything else. …I'm sorry."*
- Player: *"Briggs. …Big man. Terrible coffee. …It's coming back. A piece at a time."* (the first memory; echoes SPARK's *"It comes back, a piece at a time,"* Level 1)
- Player: *"Why me?"* — SPARK: *"He never said. Just that you'd know what to do."* — Player: *"…I don't."*

**5. The plan, and its cost** (the end of the level). Why the route goes *up* when the transmitter is at the bottom, and the moral choice laid out but not yet made: a real person weighs it and puts off deciding until they must. The first three lines play at the dock, right after the confession; the rest as you walk to the pipe and climb. The decision itself is made in Level 5, at the reactor.
- SPARK: *"Then we start with what I know. The transmitter has no power. Only the reactor can charge it. And that's at the top of the station."*
- Player: *"The reactor. Aren't we trying to avoid heat?"*
- SPARK: *"I know. But it's as far from the sleepers as you can get."*
- Player: *"And if we do nothing?"*
- SPARK: *"Then they never wake up."*
- Player: *"…Get us there. We decide when we see it."*
- SPARK: *"Up the pipe, then. Climb."*
- No joke here.

### Level 3 — Foundry: "That's one of mine" **[locked]**
- **Built as Level 2, story-agnostic** (deck labels and lift directions to refit). Staying: the hoist house, casting floor, repair line, Tool Crib with its empty cradle, quench channel, freight lift, and the **Titan's cameo through the hoist-house window**, a glimpse of what comes in Level 5. Moving out: the furnace hall (to Level 5, as the reactor room) and the **Foundry Titan** (with it). **[implemented — refit needed]**
- **The furnace hall leaves the Foundry [locked; Chris, restated 2026-12-12]:** the round furnace hall at the end of today's Foundry build (zone G: `src/levels/foundry/hall.ts`, `furnace.ts`, and the breakers, ignition, Titan and strike in `script.ts`) is pulled out of the Foundry and rebuilt as the **reactor room in the Reactor level (Level 5)**. The Foundry is then rerouted so it no longer passes through the hall: today the quench channel and freight lift are reached only through the hall's north door, after the Titan.
- **The reveal:** on the repair line sits an **AEGIS satellite**. Under the civilian cover, the Foundry serviced them (like the real spy satellites flown under a civilian science programme, Part 3). The player recognises it, and memory comes back: *the satellites are AEGIS; I built them; the transmitter commands them.*
- From here the goal is both: call Earth, and stand them down.
- **A cold weapon in the Tool Crib's empty cradle [locked]:** something that freezes, a tool for staying cold (hot vs. cold weapons, Part 6). Which weapon: a gameplay call.

#### Level 3 script **[locked unless marked]**
The loud, industrial level, where SPARK's humour comes back.
1. **Arrival:** out of the water riser into the quench channel.
2. **The AI joke,** after the first fight, when you did what SPARK suggested and it worked. SPARK: *"You're absolutely right!"* — Player: *"I didn't say anything."* — SPARK: *"…Habit."*
3. **The Titan's cameo** (it walks past the hoist-house window, unarmed, optics pale). SPARK, whispering: *"Foundry loader. Eight metres of 'please don't notice us.'"*
4. **Heat lines** (Part 6), rotated as HALCYON sends more:
   - HALCYON: *"You are running hot, Engineer. I am sending help."* (first used in Level 2)
   - HALCYON: *"Please cool down, Engineer. I would rather send units than lose sleepers."* (Chris's wording)
   - HALCYON: *"Every degree you add is a risk to fourteen hundred people. More units are coming."*
   - SPARK: *"Hot gun, more company. Cold gun, less company. I'm just saying."*
   - SPARK: *"We bring the heat, HALCYON brings friends."*
5. **The reveal: "That's one of mine."** On the repair line, a satellite in a cradle, half taken apart: a small rocket motor, a glassy heat-seeker eye on its nose. A screen: *WEATHER SAT · UNIT 0412 · RETURNED FOR SERVICE* (the civilian cover; it supports, the dialogue carries). The room's sound thins as you get close.
   - Player: *"…That's one of mine."*
   - SPARK: *"One of your what?"*
   - Player: *"AEGIS. Interceptors. They see heat, and they ram it. I built them. All of them."*
   - SPARK: *"The things out there are… yours?"*
   - Player: *"They were Earth's shield. They stopped missiles."*
   - Player: *"…Why is it still running? It's been eleven years."* (No one answers; the expired keys stay implicit.)
   - Player: *"The transmitter talks to them. If we get it running, we can stand them down."*
   - SPARK: *"So we call Earth — and switch off the sky."*
6. **The freight lift.**
   - Player: *"Release the brake. Make no mistakes."* — SPARK: *"…Did you just prompt me?"*
   - The counterweight drops; the platform rises.
   - HALCYON: ***"There is only one thing up there warm enough to matter. I will not let you near it."*** She has worked out the plan; from here she escalates. Chris: "Ominous."

### Level 4 — Habitation: your own voice **[locked]**
The player's level: the emotional peak, and the one place they say more than a line or two (Part 4).
- **Your own quarters, with your family's things** (Part 4). Chief Briggs's message waits there for you.
- **What comes back (Chris's design):** your family; your order, and so your part in the 712; your bond with SPARK; how to undo it (the master key).
- **Expired friend keys stay implicit [locked].** Chris: the fact "would complicate the story for some"; kept in Part 2 in case it's useful to reveal somehow. ***Weapons free* stays background too:** the war-room memory never says it.
- The player still believes the order was the right call in the war, and that Earth is there to call.
- The brainstorm's cabins of Earth photos and *GOING HOME* drawings are **not approved**.

#### Level 4 script **[locked unless marked]**
**1. Arrival: HALCYON escalates.** The freight lift rises into Habitation; doors slam shut down the corridors.
- HALCYON: ***"I have sealed Habitation, Engineer. You may go home. You may not go further."*** (She knows you lived here.)

**2. Your quarters,** reached by fighting through. Objects tell it, not text: a child's bunk with a little model of the station hanging over it (see `TODO.md`: the exterior reference model); suits on hooks by the door, some of them small.
- Player: *"…This is mine. We lived here."*
- Player: *"Where are they?"*
- At the child's bunk, the first memory of them: *"…She never stayed in it. Every night she'd climb in with us. Ice-cold feet."* Annoying then, aching now; in a game about cold, the warmth of a child. (Chris: something annoying in everyday life, tenderly remembered.)
- SPARK: *"I can't see the vault rosters. HALCYON can."* (sets up HALCYON's answer at the ending)

**3. Chief Briggs's message,** on the cabin's terminal as you come in, as he set it up to. **A guided moment, not a cutscene** (Part 5): letterboxed, the view held on the terminal and the room, skippable. The war-room memory is audio: Briggs's voice ducks, the room's sound falls away, the war room rises around you, then drains back.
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
- SPARK, quietly: *"…Still think I'm a good boy?"* — Player: *"…Still way better than that."* (Chris's idea; the reply calls back the player's Level 1 *"No. You're way better than that."* An hour after protesting *"'Boy' is for dogs,"* SPARK asks for it himself.)

**5. The way to undo it,** remembered abruptly, **walking** out of your quarters toward the doors HALCYON sealed (movement breaks up the talk; Chris).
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
- Player: *"Where's the tram?"* — SPARK: *"End of the deck. Not through there. Follow me."* (the doors stay shut; SPARK knows the back way)

**7. Leaving for the tram.**
- HALCYON: ***"I cannot stop the tram, Engineer. I can stop you."***

### Level 5 — Reactor: the race **[locked]**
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
**The route [locked; Chris's design]:** the fight starts along the boom's tram tube, where the station's much wider body below hides Earth; it continues onto Habitation's hull, where the patch-in and HALCYON's turn happen. The Foundry below is wider than Habitation, so its rim stands up ahead like a ridge. **Climbing over the rim brings Earth into view all at once** and triggers the guided moment. Needs the station's exterior model first (`TODO.md`).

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
   - **The player's phrase: *"Good boy, SPARK!"* [locked; wording draft] (Chris's design).** The first time, SPARK complains: *"Come on, I'm not a dog!"* The player, sincere: *"No. You're way better than that."* It becomes an affectionate saying over time, and means most the last time, here at the end. Used sparingly: Level 1, maybe Level 4, and here. Chris: "We don't have to use it too much." The last one comes after HALCYON's line (Level 8 script).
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
- **End screen:** the report continues into Level 2 — Hydroponics. The Foundry is renumbered Level 3 now, not after its refit (decision 143). Until that refit, Hydroponics' report continues into the Foundry build as it stands, arriving on its lift: temporary.
- **The Spire Lift:** one short climb straight to Hydroponics (*DECK 3 · HYDROPONICS*), passing no other decks; the Foundry landing and the loader in it go. Level 1 fades out mid-climb after *"There is no one to call, Engineer."*; HALCYON stops the car at the start of Level 2.
- **Pods 2-08 and 2-09, beside yours, hold your wife and daughter**, frosted over and unlabelled, so a replay shows your family was right there (the ending).
- **Rename Okafor to Briggs** on the roster and crew log (`src/render/materials/atlas.ts`).
- **Recheck all on-screen text** (sleep-cycle screen, roster, sedation order, crew log, Halversen's note) against Part 2.

## 10. Rejected ideas (and why)

| Idea | Why it went |
|---|---|
| Earth frozen white, with a halo of red satellites | Not plausible: nuclear war can't freeze a planet solid, and small satellites wouldn't be visible. Replaced by grey day side, black night side. |
| AEGIS killed Earth directly | Interceptors can't hit the ground. The war killed Earth; AEGIS's order provoked it. |
| "Strike anything warm" as the order | Not something a real person would say. Replaced by threshold-to-floor + weapons free. |
| Friend keys mentioned in the order | Doesn't belong in the order; kept as background. |
| Four-note signal from survivors (HALCYON learned its lullaby from them) | Chris not sold. Survivors are shown by launch attempts (the flare, draft) instead. |
| "Light the whole station" and fight the satellites | The player can't attack targets in space. Replaced by sending a command, then escaping. |
| HALCYON's robots fighting you in the finale | Foolish while the station is being hit. Replaced by command-section security, before the scan. |
| HALCYON dying as the decoy | SPARK makes the sacrifice; HALCYON survives to put you to sleep. |
| The Spire Lift powering up triggers the strike | Not enough heat. Replaced by the Cold Storage fireball. |
| The strike *after* Bulwark Prime | HALCYON's "withdrawing that option" must come after the strike, which is its reason. |
| A "stay dark" alternative ending | One ending, done brilliantly. |
| A fixed timer for the vault jump | You could arrive early or late. Replaced by release timed to the player. |
| "Systems" as callsign | Too generic. Settled on title only. |
| The name "Okafor" for the Chief Engineer | Chris: hard to say and sounds fake. Renamed **Briggs**. |
| A chance pod malfunction waking the player | Contradicts the Chief Engineer's order, and it's too big a coincidence. SPARK caused the fault. |
| A silent player who speaks only in the recording and the last line | The player couldn't recognise the voice, and a voice choice would be wasted. |
| SPARK's last line *"One call, Engineer. Told you they'd come."* | Chris didn't like it. To rewrite. |
| HALCYON's Foundry line *"That will be seen from twelve hundred kilometres"* | Wrong picture: the watching satellites aren't 1,200 km away. |
| HALCYON's Foundry line *"Against the cold out there, a furnace is a lighthouse"* | Chris: too cryptic. Needs to be plain. |
| The heat rule learned only in the Foundry (Level 2), with *"It has been seen"* cut (decisions 28–29, same day) | Reversed by Version B: the furnace then had two jobs that couldn't both be true (lit to power the transmitter, yet the first sign of the threat). |
| The Foundry furnace lit to power the transmitter | A furnace uses power; it can't make it. The reactor is the power source. |
| Version A: Foundry stays Level 2, charge early, the strike ends the charge | Workable, but you'd take the risk without knowing it. Chris chose Version B. |
| Military-half hints in Level 1 (black door, *"outside my care"*, *"Nobody goes in there"*) | Never built; Chris: not necessary. |
| *ACCESS DENIED · ATTEMPTS TODAY: 31* (SPARK trying Briggs's badge) | No door to put it on; Chris: replace with something relevant. |
| HALCYON's *"Noted."* at Bulwark Prime's death | Too flat. Replaced by *"You were always my most difficult patient."* |
| The Lagos ticket | Chris dropped it once the family lived aboard. |
| Showing the vault's solar panels unfold | Chris: implied, not told. Then moot: the vault no longer detaches. |
| The cryo vault cutting loose as a lifeboat | The satellites go after the hot part, not the vault. Replaced by the command section detaching as a hot decoy. |
| A lifeboat of vault + Hydroponics, with the command section as a side module | Superseded the same day by the decoy. |
| The Archive (Level 5) as the first breach into the military half | Contradicts the hull being the only way in. The recording needs a new home. |
| *"It has been seen"* with nothing before it | Chris: makes no sense unless HALCYON has first warned that heat will be seen. Now the end of a chain of warnings. |
| HALCYON warning plainly in Level 1 (decision 30) | Replaced: the warning is cryptic the first time and plain on a replay. |
| The thaw fog blurring only the last day | Chris: covering everything and returning slowly lets the player discover their identity over time. |
| Changing the goal from "call Earth" to "stand them down" | Chris: until Earth is seen dead, the goal is both. |
| SPARK handing over Briggs's files (on the hull, then at the end of Level 5) | Not needed: by Level 5 the player remembers, and tells HALCYON themselves. |
| Going out onto the hull through an airlock | Replaced by climbing out through the reactor room's torn-off roof. |
| A thermal lance to cut the "black door" | Not needed: the way into the military half is the hull. |
| First draft of HALCYON's turn (*"…It can be stood down." / "The vault was built to separate…"*) | Chris didn't like the dialogue. Scene order kept; lines to rewrite. |

---

## 11. Decision log (session of 2026-12-06/07)

The full set of grilling rounds, with Chris's reasoning.

1. **Memory:** the player remembers giving an order and believes it saved Earth; thaw fog blurs the last day. Chris agreed. *(Superseded by 48.)*
2. **Guilt and the order:** Chris: the order must "sound real and plausible, not fake." Settled on threshold-to-floor + weapons free. Friend keys are not in the order but stay in the story.
3. **AEGIS's purpose and Earth's fate:** Chris asked why AEGIS targets missiles rising from Earth, and whether Earth was frozen or obliterated. Settled: a boost-phase missile shield; the war (missiles AEGIS missed) killed Earth; nuclear winter, grey and black. Chris unsure about the flare (kept as draft).
4. **Why Aegis-9 survived:** deferred by Chris until the above was settled; now answered by expired keys plus staying cold.
5. **The finale:** Chris: the earlier ending "is not sounding very compelling," and the player can't attack distant targets. Rebuilt around the cryo vault as a cold lifeboat. Chris liked it.
6. **Two halves of the station:** Chris's idea: HALCYON runs the cryo section, the military section is separate, you break in, and there you're the enemy. That also gives HALCYON "plausible deniability." Chris asked why the station won't recognise you but the satellites will. Answered with the master key. Chris: "Yes. Very good."
7. **The scan:** Chris's design: hold hand and eye, a squad breaches, nearly kills you, and the game ensures that whatever your health. Chris chose that the player can't fire during the scan.
8. **SPARK's sacrifice:** Chris's idea (replacing HALCYON's). Chris asked for "a real need for SPARK to stay." Answered with the dish steering. Chris: "Sounds convincing."
9. **The run and jump:** Chris's design: separation before you arrive, jump for it, farewell from the vault's hull, likely timed, with no early or late arrival.
10. **One ending.** Chris chose this.
11. **Level 1 strike trigger:** Chris: the lift can't make enough heat; needs "some big explosion," likely in the cold room, then the attack in the atrium, then the purge as it already plays. Became the propellant fireball. Chris: "Great idea."
12. **Player voice:** Chris likes a voiceless hero but is open if a voice adds impact, and pointed out the last line would confuse the player and the voice choice would be wasted otherwise. Settled: speaks rarely, from the start. Chris: "I like your approach."
13. **The rescue:** Chris's idea: humans from Earth, possibly years later, *"we'd have got here sooner, but the satellites…"*, and the player's *"Yeah, about that."* Chris: "It's great!"
14. **SPARK's guilt arc:** Chris: "Great arc. Lock it."
15. **Callsign:** deferred by Chris.

### Session of 2026-12-07 (round 1)
16. **Orbit:** 1,200 km, locked as background. Chris doesn't need the number in any line. HALCYON's Foundry plea must be plain, not cryptic.
17. **Cryo vault cover story:** locked. Chris: "Ok."
18. **HALCYON's turn:** scene order locked; Chris "really doesn't like" the drafted dialogue; settle later.
19. **Level 1 leftovers** (31 badge attempts, 1,204 wake requests, Halversen in Pod 13, the Chief Engineer asleep in the vault): accepted. Chris: they don't affect the story, since nobody reads the monitors, unless dialogue reveals them.

### Session of 2026-12-07 (round 2)
20. **Player's name:** title only. Chris: "I agree."
21. **SPARK's farewell:** Chris: leave the dialogue undecided for now. The three-times "Can you hear me?" shape is recorded as a draft.
22. **Okafor:** Chris "hates the name": hard to say, sounds fake. Rename first. Chris also caught a contradiction: if Okafor ordered SPARK to wake the player, why was the player woken by a pod malfunction?

### Session of 2026-12-07 (round 3)
23. **Renamed Briggs.** Chris: needs a rank or title first, or players won't realise it's a person. Spoken as **Chief Briggs**.
24. **SPARK caused the coolant fault on purpose.** Chris: "Ok."
25. **SPARK names Chief Briggs out loud:** agreed, but Chris: when and how must not sound forced. Can wait.

### Session of 2026-12-08
26. **The brainstorm is not canon.** Chris found the Foundry furnace-and-roof beat had come over from the brainstorm's QUIET PLEASE arc (12-06) and been built into Level 2 without his approval of that beat. Every part of `STORY-BRAINSTORM.md` now carries a warning; nothing from it is used without telling Chris.
27. **Level 2 was built story-agnostic.** Chris: it's ready to be refitted once the story is finished. Implemented items are tagged; built isn't decided.
28. **The heat rule is understood only in the Foundry.** Chris's idea: after Level 1 nobody knows the strike came from the heat; the Foundry's strike and the torn-off roof make it clear. More plausible (two events make a pattern; one doesn't) and it explains why anyone lights the furnace. `It has been seen` is cut. Chris: "Yes." *(Reversed by 33.)*
29. **SPARK's guilt starts in the Foundry and deepens on the hull.** Chris: "Yes." *(Reversed by 33.)*
30. **HALCYON told the truth in Level 1 and wasn't believed** (option (a) of two; the other was that HALCYON can't explain because it knows the rule but not the reason). Chris: "(a)… Lock it." *(Superseded by 37.)*
31. **The hardsuit:** everyone sleeps suited, ready for a breach, and the cold keeps it on. Chris: "Yes. I don't know that we need to explain it in the game, but good to know."
32. **Chris found the furnace had two jobs that can't both be true:** lit to power the transmitter, yet the thing that first shows you the satellites are a threat. And the transmitter is used at the end, so the heat can't stay on from Level 2.
33. **Version B chosen.** Chris's idea: the crane fireball in Level 1 teaches the heat rule, and the power for the transmitter is a knowing, accepted risk late in the game, racing the charge while the roof is torn off. Plus Chris's battery idea: a short burst charges the transmitter's batteries for later. Reverses decisions 28–29 (heat rule learned in the Foundry; SPARK's guilt starting there). Chris: "I really like version B!"
34. **The power source is the reactor**, not the furnace (a furnace uses power). Chris: "We know that is a reactor."
35. **The furnace hall becomes the reactor room, in another level** (Level 5), keeping its roof tear-off. Chris: "We can probably use most of the furnace room for the reactor room… Just move it to another level, not foundry."
36. **The hull is the only way into the military half.** Chris: "I think that is locked." The Archive as a Level 5 breach is dropped; the recording needs a home.
37. ***"It has been seen"* needs setting up.** Chris: it makes no sense unless HALCYON first warns that heat will be seen. The warning can be "a little cryptic… total sense on the second playthrough, but cryptic on the first." Replaces decision 30's plain warning.
38. **The Titan moves to Level 5** with the hall. Chris: "I'm ok with showing it early" (the Foundry's cameo).
39. **Level 2 is SPARK's confession.** Chris: "a lot of story can come out there"; the level can make room for it; enemies are fine. Whether Level 2 is the Foundry or Hydroponics: open. Chris: Hydroponics "sounds boring… the confession may keep it interesting."
40. **Your voice is heard in Habitation**, in the player's own quarters. Chris: "Maybe the player has quarters there with family. So worked in military part, lived in civilian part?"
41. **HALCYON fights you through Level 5** because it knows you plan to bring the reactor up. **Its turning point comes after the charge and the strike:** no longer the biggest threat, now the biggest hope. Chris: "Could be a good conversation."
42. **Out onto the hull through the reactor room's torn-off roof.** Chris: "great segway… the destruction of the roof left us trapped with no way back in."
43. **HALCYON's warning chain:** *"Please do not do that. It will be seen."* and *"It has been seen."* locked. The first warning (*"You are very warm…"*) is odd to Chris: reword.
44. **Level order: 2 Hydroponics, 3 Foundry, 4 Habitation, 5 Reactor.** Chris agreed. Hydroponics should still be exhilarating, with space for the dialogue. Each level needs a purpose; Chris's idea: HALCYON kills the lift so you only reach Level 2, then another way on (shafts, something creative), with SPARK leading from the station's schematics.
45. **The story must unfold through Levels 2–6, not all at Level 5.** Chris: maybe the player learns sooner that the transmitter can shut the satellites down, as memory returns from cryo.
46. **The route:** HALCYON kills the Spire Lift so you only reach Hydroponics; a water riser to the Foundry; the Foundry's own freight lift; a tram out along the boom to the reactor. SPARK leads from the schematics. Chris: "yes. makes sense."
47. **What comes out, level by level:** confession (2), the AEGIS satellite on the Foundry's repair line (3), your voice and your guilt (4), HALCYON's turn (5), Earth (6). SPARK's hand-over of Briggs's files moves to the end of Level 5. Chris: "Sounds good."
48. **The thaw fog covers everything;** identity returns in memories that tell the story. Chris: "that is what I meant… nice!"
49. **The goal is both** (call Earth and stand them down) until Earth is seen. Player, draft: *"Why is it still operational? It's been eleven years."*
50. **Level 4's beats** (Chris's design): remember the threshold, distress, responsibility for the 712; comfort SPARK (*"…blood on our hands"*), bonding; remember how to shut it down (*"Maybe we can redeem ourselves"*).
51. **Hydroponics:** one lush, warm compartment in the middle, hidden by frozen ones around it; enough for sleepers who barely breathe (Chris's design). Exhilarating, with room for the confession.
52. **The family:** asleep in the vault, tentative. Chris: "We'll pick what makes the most compelling story."
53. **HALCYON works out the plan from your route.** Draft line recorded.
54. **Station layout locked:** command section at the Earth-facing bottom, vault above it, climb to the reactor at the top, walk down the hull back to the start.
55. **HALCYON first speaks in your helmet at the end of Level 5**, right before you step onto the hull. Chris: "Close enough. That transition needs to be designed and thought through well."
56. **Expired friend keys stay implicit** in Level 4. Chris: it "would complicate the story for some"; noted in case it's useful.
57. **Memories:** mostly the player's own lines; Chris is open to voices from the past or video footage "if… something really makes a difference."
58. **Level 4 is Chief Briggs's message, tipping into a war-room memory, audio only** (Chris's design; replaces the bare recording of the order). Chris: "Sounds like a cut scene… can we do it audio?" Yes: the player keeps control while it plays.
59. **The charge is cut short;** whether it was enough stays in suspense, and SPARK dies not knowing. HALCYON confirms it afterwards; the player's recurring phrase to SPARK closes it (Chris's design).
60. **Hydroponics:** HALCYON's seed stock, and SPARK's home. Chris picked both.
61. **The 712 were all killed by the strike.** Faked vitals would break "HALCYON never lies".
62. **SPARK's phrase is *"Good boy, SPARK!"*** — *"Come on, I'm not a dog!"* — *"No. You're way better than that."* It becomes affectionate, most of all the last time (Chris's design).
63. **The Lagos ticket is dropped.**
64. **The flare stays for now,** but Chris warns against cluttering the game with dialogue; it may be cut.
65. *(Moot after 83.)* **The vault's solar panels are implied, not shown.** Chris asked where the reactor sits relative to the vault and command section: at the far top, left behind with the station.
66. **SPARK is *he*;** HALCYON calls him *it* until its last line about him. Chris: "I like it a lot!"
67. **Station heat (Chris's design):** past a threshold HALCYON sends more enemies, and says so (varied lines); hot weapons raise heat noticeably more than cold ones; SPARK makes the connection, wittily, with *heat* puns.
68. **SPARK is the game's user manual, in character, and its humour, AI jokes included.** Chris: "Make that a tenet/design-goal of the game." Added as design pillar 6 in `docs/DESIGN.md`.
69. **The rescue comes two or three years after the ending.** Chris: "agree."
70. **"Good boy, SPARK!" first comes in Level 1** as you take the keycard from the crane; maybe once in Level 4 with real tact; then the end. Used sparingly.
71. **The Level 1 atrium, re-sequenced (Chris's design):** *"Seven hundred and twelve."* → the player doesn't follow → SPARK reads the sleeper board (2,184 → 1,472) → HALCYON says plainly the heat brought it → *"withdrawing that option"* → the purge.
72. **SPARK's *"That wasn't us. That came from outside."*** stays, right before HALCYON's *"Seven hundred and twelve."* Chris: "still a valid line."
73. **What SPARK and the player call HALCYON:** Chris leans *she*, perhaps shifting subtly from *it* over time, as HALCYON does for SPARK. *(Settled by 94.)*
74. **The pitch keeps 2,184** (the number you start fighting for); after the strike, 1,472 remain. Chris: "agree."
75. *(Superseded by 83.)* **Chris asked whether the reactor went with the command module.** No: what detaches is the cryo vault. The command section is destroyed with SPARK; the reactor stays with the wrecked station at the far top. Neither needs a workaround.
76. **Chris's line idea: *"1,472 minus one"*** (the player). Placement open.
77. *(Superseded by 83.)* **Chris: Hydroponics must go with the vault for life support,** and the jump needs a drawing of the station's outside. Proposed: the lifeboat is vault + Hydroponics at the Earth-facing end; the command section a sealed side module above the separation ring. Drawn in `docs/img/station-schematic.svg`.
78. **Chris: the Command Core and the run back are very different;** are they one level or two? Proposed: two (Level 7 Command Core, Level 8 The Run).
79. **Chris: what if only the military command section detaches,** from the bottom, leaving a fully working station behind? "I think the reason for the detach needs revisited. What was it? What should it be?" Proposed: it detaches as a hot decoy, still transmitting, to draw the strikes off the station.
80. **The finale is two levels:** 7 Command Core, 8 The Run. Chris: "Agree."
81. **Levels are not decks.** Chris: game levels are numbered in play order; they don't match the station's floors.
82. **Chris asked whether *"minus one"* should replace *"withdrawing that option"*** (he likes the latter), whether the count changes at the end, and what it counts. Proposed: both lines, in different levels; the count is everyone aboard.
83. **Locked: only the command section detaches, as a hot decoy,** still transmitting, drawing the strikes off the station; SPARK rides it; you jump back to the station. **The count is residents (everyone aboard) plus a separate *awake* line. *"Minus one"* goes to Level 5** as HALCYON sends the Titan. Chris: "Yes, lock all three and redraw the schematic."

### Session of 2026-12-08/09: Level 1 dialogue
84. **HALCYON's first warning:** *"You are the warmest thing aboard, Engineer. Warm things are easy to see."* Chris: "A is good."
85. **Cold Storage is a try, fail, solve loop:** Chris: "There needs to be something explaining the crane won't work… make sure the player knows what the problem is." The console fails, SPARK names the problem, the vent and the fireball, the console works. How the player opens the vent: proposed, wrench or shoot it.
86. **Bulwark Prime's death:** *"You were always my most difficult patient."* Chris liked all three options; the other two are kept in reserve.
87. **The cold open:** the thaw holds you in place while SPARK explains the memory fog (Chris: "Maybe don't let the player get up till the dialog is done"). Chris: "Its great!"
88. **The Spire Lift ending:** SPARK's hope, HALCYON's *"There is no one to call, Engineer."* Chris: "I like it."
89. **Dropped:** the military-half hints, and the *ATTEMPTS TODAY: 31* screen (to be replaced with something relevant).
90. **The vent is wrenched or shot open; the Thaw Corridor screen reads *LAST ATTEMPT: CYCLE 0014*.** Chris: "I agree with these suggestions. Great!"

### Session of 2026-12-09: Level 2 dialogue
91. **The freight lift runs on a counterweight,** not the Foundry's own power plant (the reactor is the station's power). Chris: "agree."
92. **Before the heat meter, a revelation moment:** the player and SPARK connect that their fire drew the strike that killed 712, and SPARK feels the weight of it. Chris: "This should be very tactful and thought through VERY well." Then the meter comes into play.
93. **The AI joke** (*"You're absolutely right!" / "I didn't say anything." / "…Habit."*) is kept, but moves away from SPARK's grief. Chris also wants *"Make no mistakes"* somewhere.
94. **SPARK doesn't call HALCYON *she* until her turn:** her name, or *it* where clear. Chris.
95. **The first memory:** *"Briggs. …Big man. Terrible coffee."* That it's coming back can be implied. *(148: he now says it's coming back.)*
96. **The revelation scene, the HUD readout line, the confession and both joke placements (AI joke early in Level 3; *"Make no mistakes"* at the freight lift).** Chris: "I really like where this is going!" SPARK's first line reworked to Chris's *"I don't know. Whatever did this… it was watching for heat."* *(The lift scene is superseded by 146, the confession by 148.)*
97. **Why go up:** the transmitter is dead, only the reactor can wake it, and the reactor is at the top. Chris: bringing it up is a weighty moral choice, "not something a real person would make lightly. This needs to be realistic."
98. **The plan-and-cost exchange ending Level 2,** deferring the decision to Level 5. Chris: "I like it, lock it." Level 5 now needs the decision beat: what tips *we decide when we see it* into doing it. *(Trimmed by 149.)*

### Session of 2026-12-09: Level 3 dialogue
99. **Level 3's script:** the cameo whisper, the heat lines (HALCYON's *"…than lose sleepers"* is Chris's wording; *"have something else come"* was unclear), the *"That's one of mine"* reveal (Chris: "Great dialog!"), the freight-lift joke, and HALCYON's *"I will not let you near it"* (Chris: "I love halcyon's reply. Ominous.").
100. **A cold weapon goes in the Tool Crib's cradle.** Chris: "I like the idea."

### Session of 2026-12-09: the whole plot, checked
101. **The family thread:** Level 4 raises it, Level 5 HALCYON answers it, the ending lies you down near them. Chris: "agree."
102. **No Briggs's files: the player tells HALCYON** at the Level 5 turn. Chris: "Great!"
103. **The flare stays, as the reason to go on after Earth.** Chris's design: a launch from Earth destroyed by a satellite, then hope (*"There's still someone down there"*). HALCYON should say that preserving life is her job, after she turns.
104. **Level 5 needs its decision beat; HALCYON escalates visibly in Level 4.** Chris: "agree."

### Session of 2026-12-09: Level 4 dialogue
105. **The hull's flare dialogue is locked.** Chris: "I love it. lock it."
106. **Level 4 arrival:** *"You may go home. You may not go further."* Chris: "I like this."
107. **An exterior reference model of the station** (image model → textured 3D model), for the model in your quarters and for the hull levels. Added to `TODO.md`.
108. **Briggs's *"Good lad"* sets off the player and SPARK's *good boy* banter, played over a ducked AI-jab line from Briggs, the same length** (Chris's design).
109. **The war-room memory uses Chris's own lines** (*"Lower the target temperature threshold" … "There won't be anything left to target if those missiles connect"*). An earlier merge had added *"AEGIS, weapons free"*; Chris: they "did not say weapons free… very different." Restored; *sir* becomes *Engineer*.
110. **After *"Maybe we can redeem ourselves,"* SPARK states the next course of action** (Chris).
111. **The war-room officer says *sir*** (Chris; *ma'am* for the other New Game voice). **Briggs's ducked line uses Chris's chatbot wording** (*"that's what I prompted him to do. He's a very helpful assistant"*). **The tender beat is SPARK's *"Still think I'm a good boy?"*** with the callback reply. **The family memory: the daughter's ice-cold feet.** Level 4 finalised.
112. **SPARK's *"I can't see the vault rosters. HALCYON can."* and his next-steps line** (*"Then same plan, better ending…"*). Chris liked both.
113. **Gendered address is recorded twice** (*sir*/*ma'am* and the like), matched to the New Game voice. Chris: applies to any line that genders the Engineer.
114. **Briggs's ducked line can be extended** like someone talking about their AI chatbot (Chris).
115. **Guided moments:** for key lines the game takes the camera and movement, letterboxed, in first person and real time, skippable (Chris: "like a cut scene, but not… Many times you need to look at something specific for the dialog to make sense"). Amends the *No cutscenes* rule. Proposed skip: hold Space.
116. **Chris reviews by objection: anything he didn't say no to is kept.** The session's dialogue drafts he didn't object to are now locked.

### Session of 2026-12-09: the To verify list
117. **Guided moments list locked, skip by holding Space;** the Titan's entrance and the strike on the command section added.
118. **Hydroponics:** many compartments of different sizes and shapes, an interesting path, the warm one at the centre. Chris: "Its not 3 rooms with a green one in the middle."
119. **HALCYON counts things,** as a trait. Chris: "She doesn't ALWAYS count."
120. **The ending cuts to the sleeper board** after *"There. Rest."*: awake drops to 0 (Chris's design).
121. **The transmitter scene ends Level 7** (Chris's design): the slow update, the dish heating up, a strike on the command section (not the dish; Chris), SPARK aiming the dish by hand, the urgency to cut the command section loose, the player's hesitation, SPARK sending him off. The Run is short, with a satellite or two to dodge.
122. **One male voice; no voice choice, no double recordings.** Chris: a female option maybe later, not now.
123. **Locked:** the first line, the evacuees (flown up before the war, not during), Halversen as private background, the three-times *"Can you hear me?"*, the jump's timing, the rescuer's speech.
124. **"Thank you. That one was quiet." rejected.** Chris: "Quiet does not equal cold." Replaced by *"At least that one made no heat."*, with *"Hull temperature unchanged."* as a variant.
125. **"Minus one" dropped.** Chris: the player isn't fighting the sleepers. Replaced by HALCYON's arithmetic on the odds of your plan, paid off at her turn with *"…The arithmetic has changed."* (Chris's design.)
126. **Why the update is slow:** AEGIS was built to be updated from nine stations at once; Aegis-9 is alone. Chris: agree.
127. **Level 5 script, up to the strike:** weigh on arrival, commit at the lever after the three rod locks; the race timed by the Titan's health, the heat meter in step with the lines, the strike about five seconds after the Titan dies, *"Reactor's offline"* and *"It has to be."* Why the strike comes early is never explained (Chris).
128. **Chris's restructure of HALCYON's turn:** SPARK calling her out of the blue is odd. Instead the player tries to convince her earlier, once they know they can stand the satellites down, and she declines on the arithmetic. She is convinced later, during a **fight with her robots on the hull**. **The family reveal moves to the ending,** as she puts the player to sleep. **SPARK mentions the mag-boots** before the hull; **no jumping on the hull.**
129. **The restructure, written:** told at the end of Level 4 (*"…I did not know they had a name"*); the Level 5 arithmetic reworded to the odds of finishing the charge (four percent / ninety-six); convinced on the hull mid-fight with *"You are right. …The arithmetic has changed"* and *"Standing down"* (Chris: humility, hesitant); the family reveal at the ending **[draft]**; *"I am… counting… on you"* at the command-section threshold (Chris prefers *counting on*, with *counting* set apart); Level 8's jump calls back *no jumping* (Chris's idea).
130. **Level 6's focus scene:** Earth named before it's seen; the Foundry's rim as the ridge you climb over; a realistic Earth eleven years on (haze, ice into the mid-latitudes, a green band at the equator); grief without *"Oh my God"*; *"So that's how it ended… enough nukes got through"* (Chris); SPARK's *"a third of everyone"* (Chris); the plan as a short back-and-forth; *as far as the dish* cut (Chris: SPARK would go all the way).
131. **"No one to call" vs. "Forty-one":** she knew people were alive; *no one to call* meant no one could come. After the flare: *"You knew."* / *"I knew they were alive. Nothing they launch survives. No one could come."* Her last plan line gains *"if you succeed"* (Chris). *Command module* in dialogue (Chris).
132. **Level 7 script** (2026-12-09): the badge joke and manual crank; SPARK names the security system (Chris); the war-room echo with your own order then *"But sir—"* (Chris); *"…Let's never do that again." / "…Deal."*; *"This will stand them down. Transmitting."* (Chris: no voice command); the player names the master-key vault as the goal when security wakes (Chris); SPARK sends you to the scanner and urges you through the breach, the player points himself to the transmit console, and the room's screens update with the action (Chris); *"Order complete, Chief"*; the slow update; HALCYON counting the satellites that turn; the strike, SPARK to the dish, the short parting; *"Clamp one released"* hands off to Level 8 (Chris).
133. **Level 8 script** (2026-12-10): the run with HALCYON's clamp count and *"You said no jumping"*; *"Seven out of ten. The landing needs work"* (Chris: classic SPARK); the garden handed to HALCYON, set up by a new Level 2 line; *"Maybe this pays some of it back." / "It does."*; the cut-off *"…still terr—"* (Chris likes it); *"SPARK? …can you hear me?"*; HALCYON counting the inbound satellites to *"None"*; the last *"Good boy, SPARK"* after her line. *"Passing it on themselves"* cut (Chris: confusing). The miss: a generous jump, a retry near the edge with only the last lines.
134. **Level 8's last request is *"HALCYON? Look after the Engineer."*** (Chris: "Option A for sure"); the garden line dropped. The other eight stations shown on the war room's wall only (Chris: too much detail for a line). **Level 4: the player asks about his family; HALCYON uses it as leverage** (*"Return to your pod, Engineer, and I will tell you"*; Chris agrees).
135. **The ending, locked** (2026-12-10): Briggs's pod labelled, no line; *"Engineer. About your family." / "Your wife and your daughter…"* (Chris: *"It is after"* was odd); *"…Still cold feet"*; *"Nothing stops the launches now. When someone reaches us, I will wake everyone"* (Chris: *they* read as the family); *"I have mended your pod"*; *"There. Rest."*; the board; a **TWO YEARS LATER** card and fade, then the rescue (Chris). The family is **wife and daughter** (Chris).
136. **Read-through fixes** (2026-12-10): *"eleven years"* cut from the garden (*"I've watered these plants for years"*, Chris) and the hull; *"All those people"* in the confession; *"Down we go"* mirrors *"Up we go"*; Level 4's talk broken up by walking to the sealed doors; reserve lines stay in reserve. Guided moments: a cut to eight was proposed, then **all kept for now** (Chris: unguided, players may walk away; he'll name cuts after playing).
137. **Level 7: the squad revealed before the vault** (Chris): the whole security squad seen coming, *"That's not a patrol. That's all of them,"* a running fight to the vault, both doors sealed; *"They're on the outer door…"* then peaks it.
138. **The Level 7 strike is seen through the window:** a near miss beside the dish wrecks its steering, so SPARK has to aim it by hand (Chris).

### Session of 2026-12-10: Level 1 build plan
139. **The Spire Lift's glint is cut** (Chris: "I don't think there is a glint. Why would there be?"). The ride ends on HALCYON's *"There is no one to call, Engineer."*; no window in the shaft, no guided moment on the lift.
140. **The Spire Lift goes straight to Hydroponics,** passing no other decks (Chris: "No need to make it complicated"). Level 1 fades out mid-climb; Level 2 opens as HALCYON stops the car. Build steps: `docs/level-1-todo.md`.
141. **The player's voice is hoarse only in the cold open,** not clearing over the game (Chris: "It won't sound good to keep it through much more"). Cast: a deep, gravelly designed voice (`scripts/voice-cast.json`).

### Session of 2026-12-12: Level 2 build plan
142. **The furnace hall leaves the Foundry for the Reactor level** (Chris restated decisions 35 and 38): the Foundry build's last room becomes Level 5's reactor room, so it is pulled out of the Foundry, which is rerouted around it. Hydroponics is Level 2. Chris: climbing "would be nice" (a climb system for the lift car's roof hatch and the riser).
143. **Level 2 build decisions** (Chris):

    - **Build Hydroponics as if the Foundry were already refit;** fix the flow when Level 3 is built. Until then you climb the riser and arrive in the Foundry on its lift: temporary. No throwaway bridge.
    - **Renumber now:** Hydroponics is Level 2 and the Foundry Level 3, straight away.
    - **No window in the shaft** in Level 2 either: the stranded car has frost on the glass, no stars.
    - **The Scatter-Blaster moves from Level 1 to Level 2.** Level 1 keeps the wrench and the Pulse Repeater (and the secret Volt-Lance).
    - **New robots for Level 2:** not more slow humanoids. New types that move fluidly and look real.
    - **Each level starts cold** (station heat), as already decided in the Level 1 build.
    - **Why the garden is ringed by cold:** the cold compartments hide its heat from the satellites. That's the whole reason; nothing more needs explaining.
144. **Level 2's robots, lines and palette** (Chris):

    - **Three new robots, built in full:** the **Harvester** (a four-armed tower-tending robot that swings like a gibbon), the **Eel** (a segmented pipe-inspection snake robot; heat squads arrive through the pipes) and the **Pollinators** (a flocking swarm of small pollination drones). Chris: detailed, realistic, not simple; "more importantly, they need to MOVE realistically. Probably need research."
    - **Lines approved:** HALCYON's squad lines *"That heat is a signal. I am sending units before something else answers it."* / *"Your temperature is rising, Engineer. So is my response."* / *"You leave me no gentler treatment. More units are coming."* / *"Hull temperature climbing. Units dispatched."*, after the locked first line and Level 3's two. SPARK, at the Scatter-Blaster: *"Fair warning — it runs hot. Big bang, big heat."*
    - **Each level has its own colour palette.** Chris: "The white is too boring." Level 2's robots wear worn agricultural colours, not HALCYON's white; only their optics stay hers. Plan: `docs/level-2-todo.md` §9.a.

### Session of 2026-12-15: Level 2, room by room
145. **The heat HUD shows heat only** (Chris): no HALCYON mark, label or squad countdown. Her squads are announced by her voice and their doors.
146. **The lift scene, trimmed** (Chris): the Engineer, not SPARK, works out that something is watching for heat (*"How do you know?" / "…I just do."*), then *"So if we run hot again, it could come back"* leads into the meter. Replaces the scene's wording in 96. *"Freeze them. Don't burn them."* moves to the nursery.
147. **The way out is the irrigation main, and it has to be drained first** (Chris). Shut the supply in the Pump Hall and open the drain in the Coil Vault, by hand, in either order. **Kept simple (Chris): turn two valves, win the fight, climb the pipe.** The main empties during the last fight in the Tower Hall; when the last robot falls it is empty and SPARK opens the garden door, once, because it's warm inside and the heat gets out. You climb the outside of the main through the garden, then the inside of it up to the Foundry. Rejected: a lock that only opens when frozen (Chris: "Does that make sense?") and a water-filled counterweight that lowers a bridge (Chris: a counterweight would raise it). Also cut: a falling ice sheet and a glimpse of the garden in the Coil Vault, a timed drain, and a HALCYON line about people needing the water (Chris: it makes the player and SPARK look as if they don't care about the sleepers). Draining the main harms no one: the sleepers don't use it, and the garden has its own pond. The freight lift line plays on the landing above the quarantine ramp, reworded to say the Foundry is right above, so the pipe and the lift read as two steps.
148. **The garden and the confession** (Chris): HALCYON's garden line plays for everyone, not only if you fire. The confession is shorter and says *"Your pod didn't fail. I broke it"* instead of naming the coolant; *"You could have killed me"* comes before SPARK explains the locked pods; the Engineer says his memory is coming back, in SPARK's Level 1 words.
149. **The plan talk is trimmed, and follows the confession with no room between them** (Chris: "go without the tank and see how it flows"). About 93 s of talk from the confession to the end. If it drags in play, the fallback is a short Eel fight in an empty water tank partway up the pipe, between the confession and the plan.
150. **Three small additions approved** (Chris): one clump of Pollinators in the nursery after the crawlers, so you meet them somewhere safe; and at SPARK's dock, Chief Briggs's coffee mug and his expired badge, with no lines.
151. **The level's look** (Chris): it must feel unlike every other level and still be believable inside a space station. The crops in the frozen rooms are frozen but still green, because the freeze was sudden; they are not dead. The garden's green is warmer and brighter, so it stays a surprise. Image prompts: [`prompts/hydroponics-images.md`](prompts/hydroponics-images.md).

---

## 12. Where we left off

### Where we are (2026-12-15)
- **The story is complete and written:** every level's dialogue (Part 7) and the ending (Part 8), locked unless marked. The station's layout and the decoy finale are in Part 3.
- **Wake Cycle's story refit is implemented.** The thaw, crane fireball, atrium strike, coolant purge and Bulwark Prime lead into a short Hydroponics ascent. The story ends mid-climb. The report carries the loadout into the playable Foundry build until the next campaign levels are ready.

### What's next
1. **Read-through done (2026-12-10);** its fixes are in. The reading copy, `docs/SCRIPT-READTHROUGH.md`, can be deleted.
2. **Hydroponics:** every room and line is reviewed with Chris (decisions 145–151). Playable so far: the shaft, quarantine and the nursery. Next: the Tower Hall blockout, then the rest of the ring, the garden and the climb. The elevator scene is written, not built. Plan: [`level-2-todo.md`](level-2-todo.md).
3. **Foundry and beyond:** refit the Foundry as Level 3, including the loader cameo at the hoist house. Pull the furnace hall out of the Foundry into the Reactor level (Level 5), where it becomes the reactor room, and reroute the Foundry around it. Build the station's exterior reference model before Level 6.

### Decide during the build
- **Settled by the scripts:** the update count is shown on the room's screens in Level 7 and as a HUD readout from SPARK's telemetry in Level 8. Nothing left here for now.

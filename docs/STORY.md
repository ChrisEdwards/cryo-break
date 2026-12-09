# CRYO-BREAK — The Story

This is the story we are building: the working canon. Expand and change it here. The brainstorm that led to it, and the Level 1 facts as shipped, are in [`STORY-BRAINSTORM.md`](STORY-BRAINSTORM.md).

**The brainstorm is old ideas, not canon.** Never carry an idea from it into this file, a build or a proposal without telling Chris and getting his OK.

**Picking up a session?** Read Part 1 for the shape, then **Part 12 (Where we left off)** for the questions waiting on an answer. Part 11 logs every decision with the reasoning behind it, including Chris's own notes.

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
5. **The day of the war.** The enemy found a way to launch with motors too cool for AEGIS to see. The player ordered the infrared detection threshold dropped to the floor and AEGIS set to **weapons free** (the real military term for firing at anything not confirmed as friendly). AEGIS began destroying the enemy's missiles and satellites. **[locked]**
6. **Why the player is guilty, but not a monster.** Watching its weapons being destroyed, the enemy did what real strategists always feared a missile shield would provoke: **it launched everything before it could lose everything.** AEGIS couldn't stop it all. **The nuclear war, through the missiles AEGIS missed, killed Earth.** AEGIS did not do it directly. **[locked]**
7. **The shield became a cage.** The people who reissued the friend keys died. Every key on every station and satellite expired. With no valid friends left, AEGIS treats everything warm as an enemy, still on its most sensitive setting. Nothing warm can leave Earth. Nothing warm survives in orbit. Aegis-1 to Aegis-8 are gone. **[locked]**
8. **The evacuees.** During the war, families were shuttled up to Aegis-9 and frozen, because its vault was the safest place off the planet. **[draft]**
9. **HALCYON hides everyone.** It worked out the only rule it could see: warm things get destroyed, cold things don't. It froze everyone, cut the station to minimum heat, and made Aegis-9 look dead. It never knew why the rule existed (Part 4). **[locked]**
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
- **Not frozen white, not destroyed.** Nuclear winter: the day side is grey-brown under a smoke veil, with ice reaching far toward the equator. **The night side is completely black**, with no city lights at all.
- People survived, and they have been trying to reach orbit for years. AEGIS kills every launch.
- **The rising flare** **[draft; Chris unsure]**: on the hull, a tiny flare rises from the black night side. A glint closes in, and it's gone. HALCYON: *"Forty-one."* That's the proof that people are alive.

### AEGIS strikes in play **[locked]**
A satellite rams the station at orbital speed: a huge impact, the structure lurches, a section is torn away. No beams. Satellites take a few minutes to arrive after spotting heat, so a strike lands minutes after its cause.

**[implemented — Level 2]** The strike is a reusable Director event (`src/game/strike.ts`): impact, lurch, swinging lights, alarms, a hull section blown out, decompression that drags loose debris and small robots out, then breach curtains seal it. In the Foundry it lands 2–3 minutes after the furnace is lit.

### Time
Cycle 0447. A cycle is about 9 days; the station has been frozen about **eleven years** (435 cycles past the scheduled wake at cycle 12).

---

## 4. Characters

### The player — Chief Systems Engineer, Pod 2-07
- **Speaks rarely, from the very start.** **[locked]** A line or two per level, short and practical, mostly answering SPARK. Never chatty.
- **First line**, in the cold open: SPARK: *"Engineer? Can you hear me?"* — Player, hoarse after eleven years: ***"…Yeah. I hear you."*** **[draft]** The voice starts rough and clears as the game goes on.
- **Last line**, at the rescue: ***"…Yeah. About that."*** **[locked]**
- **Voice choice at New Game** (two voices, one sample line each, no gender labels). **[draft]** Chris's concern: a voice choice is wasted if the player hardly speaks; speaking from the start fixes that.
- **Why the player has a voice:** the war-room memory (Level 4) only works if the player instantly recognises their own voice. Three levels of hearing it come first.
- **The thaw fog covers everything, and memory returns through the game [locked].** The player wakes knowing almost nothing about who they are. Identity comes back in pieces, and the memories tell the story (Part 7). Chris: "It allows the player to discover their identity over time, which is a deep part of the story." Until the hull, the player believes their order was the right call in the war. Replaces the earlier rule that the fog blurred only the last day.
- **How memories surface [locked]:** mostly through the player's own short lines, triggered by something they see. Chris is open to voices from the past, or in-world video footage, where one really makes a difference to the story; propose it when it does. Still no cutscenes.
- **Level 4 is the exception to "speaks rarely" [locked]:** the player says more there (distress, comforting SPARK, resolve) than anywhere else. Lines kept short.
- **No name, no callsign: just the title [locked].** Everyone calls the player "Engineer". A title suits either New Game voice, the rescuers can read it off the pod, and the scanner greets the player by the job that started the war.
- **The hardsuit [locked as background; needn't be explained in the game]:** the player wears a hardsuit from waking (helmet, visor HUD, thrusters for the Thruster Dash; already in Level 1). Everyone aboard sleeps suited, because a station that could be hit at any moment freezes its people ready for a breach, and the station runs too cold for anyone to go without one. It's why the Foundry's decompression doesn't kill you: the danger is being dragged out. **[implemented — Levels 1–2]**
- **Worked in the military half, lived in the civilian half [locked]:** the player's quarters, with family, are in Habitation.
- **The family [tentative]:** asleep in the vault, among the 2,184. The player doesn't know whether they were among the 712 until HALCYON says so. Chris: "Mark it tentative. We'll pick what makes the most compelling story." Alternatives kept: among the 712; on Earth when the war came.

### HALCYON — the cryo vault's AI **[locked]**
- Directive: *preserve crew life*. Speaks over the station PA: calm, clinical, prescribes rest.
- **Knows only what it can see:** Earth is dark, warm things get hit, other stations died. It does **not** know what AEGIS is, that the player built it, or that it can be switched off. *"There is no one to call"* is the truth as far as it knows. Its exclusion from the command section gives it real innocence.
- **Its robots:** at first they try to **re-sedate** the player (*"Hold still. This will not hurt."*). After the strike kills 712 sleepers, HALCYON does the triage maths, one person making heat against the 1,472 left, and authorises force.
- **Changes sides in two places [locked; dialogue open]:** at the **end of Level 5**, after the charge and the strike, SPARK opens a channel to it for the first time and hands over Briggs's files. HALCYON learns AEGIS can be stood down, and its logic flips: the player is no longer the biggest threat (the worst heat is spent) and becomes the biggest hope. Then on the **hull (Level 6)**, after Earth rises, it apologises (it told you there was no one to call) and proposes the decoy plan: cut the command section loose while it transmits, so the strikes follow it away from the sleepers. She can release the station side's clamps; the plan only exists *because* the player will send the order. Chris: "I really don't like the dialog" (first draft); to be rewritten.
- **Warns you in Level 1, cryptic the first time, plain on a replay [locked; wording draft]:** a chain of lines: a first warning (wording **[open]**), then *"Please do not do that. It will be seen."* and *"It has been seen."* (both **[locked]**). On a first play they read as the jailer watching you on its sensors; on a replay they mean *seen from orbit*. HALCYON never lies; you just don't know who is watching. The strike then makes the meaning plain (Part 7, Level 1).
- **Calls SPARK *it*, until the end [locked]:** its last line about SPARK (Level 7) is the first time it says *he*. One word shows it now sees him as a person.
- **Fights you the whole way to the reactor [locked]:** it works out from your route where you're going. Draft line: *"There is only one thing up there warm enough to matter."* **[draft]**
- **Survives.** It stays with the sleepers and puts the player to sleep: ***"There. Rest."*** Chris's idea: SPARK makes the sacrifice instead, so HALCYON can be the one who puts you to sleep.

### SPARK — the maintenance drone **[locked]**
- **What SPARK and the player call HALCYON [leaning *she*; decide with the dialogue]:** Chris leans *she* (her voice is cast as a mature woman). It may shift subtly over the game, from *it* while she's the jailer to *she* after her turning point (Level 5), mirroring her own shift from *it* to *he* for SPARK. If it shifts, keep it subtle. (This doc still says *it* for HALCYON as shorthand.)
- **He [locked].** The player and the story call SPARK *he* (his voice is cast young adult male). HALCYON calls him *it* until the very end (Level 7).
- **The game's user manual, in character [locked; Chris's design goal].** SPARK tells you how to play and explains every mechanic, as part of the story: helpful, short, never a tutorial screen.
- **The game's humour [locked; Chris's design goal].** SPARK is witty, including puns on *heat* and AI jokes (*"You're absolutely right!"* and the like). Chris: "I want some good humor in here. Spark is perfect for it."
- Cut off from HALCYON's network by design. Carries Briggs's order without knowing the reason. Its hope is genuine.
- Talks over the radio throughout, so it can speak from anywhere, including from the dish in the finale.
- **Arc:**
  1. **The eager helper.** SPARK proposes the Cold Storage fireball in Level 1.
  2. **Guilt [locked].** *Starts in Level 1:* the strike proves HALCYON's warning, so SPARK knows its fireball killed the 712. *Shared in Level 4:* the player learns their own order is why the satellites strike at all, and comforts SPARK; the shared guilt bonds them. *Drives it in Level 5:* it opens a channel to HALCYON. *Deepens on the hull:* seeing Earth, it understands those 712 may have been among the last people alive.
  3. **Sacrifice.** It stays behind to steer the dish by hand.
- **The confession, in Level 2 [locked; dialogue open]:** after the 712, SPARK tells you why you were woken: Chief Briggs's order, and that it broke your pod on purpose. A lot of story can come out here; the level can be built to give it room.
- Its last lines need rewriting. The draft (*"One call, Engineer. Told you they'd come."*) was rejected. Dialogue **[open]**, left undecided by Chris.
- **Proposed shape of the farewell [draft]:** the game's first line used three times. Opening: SPARK asks *"Engineer? Can you hear me?"* and the player answers. Farewell: after SPARK's last words, impact, static, and the player asks *"SPARK? …SPARK, can you hear me?"* with no answer. Rescue: a human asks *"Engineer? …Can you hear me?"* and the player answers.

### Command-section security **[locked]**
Voiceless military robots. They treat the player as an intruder until the master key recognises them, then freeze. One flat system voice greets the player on recognition.

### Crew
- **Chief T. Briggs**, the station's Chief Engineer (its hardware; not AEGIS). Renamed from Okafor **[locked]**. Always spoken with his rank, *"Chief Briggs"*, so players hear a person, not a word. Knew the military truth, tried to wake the player, programmed SPARK, and **left a recorded message for the player in their quarters** (Level 4). Caught and frozen. **[draft]** He could be among the sleepers in the final scene.
- **Dr. M. Halversen**, Medical. Proposed **[draft]**: hid from HALCYON after the freeze (the Pod 13 crawlspace), stayed awake for months helping Briggs, was caught and sedated at four times the dose (the order on the Med-Deck). Left the note and the hidden Volt-Lance for whoever woke next.
- **J. Reyes, K. Nakamura, L. Brandt, F. Adeyemi, R. Voss:** names on the roster, not yet used.
- **Background only, unless dialogue says it [locked]:** Halversen's hideout, Briggs's capture and the monitor text are accepted, but Chris: "No one reads the monitors." A crew detail only reaches the player if someone says it out loud (Part 12).

### The rescuers **[locked]**
Humans from Earth, possibly years after the ending. The first stranger heard in the game.

---

## 5. How the story is told (rules)

- **One reveal per level, seen or heard, never read.** Logs and screens add depth; they never carry a reveal. **[locked]**
- **No cutscenes.** First person, real time. **[locked]**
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
- **Built so far:** no meter exists anywhere in the game, and Level 2's strike is scripted, not driven by heat. Level 2 has static **HULL ΔT · DECK 6** screens reading *HOLD THERMAL OUTPUT AT ZERO*, and *THERMAL OPERATIONS SUSPENDED — HALCYON* signs. **[implemented — Level 2 — NOT LOCKED]**
- **Raises it:** gunfire, explosions, power-cell overloads, lit furnaces, restored power.
- **Lowers it:** freezing, Cryo-Breaks, coolant, quiet time.
- **At thresholds:** a strike, a few minutes later: a hull breach, decompression, a section torn away.
- HALCYON on quiet kills: *"Thank you. That one was quiet."* (from the brainstorm; **[open]**)
- **Never push the player into hiding [locked]:** cold kills (Cryo-Breaks, frozen kills) drain the meter fast; waiting barely moves it. You stay cold by fighting cold.
- **Past a threshold, HALCYON sends more [locked; Chris's design]:** more enemies show up, and HALCYON says so as it sends them, with several lines so it never repeats (wording **[open]**), making it clear she is sending them.
- **Hot weapons vs. cold weapons [locked]:** some weapons raise the meter much more than others, and the difference must be noticeable in play.
- **SPARK makes the connection [locked; wording open]:** e.g. *"Every time you use that gun, the heat goes up and HALCYON sends more. Maybe cool it."* Being attacked as HALCYON *bringing the heat down on us*: puns on *heat* welcome.
- **Strikes stay scripted** in Levels 1 and 5; a full meter brings robots, not random strikes. The meter matters most in Levels 2–4.

---

## 7. The campaign, level by level

### Level 1 — WAKE CYCLE

**The new ending sequence** **[locked]**. Chris liked how the existing atrium battle unfolds; the new sequence keeps it.

1. **Heat builds through the level.** HULL ΔT climbs on wall screens. HALCYON: *"Your vitals are elevated, Engineer."* … a first warning that sets up *seen*. **[open — must be reworded]** Chris finds the draft *"You are very warm, Engineer. You are very easy to see."* odd. First play it should read as the jailer tracking you; on a replay, as a warning about orbit.
2. **Cold Storage, −60 °C:**
   - **The real-world hook:** rocket propellant (liquid oxygen and hydrogen) is stored far colder than the room. The coldest room aboard holds the most violent heat source.
   - SPARK, early in the room: *"Orange tanks are propellant. Don't shoot those."*
   - The crane holding the amber keycard is iced solid. SPARK: *"Vent one tank onto the ice and light it. It'll blow the crane free."*
   - HALCYON, its only plea in the level: ***"Please do not do that. It will be seen."*** **[locked]** Cryptic the first time; plain on a replay (Part 4).
   - The player does it: a fireball, ice to steam, the crane drops, the keycard is taken.
   - Room order already guarantees Cold Storage comes last (its door needs the blue card from the Med-Deck).
3. **The delay.** Walking back, HALCYON, very quietly: ***"It has been seen."*** **[locked]** It works because the earlier lines set up *seen*.
   - **The first *"Good boy, SPARK!"*** comes here, as the crane drops and you take the keycard. SPARK: *"Come on, I'm not a dog!"* Player: *"No. You're way better than that."* Minutes later, the 712. **[locked; wording draft]**
4. **The atrium.** The impact from outside. The station lurches, lights swing, a third of the core array's panels go dark. Then (Chris's sequence, **[locked; wording draft, every word must earn its place]**):
   - SPARK: *"That wasn't us. That came from outside."* (Still valid: SPARK means it wasn't your gunfire.)
   - HALCYON: ***"Seven hundred and twelve."***
   - Player, not following: *"Seven hundred and twelve?"*
   - SPARK, reading the sleeper board: the count read 2,184; now it reads 1,472. *"Engineer… something just killed seven hundred and twelve people."*
   - HALCYON says it plainly: your heat was seen, and brought the attack; they will not wake.
5. HALCYON: ***"You have been given every opportunity to rest. I am withdrawing that option."*** The purge begins.
6. **The purge** (existing PURGE PROTOCOL, lockdown and waves) is now HALCYON **flooding the atrium with coolant to cool the station**; the boss fight's coolant drops are part of it.
7. **Bulwark Prime**, as built. Its death line (*"Noted."*) to be reconsidered. **[open...need better line]** 
8. **The Spire Lift:** through the glass, a glint moving against the stars, never Earth.

**What the player understands leaving Level 1 [locked]:** heat draws strikes from outside. HALCYON's warnings only make sense once the strike lands; then they make total sense, so one event is enough. From Level 2 on, staying cold is part of play.

**Hints of the military half** **[draft]**: the sealed military deck below the vault (Part 3); a black, stencilled door style; a blank space on the deck map; HALCYON: *"That section is outside my care."*; SPARK: *"That's the other side. Nobody goes in there."*; motionless black robots seen behind glass.

### Levels 2–6 at a glance **[locked unless marked]**
The goal until the hull is **both**: call Earth, and (from Level 3) stand the satellites down. HALCYON closes the normal way at every step; SPARK knows the back way from the station's schematics.

| # | Level | How you get in | Goal there | What comes out | How you leave |
|---|---|---|---|---|---|
| 2 | Hydroponics | Climb out of the Spire Lift car, which HALCYON killed in the shaft | Reach the Foundry's heavy freight lift: it runs on the Foundry's own power plant, not HALCYON's | **SPARK's confession** | Up a water riser (the irrigation mains feed the Foundry's quench tanks) |
| 3 | Foundry | Out of the riser into the quench channel | Reach the freight lift | **"That's one of mine":** an AEGIS satellite on the repair line | The heavy freight lift up |
| 4 | Habitation | Off the freight lift | Cross to the reactor tram, past your own quarters | **Your own voice; your guilt; the way to shut it off** | The reactor tram out along the boom |
| 5 | Reactor | Off the tram | Charge the transmitter's batteries | **HALCYON's turning point** | Out through the torn-off roof |
| 6 | Hull | Through the roof | Walk down the outside to the command section | **Earth is dead** | Into the military half |

Route chain (lift killed → riser → freight lift → tram) **[locked]**; Chris: "yes. makes sense." Where the decks are: Part 3 (proposed).

### Level 2 — Hydroponics: the confession **[locked]**
- **Exhilarating, with room for the dialogue.** Chris: not calm. Enemies are fine; traversal (climbs, the riser) carries the talk.
- **One warm, green compartment [locked].** A single compartment is lush and green, with gorgeous 3D plant life. Every other compartment is frozen and shut off to save energy. The warm one is **in the middle**, so the cold ones around it hide its heat. One is enough: sleepers in cryo barely breathe.
- **HALCYON's seed stock [locked]:** the garden is kept alive for the day everyone wakes. HALCYON has been planning a wake all along.
- **SPARK's home [locked]:** SPARK has tended the garden for eleven years. The confession happens where it lives.
- **The confession:** SPARK names Chief Briggs, tells you his order (wake the Systems Engineer, get them to the transmitter) and admits it broke your pod on purpose. SPARK doesn't know why Briggs wanted it.
- The brainstorm idea (a distant station lights up and dies, *"That is why."*) is **not approved**.

### Level 3 — Foundry: "That's one of mine" **[locked]**
- **Built as Level 2, story-agnostic** (deck labels and lift directions to refit). Staying: the hoist house, casting floor, repair line, Tool Crib with its empty cradle, quench channel, freight lift, and the **Titan's cameo through the hoist-house window**, a glimpse of what comes in Level 5. Moving out: the furnace hall (to Level 5, as the reactor room) and the **Foundry Titan** (with it). **[implemented — refit needed]**
- **The reveal:** on the repair line sits an **AEGIS satellite**. Under the civilian cover, the Foundry serviced them (like the real spy satellites flown under a civilian science programme, Part 3). The player recognises it, and memory comes back: *the satellites are AEGIS; I built them; the transmitter commands them.*
- Player, draft: *"Why is it still operational? It's been eleven years."* **[draft]**
- From here the goal is both: call Earth, and stand them down.

### Level 4 — Habitation: your own voice **[locked]**
- **Your own quarters, with your family's things** (Part 4). Chief Briggs's message waits there for you (below).
- **What comes back, in order (Chris's design):**
  1. The player remembers dropping the threshold to the floor, and is distressed: that's why the satellites attack the station. **The player is responsible for the 712.**
     - **Expired friend keys stay implicit [locked].** Chris: the fact "would complicate the story for some"; kept in Part 2 in case it's useful to reveal somehow.
  2. The player comforts SPARK, whose fireball set off the strike. Draft: *"I guess we both have blood on our hands."* **[draft]** The shared guilt draws them together.
     - *"Good boy, SPARK"* may come back here, only if it can be done with real tact; otherwise skip it. Chris: "we need to use it very tactfully or it will sound cheesy."
  3. Abruptly, the player remembers **how to shut AEGIS down** (the master key; only their own hand and eye open it). Draft: *"Maybe we can redeem ourselves."* **[draft]**
- The player still believes the order itself was the right call in the war, and that Earth is there to call.
- The brainstorm's cabins of Earth photos and *GOING HOME* drawings are **not approved**.

### Level 4's message and memory: Chief Briggs, then the war room **[locked; wording draft]**
Chris's design. In your quarters, **a recorded message from Chief Briggs**, left for you. Partway through, it tips into **a memory of the war room**, then fades back to Briggs.
- **Briggs** explains the situation. Draft: *"Remember when you lowered the threshold? …Well, it worked. It worked a little too well."*
- **The memory** (your own, heard in your head): alarms, people shouting. An officer, draft: *"The satellites aren't picking up the missiles, Engineer. They've found a way to launch them cold. We're defenceless."* Your voice, barking the order. Merged draft keeping the real terms and the locked *weapons free*:
  > *"Drop the infrared threshold to the floor."* — *"Engineer, at the floor it'll target non-military—"* — *"That's an order. If those missiles land, there won't be anything left to protect. **AEGIS, weapons free.**"*
- **Back to Briggs**, continuing the explanation.
- **Audio only, not a cutscene.** You keep control, standing in your quarters while it plays. The room reacts: Briggs's voice ducks, the room's sound falls away, the war room rises around you, then it all drains back. No camera takeover.
- **Rules for the wording:**
  - The officer says *"Engineer"*, never *"sir"*: the player's gender is never set.
  - Briggs must not reveal what happened to Earth (that's the hull), and the expired friend keys stay implicit.
  - The player still recognises their own voice instantly (Part 4).
- **SPARK hears Chief Briggs's voice too:** the man who gave it its order.

### Level 5 — Reactor: the race **[locked]**
- **The accepted risk.** You know heat draws strikes. You bring the reactor up anyway, to charge the transmitter's batteries: to call Earth, and to stand the satellites down. HALCYON begs you not to.
- **HALCYON fights you the whole level.** It worked out where you were going (Part 4). The **Foundry Titan** is its answer, sent with *"One thousand four hundred and seventy-two. Minus one."* (Part 7, The count).
- **The race:** the charge climbs while you know a strike is on its way. **The roof is torn off mid-race.**
- **Built from the Foundry's furnace hall:** most of the hall becomes the reactor room, its roof already rigged to tear off (`src/game/strike.ts`, the hall's breakable dome). In the build the strike's curtains seal the hole; here they don't. **[implemented as the furnace hall — refit needed]**
- **The turning point:** with the charge done and the strike over, SPARK opens a channel to HALCYON and hands over Briggs's files. HALCYON learns AEGIS can be stood down, and that you are the one who can do it: no longer the biggest threat, now the biggest hope. A conversation. **The first time HALCYON speaks inside your helmet [locked]:** the room has lost its air, so the station PA can't reach you; it happens over SPARK's channel, right before you step out onto the hull. Chris: "That transition needs to be designed and thought through well."
- **Out onto the hull through the torn-off roof:** the strike leaves you trapped with no way back in.
- **The charge is cut short [locked]:** the strike stops it before it's full. Whether there's enough to reach the satellites from this far out is left in suspense, all the way to the end.

### Level 6 — Hull: the moment **[locked]**
- **Why the player goes outside:** trapped in the wrecked reactor room, you climb out through the roof. The military half is sealed and every key has expired anyway, so the hull is the only way in (Part 3); no line needs to say so.
- Mag-boots, silence, the music stops. You walk down the outside toward the Earth-facing end. SPARK counts down to line of sight. Earth rises over the hull: grey day side, **black night side**.
- **The rising flare [kept for now]:** a tiny flare climbs from the black night side, a glint closes in, it's gone. HALCYON (already in your helmet): *"Forty-one."* The only proof people survived, which the rescue depends on. Chris: "Let's keep it for now… but there may be too much going on to keep it."
- **Order of the scene:** Earth rises → the player learns there is no one to call → HALCYON, already a voice in your helmet since Level 5, apologises (it told you there was no one to call) → SPARK's guilt deepens: the 712 may have been among the last people alive → HALCYON proposes the decoy plan (Part 3). All dialogue **[open]**. (SPARK's hand-over of Briggs's files moved to the end of Level 5.)

**The finale is two levels [locked].** Chris: the Command Core and the run back are "very different."

### Level 7 — Command Core: the scan and the order **[locked unless marked]**
In from the hull, through the command section's own security robots, to the master-key vault.

1. **The approach.** SPARK reports the military squad cutting through the doors behind you: *"They're on the outer door… they're through… they're cutting the inner one."* Glowing cut lines creep around the vault door.
2. **The scan.** Hand on the scanner, eye scan, a progress bar: *"HOLD STILL — VERIFYING."* **The player can't fire**: hand and eye are locked to the scanner, so they just watch the squad come.
3. **The breach.** The squad bursts in and opens fire. Health drains toward nothing.
4. **The stop.** With a sliver of health left, the scan completes. Every robot freezes mid-shot; their lights change. A flat system voice: *"Chief Systems Engineer. Identity confirmed. Welcome back."* Silence, then your heartbeat.
   - **How it's built:** a scripted Director event (the system that already runs waves and set pieces). Damage during the scan is metered so the player ends at about **3–8% health**, whatever they started with. Health can't fall below 1 during the sequence. Every hit, flinch and low-health effect plays at full strength, so it never feels rigged. Chris's design: "heart-pumping… you literally almost die."
5. **The order** goes out as a computer command with the new keys: weapons hold.
### Level 8 — The Run: the decoy, the jump, the farewell **[locked unless marked]**
1. **Why it's still deadly.** With no ground stations, the update spreads **satellite to satellite** over minutes, so the dish must keep transmitting as satellites come over the horizon. Out-of-date satellites still see the hottest thing in orbit as the enemy, and some are already on their way. How the update's progress (e.g. `UPDATED 1,912 / 4,000`) is shown: **[deferred]**, decide during the build.
2. **The decoy (Part 3).** Transmitting at full power makes the command section the target. HALCYON releases the station side's clamps to cut it loose, still transmitting, so the strikes follow it away from the sleepers.
3. **Why SPARK stays:**
   - The first impact knocks out the dish's steering motors, and the command section starts tumbling.
   - The dish must stay pointed at satellites as they rise over the horizon.
   - Aiming it by hand is maintenance work.
   - No human can stand near a dish transmitting at full power: it cooks living tissue.
   - The command section has to go now, or the strikes land on the station.

   So SPARK latches onto the dish and steers it, riding the decoy away, at the exact spot every incoming satellite is aiming for. Chris: "Sounds convincing."
4. **The run** (Chris's design). Out of the command section onto its hull, with strikes landing and debris to dodge. **It is already pulling away from the station when you reach the edge, and you have to jump back**: a jump plus a Thruster Dash across open space.
   - **Timing [draft]:** Chris wants the player always to arrive just too late, never early. Proposal: the last clamp releases when the player is a set distance from the edge, however fast they ran. The gap then widens at a fixed speed, so it always needs a dash but is always reachable.
   - In the story, HALCYON is holding the last clamps for you, counting down by voice, not digits: *"Clamp four released. …I can hold three more. …Two."* A spoken countdown can stretch without the player noticing.
   - Missing the jump respawns you at the command section's airlock with the gap reset.
5. **The farewell, from the station's hull** (Chris's design). The command section drifts away and is destroyed, and you watch it from the station's hull. SPARK says goodbye over the radio; HALCYON speaks too. Dialogue to write. **[open]**
   - **SPARK dies not knowing whether it worked [locked].** The charge was cut short (Level 5), so nobody knows if it was enough.
   - **Then it's confirmed.** The satellite count reaches zero. HALCYON, draft: *"SPARK did not die in vain. If only he could have known."* **[draft]** Its first *he* for SPARK (Part 4).
   - **The player's phrase: *"Good boy, SPARK!"* [locked; wording draft] (Chris's design).** The first time, SPARK complains: *"Come on, I'm not a dog!"* The player, sincere: *"No. You're way better than that."* It becomes an affectionate saying over time, and means most the last time, here at the end. Used sparingly: Level 1, maybe Level 4, and here. Chris: "We don't have to use it too much." Whether the last one comes after HALCYON's line or right after SPARK dies: **[open]**.
6. **The station survives whole.** It keeps its own power; the reactor can run again once heat no longer matters. Then the ending, in the vault.

### The count, and *"Minus one"* **[locked]**
- **What the count means:** the number is **residents**, everyone aboard, the player included: 2,184 at the start, 1,472 after the strike. A second line shows how many are **awake**: 1 (you). At the end the count doesn't change; *awake* goes back to 0.
- ***"One thousand four hundred and seventy-two. Minus one."*** (Chris's idea) HALCYON says it in **Level 5**, as she sends the Titan. *Minus one* is you: everyone she protects, except you. In Level 1 she withdraws your option to rest (*"I am withdrawing that option,"* kept); in Level 5 she stops counting you.

---

## 8. The ending **[locked]**

One ending, no choice: the player decided when they kept walking toward the transmitter. (Chris chose this over a "stay dark" option.)

1. Inside the vault, the player lies down in a pod. The game began with breaking out of one; it ends with choosing to get back in.
2. HALCYON, kindly now, using the line it said at every death: ***"There. Rest."*** Frost spreads over the glass.
3. Years later. Light sweeps across the glass. A human voice:
   > *"Engineer? …Can you hear me? Easy. You've been under a long time. We'd have come sooner, but the satellites shot down everything we sent up. Then two years ago, they just… stopped."*
   >
   > Player: ***"…Yeah. About that."***
   >
   > *Cut to black.*

The rescue concept and the last line are Chris's. **The rescue comes two or three years after the ending [locked]:** time for survivors to build a launch in a nuclear winter, short enough that the sleepers' loved ones are still waiting in their pods. The speech wording is **[draft]**.

---

## 9. Level 1 changes needed

- **Cold Storage:** propellant tanks, the iced crane, SPARK's warning and idea, HALCYON's *"Please do not do that."* with its plain warning about heat, the fireball.
- **Walk back:** *"It has been seen."*
- **Atrium:** the impact, the panels going dark, *"Seven hundred and twelve."*, SPARK's line, then the existing *"withdrawing that option"* line, the purge reframed as coolant, Bulwark Prime.
- **Player voice:** a first line in the cold open, then a few short lines through the level. Voice choice at New Game.
- **HULL ΔT readout** on wall screens, plus HALCYON's "elevated / very warm" lines.
- **Military-half hints:** the sealed military deck, the blank on the deck map, HALCYON's and SPARK's lines, still robots behind glass. (The "DECK 5 · ARCHIVE — SEALED" label goes; see Part 3.)
- **ACCESS DENIED, "ATTEMPTS TODAY: 31"** moved to the black command-section door: SPARK tries Briggs's expired badge there every day.
- **Fix the sleeper count screens:** *RESIDENTS IN CRYOSLEEP 2,184* contradicts *AWAKE 1*. Show residents (everyone aboard) and awake separately (Part 7, The count).
- **1,204 queued wake requests:** residents who asked to be woken "when it's safe." It never was.
- **No Earth anywhere.** The Spire Lift shows a glint against the stars.
- **End screen:** "LEVEL 2 — HYDROPONICS" (what it already says).
- **The Spire Lift:** relabel the decks to match Part 3; HALCYON kills the lift at Hydroponics (the start of Level 2).
- **Rename Okafor to Briggs** on the roster and crew log (`src/render/materials/atlas.ts`).
- **Recheck all on-screen text** (sleep-cycle screen, roster, sedation order, crew log, Halversen's note) against Part 2.

---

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
| The Lagos ticket | Chris dropped it once the family lived aboard. |
| Showing the vault's solar panels unfold | Chris: implied, not told. Then moot: the vault no longer detaches. |
| The cryo vault cutting loose as a lifeboat | The satellites go after the hot part, not the vault. Replaced by the command section detaching as a hot decoy. |
| A lifeboat of vault + Hydroponics, with the command section as a side module | Superseded the same day by the decoy. |
| The Archive (Level 5) as the first breach into the military half | Contradicts the hull being the only way in. The recording needs a new home. |
| *"It has been seen"* with nothing before it | Chris: makes no sense unless HALCYON has first warned that heat will be seen. Now the end of a chain of warnings. |
| HALCYON warning plainly in Level 1 (decision 30) | Replaced: the warning is cryptic the first time and plain on a replay. |
| The thaw fog blurring only the last day | Chris: covering everything and returning slowly lets the player discover their identity over time. |
| Changing the goal from "call Earth" to "stand them down" | Chris: until Earth is seen dead, the goal is both. |
| SPARK handing over Briggs's files on the hull | Moved to the end of Level 5, so HALCYON's turn can come there. |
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
73. **What SPARK and the player call HALCYON:** Chris leans *she*, perhaps shifting subtly from *it* over time, as HALCYON does for SPARK.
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

---

## 12. Where we left off: open questions

### Waiting on an answer
*None.* The story's structure is complete. What's left is dialogue (below) and decisions for the build.

### Dialogue to rewrite (Chris: settle later)
- HALCYON's turn on the hull (Part 4, Level 6), and its turning-point conversation after the reactor (Level 5).
- HALCYON's first warning in Level 1 (before *"It will be seen"*): reword.
- SPARK's confession (Level 2), the Level 4 memory and bonding scene, and HALCYON's turning point (Level 5).
- HALCYON's plain plea against bringing the reactor up (Level 5).
- HALCYON's varied lines as it sends more robots at high heat, and SPARK's witty heat lines (Part 6).
- The Level 1 atrium sequence (Part 7).
- The Level 5 → hull transition: HALCYON's first words in your helmet, then climbing out. Chris: "needs to be designed and thought through well."
- SPARK's last words and HALCYON's farewell, watched from the station's hull (Level 8).

### Decide during the build
- **Voice choice at New Game:** the two-voice approach and how it's presented.
- **Update board:** how the satellite update's progress is shown (screen, HUD or SPARK's voice).

### Dialogue still to write (beyond the list above)
- **Bulwark Prime's death line:** keep *"Noted."* or replace it.

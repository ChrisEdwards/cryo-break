# Level 2 script

**The source of truth for Level 2's story and every line in it.** Chris has been through all of it **[locked unless marked]**. What each room looks like and how it plays is in [rooms.md](rooms.md). The story rules for every level (who says what, how SPARK and HALCYON speak) are in [STORY.md](../STORY.md) Parts 4–6. The reasons behind this level are decisions 91–98 and 142–151 in [DECISIONS.md](../DECISIONS.md).

The elevator scene is recorded. Elsewhere, recorded lines are marked *recorded*.

## What the story does here

- **The confession.** SPARK names Chief Briggs, tells you his order (wake the Systems Engineer, get them to the transmitter) and admits he broke your pod on purpose. SPARK doesn't know why Briggs wanted it.
- **Exhilarating, with room for the dialogue.** Chris: not calm. Enemies are fine; traversal (climbs, the riser) carries the talk.
- **HALCYON's seed stock [locked]:** the garden is kept alive for the day everyone wakes. HALCYON has been planning a wake all along.
- **SPARK's home [locked]:** SPARK has tended the garden for eleven years. The confession happens where he lives.
- **The player and SPARK must never look careless about the sleepers.** A HALCYON line about people needing the water was cut for this. Draining the main harms no one: the sleepers don't use it, and the garden has its own pond.
- **What is watching for heat stays a secret** until Level 3's repair line.
- **Not approved:** the brainstorm idea that a distant station lights up and dies (*"That is why."*).
- SPARK calls HALCYON by name, or *it* where clear; never *she* before her turn.

## 1. The revelation, in the stranded lift car

**One skippable guided moment.** The first quiet since the strike: **Built** in [`lift-script.ts`](../../src/levels/hydroponics/lift-script.ts); timings in `T.strandedLift`. The car hangs dark in the shaft, emergency light only, no music; cables creak, frost forms on the glass. No window onto space (decision 143). Silence does most of the work. Chris: "very tactful and thought through VERY well."

- HALCYON: *"I have stopped the lift. It is cold where you are, Engineer. Rest there."*
- *Silence. The cables creak.*
- Player: *"SPARK… HALCYON said our fire was seen."*
- SPARK: *"Seen by who?"*
- Player: *"Not who. What. It looks for heat."*
- SPARK: *"How do you know?"*
- Player: *"…I just do."* (HALCYON never told them this. He's puzzled, not knowing: he built it and doesn't remember. Pays off at *"That's one of mine,"* Level 3)
- SPARK: *"…And I lit a fireball."*
- Player: *"We both did."* (shares it lightly; the full *"blood on our hands"* waits for Level 4)
- SPARK: *"Seven hundred and twelve people."*
- *Silence, three or four seconds.*
- Player: *"So if we run hot again, it could come back."*
- SPARK, steadying himself by being useful (no joke here): *"…Then we stay cold. Check your HUD. That's how hot we look from out there."* The heat meter appears: heat only, nothing about HALCYON. It already reads ELEVATED, from the fireball and the strike (`T.strandedLift.hull`).
- SPARK: *"Roof hatch. I'll light the way."*

**Staging**
- **The stop:** you are still climbing. The brake bites; the ropes and the guide rails ring out. Then black, then the battery lamp only.
- **SPARK is in the car with you, in view from the first frame** (Chris). In the dark his ring is the only thing you can see.
- **The eyes, in first person and never cutting:** the dark car and SPARK; to him when you say his name; both of you to the frost taking the glass on *"It looks for heat"*; back to him, close, on *"…And I lit a fireball."* On *"Seven hundred and twelve people"* he looks away, sinks, and his lamp dims.
- **Both silences** (3.4 s and 4 s) use `pause`, which counts from the end of the line before, so they hold at any speaking pace. The cables creak only while nobody speaks.
- **The meter arrives in the middle of the view** on *"Check your HUD."*: large, lit, flaring three times over a boot sound, then it flies to its place (`T.meterArrival`). With reduced motion it only fades. It plays once, after a skip too, and never after a restart.
- **The hatch:** on *"That's how hot we look…"* SPARK rises to the latch and the view goes up with him. Control returns on *"Roof hatch. I'll light the way."* He pops the latch from inside: a spark burst, the lid swings over, and he goes out through the hole ahead of you, his warm light falling back into the car. The score comes in on the latch.
- **The next line** (*"The Foundry's right above us…"*) waits until this one is over and you are on your way out.
- **A skip, a death or a restart** settles it once. `scripts/playtests/lift-scene.js` plays every case. `lift-spark.js` checks that SPARK stays in the car and in view.

## 2. Through the level

In play order. **Each line's trigger is in bold.**

- **Climbing out of the car** *(recorded, live)*. SPARK: *"The Foundry's right above us. Its freight lift has no motor, so HALCYON can't switch it off."* It starts as you leave the car, so it's over before the gun rack. From then until the nursery, the pause screen's objective starts with the goal: *Get up to the Foundry's freight lift.*
- **Picking up the Scatter-Blaster** *(recorded, live)*. SPARK: *"Scatter-Blaster. Get very close. And it runs hot. Big bang, big heat."* One line, so you know which gun he means (decision 178).
- **Stuck at the trolley gate,** about 4 seconds with it still shut and nobody talking *(recorded, live)*. SPARK: *"Pull the yellow lever. It releases the trolley gate."* Most players never need it.
- **The nursery's shutter lifts** *(recorded, live)*. SPARK: *"Shoot the blue canister. Freezing them keeps the heat down."* If another line is playing, it waits. Skipped once the room is clear.
- **The nursery,** as crawlers go down *(recorded, live)*. SPARK answers what you did, once for each way (decisions 210, 252):
  - Shattered while frozen: *"Frozen, then shattered. Do them all like that."*
  - Any other way: *"That one ran us hot. Freeze them first, then shatter them."*
- **The first time you see the Pollinators,** asleep on the seed trays or already in the air, and never before (Chris) *(recorded, live)*. SPARK: *"Pollinators. They swarm. Keep moving."* A crawler that is after you comes first. They wake when the last crawler falls; if you are looking at them, they lift off about a second into his line.
- **The Tower Hall, the Harvester's first swing** *(recorded, live)*. As you walk out from under the deck it swings along the front row of towers toward you. SPARK: *"Harvester. It climbs the towers. Look up."* It notices you about 2.6 s after he starts, or at once if you shoot or run in.
- **The first time you pass the heat threshold,** wherever that is, but never before the Harvester's entrance. HALCYON: *"You are running hot, Engineer. I am sending help."* Her squad lines rotate after that (below).
- **The pipe scene, a beat after the Tower Hall's last robot falls,** wherever you are *(recorded, live)*. One skippable guided moment with its own camera (decision 175). The first shot climbs the supply pipe with SPARK; the irrigation main it feeds rises to the Foundry, and it's full of water (decision 147).
  - SPARK: *"See that pipe? It goes straight up to the Foundry."*
  - Player: *"And the freight lift."*
  - SPARK: *"The one HALCYON can't switch off. So we climb the pipe."*
  - Player: *"It's full of water."*
  - SPARK: *"Yes, we need to drain it. There are two valves to turn."*
  - The second shot sinks into the pit, to SPARK's light on the keycard. SPARK: *"But the doors need a keycard. There's one down there."* (skipped if you already have it)
- **The ambush for the card is over** *(recorded, live)*. SPARK: *"That card opens both doors. Either way gets you to the valves."*
- **The garden door, if you walk up to it** after the pipe scene and before the return fight *(recorded, live)*. Optional.
  - Player: *"What about this door?"*
  - SPARK: *"The hatch is through there. It's warm inside, so I'm only opening it once."*
  - Player: *"What's in there?"*
  - SPARK: *"…You'll see."*
- **The Pump Hall.** As you enter, SPARK: *"There's the supply valve. Middle of the ice."* You shut it: the wheel clanks home, a beat of silence, then a rattle in the walls. SPARK: *"That's not water. Something's in the pipes."* The Eels.
- **After your first valve and its fight,** whichever valve it is. SPARK: *"One down. Coil vault next."* (or *"Pump hall next."*)
- **The Brine Gallery,** between the two valves. Seeing the crawlers in the bay, SPARK: *"Brine pipe, right above them. Hit the joint."* (skipped if you already have) After the fight he stops at a screen reading RESIDENTS 1,472, his lamp on the number:
  - SPARK: *"Fourteen seventy-two."* *(a beat)*
  - Player: *"Then that's how many we save."* Then quiet until the next room. (If you double back instead, it plays in the passage you take.)
- **The Coil Vault.** As you enter, SPARK: *"There's the drain valve. Bottom of the pit."* One crawler meets you on the way down. You turn it, the water goes roaring up the glass beside you and wakes the rest, and you fight your way out.
- **After your second valve and its fight** *(recorded, live)*. SPARK: *"That's both. Back to the tower hall."* In the Coil Vault, if you haven't been through the Jacket Lane yet: *"That's both. Don't go back, go up. Top door's a shortcut to the tower hall."* As he starts, a green **TOWER HALL** marker goes on the door that leads there, in either valve's room, until you are through it (decision 299).
- **The Jacket Lane and the Seed Archive:** no lines. A breather.
- **Back in the Tower Hall,** as the doors shut behind you and the last fight starts. HALCYON: *"There is no rest for you up there, Engineer."* When the last robot falls, SPARK: *"Pipe's empty. Door's open. Inside, quick, before the heat gets out."* It is a short skippable cut (`garden-door`): down the bridge past the empty pipe to the garden door, which lifts on *"Door's open."* It waits until nothing near you is still hunting. Then SPARK waits at the door under a green **GARDEN DOOR** marker until you go through. `scripts/playtests/garden-door.js` plays every case.

### Lines that can come at any time

**HALCYON's squad lines** *(recorded, live: `src/game/reinforce.ts`)*. The first squad always gets the locked line; then a rotation, never the same twice in a row. The *rising* and *climbing* lines play only when the heat really is rising (`trendK()`).
- First (locked): *"You are running hot, Engineer. I am sending help."*
- From Level 3 (locked): *"Please cool down, Engineer. I would rather send units than lose sleepers."* / *"Every degree you add is a risk to fourteen hundred people. More units are coming."*
- Approved for Level 2 (decision 144):
  - *"That heat is a signal. I am sending units before something else answers it."*
  - *"Your temperature is rising, Engineer. So is my response."*
  - *"You leave me no gentler treatment. More units are coming."*
  - *"Hull temperature climbing. Units dispatched."*

**SPARK's *"Cool it. Literally."*** [ ] The rules:
- *"Every time that gun runs hot, HALCYON sends more. Cool it. Literally."* His wit coming back.
- **Never before the 1,472 moment,** wherever that plays. Only a squad sent after it can earn the line.
- In the first quiet gap after that squad is dispatched.
- Only when a snapshot of `blame()` taken at dispatch (`game.director.lastDispatch.blame`) shows it really was a gun. Otherwise it could blame a blast, a wreck or coolant.
- A player who stays cold never earns a squad and never needs the line.

**HALCYON on cold kills** [ ] *"At least that one made no heat."* / *"Hull temperature unchanged."* Rare: on a Cryo-Break, at least ~3 minutes apart, never in a fight's opening seconds.

**SPARK as the manual** [ ] A short tip the first time each thing appears: the meter, ladders, the hand lever, the room's cold. Each tip has a `valid()` check. These tips aren't written yet.

## 3. The garden

**On the upper terrace, as the garden opens in front of you.** SPARK, quieter: *"Welcome to my place. I've watered these plants for years. Terrible listeners."* (a joke that stands on its own)

**A breath later, as he sets off down the walk, to your right.** SPARK: *"My dock's across the pond. Come on over."* A green HUD marker labelled SPARK rides on him until you join him. He leads you down the terraces, about 10 m ahead, and waits facing you when you stop. Jump down to the ground and he flies straight to his dock instead (decision 303).

**Right after that, wherever you are,** over the PA. HALCYON: *"Please be careful in here, Engineer. It is for the day they wake."* **Every player hears it:** it shows she has always planned to wake them.

- [x] HALCYON's line comes after SPARK's invitation and must land before the confession, with room around it. The confession waits until hers has finished and a beat has passed, however soon you reach the dock.
- [x] **For a lost player, once each** (decision 212): at the foot of the main, still shut, SPARK says *"Not yet. Come see me first."* After 15 s on the ground without getting nearer to his dock: *"Over here, Engineer. Across the pond."*
- [x] Arriving is not a guided moment: you take in the view from the upper terrace yourself.

## 4. The confession, at SPARK's dock

**One skippable guided moment,** in the quiet stretch after the last fight. The view settles on SPARK docking.

- SPARK: *"Engineer. I have to tell you something. Your pod didn't fail. I broke it."*
- Player: *"…You what?"*
- SPARK: *"All those people died because of my idea. I'm not lying to you on top of that."*
- SPARK: *"Chief Briggs gave me one last order: 'Wake the Systems Engineer. Get them to the transmitter.' Then HALCYON put him under."*
- Player: *"You could have killed me."*
- SPARK: *"HALCYON keeps every pod locked. But if one breaks, it has to wake you. It won't let you die."*
- SPARK: *"Eleven years I tried everything else. …I'm sorry."*
- Player: *"Briggs. …Big man. Terrible coffee. …I remember that much."* (the first memory)
- Player: *"Why me?"* — SPARK: *"He never said. Just that you'd know what to do."* — Player: *"…I don't."*
- SPARK, after a breath: *"Maybe it'll come to you. …Come on. The pipe's empty."* On *"Come on"* he looks round at the main and the view follows him (decision 213).

**Staging**
- [x] **Quiet first:** no squads, projectiles cleared, and a safe garden checkpoint saved explicitly.
- [x] **SPARK's optic** dims and turns away on *"I broke it"*, and comes back on *"I'm sorry."*
- [x] **On *"Terrible coffee"*** the sound thins for a beat, the way memories surface (STORY.md Part 4).
- [x] **The scene ends on the way out:** the view lands on the main, its light comes up and its guard drops clear of the first ladder, then you have control. From *"Come on"* the confession counts as told, so dying in the last seconds doesn't replay it.
- [x] **Length:** about 73 s at normal subtitle pace with its pauses, and about 63 s by the recordings. Its own `maxHold` is in `T.heart`.

## 5. The plan, and its cost

The end of the level. Why the route goes *up* when the transmitter is at the bottom, and the moral choice laid out but not yet made: a real person weighs it and puts off deciding until they must. The decision itself is made in Level 5, at the reactor.

**It plays in the water tank, not at the dock** (decision 158). After *"The pipe's empty"* nobody speaks: you walk to the pipe and climb out through the leaves in silence, so the confession can sink in. Then the Eels. **The plan starts in the quiet after that fight.** Its first three lines are a guided moment (decision 215); the rest is told while you work your way up to the top hatch.

- **The last Eel is down, and a beat has passed. Letterboxed:** SPARK comes to you, and on *"at the top of the station"* he flies up toward the hatch, the lamps waking behind him and the view following.
  - SPARK: *"The transmitter has no power. Only the reactor can charge it. And that's at the top of the station."*
  - Player: *"The reactor. Aren't we trying to avoid heat?"*
  - SPARK: *"I know. But it's as far from the sleepers as you can get."*
- **On the way up to the hatch,** where he waits.
  - Player: *"And if we do nothing?"*
  - SPARK: *"Then they never wake up."*
- **With both hands on the hatch's wheel.**
  - Player: *"…Get us there. We decide when we see it."*
- **The hatch is open.**
  - SPARK: *"Up the pipe, then. Climb."* The last climb is silent.
- No joke here.

**Staging**
- [x] **No lines during the Eel fight.**
- [x] **The lines follow on from each other.** If you dawdle, they don't wait for you to reach the next spot. If you rush, nothing waits for them: the letterbox has taken the long lines, so the rest fit the run up and the turn of the wheel.
- [x] **A checkpoint on entering the tank,** so dying to the Eels never replays the confession.
- [x] **The last latch that ends the level** waits for SPARK's final line. Then a fade and the level report.

## Timings to watch

*Subtitle* is the game's reading time. *Voiced* is an estimate from how our recorded lines run (11–21% shorter than subtitles). Both leave out authored pauses.

| Scene | Subtitle | Voiced | What covers it |
|---|---|---|---|
| Elevator | 66 s, with its silences | 57 s, with its silences (measured from the recordings) | nothing: you are held |
| Welcome, invitation and HALCYON's garden line | about 16 s | about 14 s | about 10 s: 107 m from the garden door to the dock, at a full run |
| Confession | about 61 s | about 50 s | nothing: you are held |
| Silence | – | – | about 13 s: 46 m to the pipe, then a 26 m climb |
| Plan, in the tank | about 31 s | about 24 s | you are held for the first three lines (about 15 s); then about 66 m up round the tank, and the hatch wheel |

**A player who runs straight for the hatch** gets there 7 s after control returns, with *"Then they never wake up"* already said. One who skips the letterbox standing at the hatch hears the last lines on the climb instead; the ending waits for them.

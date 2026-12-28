# General (Not Level or Room Specific):
- [ ] {taste=HIGH} ON-HOLD: REQUIRES DISCUSSION: Exterior reference for Aegis-9: generate a textured image of the whole station's outside with an image model (start from `docs/img/station-schematic.png` and `docs/STORY.md` Part 3), then turn it into a textured 3D model. Uses: the little model of the station in the player's quarters (Level 4), and modelling the hull levels (6 and 8). Level 6 needs: the reactor boom with its enclosed tram tube; the station's main body much wider than the boom, hiding Earth; Habitation narrower than the Foundry, so the Foundry's rim is a ridge you climb over to see Earth all at once (`docs/STORY.md`, Level 6 script).
- [x] When the engineer speaks, it is hard to hear him. Not enough treble or not enough volume. Its very hard to. hear.
- [x] The gloves and sleeves of the space suit when climbing or useing switches looks grey with pink lettering. It should be black with red lettering. Fix it.
- [x] The player's hands have fingers in contorted positions when climbing or turning wheels. This needs fixed.
- [x] The ladder climb  shouldn't need an overlay of the keys to press showing you how to climb. Remove it. its too distracting. Its intuitive and unnecessary. Remove it.
- [x] Make the loading screen be a progress bar so you know how much needs downloaded and what percentage you are done towards being ready to play. If it tracks a download..show how many mb downloded vs total. Otherwise show percentage complete. I want the user to know what is happening.
- [x] The overcharge shield is useless because it always ticks down once you get it. Have it only go down when you get hit.
- [x] I could not get the game to load on my son's windows machine. I tried opera, and it loaded, but you couldn;'t click the start button or anythig...browser completely froze. Chrome never got fully loaded and the browser froze. I am hoping the loading screen progress bar tells me why. But if there is anything obvious we need to do for windows compatibility, lets do it. His machine has 32GB RAM, and a RTX 3060 w/ 12GB VRAM.
- [x] When swinging the wrench, it should swing the moment you let off the attack button. It doesnt do that right now due to the hold mechanic. If you let off early, it should swing it.
- [ ] The Player's arms look a little small when pulling the lever on the crane in the cold storage on level 1. Make sure he looks muscular and the arms look healthy. (Some angles of approach do..some don't). May want to check other scenarios where arms are shown.

# Level: 1
## Room: Wake Room
- [x] In the pod, there is a yellow bar in the lower left of the field of view that should not be there. 

## Room: Thaw Corridor
- [x] SPARK's "frozen" lines run together and never finish (each is cut off once its advice goes stale). **Agreed:** two short lines that always finish.
  - Shutter opens: *"Coolant canister. Shoot it."* After the first shatter: *"Frozen alloy shatters. Remember that."* (recorded).
  - *"It's frozen — one hard hit and it shatters!"* plays only if a frozen robot is left alone for about 2 s.

## Room: Atrium
- [x] When I kill bulwark prime, he doesn't explode anymore. Just stands there dark.
- [x] There is a bench across the door to the med bay.
- [x] When trying to walk into the med bay, I fell off the map and had to be respawned. (Had the same problem in the door to the cold storage. Check all doors)ust put in a pause as if she's thinking and coming to a conclusion.

## Room: Med Deck
- [ ] 

## Room: Cold Storage
- [x] The walkers (three legged things?) used to shoot a lazer at you. Now they don't I thought the lazer effect was cool. I never see it anymore.
- [x] When near the crane control station, it lets you press E when you are all the way behind it on the left or right, and the E key doesn't work. It should either not let you press it when behind the face (plane) of the panel, or move you in front of it if it lets you press E there.
- [x] When my son passed the panel  and was to the left of the crane control panel and slightly behind it, his character got totally stuck and could not move. Jumping, using boost, nothing worked. We had to restart. Please fix.
- [x] **Agreed:** cut *"No. You're way better than that."* The exchange ends on *"Come on, I'm not a dog!"* The Level 4 reply becomes *"The best."* (`docs/STORY.md`).

## Room: Atrium (after Cold Storage)
- [x] Need a little bit more of a pause between halcyons line that they will not wake, and then the line "you have been given every opportunity to rest... " give it 2.5 - 3 seconds to make it look like she was thinking, and decided the engineer is a threat. Don't change the line, just give it a pause so it looks like she is thinking and reaching a conclusion.
- [x] Doors should not show the feedback that they are sealed unless you walk forward into them as if you are trying to go through then. I have the message in the atrium in the middle of a fight when I back up to a door. It's distracting. Fix it everywhere. The user must show intent to walk thru it before showing the message
- [x] Too easy to kill Bulwark Prime by freezing him with the wrench (charged hits re-freeze him forever, through his shields, and skip phases 2 and 3). **Agreed design:**
  - Shields up: a charged wrench hit smashes one segment and doesn't freeze him. Guns still break segments too. A broken segment never comes back.
  - Shields down: a charged hit freezes him. The next heavy hit explodes the ice: about a third of his health, a big piece of armour gone, and the blast throws the player back several metres (no damage, full air control).
  - He breaks loose and comes straight at you, faster. Another freeze has to be earned the same way. The third shatter kills him. Armour shows progress: plated, stripped, bare glowing reactor.
  - One coolant canister bursting on him freezes him even with shields up. Guns alone can still kill him, slower.
  - Every phase must happen, however he is fought. Tune the throw by playtest: exciting, not annoying.

## Room: Spire Lift
- [x] Should use the "E" key to interact with and start the lift...just like other interactions in the game. Rather than starting on its own. True for all lifts.\
- [x] Text runs off the sign in the spire lift. I think this only occurs in the Chrome browser on Windows and Steam OS
- [x] The readout on the lift controls is too high on the controller. I think this only occurs in the Chrome browser on Windows and Steam OS.

# Level 2: Hydroponics
- [x] The background graphic for level 2 when you start loading is horrible...pixellated. (Same for level 3) It only shows for a moment when you choose to continue to that level.

## Room: Spire Shaft
- [x] Spark should be inside the lift with the player, not outside the hatch. He starts talking from outside the hatch. Not sure why.
- [x] When spark adds the heat meter to your hud, it needs to glow or flash so it draws attention to it. Its easy to miss otherwise.

## Room: Quarantine
- [ ] 
  
## Room: Nursery
- [x] DISCUSS: When entering, spark tells you to shoot the cannister to freeze the crawler. But you just got the scatter blaster and that shot both freezes and kills (cryo break) the crawler. The line "freeze them, don't burn them" is kindof strange. I think he should tell you that shooting those lowers the temperature, and freezing a robot and killing it with cryo-break is even lower temp... Thats the goal...make it plain.
- [x] In the nursery, there are plants growing where the lights should be... Overhead. Wierd.
- [x] New Nursery lines. **Agreed direction** (Chris: say "keeps the heat down"):
  - Shutter lifts: *"Shoot the blue canister. Freezing them keeps the heat down."*
  - First crawler shattered: *"Frozen, then shattered. Do them all like that."*
  - First crawler killed hot: *"That one ran us hot. Freeze them first, then shatter them."*

## Room: Tower Hall
- [x] When leaving the tower hall and going to the pump room, the brinne suppy and feed pipes go int a corner in that hall and just end where there should be an elbow joint joining them.
- [x] The stairwell with the entrance under it has rails that cross into the walkway. (This may already be fixed)
- [x] The channel has pipes in it that terminate mid-air. Not realistic.
- [x] When spark says the pipe's empty and tells you to go through the door, its not clear which door. Maybe it needs another letterbox showing the door open so you know. And maybe tag it on the hud like when spark calls you to his desk.
- [ ] Need to finish skinning the monkey creature in the . It's not done and needs improvement.
- [x] **Agreed: SPARK introduces new creatures; no name cards or pop-ups.** One short line, the first time only: its name and the one thing to know, before it attacks, while you can see it. Only for a robot that fights in a new way.
  - Harvester, seen swinging across the Tower Hall before it notices you: *"Harvester. It climbs the towers. Look up."* 
  - Pollinators, as the swarm stirs in the Nursery: *"Pollinators. They swarm. Keep moving."*
  - The Eel and the Titan stay as they are.

## Room: Pump Hall
- [x] Fix the gap and overlapping railing where the left-hand ramp from Tower Hall meets the Pump Hall platform.
- [x] The ice breaks on a timer behind your back, so nobody sees it. **Agreed design: it breaks once, under whoever crosses it first, and you always see it.**
  - Turn the supply wheel round so you work it from the north side, facing south: the ice is then in view just to the right of the wheel. (Now you face north with the ice behind you.)
  - Move the south-east pipe mouth about 20 m west, to the far side of the ice (near x 161, z -46). The first Eel bursts from it after the valve shuts and comes at you across the ice.
  - White cracks race out under it, the ice sags, then it all gives way. The Eel drops to the shelf and lies stunned: free shots from the edge. As a backup it rears at the ice's edge until you are looking.
  - A pickup in the middle of the ice tempts the player out. Cross it first and the cracks give about half a second to run before you fall through (no damage). If the ice has already gone, the Eel comes round another way.
  - Check: the wheel's pedestal doesn't hide the ice, the moved pipe leaves the south rim route open, and the room still works entered from the gallery.

## Room: Brine Gallery
- [x] After hitting the brine pipe, the residue on the ground expands and contracts...over and over again. odd. Probably shouldn't do that.
- [x] **Agreed:** the Brine Gallery exchange becomes SPARK, his lamp on the number: *"Fourteen seventy-two."* (a beat) Player: *"Then that's how many we save."* Cut *"My last idea was fire"* and *"This one's water"*.

## Room: Coil Vault
- [x] The bottom of the vault is wasted. **Agreed design: the drain valve moves to the bottom of the pit,** straight down the pipe it is already on. Still just two valves to turn.
  - You see it below you, lit amber, as you come in by either door. SPARK: *"There's the drain valve. Bottom of the pit."* [to record; replaces "Up on the landing."]
  - Drop in or take a ramp. The crawler over the pit can still be frozen from above so it falls and shatters.
  - Turning the wheel sends the water roaring away beside you and wakes the last crawlers: you fight your way up and out.
  - The middle landing becomes the way to the Jacket Lane and a place to shoot from. Update the objectives, the routes in `playtest.json` and `docs/level-2/`.

## Room: Jacket Lane
- [ ] 

## Room: The Heart
- [x] DISCUSS: After the line "I don't" I think spark needs to tell the player somehing like "We'll the pipe is empty. Let's get moving and maybe it will come to you." 
- [x] There are plants growing in the path on the way down to spark's dock. There are two areas plants are growing there, and one tree.
- [x] If you walk under the path (from where the pool is, walk back under the spiral path) You can see through it loking up. You can also see the underside of the plants  Maybe wall that area off, or put something to shield you seeing that.

## Room: Water Tank
- [x] DISCUSS: The talking runs into trying to exit. Need to maybe letterbox a part of it so you don't try to exit too fast. Remove the code that slows down the lever to finish the dialog, since it's no longer needed after this fix.
- [x] The lever to open the hatch is unrealistic since the hath has a turn valve on it. Remove the lever and have the player turn the wheel on the hatch instead to exit. That's far more intuitive. 

# Level: 3. Foundry
- [ ] Build the redesign, checkerboard first: [units](docs/level-3/blockout.md), [design](docs/level-3/README.md), [map](https://chrisedwards.github.io/cryo-break/level-3-map.html).
- [ ] {taste=HIGH} Foundry fight music: too repetitive, and the wrong style in the Repair Line. **Agreed design** (use the `music` skill):
  - **Built, waiting for Chris's ears:** pick a version. Play the Casting Floor at `?level=foundry-refit` and again with `&battle=2`, or play `public/music/forge_battle.mp3` and `forge_battle_2.mp3`.
  - Delete `forge_fight_2` (172 BPM drum and bass).
  - `forge`, the epic track Chris likes, keeps playing through small fights, the Repair Line included. Only the Casting Floor and the Titan get their own music.
  - A new Casting Floor track: a battle version of `forge`, same tempo and four-note tune, heavier drums and guitars, in contrasting sections. Make two versions for Chris to choose between by ear.
  - A fight never restarts its track from the top (`recorded.ts` does after 60 s of quiet): it picks up at a section not just heard.
  - When only one or two robots are left, the epic track comes back.

## Room: Quench Channel
- [x] I think Spark needs to say something when you eneter the level. Like what is our goal here? Mayber something like "This leads to the control room where we can see the lift" or something. Let;'s discuss. 
- [x] The line "That pipe's full of coolant" is too late. By the time he says it, the robots are walking towards me and out of range of the coolant.
- [x] The "pipe's full of coolant" line is a bit too early now. I can shoot the pipe, but there are enemies in front of that. By the time I take care of them, the froze ones are thawed. Need to maybe swap the coolant pipe to be first, or put more distance between them. They can't charge from under the pipe though till I can shoot it. I think swapping makes sense.
- [x] The "your absolutely right" line is too emphatic. And I think it needs to be away from action in a quiet area...so it seems random.
- [ ] THe basket you start off next to looks like water is spraying off it. I don't know why. Remove the water. Just make it frosted over.

## Room: Control Room
- [x] The two lines don't flow well together. Spark showes the lift, then talks about the titan.  Maybe we need to reverse them. Plus, the titan line ends and the letterbox stays for quite a while with no dialog while the titan walks into the dock. Odd waste of time.

## Room: Repair Line
- [x] The fast drumbeat fight music goes: see the Foundry fight music item at the top of this level.
- [ ] When picking up the amber keycard, spark should say something like. THat's it, the key to the lift....or something like that.

## Room: Tool Crib
- [x] The hot gun cold gun line doesn't work because we haven't seen that hot breings more company yet. If that happens in the room before, then this line would make sense. otherwise we need another line.
- [ ] The sound the quench gun makes is lame. Make it sound awesome, not like "boop".

## Room: Casting Floor (first entry)
- [x] The music during attacking is too monotonous...just repeats forever. Need a longer track with more variation.
- [x] I shot a drone with the quench gun and it turned white but kept flying around shooting. Is that supposed to happen? Seemed wrong.
- [ ] The fight music is still far too repetitive over a long fight: see the Foundry fight music item at the top of this level. The epic music between fights is great: keep it.

## Room: The Last Bay
- [x] The eyeball on the satellite looks creepy. I don't think its really part of the story. We can remove it and make it look like a satellite again.
- [x] It looked like the amber keycard was right in front of the amber door. That makes no sense. WHy have a keycard then. Keycards should be something you need to find, not something you just get on the way or right in front of the door.
- [x] The sign about the satellite is unrealistic. And I have no idea what the little person picture is for. No. Maybe a piece of paper or a screen nearby has details about the satellite beind in for repair or whatever. Not a big sign. Thats too obviously not real.

## Room: Casting Floor (Titan fight)
- [x] I think its too easy to freeze the Titan. Make it take 2 or 3 hits with the go to freeze him. 
- [x] The Volt Lance needs to show an impact when it hits something. Right now, it always looks like you miss. There is no impact so I often think its not even working. Fix this. Make it amazing...Juice it up!
- [x] {taste=HIGH} The Titan is still a little easy: the quench gun can freeze him before he reaches you. **Agreed design: a one-shot quench gun with a reload.**
  - One canister at a time, about 1.5 s to reload (it fires every 0.65 s now). Still three canisters to freeze the Titan, one for a robot.
  - It reloads by itself and never slows the player: run, jump and dash at full speed. Switching guns is always allowed; the reload time keeps counting while it is away, and switching never shortens it.
  - Motion: the gun kicks and the breech drops open with cold vapour; the spent canister pops out frosted white and clatters on the floor; the left hand brings up a fresh one trailing mist and shoves it in; a flick of the wrist snaps it shut and the coils light up.
  - Quality bar: top notch, with great sound for every beat (kick, vapour, clatter, shove, heavy clunk, coils). Study BioShock's grenade launcher for overall weight and roughness only. The mechanism, poses, timing, model and sounds must be our own: copy nothing.
  - Time the Casting Floor fight before and after, so ordinary fights don't drag. Check that the charged wrench (still freezes the Titan in one hit) doesn't become the shortcut.
- [x] On the Titan, a charged wrench blow counts as one canister of the three (it was a shortcut: 49–70 s with the wrench alone).


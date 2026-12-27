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

# Level: 1
## Room: Wake Room
- [ ] 

## Room: Atrium
- [x] When I kill bulwark prime, he doesn't explode anymore. Just stands there dark.
- [x] There is a bench across the door to the med bay.
- [x] When trying to walk into the med bay, I fell off the map and had to be respawned. (Had the same problem in the door to the cold storage. Check all doors)

## Room: Med Deck
- [ ] 

## Room: Cold Storage
- [x] The walkers (three legged things?) used to shoot a lazer at you. Now they don't I thought the lazer effect was cool. I never see it anymore.
- [x] When near the crane control station, it lets you press E when you are all the way behind it on the left or right, and the E key doesn't work. It should either not let you press it when behind the face (plane) of the panel, or move you in front of it if it lets you press E there.
- [x] When my son passed the panel  and was to the left of the crane control panel and slightly behind it, his character got totally stuck and could not move. Jumping, using boost, nothing worked. We had to restart. Please fix.

# Level 2: Hydroponics
- [x] The background graphic for level 2 when you start loading is horrible...pixellated. (Same for level 3) It only shows for a moment when you choose to continue to that level.

## Room: Spire Shaft
- [x] Spark should be inside the lift with the player, not outside the hatch. He starts talking from outside the hatch. Not sure why.
- [x] When spark adds the heat meter to your hud, it needs to glow or flash so it draws attention to it. Its easy to miss otherwise.

## Room: Quarantine
- [ ] 
  
## Room: Nursery
- [x] DISCUSS: When entering, spark tells you to shoot the cannister to freeze the crawler. But you just got the scatter blaster and that shot both freezes and kills (cryo break) the crawler. The line "freeze them, don't burn them" is kindof strange. I think he should tell you that shooting those lowers the temperature, and freezing a robot and killing it with cryo-break is even lower temp... Thats the goal...make it plain.

## Room: Tower Hall
- [x] When leaving the tower hall and going to the pump room, the brinne suppy and feed pipes go int a corner in that hall and just end where there should be an elbow joint joining them.
- [x] The stairwell with the entrance under it has rails that cross into the walkway. (This may already be fixed)
- [x] The channel has pipes in it that terminate mid-air. Not realistic.
- [x] When spark says the pipe's empty and tells you to go through the door, its not clear which door. Maybe it needs another letterbox showing the door open so you know. And maybe tag it on the hud like when spark calls you to his desk.

## Room: Pump Hall
- [x] Fix the gap and overlapping railing where the left-hand ramp from Tower Hall meets the Pump Hall platform.
- [ ] DISCUSS: The ice breaking through to the bottom floor does not work as planned. It was supposed to break when the player or enemy crossed it. It just falls on its own whenyou turn the valve now, and you can't even see it happen. Let's discuss how to make this useful adn visible.

## Room: Brine Gallery
- [x] After hitting the brine pipe, the residue on the ground expands and contracts...over and over again. odd. Probably shouldn't do that.
- [ ] DISCUSS: The lines "My last idea was fire" and "this one's water" are not very good. We need to consider changing them.

## Room: Coil Vault
- [ ] DISCUSS: There is no reason to go into the bottom of the coil vault. The area is wasted. We should discuss how to requires something down there.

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
- [ ] {taste=HIGH} THIS NEEDS DISCUSSION. SKIP FOR NOW: Foundry Level: The music on this level is not as good as the music in level 1. Locate the prompt used to generate the level 1 music, what i liked and didn't like, and add that information (style info, and whatever context is needed to generate music for this game) to a genrate music skill in this repo. Then use that skill to generate a new track for level 2. Make sure it is not too repetetive. It needs to keep being interesting for the duration of the level, or maybe there can be more than one track, just not one for every single room as that changd too frequently. use your better judgement. Include this in the skill. (we may even be able to repurpose some of the level 1 tracks since there are so many of them.) I level 1, I like the intro track at the beginning, then transition to a new one when you walk into the atrium. Keep th atrium music for the whole level after that...except for attacks where music changes, and maybe when the purge protocol runs...if that is a different track. Not sure.

## Room: Repair Line
- [ ] 

## Room: Forge
- [ ] {taste=HIGH} DISCUSS: Foundry Level: When I was fighting the titan, at one point my screen was stuck zooming in and out. This was the tearing off of the roof. It needs cleaned up and made better. We can do this when we extract that part of the level out to the reactor level.

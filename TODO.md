# General (Not Level or Room Specific):
- [x] {taste=LOW} The objects in the game don't have shadows under them. I think all the props should cast shadows.
- [ ] {taste=HIGH} ON-HOLD: REQUIRES DISCUSSION: Exterior reference for Aegis-9: generate a textured image of the whole station's outside with an image model (start from `docs/img/station-schematic.png` and `docs/STORY.md` Part 3), then turn it into a textured 3D model. Uses: the little model of the station in the player's quarters (Level 4), and modelling the hull levels (6 and 8). Level 6 needs: the reactor boom with its enclosed tram tube; the station's main body much wider than the boom, hiding Earth; Habitation narrower than the Foundry, so the Foundry's rim is a ridge you climb over to see Earth all at once (`docs/STORY.md`, Level 6 script).
- [x] {taste=HIGH} When holding the wrench attack so it will freeze an enemy, its hard to tell when it is ready to freeze them. Maybe there needs to be a bar that fills across the bottom middle of the screen to show it charging up and flash and make a sound when its charged. Consider how popular games do this and use the best-of-breed approach.

# Level: 1
## Room: Wake Room
- [x] {taste=LOW} Add the ability to skip the intro guided section by holding spacebar.

## Room: Atrium
- [x] {taste=HIGH} In the atrium, when the satellite hits, It slides the player over to the right, and its not clear what happend. I think it could be more visually dramatic. should hacyon say something to preface it? "Incoming, brace for impact?". Would that work with the rest of the story?
- [x] {taste=HIGH} In the atrium, when the smoke is on the ground, it doesn't look convincing. Use best-of-breed game development practices to make this look realistic and immersive. aaa-level quality!!!
- [x] {taste=LOW} I was stuck in the atrium after lockdown and thought I could't get out. Then I realized there was a crawler in the bottom under the fog. Make them a little more aggressive so they aren't staying hidden. I know we fixed one issue where some bots would get stuck at the bottom of stairs. So this may be fixed. I am not sure if it applied tot he crawler though.
- [x] {taste=HIGH} Bulwark Prime looks smaller than it used to. Especially when it goes to the bottom of the sunken floor, it looks tiny. It says it a heavy security frame, but it looks puny down there. Needs fixed.
- [x] {taste=LOW} When I tried to leave on the lift, it said the room was locked down...like an error and I wasn't allowed toleave, but it let me leave.
- [x] {taste=LOW} I was backed up against one of the bridges in the depression in the atrium when I killed Bulwark Prime. Then I was stuck there and could not move. I tried jumping, and using the jet pack. And nothing.

## Room: Med Deck
- [x] {taste=LOW} I should be able to jump off the top level of the med deck, but I can't..its too close to the ceiling. As a general rule, allow jumping off railings and don;'t put them so close to the ceiling that the player can't jump off. (same problem happens at the top of the hydropnics level right above the scatter blaster...you can't jusmp off unless you move to where the ceiling is higher.)

## Room: Cold Storage
- [x] {taste=LOW} DISCUSSION: The ramp up to the second level of the crane room should be moved back against the wall. Its odd sticking out over the ice. May need to make the room a little wider or move it against the opposite (left) wall. 
- [x] {taste=LOW} Only put 4 pylons coming down and have them on the outside of the ice. This follows the principle of flow in play. Less clutter. use aaa-implement skill to ensure high quality. This probably needs done with the above todo that moves the ramp to ensure there is enough room otherwise we need to make the room bigger.
- [x] {taste=HIGH} Add a lot more icicles and frozen ice to the rail the crane is on...and on the crane. Its not apparent visually that its frozen. The thaw when the fireball hits should be very apparnet...icicles fall, ice melts and drips down. Very visual.
- [x] {taste=HIGH} When the crane tries to move and is still stuck, have it jiggle and have sparks come down from the wheels on the track and have it make a proper sound when it can't move.
- [x] The Yeah it worked, good boy spark didn't even sound like the same voice as player. Needs fixed.
- [x] {taste=LOW} When you trigger the crane to come back, have it turn the camera so you see it come back, like it did when it was stuck. 
- [x] {taste=LOW} When trying to trigger the crane, use the E key to do so, just like the yellow lever and valves in level 2. This is the new "use" mechanic.
- [x] It is too hard to engage the crane. If hyou get right up on the control box, the interact E doesn;t show. Make it show when you are close too. And make the interact notification much bigger and obvious everywhere it is used. its too small and very hard to notice.

# Level 2: Hydroponics
## Room: Tower Hall
- [x] {taste=LOW} In the tower hall, several of the elevated walkways have parts you could fall off of. They should have railing, or be against the wall so there is no crack between the wall and the walkway you could fall into.
- [x] {taste=HIGH} DISCUSS: The line about the pipe makes no sense because it fires when you exit the tower hall, and you can't see it. I think that line needs to fire with a letterbox focusing on it sometime after entering the room when it is in your sight line. But I also think that the tower hall should have more to do before you can exit the room. You kill 3 robots and the doors open. Maybe you need a keycard and its hidden somewhere in the room (maybe at the bottom underneath the ramp). Then that opens both left and right doors to the loop. Let's discuss. Also, the dialog needs to explain what you are supposed to do and WHY. You want to crawl out the pipe, but you can't till you drain the water from it. You are crawling out the water pipe to get to the Foundry level so you can catch the lift with the counterweight that Halcyon can't turn off. If we need to simplify this so there is less to explain, let's do that.
- [x] {taste=LOW} In the channel under the tower hall, the right wall is black and not textured. (I think). It needs texture. Plus you can walk through part of it.
- [x] {taste=LOW} When narrating the pipe in the tower hall, you can see spark hovering by the pipe. He should not be there. take him out of that scene. It shows the pipe, and spark should just narrate, not fly by the pipe.

## Room: Spire Shaft
- [x] {taste=LOW} When climbing out of the lift, its odd that the emergency exit says hydroponics. Have the main door have hydroponics written above it in stenciled lettering on it like a service label. I am talking about inside the elevator doors. the existing hydroponics label be "service entrance" stenciled, not the clean label it has now that looks like a main sign for the outside.
- [x] {taste=LOW} When the level starts, spark's narration that he added something to my hud does not have a recorded line. It needs recorded.

## Room: Quarantine
- [x] {taste=LOW} When spark says to pull the yellow lever in the quarantine room, if you do, it cuts off the line as he's speaking it. You can let the talking finish.
- [x] {taste=HIGH} When you pull the yellow lever in the quarantine room, it would be nice to have a sound that goes along with it that makes it clear that the door opened. Its a very weak sound right now, so it feel almost silent and disconnected from the crank and door opening. There should be two overlapping sounds: one for the crank, and one for the door.
- [x] {taste=LOW} Also, its a bit hard to get in position to pull the yellow lever in the quarantine room. Make it easier to be in range of it so its not so hard to locate it. You should only need to be near it..not super close. I have a hard time positioning myself to get the prompt to show up to pull it.
- [x] {taste=HIGH} DISCUSS: When you pull the yellow lever in the quarantine room, the player's arm looks really bad and you can see the end of the arm, like its cut off. This is a bigger problem of realism in the arms. I think we need to discuss this and I need to generate reference images. The arm looks like a robot arm right now. It should look like a human arm with the glove and suit the player is wearing.
- [x] {taste=LOW} After pulling the yellow lever in the quarantine room, the room past it has handrails that go through the concrete wall.
- [x] {taste=HIGH} DISCUSS: The Big Bang Big heat line is so long after you get the scatter blaster, that you have no idea it is talking about the scatter blaster. Needs to be right after the line about it when you pick it up. But that runs into the line for pulling the lever. Maybe we need to discuss whether the room needs to be bigger. I don't really like the tiny nursery room anyhow. Save this till after a discussion.
  
## Room: Nursery
- [x] {taste=HIGH} DISCUSS: The lines teaching you to shoot the cold cannister then kill the enemy in the nursery, overlap each other if you go fast. I think this may go towards making the nursery bigger. 

## Room: Pump Hall
- [x] {taste=HIGH} When turning the valve, there needs to be some sound of the turning valve, and the effect on the water that is loud and appropriate for what you are doing. In the pump hall it should sound like turning off a running water spigot. Where as it closes it starts to hiss and then cuts off. I don't know what that sounds like for a huge pipe.

## Room: Coil Vault
- [x] {taste=HIGH} When turning the valve, there needs to be some sound of the turning valve, and the effect on the water that is loud and appropriate for what you are doing. When this one is turned, I think it opens the drain and you should hear water rushing out.

## Room: Jacket Lane
- [x] {taste=HIGH} DISCUSS: When going through this room, you currently hear dripping of water. This is fine if that is not intended to be the sound of the pipe. The soudn of the pipe should change based on what is happening in that pipe due to the position of the valves. We shoudl discuss what that pipe does, and thus determine what the sound should be for each state of the valves.

# Level: 3. Foundry
- [ ] {taste=HIGH} THIS NEEDS DISCUSSION. SKIP FOR NOW: Foundry Level: The music on this level is not as good as the music in level 1. Locate the prompt used to generate the level 1 music, what i liked and didn't like, and add that information (style info, and whatever context is needed to generate music for this game) to a genrate music skill in this repo. Then use that skill to generate a new track for level 2. Make sure it is not too repetetive. It needs to keep being interesting for the duration of the level, or maybe there can be more than one track, just not one for every single room as that changd too frequently. use your better judgement. Include this in the skill. (we may even be able to repurpose some of the level 1 tracks since there are so many of them.) I level 1, I like the intro track at the beginning, then transition to a new one when you walk into the atrium. Keep th atrium music for the whole level after that...except for attacks where music changes, and maybe when the purge protocol runs...if that is a different track. Not sure.

## Room: Repair Line
- [x] {taste=HIGH} DISCUSS: The Slag Hauler seems really cool, but is throwing hot liquid metal. This is impractical given that Halcyon is obsessed with keeping the station cool. Maybe we need to discuss what to do with this robot. *Parked: out of the Repair Line, a Bulwark in its place, the robot kept in the code for later (decision 194).*

## Room: Forge
- [ ] {taste=HIGH} DISCUSS: Foundry Level: When I was fighting the titan, at one point my screen was stuck zooming in and out. This was the tearing off of the roof. It needs cleaned up and made better. We can do this when we extract that part of the level out to the reactor level.
- [x] {taste=HIGH} Rework the Titan’s gait, turns and attack poses. See [movement notes](docs/titan-motion.md).
- [x] {taste=HIGH} Remove the Titan’s slag pot, pour attack and spill damage.

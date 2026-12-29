# General (Not Level or Room Specific):
- [ ] {taste=HIGH} ON-HOLD: REQUIRES DISCUSSION: Exterior reference for Aegis-9: generate a textured image of the whole station's outside with an image model (start from `docs/img/station-schematic.png` and `docs/STORY.md` Part 3), then turn it into a textured 3D model. Uses: the little model of the station in the player's quarters (Level 4), and modelling the hull levels (6 and 8). Level 6 needs: the reactor boom with its enclosed tram tube; the station's main body much wider than the boom, hiding Earth; Habitation narrower than the Foundry, so the Foundry's rim is a ridge you climb over to see Earth all at once (`docs/STORY.md`, Level 6 script).
- [ ] The Player's arms look a little small when pulling the lever on the crane in the cold storage on level 1. Make sure he looks muscular and the arms look healthy. (Some angles of approach do..some don't). May want to check other scenarios where arms are shown.

# Level: 1
- [ ] 

## Room: Wake Room
- [ ] 

## Room: Thaw Corridor
- [ ] 

## Room: Atrium
- [ ] 

## Room: Med Deck
- [ ] 

## Room: Cold Storage
- [ ] 

## Room: Atrium (after Cold Storage)
- [ ] 

## Room: Spire Lift
- [ ] 

# Level 2: Hydroponics
- [ ] 

## Room: Spire Shaft
- [ ] 

## Room: Quarantine
- [ ] 
  
## Room: Nursery
- [ ] Spark should mention the pollinators when you first see them. Right now he does it before you see them.

## Room: Tower Hall
- [ ] Need to finish skinning the Harvester in the Tower Hall. It's not done and needs improvement.

## Room: Pump Hall
- [ ] Under whwere the ice breaks there are pipes on the back wall that terminate mid-air. All pipes should exit into walls or go somewhere and never terminate unrealistically.

## Room: Brine Gallery
- [ ] 

## Room: Coil Vault
- [ ] DISCUSS: After turning the valve, Spark says back to the tower hall and the path leads up the ramp and back out the way you came. Meaning people will likely never go up. Maybe spark should say a shortcut is to jut go up? But only if you came throught the other side first. 

## Room: Jacket Lane
- [ ] 

## Room: The Heart
- [ ] When you enter the garden door, it shoudl close behind you.
- [ ] I think we can replace "Its coming back to me, a piece at a time" with "I remember that much.."

## Room: Water Tank
- [ ] 

# Level: 3. Foundry
- [ ] Build the redesign, checkerboard first: [units](docs/level-3/blockout.md), [design](docs/level-3/README.md), [map](https://chrisedwards.github.io/cryo-break/level-3-map.html).
- [ ] {taste=HIGH} Foundry fight music: too repetitive, and the wrong style in the Repair Line. **Agreed design** (use the `music` skill):
  - **Built, waiting for Chris's ears:** pick a version. Play the Casting Floor at `?level=foundry-refit` and again with `&battle=2`, or play `public/music/forge_battle.mp3` and `forge_battle_2.mp3`.
  - Delete `forge_fight_2` (172 BPM drum and bass).
  - `forge`, the epic track Chris likes, keeps playing through small fights, the Repair Line included. Only the Casting Floor and the Titan get their own music.
  - A new Casting Floor track: a battle version of `forge`, same tempo and four-note tune, heavier drums and guitars, in contrasting sections. Make two versions for Chris to choose between by ear.
  - A fight never restarts its track from the top (`recorded.ts` does after 60 s of quiet): it picks up at a section not just heard.
  - When only one or two robots are left, the epic track comes back.
- [x] I like the forge_battle_2.mp3 better than forge_battle.mp3. I hate forge_fight_2.mp3 with a passion. never use that in the game.

## Room: Quench Channel
- [x] THe basket you start off next to looks like water is spraying off it. I don't know why. Remove the water. Just make it frosted over.
- [x] You start the level looking at a black wall. Its disorienting, and the texture is not representative of the rest of the level. Maybe its temporary. If so, mark this done.
- [x] There is a light ON ONE OF THE MOVING BASKETS. Uhh. should not be there. Should be on the wall.
- [ ] **Join the start to the end of Level 2.** You climb the drained water main ("QUENCH FEED UP") out of Hydroponics, but the channel has no pipe, only a blank tiled wall behind you. The story: the main fed this channel, and you emptied both when you drained it.
  - [ ] Pipe mouth: a round flanged opening about 2.4 m wide in the floor just behind the start, matching the top of the Level 2 pipe (collar, bolts, ladder top, QUENCH FEED stencil), with its grate thrown back. Open with a short climb out of it, then turn to the channel.
  - [ ] Where the water went: the trench is 2 m below the start, so its floor drains visibly join a return pipe to the main.
  - [ ] One level waterline through the whole room: about 1.5 m up the wall at the start, 3.5 m in the trench, gone by the top of the last ramp. Now it wrongly follows the floor up and down the ramps.
  - [ ] Signs it just emptied: ice in the low spots, a frozen trickle at the drains. No flowing water, and the basket stays dry and frosted.
  - [ ] Level 2's side: the top of the last climb glows forge-orange, but this Foundry is cold. Make it the channel's cold white when the campaign switches to the new Foundry.
  - [ ] **[proposal]** SPARK, as you climb out: *"This was all underwater until you pulled the plug."* Don't record it until Chris approves.
  - [ ] Play the end of Level 2 into the start of Level 3 and compare both sides of the join. Then check Level 3's end against Level 4's planned start the same way.

## Room: Control Room
- [x] You can walk right through the control desk near the window overlooking the Casting Floor

## Room: Ingot Gallery
- [x] Materials stacked on the shelves just magically float in the air. Not realistic. Make the materials look realistic and have them stack realistically.
- [ ] Cart in the basin looks too simple and fake. Make it look real.

## Room: Tool Crib
- [ ] The tool chests sink into the wall. The tools are all exactly the same and look too simple. I think this room is not done, so mark this done when its fixed.

## Room: Casting Floor (first entry)
- [x] The fight music is still far too repetitive over a long fight: see the Foundry fight music item at the top of this level. The epic music between fights is great: keep it.
- [x] When the spiders attack me, it makes a "bling" sound. I need it to sound real, like its hurting me. There is no real feedback when getting hurt. Look at best-of-breed games and how they give this feedback and choose the absolute best options from them..and improve it and use that.
- [x] There is a light ON THE EXIT GATE (closed lift gate). It should be on the wall above it. 
- [x] The closed lift (exit) gate almost looks like a wall, and is too plain. Juice it up. Generate an ideal image of it, then match it.
- [ ] The walls look too uniform and plain. There are skills saying how to design or finish rooms that should help in how to handle this.
- [x] After killing all the enemies, its not clear what to do next. Spark should direct the player to the Repair Line. And that door should not open on its own, you need the blue keycard to open it, so make it open like other keycard doors when you go to it. It should not activate if there are enemies alive I think.
- [ ] The blue door doesn't make much noise when you open or close it. I think it should have a really cool and satisfying sound. All doors should. Research the best type of sounds to use. Update the relevant skill with what you learned after implementing.

## Room: Repair Line
- [x] The models behind the glass window look super simple, and all are identical. Make it interesting. I am not even user why the glass is there, or what that is for. Give it purpose. Make it real. AAA-level quality.
- [x] The cart by the exit door has a cloth over it (cool), but the cart's support beams stick through it. Needs fixed.
- [x] I got to the doors at the end of the Repair Line and they are closed and there is no indication as to why they are closed or what i need to do to open them. Seems like some robots are on the roof and don't trigger and you have to hunt them. We need a fix for this as it disrupts flow.
- [x] When getting the freight lift key, spark says it with way too much excitement.
- [x] I don't like that you have to pick one direction or another with no options to change mid-way. Give the player options by putting ladders strategically spaced down the line so they can climb up to the upper level if they want.
- [x] You can walk through the shelves in the room where the amber keycard is.
- [ ] There is an iron border around the room with the amber keycard. You can walk through the border. It should be solid.

## Room: The Last Bay
- [x] The Satellite looks fake. Not even the right shape or any kind of realism. Study real photos of satellites, and even some of possible satellites used to ram other objects (if there are concept images out there), then design from that so it looks ultra-realistic.
- [ ] I am still not real happy with how the satellite looks. The thruster should have ribs on it like a real thruster, not just smooth and grey. 
- [ ] The room this satellite is in is too plain. Maybe it needs a computer terminal/station, some tool benches, testing equipment.... make it look like a test/repair lab for this thing.
- [ ] I think the dialog should start with Spark saying "What is that?" Then the player saying, "Oh my, I know this...this is one of mine!".. then continue. You can make the wording sound better if you like. But I want the player (person playing the game) to realize that this is a new memory. Engineer hasn't been holding back information...seeing this jogged his memory and its coming back now. Should it be "I know this" or "Now I remember" or what? Do your best!

## Room: Dispatch Tunnel
- [ ] This room looks like a placeholder, not a real artifact in the game. It is the exact same pattern repeated for the whole hallway. Make it visually interesting. It can't be monotonous. It has no purpose...give it one and model it accordingly. Put some enemies in it perhaps. Too boring.
- [ ] When I come down the dispatch tunnel and get to the end, I see what looks like a blue shadow of a person on the ground. If I pass it, and come back, its gone. Its just at the end of the tunnel before it comes out into the Casting Floor.

## Room: Casting Floor (Titan fight)
- [x] Spark needs to give you a hint on how to kill the titan.
- [x] After killing the titan, spark needs to direct you to go to the lift.
- [ ] There should be a bracket and charging station for the titan back in the titan's bay. Make it look really cool!

## Room: Freight Lift
- [ ] The arm animation to press the button could be more convincing. It works, but looks weak. The sound is not a slap sound, but a boop, which is not good.

# General (Not Level or Room Specific):
- [ ] {taste=HIGH} ON-HOLD: REQUIRES DISCUSSION: Exterior reference for Aegis-9: generate a textured image of the whole station's outside with an image model (start from `docs/img/station-schematic.png` and `docs/STORY.md` Part 3), then turn it into a textured 3D model. Uses: the little model of the station in the player's quarters (Level 4), and modelling the hull levels (6 and 8). Level 6 needs: the reactor boom with its enclosed tram tube; the station's main body much wider than the boom, hiding Earth; Habitation narrower than the Foundry, so the Foundry's rim is a ridge you climb over to see Earth all at once (`docs/STORY.md`, Level 6 script).
  - Discussed 2026-12-29: the shape is approved and the schematic redrawn, both in `docs/station.md`. That page replaces the shape described above: the cryo vault is now the widest part, and its rim is the ridge you climb over to see Earth. Left to do: the realistic picture, then the textured 3D model.
- [ ] The Player's arms look a little small when pulling the lever on the crane in the cold storage on level 1. Make sure he looks muscular and the arms look healthy. (Some angles of approach do..some don't). May want to check other scenarios where arms are shown.
- [ ] DISCUSS: Add fall damage. Today no fall hurts you, from any height.
  - To decide: how high a fall has to be before it hurts, how much it takes, whether it can kill, and what doesn't count (jump pads, dashes, being knocked off).
  - Check every level for places where you are meant to drop, or land hard off a jump pad, before switching it on.
  - Level 3's crane: until fall damage is in, you can jump off it. Once it is, consider a safe way down: jump from the crane onto the ladle (the bucket), then down onto the casting wheel it is pouring into. Walking back the way you came always works too.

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
- [x] Spark should mention the pollinators when you first see them. Right now he does it before you see them.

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
- [x] When you enter the garden door, it shoudl close behind you.
- [x] I think we can replace "Its coming back to me, a piece at a time" with "I remember that much.."

## Room: Water Tank
- [ ] 

# Level: 3. Foundry
- [x] Build the redesign, checkerboard first: [units](docs/level-3/blockout.md), [design](docs/level-3/README.md), [map](https://chrisedwards.github.io/cryo-break/level-3-map.html).

## Room: Quench Channel
- [x] **Join the start to the end of Level 2.** You climb the drained water main ("QUENCH FEED UP") out of Hydroponics, but the channel has no pipe, only a blank tiled wall behind you. The main fed this tank, and you emptied both when you drained it. Design: [the quench channel](docs/level-3/README.md#the-quench-channel), decisions 271 to 275.
  - [x] Flip the first ramp, so the pipe is at the lowest point: start at −3, ramp up to the trench at −2, last ramp up to the door at +2 as now. The roof over the start stays at its height. Bring the start, checkpoint, pickup, triggers, lamps, walk route, tests and the published map with it.
  - [x] Pipe mouth: a round flanged opening about 2.4 m wide in the floor behind the start, matching the top of the Level 2 pipe (collar, bolts, ladder, wet lining), stencilled QUENCH FEED. It needs about 3.5 m and there is 2.8 m to the wall, so move the start about 2 m forward.
  - [x] Opening: fade in on the ladder inside the pipe and climb out facing the channel, about 3 s, automatic, letterboxed and skippable. SPARK holds the grate open and drops it shut behind you. You can walk on it and see down the pipe. A restart puts you beside it.
  - [x] SPARK, during the climb: *"This was all underwater until you pulled the plug."* Approved; record it. It must be over before the coolant pipe line can start.
  - [x] Move *"There's a control room ahead. We can spot the freight lift from there."* from the fade-in to just after the channel's last robot falls. Skip it if you are already in the control room.
  - [x] One level waterline through the whole room, at +1.5: 4.5 m up the wall at the start, 3.5 m in the trench, gone just before the top of the last ramp. Now it wrongly follows the floor up and down the ramps.
  - [x] Signs it just emptied: a thin clear glaze on the walls below the waterline, ice in the low spots, a frozen trickle at the pipe's rim. Nothing that looks like running water.
  - [x] Baskets: a small chain hoist on every carrier, with the baskets parked just above the waterline. The tipped one has a slipped chain, and stays dry and frosted. It hangs about 0.3 m too low now; check the ones in the trench.
  - [x] Level 2's side, in the same change that puts the new Foundry in the campaign: most of the last climb looks forge-orange, but this Foundry is cold. Make the top and the upper half the channel's cold white, and keep the small amber lamps.
  - [x] After that change, play the end of Level 2 into the start of Level 3 and compare both sides of the join.
- [x] Check Level 3's end (the freight lift) against Level 4's planned start in `docs/STORY.md`. Level 4 isn't built, so compare with the script.
- [x] The Quench channel needs to look more wet, and the upper parts frosting. It does't look like a room that was jsut drained of water. Also, the ice crusted rim sho0uld go across the walkway where it is at the surface lvel, just like it does on the walls.
- [x] Have some ice hanging much farther out so it is obvious where the water level was. There should be dripping sounds as well as it should look very wet. you could even have some parts of it where ice at the surface level still goes all the way across. (maybe instead of the bridge the spiderws jump off, its an ice bridge where it didnt' collapse.) There should also be far more ice on the ground where it all collapsed.
- [x] The pipe across the channel is in the way of the baskets...they would hit it. I am not sure what to do about it. Maybe have it bend and go up rather than all the way across? So its an L shape? Thoughts?

## Room: Control Room
- [x] After seeing the titan, when you walk to the window, it is nowhere to be seen. I can see the titan's bay, but no titan. Maybe it should dock and hook up its connectors. That would make it very intersting if you happen to be watching. Then maybe its bay doors close...since they are closed when you enter.
- [x] This room is too empty. Add more character and story to it with realism. The jackets hangning on the pegs look like cartoons. This is not acceptable. Raise the quality bar!

## Room: Ingot Gallery
- [x] Cart in the basin looks too simple and fake. Make it look real.
- [x] DISCUSS: The blue card is way to easy to get. We need to put it somehwhere more interesting that we need to get to. It says crane booth, but its just on the ground. 
  - Discussed 2026-12-29: there is no blue card any more. A button in the crane cab opens that door, and you walk the crane's track to reach it (decisions 285, 286). The whole plan: [the crane walk](docs/level-3/crane-walk.md). Built.
- [x] I also think we need ladders up each side like we did in the other room so there is optionality.
- [x] The railcar at the bottom looks great, but the rails stop on each side of it. Have the rails go up and out of the bottom and arround in front of all the racks so it looks functional. Maybe have it go around both sides of the room and have an area where 2 other cars like it are stored. The storage side could have 2 parallel tracks that join into one that goes into the pit and along the front of the racks. Bonus points if they go through the tool crib and out into the casting floor and circle it in a way that the crane could have grabbed stuff off them. Maybe have one out there too if it's out of the way. Would that be believable? We can discuss if you think this needs tweaked a bit.
- [x] The raw materials in the racks need to be realistic. They are too clean. The ones on the rail car at the bottom look amazing. Apply similar approches at the same level of visual quality to all the materials on the racks.
- [x] The room also looks very empty. Adding the railcars will help, but it still looks too empty and starile. Give it life, purpose, and a story. The walls are all the same...etc. Go all out with 1000x ambition here.

## Room: Tool Crib
- [x] The tool chests sink into the wall. The tools are all exactly the same and look too simple. I think this room is not done, so mark this done when its fixed.
- [x] There needs to be steps and platforms to stand on right in front of the tool chests, No one stands on an angled floor. Keep the middle as a slope, but aound the edges where the tool chests are, use stairs and platforms to make standable place in front of each.

## Room: Casting Floor (first entry)
- [x] The walls look too uniform and plain. There are skills saying how to design or finish rooms that should help in how to handle this.
- [x] The blue door doesn't make much noise when you open or close it. I think it should have a really cool and satisfying sound. All doors should. Research the best type of sounds to use. Update the relevant skill with what you learned after implementing.
- [x] The button to the freight door doesn;'t really look smashed. I needs to be more obvious that its brtoken. Make it look broken and add sparks shooting out on occasion with accompanying sound.
- [x] I also liked it better when the stairs up to the crane were showing. I am not sure why you hid them.
- [x] The crane staoirs look like crap. Simple blocks with one monotonous texture. Make it awesome as you show the stairs from the outside lik ethey used to be...and make them look amazing.
- [x] The stairwell at the top of the crane makes no sense, the crane can rotate yet the stairwell is fixed in place. No stairwell. just put a ladder to the top of the crane rotating arm. Also, the walkway around the track should go all the way around the room. That is how it would be in reality.
- [x] The wheels the crane rotates on are merged into the metal frame. Totally unrealistic. Do it right and make it amazing....how would it look in real life... do it.
- [x] The crane beams across the room are too plain. Make them realistic with more detail would they reually be just square solidm etal? I doubt it.
- [x] The crane cabin is crap. What is this? It doesn't look like a cab. The button is just suspended in mid air. look at real crane cabs like this and make it look like that. This is pathetic. The chair is a tiny chair in a huge cab that makes no sense. Totally overhaul this. 

## Room: Repair Line
- [x] There is an iron border around the room with the amber keycard. You can walk through the border. It should be solid.
- [x] The walls are too much alike and boring.
- [x] Needs more stuff in this room to tell the story of it. Go all out with AAA-level detail to make this a believable room where you can see what happens here just bay looking at everything. it should be very visually interesting. I am not even sure what the elveated area on the right is for? It should be obvious.
- [x] There are random guages that all look identical. What are they for? Can they have realistic labels and look like they measure different things? They look generic and fake.
- [x] The wooden molds in the room with the amber key look fake. Looks like simple models with boring textures. Make it real! 

## Room: The Last Bay
- [x] I am still not real happy with how the satellite looks. The thruster should have ribs on it like a real thruster, not just smooth and grey. 
- [x] The room this satellite is in is too plain. Maybe it needs a computer terminal/station, some tool benches, testing equipment.... make it look like a test/repair lab for this thing.
- [x] I think the dialog should start with Spark saying "What is that?" Then the player saying, "Oh my, I know this...this is one of mine!".. then continue. You can make the wording sound better if you like. But I want the player (person playing the game) to realize that this is a new memory. Engineer hasn't been holding back information...seeing this jogged his memory and its coming back now. Should it be "I know this" or "Now I remember" or what? Do your best!
- [x] There are strange shadows (lines the originate at a point and radiate out in 2 directions) that move when I look down and walk in the room. Very odd.

## Room: Dispatch Tunnel
- [x] This room looks like a placeholder, not a real artifact in the game. It is the exact same pattern repeated for the whole hallway. Make it visually interesting. It can't be monotonous. It has no purpose...give it one and model it accordingly. Put some enemies in it perhaps. Too boring.
- [x] When I come down the dispatch tunnel and get to the end, I see what looks like a blue shadow of a person on the ground. If I pass it, and come back, its gone. Its just at the end of the tunnel before it comes out into the Casting Floor.
- [x] LOW PRIORITY: Remove the Titan's footprints pressed into the tunnel's ceiling.

## Room: Casting Floor (Titan fight)
- [x] There should be a bracket and charging station for the titan back in the titan's bay. Make it look really cool!
- [x] DISCUSS: There are some orange stairs in the room that you cannot access. Are they for the crane? Or should tehy be removed?
  - Discussed 2026-12-29: they become the way up to the crane's track and the cab (decision 286). Built.
- [x] I think the crane should rotate in the round room. There should be tracks and heavy supports holding each side up and it should be obvious that it can rotate around the room. This would mean it could rotate to the orange stairs for someone to enter it. It won't rotate in the game, but I think making it look that way adds a lot more depth to it. The tracks it rotates on would be different thatn the tracks the materials come in on that I discussed elsewhere. I could see huge wheels on these tracks with steel orange support structures riding on them...same color as the crane...very beefy...one on each side of the crane's long structure against the walls. Can't be too wide so it doesn't obstruct the room. Need to go all out on this and make it AAA-level quality.
- [x] The blue doors open...sliding into an open bay on the wall. Then disappears. I like the way the doors work and sound, but the opening in the wall to the right of them makes sliding doors out impractical. We eiter need to shrink the size of the bay so the dooor has a pocke to slide into, or turn it into a door that slides up instead of splitting and sliding out.
- [x] The crane cab needs to be more realistic. ITs a box, and you are in the coolest vantage point of the entire level, and. you can't see jack. Make it have windows like a real crane where you can look down and see what you are doing. The view should be a reward for finding the secret space. Make it worth their while! But you should not be able to shoot the titan from up here...windows should block that. That woudl not be fair. Also, but a better reward drop there. Maybe a shield?
- [x] Put a label ouside the lift so its obvious what is there.

## Room: Freight Lift
- [x] The arm animation to press the button could be more convincing. It works, but looks weak. The sound is not a slap sound, but a boop, which is not good.
- [x] The Freight Lift controls are pathetic. Make them look real!
- [x] The control console in the lift should be against the back side of the lift, not in the middle of the floor. The floor should be kept clear for cargo.

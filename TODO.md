# General (Not Level or Room Specific):
- [ ] {taste=HIGH} ON-HOLD: REQUIRES DISCUSSION: Exterior reference for Aegis-9: generate a textured image of the whole station's outside with an image model (start from `docs/img/station-schematic.png` and `docs/STORY.md` Part 3), then turn it into a textured 3D model. Uses: the little model of the station in the player's quarters (Level 4), and modelling the hull levels (6 and 8). Level 6 needs: the reactor boom with its enclosed tram tube; the station's main body much wider than the boom, hiding Earth; Habitation narrower than the Foundry, so the Foundry's rim is a ridge you climb over to see Earth all at once (`docs/STORY.md`, Level 6 script).
  - Discussed 2026-12-29: the shape is approved and the schematic redrawn, both in `docs/station.md`. That page replaces the shape described above: the cryo vault is now the widest part, and its rim is the ridge you climb over to see Earth. Left to do: the realistic picture, then the textured 3D model.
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
- [ ] Build the redesign, checkerboard first: [units](docs/level-3/blockout.md), [design](docs/level-3/README.md), [map](https://chrisedwards.github.io/cryo-break/level-3-map.html).

## Room: Quench Channel
- [ ] **Join the start to the end of Level 2.** You climb the drained water main ("QUENCH FEED UP") out of Hydroponics, but the channel has no pipe, only a blank tiled wall behind you. The main fed this tank, and you emptied both when you drained it. Design: [the quench channel](docs/level-3/README.md#the-quench-channel), decisions 271 to 275.
  - [x] Flip the first ramp, so the pipe is at the lowest point: start at −3, ramp up to the trench at −2, last ramp up to the door at +2 as now. The roof over the start stays at its height. Bring the start, checkpoint, pickup, triggers, lamps, walk route, tests and the published map with it.
  - [x] Pipe mouth: a round flanged opening about 2.4 m wide in the floor behind the start, matching the top of the Level 2 pipe (collar, bolts, ladder, wet lining), stencilled QUENCH FEED. It needs about 3.5 m and there is 2.8 m to the wall, so move the start about 2 m forward.
  - [x] Opening: fade in on the ladder inside the pipe and climb out facing the channel, about 3 s, automatic, letterboxed and skippable. SPARK holds the grate open and drops it shut behind you. You can walk on it and see down the pipe. A restart puts you beside it.
  - [x] SPARK, during the climb: *"This was all underwater until you pulled the plug."* Approved; record it. It must be over before the coolant pipe line can start.
  - [x] Move *"There's a control room ahead. We can spot the freight lift from there."* from the fade-in to just after the channel's last robot falls. Skip it if you are already in the control room.
  - [x] One level waterline through the whole room, at +1.5: 4.5 m up the wall at the start, 3.5 m in the trench, gone just before the top of the last ramp. Now it wrongly follows the floor up and down the ramps.
  - [x] Signs it just emptied: a thin clear glaze on the walls below the waterline, ice in the low spots, a frozen trickle at the pipe's rim. Nothing that looks like running water.
  - [x] Baskets: a small chain hoist on every carrier, with the baskets parked just above the waterline. The tipped one has a slipped chain, and stays dry and frosted. It hangs about 0.3 m too low now; check the ones in the trench.
  - [ ] Level 2's side, in the same change that puts the new Foundry in the campaign: most of the last climb looks forge-orange, but this Foundry is cold. Make the top and the upper half the channel's cold white, and keep the small amber lamps.
  - [ ] After that change, play the end of Level 2 into the start of Level 3 and compare both sides of the join.
- [ ] Check Level 3's end (the freight lift) against Level 4's planned start in `docs/STORY.md`. Level 4 isn't built, so compare with the script.

## Room: Control Room
- [ ] 

## Room: Ingot Gallery
- [x] Cart in the basin looks too simple and fake. Make it look real.

## Room: Tool Crib
- [x] The tool chests sink into the wall. The tools are all exactly the same and look too simple. I think this room is not done, so mark this done when its fixed.

## Room: Casting Floor (first entry)
- [x] The walls look too uniform and plain. There are skills saying how to design or finish rooms that should help in how to handle this.
- [x] The blue door doesn't make much noise when you open or close it. I think it should have a really cool and satisfying sound. All doors should. Research the best type of sounds to use. Update the relevant skill with what you learned after implementing.

## Room: Repair Line
- [x] There is an iron border around the room with the amber keycard. You can walk through the border. It should be solid.

## Room: The Last Bay
- [x] I am still not real happy with how the satellite looks. The thruster should have ribs on it like a real thruster, not just smooth and grey. 
- [x] The room this satellite is in is too plain. Maybe it needs a computer terminal/station, some tool benches, testing equipment.... make it look like a test/repair lab for this thing.
- [x] I think the dialog should start with Spark saying "What is that?" Then the player saying, "Oh my, I know this...this is one of mine!".. then continue. You can make the wording sound better if you like. But I want the player (person playing the game) to realize that this is a new memory. Engineer hasn't been holding back information...seeing this jogged his memory and its coming back now. Should it be "I know this" or "Now I remember" or what? Do your best!

## Room: Dispatch Tunnel
- [ ] This room looks like a placeholder, not a real artifact in the game. It is the exact same pattern repeated for the whole hallway. Make it visually interesting. It can't be monotonous. It has no purpose...give it one and model it accordingly. Put some enemies in it perhaps. Too boring.
- [x] When I come down the dispatch tunnel and get to the end, I see what looks like a blue shadow of a person on the ground. If I pass it, and come back, its gone. Its just at the end of the tunnel before it comes out into the Casting Floor.

## Room: Casting Floor (Titan fight)
- [x] There should be a bracket and charging station for the titan back in the titan's bay. Make it look really cool!

## Room: Freight Lift
- [ ] The arm animation to press the button could be more convincing. It works, but looks weak. The sound is not a slap sound, but a boop, which is not good.

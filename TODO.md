# General (Not Level or Room Specific):
- [ ] {taste=HIGH} ON-HOLD: REQUIRES DISCUSSION: Exterior reference for Aegis-9: generate a textured image of the whole station's outside with an image model (start from `docs/img/station-schematic.png` and `docs/STORY.md` Part 3), then turn it into a textured 3D model. Uses: the little model of the station in the player's quarters (Level 4), and modelling the hull levels (6 and 8). Level 6 needs: the reactor boom with its enclosed tram tube; the station's main body much wider than the boom, hiding Earth; Habitation narrower than the Foundry, so the Foundry's rim is a ridge you climb over to see Earth all at once (`docs/STORY.md`, Level 6 script).
  - Discussed 2026-12-29: the shape is approved and the schematic redrawn, both in `docs/station.md`. That page replaces the shape described above: the cryo vault is now the widest part, and its rim is the ridge you climb over to see Earth. Left to do: the realistic picture, then the textured 3D model.
- [ ] DISCUSS: Add fall damage. Today no fall hurts you, from any height.
  - To decide: how high a fall has to be before it hurts, how much it takes, whether it can kill, and what doesn't count (jump pads, dashes, being knocked off).
  - Check every level for places where you are meant to drop, or land hard off a jump pad, before switching it on.
  - Level 3's crane: until fall damage is in, you can jump off it. Once it is, consider a safe way down: jump from the crane onto the ladle (the bucket), then down onto the casting wheel it is pouring into. Walking back the way you came always works too.

- [ ] Levels run straight into each other, without stopping at the results screen; full results go in the pause menu (Chris, 2027-01-02, decision 326). First measure what loading the next level during play costs on a 16 GB machine.

# Level: 1
- [ ] 

## Room: Wake Room
- [ ] 

## Room: Thaw Corridor
- [ ] 

## Room: Atrium
- [ ] 

## Room: Med Deck
- [x] The stairs up to the upper level are too close to the wall plus there is a cabinet in the way. Extend the room back a bit to make it flow much better. Give more movement room to get up.

## Room: Cold Storage
- [x] DISCUSS: Pulling the lever on the crane doesn't work when there are enemies up on the top. Need to consider how to make that flow.
  - Discussed 2026-12-30: no prompt and no use while robots are alive, and no message about it. Once they're dead, SPARK sends you to the lever (decision 296). Built.
- [ ] When entering the cold storage, the audio cut out for a bit. When I blew up the fire for the crane, it also cut out. This was on my BC-250 with Chrome.
  - Built 2026-12-31, not yet played on the BC-250: two causes. The sound thread had too much to do (now about half) and too small a buffer on Linux (now 45 ms). And the room's music was only fetched at the door: on a slow connection that left 8 s without any. The fireball still dips the music for 1.8 s on purpose, and that stays (Chris, 2027-01-01).

## Room: Atrium (after Cold Storage)
- [x] DISCUSS: The player can get the amber keycard and run into the room and the lines will not have had enough time to play. How should we handle this?
  - Discussed 2026-12-30: the cheer moves into the crane ride, HALCYON cuts SPARK off as you make for the door, the alarm waits for her to finish, and the board has its own camera move (decisions 297, 298). Built.
- [x] Need to have spark tell the player they can use the charged wrench to break the shield on bulwark prime. Also tell you to use the canisters to freeze him.
- [x] DISCUSS: You can just shoot at bulwark prime from the upper level. May need to consider how to stop this...maybe he could jump up? Not sure.
  - Discussed 2026-12-30: he leaps up after you and throws you over the rail, or punches the walk from below when he is under you. Dodge the leap and he is off balance, open even through his shields (decision 301). Built.
- [x] After killing bulwark prime, it left ice mid-air.
- [ ] When Halcyon does lock down, the sound also cuts out. Last time it was starved threads for sound. I am guessing its the same.
  - Built 2026-12-31, not yet played on the BC-250: the same fix. The music also stops on purpose from just before the hit until the purge, and that stays (Chris, 2027-01-01).

## Room: Spire Lift
- [ ] 



# Level 2: Hydroponics
- [ ] When compiling shaders on the load screen the browser goes unresponsive in the BC-250. It doesn't even update the number of shaders compiled.
  - Built 2026-12-31, not yet played on the BC-250: on Linux the driver links shaders on the thread that draws the browser, so they are now asked for one at a time. Imitated on the Mac, the longest standstill went from 12.7 s to 0.3 s.
- [ ] The attack music gets too repetitive on this level. And sometimes in the tower hall, the music (not attack) is also too repetitive. Not sure what track, but it was getting old hearing the same thing repeat so long.
  - Recorded 2026-12-31, waiting for your ears: `hydro` (4:18, seven sections), the level's own track from the Nursery on, Tower Hall included, and `hydro_battle`, the same tune angry, for its fights. The old tracks hardly changed from one half minute to the next; these change more than the Foundry's.

## Room: Spire Shaft
- [ ] 

## Room: Quarantine
- [x] The eel just goes through the wall as it exits. Looks bad.
  
## Room: Nursery
- [x] Spark tells you about the pollinators before they attack. You don't even see them. Wait till they attack, then spark can say what they are.
- [x] When I shot the pollinators, one of them went through the wall and was behind the door to the atrium. This must be a bug...this was on the bc250. Because I couldn't kill it (it was on the other side of the wall), i could not open the door as they all need to be killed before the door opens. So this stopped the game. I had to restart the level.

## Room: Tower Hall
- [ ] The letterbox scene, spark's voice echoes like he is far away down a hall. It shouldn't. This is both when he tells you about the pipe, and when he tells you to enter the heart. This was on the bc250
  - Built 2026-12-31, nobody has listened yet: in every letterbox scene he is now close and almost dry, however far off he hovers.
- [ ] On the 2nd time in Tower Hall, the sound cuts out a lot when tehre are many enemies attacking. This was on the bc250
  - Built 2026-12-31, not yet played on the BC-250: the same fix as Cold Storage's.
- [ ] When the garden door closes behind you, its pure white, no texture, nothing.

## Room: Pump Hall
- [ ] When the eel fell through the ice, the sound cut out.
  - Built 2026-12-31, not yet played on the BC-250: the same fix as Cold Storage's.

## Room: Brine Gallery
- [ ] 

## Room: Coil Vault
- [x] DISCUSS: After turning the valve, Spark says back to the tower hall and the path leads up the ramp and back out the way you came. Meaning people will likely never go up. Maybe spark should say a shortcut is to jut go up? But only if you came throught the other side first. 

## Room: Jacket Lane
- [ ] 

## Room: The Heart
- [x] Have spark follow the path so the player walks the path to the right.
- [x] The pipes have labels under the vertical support beams of the building. This is under the path, where it is walled off.
- [x] Some of the walkway patterns don't mesh right on the ground. Make them seamless and correct.

## Room: Water Tank
- [x] When climbing the pipe out, it needs to match the entry of level three. RIght now it looks like you are climbing into a light, but the next level is a pipe with dark entry.



# Level: 3. Foundry
- [ ] It won't load this level on the bc250. I got Error Code 5 in chrome.
  - Built 2026-12-31, not yet played on the BC-250: the likely cause is memory. Loading took up to 11 workers and 6.5 GB; now 5 workers and about 4.5 GB. If it still fails, press *Copy load report* on the title screen and send it.

## Room: Quench Channel
- [ ] 

## Room: Control Room
- [x] THere was a pause when it loaded the titan.

## Room: Ingot Gallery
- [x] There was a pause when entering this room and something loaded.
- [x] It looks like you should be able to get up on the top of the platform before you exit this room. Put a secret up there, and a way to get up there that is not obvious.
- [ ] Halcyon keeps sending more troops when I am not getting hotter. There is no way to cool down. This hsould happen once when in a battle, you raise the temp too high. It shoul dnot randomly happen if the temp does not go up more.

## Room: Tool Crib
- [ ] 

## Room: Casting Floor (first entry)
- [x] Should be a ladder on both sides of the crane so the player can run ether direction and get on and walk across to the cab.
- [x] You can fall through the rim that is above the doors allo the way around. We found this when jumping off the crane.
- [x] When you push the button in the crane to open the door, you can't really see it. Spark needs to tell you its open. Maybe a guided moment showing the door open so you see it happen.
- [x] The freight lift label is too unrealistic. Have it be a stenciled or less professional looking label. Thats way too prominent. Its not like an airport sign for people who have no idea where to go. This is for a factory where the same people work there every day. make it realistic to the use case.
- [x] Add missing platforms in the run around the top going the opposite direction to get to the cab. Not a lot, but a few to jump over. 
- [x] The ladder to get on the crane support beam has a platform beneath it that is attached to the wall walkway. The crane beam rotates, so that can't be a stationary platform. Either make it attached to the crane so it moves with it, or remove it and put the ladder closer to the fixed walkway so you don't need a platform.

## Room: Repair Line
- [x] We talked about having a mold that was split open so you could see the wood  mold and how it was used and actual metal one beside it or something like that. It was never implemented.
- [x] Most of the workstations in here are low quality. need to bump up the quality on them all to meet the expectations of this game. tool crib is the standard.
- [x] In past sessions we discussed whatever is behind the glass windows on the right. I don't know what it is. I thought we were going to make it obivous what it is and populate that space. It still has the same odd thing that was there when I brought that up. YOu may want to search the session transcripts and see what we discussed and if we missed anything else we discussed. If so, add it to the TODO.md.
- [x] By the door to the last bay, the track the hook rides on above the player runs into the wall.
- [x] The workstation by the amber key looks very basic and poor. Not up to the tool crib level of quality.

## Room: The Last Bay
- [ ] 

## Room: Dispatch Tunnel
- [x] Past the ambush room, there is water and ice coming out of the wall on the right. It looks like it was supposed to be coming fromthe pipes on the left, or pipes are missing on the right. it looks like there is a model rupture of a pipe...but no pipe.

## Room: Casting Floor (Titan fight)
- [ ] 

## Room: Freight Lift
- [x] Carry the shaft on up to Habitation, with the landing and doors to the docks on the way, and slow the counterweight to match ([what has to change](docs/level-4/README.md#what-level-3-has-to-change)).
- [x] When the counter-weight goes down, the texture doesnt go down with it so it looks odd...like the tedxtrue is scrolling over the weight.


Other
- [x] Make the scatter blaster shoot a circle (or horizontal ellipse) area rather than a horizontal line. i.e. Have it scatter up and down too.
- [x] Discuss: Would be nice to have a crouch mechanic. Or some way to really see the notes or other detail closer up.
- [x] Update the system to use full 3d audio for a VERY immersive experience. We did this in the blackout-watch repo if you want to look there for ideas.


# Level 4
- [x] What is up with rooms with a parallel upper and lower track? NO MORE OF THESE> That is an antipattern. No one want to choose 2 linear paths through the same room. Its bad.
- [x] The galley and such were supposed to be huge...serving tons of people. The one in this level is tiny. Nees to be much bigger with more playable space.  Keep it interesting.
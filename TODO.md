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
- [ ] 

## Room: Tower Hall
- [ ] Need to finish skinning the monkey creature in the . It's not done and needs improvement.

## Room: Pump Hall
- [ ] 

## Room: Brine Gallery
- [ ] 

## Room: Coil Vault
- [ ] 

## Room: Jacket Lane
- [ ] 

## Room: The Heart
- [ ] 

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

## Room: Quench Channel
- [ ] THe basket you start off next to looks like water is spraying off it. I don't know why. Remove the water. Just make it frosted over.

## Room: Control Room
- [ ] 

## Room: Repair Line
- [ ] 

## Room: Tool Crib
- [ ] 

## Room: Casting Floor (first entry)
- [ ] The fight music is still far too repetitive over a long fight: see the Foundry fight music item at the top of this level. The epic music between fights is great: keep it.

## Room: The Last Bay
- [ ] 

## Room: Casting Floor (Titan fight)
- [ ] 

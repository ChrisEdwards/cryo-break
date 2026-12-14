---
name: level-design
description: Design rules for single-player levels — flow, layout, height and depth, lighting, wayfinding, set pieces and realistic prop placement. Use when designing, building, dressing, lighting or reviewing a level, room or set piece in `src/levels/`.
---

# Level design

Levels support the story of the game. 

- Make sure nothing you do contradicts the story. 
- Ensure the level supports the story flow and all its rooms and props and connections support it as well.

## Realism

Levels must be realistic. For each thing in a room, answer before placing it:
1. What is it for?
2. Who would use it, and how, if it were real?
3. Where must it go, and which way must it face, to be used that way?

Then position it that way: within reach, with room to stand and work, access for maintenance, and whatever it needs (power, pipes, cable, support, a route in). If it has no purpose there, cut it.

- **Every room has a function.** Layout, props and wear show what happens there.
- **Every light has a visible fixture** that explains it.
- **Cluster loose props unevenly**; hero props go only where they serve a purpose. Real use wins: things that would be racked or lined up stay that way.
- **One visual language.** A color or shape with a meaning always means that.

## Detail

- No simple square rooms. Favor intersting room shapes over simple ones.
- Utilize various floor levels, platforms, or depressions in the floor where appropriate to make the rooms interesting.
- Props in the room should not be simple and composed only of blocks or cylinders. Make realistic looking props with AAA-quality level of detail. Use texture maps to give additional details. Create texture maps specifically for props so the textures can add detail that the model doesn't contain. 
- Try not to use the same texture for large areas. Keep it visually interesting.
- Floors should not be all one texture, they should also be visually interesting.
- The setting for this game is a space station. Decorate the walls and nooks and crannies with meaningful details that support this theme. 
- Use best-of-breed game principles for level, room, and prop design.



## Flow
> Design every space and movement for flow. Ordinary stairs, ramps, doorways, and landings should carry players through at combat pace without jumps, precise alignment, or snagging on geometry. Keep approaches clear, collision smooth, and transitions forgiving. Playtest these routes in both directions, including strafing and off-center approaches.

Realistic placement must not break this: keep routes clear the way a working facility would.

## Layout
- **Define a critical path**: the route and beats every player gets. Side routes and secrets are clearly optional.
- **Use height to increase perceived depth**: sunken pits, raised foreground, overlooks, catwalks, shafts and stepped ceilings that layer near, middle and far. Each level change needs a real reason; no random steps.
- **Contrast creates hierarchy**: height, open against tight, light against dark, shape, density.

## Guidance
- **Light for navigation first, mood second.** Main exits are brighter than side spaces.
- **Layer the cues.** Players look where they move, notice contrast and rarely look up. Back subtle hints with stronger ones (light, pickups, enemies).

## Set pieces
Each level has at least one big set piece. The finale is the dramatic peak, not the hardest fight.

## Before calling it done
- Walk the critical path and every stair, ramp and doorway, both directions, strafing and off-center.
- Screenshot each room from the player's entry: exit readable, depth visible, lights motivated.
- Go prop by prop through the three Realism questions; move or cut what fails.

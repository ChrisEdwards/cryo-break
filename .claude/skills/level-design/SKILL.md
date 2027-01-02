---
name: level-design
description: Design rules for single-player levels — flow, layout, combat arenas, pacing, height and depth, composition, lighting, wayfinding, set pieces and realistic prop placement. Use when designing, building, dressing, lighting or reviewing a level, room or set piece in `src/levels/`.
---

# Level design

Levels support the story of the game. 

- Make sure nothing you do contradicts the story. 
- **Make a list of beats against cameras:** where the player stands, what must be in sight, which spot shows it. Then design the room so nothing competes with it: when Level 1's sleeper board falls, every lamp round it goes dim.
- Ensure the level supports the story flow and all its rooms and props and connections support it as well.

## Join the levels

**A level starts where the last one ended and ends where the next one begins. They must agree and flow** (Chris). Settle both joins before drawing the plan, and check them again after blockout, pictures, dressing and any later redesign.

1. **Read both neighbours:** the route table in `docs/STORY.md` (*Levels 2–6 at a glance*), the last room of the level before (docs, script and code), and the first room of the level after. If a neighbour isn't built, use its planned entry and record what this level promises it.
2. **Write a *Joins* section in the level's README,** one row for the way in and one for the way out:
   - **Way through:** the pipe, lift, door or tram, with its size, direction, materials and signs. Both sides show the same object.
   - **State:** what the player just changed (drained, broken, lit, frozen) and what that did on this side.
   - **Senses:** light, temperature, sound and music on each side, and what the player carries.
   - **Story:** the last thing said and the goal, then the first thing seen and said.
3. **Build the way in as a real thing.** The player can turn round at the start and see how they arrived. The way out visibly leads where the next level starts.
4. **Put both joins in the picture prompts and room briefs.** A note in the README isn't enough: the Foundry's said "Out of the riser" and `STORY.md` said the main feeds its quench tanks, yet its first room was built and dressed with no pipe, a blank wall behind the start and no reason for the missing water.
5. **When a change removes something, ask what story it carried.** Taking the water out of the quench channel also took out the reason the pipe led there.
6. **Draw what is past the join with the neighbour's own functions.** A glowing disc stood for the Foundry over Level 2's last ladder, and Chris saw the mismatch at once. `riser-view.ts` now calls the Foundry's `crown`, grate and rim in the same places round the ladder, and the two frames match.
7. **Prove it by playing across.** Compare the last view of one level with the first view of the next, including the view back. A mismatch goes to Chris or into `TODO.md`; it doesn't pass.

## Build order

Settle each step before spending on the next.

1. **Plan**: both joins (above), then a top-down sketch in the level's doc (`docs/`) with the critical path, exits, height changes, and each room's row from Pacing.
   **Draw the map from a list of real floors and test that list before building.** Once it is built, draw the map from the built level instead: `scripts/playtests/habitation-map.js` finds the floors by rays, lays the walked route over them and fails where it breaks. Level 4's first map was drawn by eye and passed checks on slopes and overlaps, yet its route crossed two gaps and a jump pad landed on nothing. Walking the floors found those, plus a gallery 5 cm too low to jump under. Then ask at each fight and talk: what if the player just runs past?
2. **Blockout**: plain shapes with robots in place. Walk it and fight in it.
3. **Dress**: big shapes, then medium, then small detail.
4. **Light**: base level, then the route, then the fight, then mood.

## Metrics

From `src/tuning.ts` and `src/game/player.ts`; check there if they matter to the call.

- You run at 11 m/s, dash 6 m (two charges) and jump 1.35 m. You are 1.8 m tall and 0.8 m wide, eyes at 1.62 m.
- Steps up to 0.45 m are walked over; slopes up to 50° are climbable.
- **Leave about 5 m of open floor at the foot of a stair you turn on to.** Med-Deck's had 2.3 m to a facing wall, with a cabinet beside it: every walk passed, and Chris still called it cramped. Keep solid props out of that floor.
- Allow 1.8 m clear on ordinary routes. For deliberately narrow crossings test the turns with delayed steering too. A 0.9 m grate passed all six walks while 6 of 20 runs slipped through a break between the stair and track cables (`crane-balance.js`). Join the cables right at the turn.
- **Anything worked at needs level floor in front of it.** Beside a ramp, terrace the edges: set each platform where it crosses the ramp's own height half-way along, and its open edge stays a step (0.4 m in the Tool Crib, under the 0.45 the player walks up). Test the floor by rays 1.1 m out: three of eleven chests that looked right in pictures stood partly on the slope.
- For a diagonal ramp, fit the landing to both top corners and bend each guard around its corner. In Pump Hall, aligning only the centre left one edge of a 4.5 m ramp 0.94 m short. Check both sides with separate walks near the rails.
- **Before sending a player up on something, measure what is drawn over it.** Ribs, ducts and floods have no colliders, so the climb onto the Foundry's rack passed every check with the eye inside a vault rib. List the drawn points from deck to 2.3 m up, then shoot every half metre of the walk from the player's eyes (`loft-secret.js` is the pattern).
- Gaps to jump on a narrow walk: 3.2 m is safe (a running jump carries 7 m, and 19 of 20 shaky runners crossed three). Block the ledges beside a gap, or players walk round it on a rail.
- Check Grav-Lifts with `npx vitest run tests/grav-lift.test.ts`. A clear apex alone misses the rising arc. Aiming the dais pads 45 cm nearer cleared the rail and reduced the miss from 2.07 m to 5 cm.
- Low cover is 1.2 m or less (jumpable). Full cover is 1.75 m or more.
- Arenas: start about 20 m across, then tune by playing.
- **Size a level by measuring the others** (`scripts/playtests/floor-area.js`, 10 s a level). On 2027-01-02: Level 1 5,300 m², Level 2 27,500, Level 3 18,700, Level 4 17,000. The test player's time is the other half: about 8 minutes for Levels 3 and 4.

## Pacing

Give every room a row: **type, intensity 0–5, what is new**.

- Types: arena, choke point, gallery (overlook along a passage), split level, stronghold, flanking route, turret, hidden area, quiet room (story, traversal, puzzle).
- Neighbours differ in type or intensity. Start low, and follow each peak with a lull.
- Teach a new robot or mechanic somewhere safe, test it, then twist it.
- Each level has at least one big set piece. The finale is the dramatic peak, not the hardest fight.

## Layout

- **Define a critical path**: the route and beats every player gets. Side routes and secrets are clearly optional.
- **Use height to increase perceived depth**: sunken pits, raised foreground, overlooks, catwalks, shafts and stepped ceilings that layer near, middle and far. Each level change needs a real reason; no random steps.
- **A rail is something you can jump**: over any balcony, gallery or mezzanine keep the ceiling at least `JUMP_HEADROOM` (`src/game/level.ts`) above the deck to a body-length past the rail, and leave no ledge at deck height beyond it. Add each to the level's `vaults` in `playtest.json`.
- **Contrast creates hierarchy**: height, open against tight, light against dark, shape, density.
- **Flow** follows `AGENTS.md`. Realistic placement must not break it: keep routes clear the way a working facility would.

## Combat spaces

- **Pull the player in.** Robots seen through a doorway invite shooting from the threshold. Make inside better than the door: cover a few steps in, a pickup further on, walls or height that hide part of the room, robots that can fire from where the door can't answer.
- **Never two tracks side by side, one high and one low, from the same way in to the same way out** (Chris, decision 337: "NO MORE OF THESE. That is an antipattern"). Level 4's first build had it in four rooms. Give each height a job and a short way back into the same fight, or cut it.
- **A very big room needs its second half to arrive.** Level 4's hall (2,500 m²) as one fight went quiet half-way. A divider that rolls up on a lit, crewed second half fixed it.
- **Loops, not pockets.** A fight space can be circled, with no dead end to be pinned in.
- **Two heights or more**, with a fast way up and down. Every place you can reach, a robot can threaten.
- **Sparse cover.** It breaks sightlines without making a maze; open floor is where you strafe and dodge. Boss arenas need clear sightlines.
- **Opening robots are in place before you enter.** Reinforcements arrive through a door, vent or squad port you can see.
- **Few robot types at once.** Vary a fight by its mix, layout and flanking routes before adding numbers.

## Composition

Judge each room from where the player enters:

- One focal point, usually the landmark or the way on.
- Near, middle and far layers.
- The exit readable at a glance.
- Robots and pickups stand out from what is behind them. A pale door behind a doorway's first robots does it for nothing: the Wasps in Level 1's corridor cross its white shutter.
- Not a mirror image with a door in the middle, unless the room's purpose calls for it.
- Floors darker than walls. Detail in clusters, with calmer surfaces between.
- A colour of its own, so neighbouring rooms don't read as one.

A flat-floored room earns its interest from shape in plan, ceiling height, a hero object, or light.

## Detail

- Favor interesting room shapes over simple square rooms. The rooms should make sense and be realistic. They should not be random but have a believable purpose and layout.
- Utilize various floor levels, platforms, or depressions in the floor where appropriate to make the rooms interesting. Not all rooms need this.
- Props in the room should not be simple and composed only of blocks or cylinders. Make realistic looking props with a high level of detail. Use texture maps to give additional details. Create texture maps specifically for props so the textures can add detail that the model doesn't contain (skill `unique-skin`).
- Try not to use the same texture repeated for large areas. Keep it visually interesting.
- Floors should not be all one texture, they should also be visually interesting.
- The setting for this game is a space station. Decorate the walls and nooks and crannies with meaningful details that support this theme. 

## Realism

Levels must be realistic. For each thing in a room, answer before placing it:
1. What is it for?
2. Who would use it, and how, if it were real?
3. Where must it go, and which way must it face, to be used that way?

Then position it that way: within reach, with room to stand and work, access for maintenance, and whatever it needs (power, pipes, cable, support, a route in). If it has no purpose there, cut it.

**Then run one working day through the room or the picture** with [realism.md](realism.md): the load's path, the worker's place, what holds and feeds each thing. Working floor stays clear; controls back onto a wall or rail.

- **Every room has a function.** Layout, props and wear show what happens there.
- **Every light has a visible fixture** that explains it.
- **Cluster loose props unevenly**; hero props go only where they serve a purpose. Real use wins: things that would be racked or lined up stay that way.
- **One visual language.** A color or shape with a meaning always means that.

## Guidance

- **Light for navigation first, mood second.** Main exits are brighter than side spaces.
- **Layer the cues.** Players look where they move, notice contrast and rarely look up. Back subtle hints with stronger ones (light, pickups, enemies).
- **Show the goal early**: a view of where you are headed, before the way there.
- **Judge the goal from where players land, not from the path.** Any rail can be jumped, so screenshot the goal from each landing spot. SPARK's lamplit dock was invisible from all seven in the garden. Tie story lines to time, not to a place on the walk. For a goal that can't stand out, say it aloud and put `hud.objective` on a character who goes there.
- **"The door" needs showing when a fight can end anywhere.** The Tower Hall's last robot can fall 50 m from the garden door with no sight of it, and playtesters didn't know which one SPARK meant. A 5 s cut to it opening, then a marker until they go through (`garden-door` in `tower-return.ts`). `hud.objective` turns into an arrow at the edge when the goal is out of view.

## Before calling it done

Use the `playtest` skill; spots and routes go in the level's `playtest.json`.

- Check both joins against the neighbouring levels, looking back from the start and on from the end.
- Walk the critical path and every stair, ramp and doorway. Give each arena a route that laps it and ends where it starts.
- Add a `<zone>-entry` spot where the player comes into each room (zone checkpoints are not the entry view). Screenshot it and judge it against Composition: exit readable, depth visible, lights motivated.
- Read `c.render()` at the heaviest views, before and after your change. `docs/DESIGN.md` budgets 300 draw calls and 1.5 M triangles; report any view over, and don't add to one that already is.
- Go prop by prop through the three Realism questions; move or cut what fails.
- Fight it with robots in: can you win from the doorway? If so, change the room (`habitation-threshold.js` tries each one). Two things cured it: a tall thing that hides the second crew from the door, and a first wave that comes at the door from two sides. Report what only a person can judge (feel, frame rate).

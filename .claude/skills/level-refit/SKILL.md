---
name: level-refit
description: Run the refit of a whole level, or several rooms at once, as the lead — design direction, reference pictures, order of work, briefing room agents, reviewing and accepting rooms. Use when asked to bring a level up to the standard of the finished ones, or when coordinating agents that each finish a room. One room on its own is `room-finish`.
---

# Refit a level

Every rule here was paid for on Level 2 (twelve rooms) or in designing Level 1's refit, December 2026. Add what the next level teaches; replace what it disproves.

## Order

0. **Write the story facts first,** each with its place in `docs/STORY.md`, then hunt for what the built level already gets wrong. Level 1 had living plants in a station frozen for eleven years. **Correct the look, not the story:** I also "fixed" a hall with no sleepers by building nine banks of them, and Chris threw it out (decision 203).
1. **Photograph every room first,** from its door and its middle, with the draws and triangles beside each picture. You can't direct what you haven't looked at, and the numbers decide the order.
2. **Decide the look of the whole level** in one page: palette, light, what each room is for, one thing people remember in each, and how each differs from its neighbours. Research real places and current games before writing it.
   **The story outranks the look** (Chris). List the facts the level must show from `docs/STORY.md`, give each room its beat and what the player must understand there, and put the facts into the picture prompts too. A new story fact goes to Chris, not into a room.
   **Ask which objects and screens are off limits before designing anything,** and list them with positions, so no builder covers one. Level 1 took three corrections to learn that every screen was.
   **Ask what is already loved before redesigning it.** Level 1's design turned a perfect sleeper board into one of nine banks of pods, and gave HALCYON a new body. Chris wanted better rooms round the things that work. List each room's signature object, mark it *keep*, and design the room to serve it.
   **Keep means its housing and its sight line too.** The atrium's screens matched, but `inHall` had repainted the board's brackets and racks, and the new wall had swallowed a sign that hadn't moved. Build kept things outside the room's repaint, move signs out to the new wall face, and compare close-ups of each with the old commit, calm and in every state.
3. **Fix the cameras.** Two to four poses a room in `playtest.json`: the first sight of it, the hero object, the view back, the fight. Every later comparison uses these, so choose them once.
4. **Make the pictures, master first.** Shoot plates, paint one master, approve it, then paint the rest with the master attached and a written list of what must look the same in all of them (materials, doors, lamps, pipes). The Tower Hall's first pictures were made separately from text: they disagreed with each other and with the room, and had to be redone.
   - **State the plate's exceptions.** Where walls or roof change, the prompt says which parts of the plate to overrule, or the painter keeps the old roof.
   - **Say that the plate's colours are only a code** and name the real colour of each big thing. Otherwise the painter keeps them: the Foundry's first CF4 had a green wheel and a grey crane.
   - **Say that openings keep their size, and what the walls are not.** The first Foundry master halved a 12 m gate, filled in a dark bay and turned ceramic tile into concrete.
   - **Correct a good picture by editing it,** with the plate attached second and a numbered list of faults. One edit fixed the Foundry master's seven faults and kept what was right. Painting it again would have lost both.
   - **Keep the text once.** `scripts/image-prompt.mjs` joins each picture's own words to the shared blocks, so one fix reaches every prompt.
   - **Work out by angles what each camera sees** before writing its prompt (camera, target, 100° across at 16:9). One of Level 1's prompts asked for something that stood behind the camera.
5. **Look for culling before anything else.** `cost.js` with every zone as `-` means nothing is claimed: waking in Level 1's pod bay drew 127,000 triangles of Cold Storage's icicles, three rooms away through shut doors. Name the ways through (`sees`, `sight`, `claim`, `tagZone`): that alone took the view on waking from 997 draws to 323, and the level's worst from 997 to 429. Prove the picture didn't change with `scripts/playtests/culling.js`, in every state of the level. It found daylight round shut doors that nobody had noticed.
   - **Break it on purpose first.** The first version of that script reported 1,752 views without a fault because it was comparing black with black. Take a room away and see the check fail before you believe it passes.
6. **Make an expensive room cheap before making it beautiful,** and land that alone. The Tower Hall fell from 1.49M to 0.80M triangles in its worst fight, and that paid for its crops. Dressing a room that is already at its limit stalls.
7. **Shared parts before rooms.** One agent builds what several rooms need. On Level 2 that was the ring kit, and cutting its triangles once made every room cheaper on the same day (the Pump Hall's entrance view: 2.56M to 0.57M).
   - **Moving shared code? Prove it by hash, not by eye.** Build the level before and after, hash every piece from `staticPieces()` and `b.data` without its uuids. Moving the ring kit out of Level 2 gave the same hash over 80,386 pieces in a minute; then a few pictures are enough.
   - **Arrive in the next level from this one, as a player does.** Every check loaded a level by itself, so nobody saw that Level 2, reached from Level 1, had lost its printed labels and wore the atrium's material on the Tower Hall roof: both levels used the same names. In a playtest script, `c.load('hydroponics')` from `wake-cycle`, shoot three views, and compare with the same script started in Level 2.
8. **Then rooms, one agent each,** with its neighbours' doorways named in the brief. Load time last, when the geometry has stopped changing.

## Agents

- **Two or three at a time** (AGENTS.md). Eight ran out the usage limit three times in a day, and every stop costs each agent its place.
- **One owner per shared file.** Name the owner when you allow a change outside a room (`railing`, `living.ts`), and tell the others.
- **Decisions reach every agent at once.** "Shots pass through rails" touched three agents' rooms and two shared functions, and two of them had already edited the same one. It also exposed robots that had hidden behind rails: ask what a rule change does to the fights.
- **Brief with pictures and numbers:** the plate, the reference, today's cost, the limit, and the worst faults in order. Three root causes work better than a list of twelve.
- **After a stop,** look at each worktree, read what was not yet reviewed, and resume the agents nearest to done.

## Review

- **Look yourself, side by side, from the fixed cameras.** Agents score their own rooms about a point or two high: the Heart came in at 8 and was a 6. Say what you see and send it back.
- **Judge in this order:** big shape and light, colour against the picture, density, the hero, then close-ups. A grey room with fine bolts is still a grey room.
- **Rerun what the report says was not rerun,** on the merged code: walks, vaults, fight scripts, build. Ask about anything that only fails sometimes.
- **When rounds bring less and less, move on** and come back with fresh eyes or a new technique. The Heart's jump came from baked plant cards and a bounce volume, not from a third pass of tuning.
- **Close the loop:** each report names what it taught which skill. No lesson, no landing.

---
name: level-refit
description: Run the refit of a whole level, or several rooms at once, as the lead — design direction, reference pictures, order of work, briefing room agents, reviewing and accepting rooms. Use when asked to bring a level up to the standard of the finished ones, or when leading Codex or other agents through rooms, writing their briefs, or accepting a room they finished. One room on its own is `room-finish`.
---

# Refit a level

Every rule here was paid for on Level 2 (twelve rooms) or in designing Level 1's refit, December 2026. Add what the next level teaches; replace what it disproves.

## Order

0. **Write the story facts first,** each with its place in `docs/STORY.md`, then hunt for what the built level already gets wrong. Level 1 had living plants in a station frozen for eleven years. **Correct the look, not the story:** I also "fixed" a hall with no sleepers by building nine banks of them, and Chris threw it out (decision 203).
   **Check both joins too** (`level-design`, *Join the levels*): the end of the level before and the start of the next. Put them in the briefs and picture prompts of the first and last rooms, and don't accept those rooms until both sides agree.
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
   - **Ask whether anyone would build it like this, before asking whether it is well painted.** Run [one working day](../level-design/realism.md) through each picture at full size. On Level 3, eighteen accepted pictures held more than fifty faults, most of them of use: a console in the middle of a cargo deck, rails up a staircase, a pillar through a saw bench.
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

## Leading Codex

**Since 2026-12-30 Codex only paints reference pictures, and Claude builds,** unless Chris hands it a job: the Foundry's heat squads were the first (2026-12-31).

Long sessions cost more than the building: every step sends the whole context again. Two days of December 2026 taught these.

- **Pay per step, so buy few steps.** Codex's logs for four building rounds (Dec 30): 77 to 156 steps each, context growing from 16k to 140-178k, 6 to 16M tokens read again and only 17 to 37k written. The share of the 5-hour limit followed the re-reading (Astra medium about 3.5% a million, GPT-6.2 Sol high about 2%), not the amount built. So: one object or one stretch of wall a session, a clear after every commit, the file names and line ranges in the brief, one command that builds, photographs and checks, and at most two looks at small joined sheets. Measure a session with `scripts/codex-usage.py`.
- **Sol high finished as well as Astra medium** (the Ingot Gallery's hut, dial and slings), for a little over half the limit per token read. Give it a list of faults seen in pictures, worst first.

- **One room, one session, one worktree.** Clear Codex between rooms. Its worktree is `npm run worktree -- <name>`; you merge. In a shared checkout your half-finished `sfx.ts` stopped its game booting, and its commit swallowed your edit to `build.ts`.
- **One handoff file in the repo,** rewritten for each job: for Level 3, [handoff.md](../../../docs/level-3/handoff.md). It starts with *Skills for this job*. No history, no chain of briefs, nothing in `/tmp`. The start message is one line: "Read docs/level-3/handoff.md and do the job in it."
- **A brief covers the work up to the next review and ends with "stop and report".** Give it round 1 and 2, not four rounds: told to report after round 2, Codex ran through all four. Never write "carry on while you wait": it dressed eight rooms in 22 minutes, most scored 3 to 5, and every shared fault had to be mended in all of them. Waiting costs next to nothing.
- **Mend shared faults after the first room.** When it is accepted, list what is wrong in walls, frames, floors and lamps that other rooms use, and fix those before the second.
- **`/clear` must be typed as keys** (`hc keys <t> / c l e a r`, then `enter`): `hc send` wraps it in a message, and Codex tries to answer it with its old context. If its screen says *Reconnecting* for more than a few minutes, `hc interrupt` that turn, clear, and send the job again for what is left: one hung for 27 minutes. Have it save each picture as soon as it is painted, so a stop loses nothing.
- **What a picture costs:** 0.6 to 1% of Codex's 5-hour limit, painted over the game's own frame. Order the last batch by worth: the limit ended after two of six.
- **Pictures in tens.** Paint two, approve them, then ten at a time with a clear between, and review one sheet per ten. One session of 54 grew to 226k of context, and the lead woke 18 times at 200k each.
- **`npm run check -- <level>` on the commit** is the builder's proof. Run it yourself on the same commit: what passed is answered at once, and only the rest runs.
- **When the limit is short, order the brief worst first and commit each step.** The crane run's job (six steps) hit the limit before its checks; all six were in, and the lead's proof found one flicker, mended in minutes. Have the builder run `vitest run tests/zfight.test.ts` after each step: thin dressing laid on a painted flange was the only fault.
- **Paint over the built route's own plate.** Text alone gave a crane whose track climbed; a plate of the walked blockout first, one finished picture second, gave three right pictures for 1% of the week.
- **Compact before any long wait,** and set the timer first. Waking after hours without it cached 351k tokens again. The timer's message says: read the handoff, load its skills.

## Review

- **Load `room-finish` and the room's own skills before you look,** and write its six scores, each with a reason. No scores, no acceptance. The Repair Line was accepted with neither loaded.

- **Ask for shots at 1600×900, and open them at that size.** The crane polish came back passed on 480×270 shots; full size showed metal like fur and paint chips like pebbles. The next round, judged at full size, fixed both.
- **Look yourself, side by side, from the fixed cameras.** Agents score their own rooms about a point or two high: the Heart came in at 8 and was a 6. Say what you see and send it back.
- **Judge in this order:** big shape and light, colour against the picture, density, the hero, then close-ups. A grey room with fine bolts is still a grey room.
- **Rerun what the report says was not rerun,** on the merged code: walks, vaults, fight scripts, build. Ask about anything that only fails sometimes.
- **When rounds bring less and less, move on** and come back with fresh eyes or a new technique. The Heart's jump came from baked plant cards and a bounce volume, not from a third pass of tuning.
- **Close the loop:** each report names what it taught which skill. No lesson, no landing.

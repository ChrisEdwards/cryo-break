---
name: level-refit
description: Run the refit of a whole level, or several rooms at once, as the lead — design direction, reference pictures, order of work, briefing room agents, reviewing and accepting rooms. Use when asked to bring a level up to the standard of the finished ones, or when coordinating agents that each finish a room. One room on its own is `room-finish`.
---

# Refit a level

Every rule here was paid for on Level 2 (twelve rooms, December 2026). Add what the next level teaches; replace what it disproves.

## Order

1. **Photograph every room first,** from its door and its middle, with the draws and triangles beside each picture. You can't direct what you haven't looked at, and the numbers decide the order.
2. **Decide the look of the whole level** in one page: palette, light, what each room is for, one thing people remember in each, and how each differs from its neighbours. Research real places and current games before writing it.
3. **Fix the cameras.** Two to four poses a room in `playtest.json`: the first sight of it, the hero object, the view back, the fight. Every later comparison uses these, so choose them once.
4. **Make the pictures, master first.** Shoot plates, paint one master, approve it, then paint the rest with the master attached and a written list of what must look the same in all of them (materials, doors, lamps, pipes). The Tower Hall's first pictures were made separately from text: they disagreed with each other and with the room, and had to be redone.
5. **Make an expensive room cheap before making it beautiful,** and land that alone. The Tower Hall fell from 1.49M to 0.80M triangles in its worst fight, and that paid for its crops. Dressing a room that is already at its limit stalls.
6. **Shared parts before rooms.** One agent builds what several rooms need. Rooms that each made their own pipes and panels had to be merged later.
7. **Then rooms, one agent each,** with its neighbours' doorways named in the brief. Load time last, when the geometry has stopped changing.

## Agents

- **Two or three at a time** (AGENTS.md). Eight ran out the usage limit three times in a day, and every stop costs each agent its place.
- **One owner per shared file.** Name the owner when you allow a change outside a room (`railing`, `living.ts`), and tell the others.
- **Decisions reach every agent at once.** "Shots pass through rails" touched five; the one told late had to redo a robot's hiding place.
- **Brief with pictures and numbers:** the plate, the reference, today's cost, the limit, and the worst faults in order. Three root causes work better than a list of twelve.
- **After a stop,** look at each worktree, read what was not yet reviewed, and resume the agents nearest to done.

## Review

- **Look yourself, side by side, from the fixed cameras.** Agents score their own rooms about a point or two high: the Heart came in at 8 and was a 6. Say what you see and send it back.
- **Judge in this order:** big shape and light, colour against the picture, density, the hero, then close-ups. A grey room with fine bolts is still a grey room.
- **Rerun what the report says was not rerun,** on the merged code: walks, vaults, fight scripts, build. Ask about anything that only fails sometimes.
- **When rounds bring less and less, move on** and come back with fresh eyes or a new technique. The Heart's jump came from baked plant cards and a bounce volume, not from a third pass of tuning.
- **Close the loop:** each report names what it taught which skill. No lesson, no landing.

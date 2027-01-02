---
name: room-blockout
description: Build a playable checkerboard room in Cryo-Break. Use for the blockout units of any level (Hydroponics, Foundry) or similar work that connects traversal, combat, room progression, checkpoints, and dialogue, including a second fight in a finished room.
---

# Playable room blockouts

## Planning a whole level

- **Write the level's `blockout.md` first:** what is decided, units small enough to finish and check in one sitting, when a unit is done, and a *Handoff* the next unit reads. Examples: [Level 2](../../../docs/level-2/blockout.md), finished, and [Level 3](../../../docs/level-3/blockout.md).
- **Settle the joins first:** how the level before ends and how the next begins (`level-design`, *Join the levels*). The first and last units build the real way in and way out, not a bare start point.
- **Put the riskiest thing early,** and stop there for Chris to play it. The rest of the level is sized around it.
- **Replacing a level that is already playable:** build beside it as a dev-only level (`src/main.ts` shows how) and swap when Chris says so.

## Start from the connections

1. Read [CONTEXT.md](../../../CONTEXT.md) and the *Build the blockout* row in the level's README ([Level 2](../../../docs/level-2/README.md), [Level 3](../../../docs/level-3/README.md)). Open the active unit, its handoff, the room's section, its approved lines, and its part of the map. Use the `level-design` skill for layout, `playtest` for browser checks, and `voice-dialogue` when the room has lines.
2. Find the existing sill, its floor height and opening, the owning door and its event. Sketch the line from entrance to exit with heights, turns, landmark, fight reveal, and the route out of a fall. Sketch the reverse too.
3. Search the docs, scripts, tests and replays for the door id and for "sealed". Objectives, replays and status lines that expect a dead end all change when it opens.
4. Keep the unit's scope: envelope, slopes, cover, sightlines, simple lighting, encounters and pacing. In a finished room, leave the look alone and spend the effort on staging, flow and timing.

## Build and walk the shell

- Reuse [the checkerboard kit](../../../src/levels/shared/blockout.ts), its color roles and its metre scale. Derive floors and walls from the same cross sections in the layout module. Check all four turns of each tread in plan before walking it ([test](../../../tests/foundry-refit.test.ts)). The first tunnel folded at its flared sill and caught 4 of 6 passes. Turn before the sill and share both jambs.
- Use world-space `[x, y, z]`, feet height for routes and checkpoints, and eye height for sightlines. Match sill, opening and headroom on both sides. One side owns the shared door and jambs. Trace `sees` through multiple openings from route points and a floor grid (`tests/foundry-refit.test.ts`). Routes alone missed the black opening at the blue door seen from the control window. Gate links only behind a shut door.
- A zone's edge is not the door's leaf. The garden airlock ends 0.9 m short of its hatch, so a door that asked only for the zone opened to a player walking back to it. Ask which side of the leaf they are on.
- Zones are boxes, and the first match wins for the player and for drawing. Where a room's box covers a neighbour's walls, push its zone first, give it a `plan` outline, and wrap each side's geometry in `b.claim(zone, …)`. Otherwise walls vanish when a door shuts. `ownLight` stops lamps shining through walls.
- When joining a finished room, cut every layer: the shell's `open`, the wall dressing's `openings`, and the collider behind a fake door. Look at the join from that room's floor. A raised door leaf stands 3.45 m above its frame and needs a wall behind it.
- **A round level in polar coordinates goes fast:** `P(radius, bearing)` and `along()` in [Habitation's layout](../../../src/levels/habitation/layout.ts) gave walls, floors, walks, robot routes and tests from one list, and a whole seven-room shell in an evening. A doorway is a pair of jambs that must both be corners of the wall, with nothing between them. Put robot waypoints 1.3° off the 5° floor seams: a ray exactly on a seam misses, and 44 good legs read as blocked.
- **Keep solids as data and generate the robots' routes from them** (`Solid` in Habitation's `low-layout.ts`, `net()` in `low-navigation.ts`). Moving a table then moves the routes. Check the net is one piece: it came out in several at first, because joint points were a rounding error apart.
- **A room can run under another.** Register the upper one's zone first, and use a shutter that rolls up inside its own opening (`roller.ts`): a sliding one rose through the floor above.
- **Low furniture snags a runner.** An unseen convex hump over each table (`addStaticHull`) lets you run straight across the hall.
- **Meshes a script adds aren't in any room.** Tag them with `g.tagZone(mesh, point)`, or both points for a door between two rooms, and merge their parts. Doing that to Habitation's shutters took 17 to 42% off still views.
- Build round rooms from [blockout-round.ts](../../../src/levels/shared/blockout-round.ts) (walls with gaps, ring floors, curved ramps, railings). Anything that runs through a ceiling needs a hole in its collider too: a vault that looked open stopped the climb.
- Leave room to take a corner at combat pace, with clear floor beyond each ramp before a turn. Put the objective where it reads at eye height on approach.
- Add `playtest.json` routes as you build: both sides of each threshold, every ramp, and the turn into the objective. Add photo spots on the entry lines and at the busiest view. Fix collision and sightlines before tuning combat.

## Make the encounter work from either approach

For a room with no fight, give it a reveal, a reason to look around, and light that points onward. Robots freeze during its ceasefire: enter with one clinging to the player.

- **A crew that waits where you walk must wake when you come near or hit it.** Level 4's last crew woke only on the platform, so you passed it a metre away, asleep.
- **Robots waiting in another room need `hold` and `stowed`.** `hold` only stops them noticing you. Gunfire wakes everyone within 30 m through walls, and a later crew walked to its door and waited behind it (Habitation, 63 damage in a truce).
- Field the opening robots before arrival, while the room is out of sight. If its doors will lock, ray-test every waiting robot from outside each one. A patrolling robot can be shot from the doorway, so hold it still until the player steps in.
- Lock on position well inside, or on the first shot. Handle a player who dashes out under a falling door.
- Prove the beat with real enemies, hazards and weapons. A debug kill can pass where the real hit does not.
- Reuse `groundNavigation` with waypoints across levels and around cover. Add the room's routes to [robot-routes.test.ts](../../../tests/robot-routes.test.ts), which checks every leg and simulates crawlers on them in seconds. For a split with distant ramps, drop crawlers onto the upper lip so they can jump down. Routing from below took 167 s on the repair line, dropping from above took 45 s. The original Foundry aisle replay took 86 s until the gallery had routes up both ramps, then 28 s. Check overhead ambushes at 0.15 s intervals from the entry. Feet were visible only after the grate until the robots started over the approach (foundry-run.js, film). Give every reachable pocket a leg, and fill the wedge under each ramp with `physics.fillUnderRamp`.
- Find stalls by parking an invulnerable player for 25 s at each deck, floor, pit and corner, with robots that can't die. Log damage taken and any robot that stops, with its feet position and waypoint. This also finds safe spots.
- Wake a waiting crew on damage. Gate proximity on the opening crew clearing if one lap can wake three shifts. Test killing the second crew first (foundry-crew.js). Give a fight that locks its doors a watchdog for a robot that stops or falls out of reach, or one lost robot traps the player.
- Before choosing a roster, measure what one of each robot adds in draw calls. Stagger groups to stay in budget, and bring later ones up from where the player can't see.

- Film a sniper's whole tell from the target facing toward and away. The booth and both decks hit for 22 facing away despite clear sight from the gun. Use `foundry-beam.js` to check the reverse view.

## Wire real progression and timing

- Use the room's normal entry, door events and hand gear, and [the shared valve contract](../../../src/levels/hydroponics/ring-valves.ts) in Hydroponics. Keep a committed interaction and a cleared fight as separate facts. Count the whole roster, including robots still waiting.
- Select the checkpoint for the side the player entered. For Hydroponics, add each side to [the arrivals table](../../../src/levels/hydroponics/ring-checkpoints.ts). Exercise death and Restart Checkpoint after an interaction, during the fight, and after clearance. Finished actions and dead robots stay that way, and an unfinished scene is neither consumed nor doubled. Use `game.after()` for timing.
- Wire approved lines as exact speaker and subtitle text so `node scripts/voices.ts list` finds them. Give hints a relevance check and a `maxWait` that outlasts lines from the last room. For motion cued by a later line, time the tail with `linger` from the last words. A fixed hold counted earlier chatter against the loader’s 14 s walk. Never make a door wait only on a line: add a timed fallback. Never tie a line that the story needs to the room you expect the player in: ask what happens if they ran on.
- Start verified retakes as soon as the lines are wired, one after another because they share a manifest. Read a failed take's transcript before retrying. Commit each MP3 with its manifest entry.

## Verify and hand off

```sh
npm run -s playtest -- hydroponics walk=gallery-coil-sill,coil-pit-recovery shots=coil-vault-entry --out /tmp/room
```

- Read the walk output and open the shots. Save a bare `walk`, which runs every route, for the end. `walk` bypasses locks and removes robots: use a `--run` scenario for the rest. A long `--run` result is saved whole in `result.json` under `--out`.
- Stage prior units at the nearest checkpoint, then drive the route with movement, the fight with live shots and the interaction with held E. Route the test player with the robots' navigation and fire in bursts, or it snags and overheats. `p.pose()` advances time and cancels guided moments. Make `game.dialogue.sink.start` return false so lines last their reading time, and watch `hud.logLine` for which ones started. Test both orders and both entrances. [ring.js](../../../scripts/playtests/ring.js) has helpers for walking, fighting and dying, and [tower-return.js](../../../scripts/playtests/tower-return.js) plays a locked fight.
- Give the replay a reaction time, turn limit and aim error. Log health lost after shields by attack, with time and active count. In a 111-damage run two Wasp shots landed under a latched crawler with nine robots active (`foundry-run.js`, `traceHits`). Pair it with stationary and dodge trials, and with a lazy player who only runs laps: that one beat the Titan untouched by 49 charges, until they led the target. The player avoided all 8 charges in five Titan runs, but a stationary player took 16 damage at all four tested heights (`titan-check.js`).
- After a change that can reach other rooms, play the level through with [full-run.js](../../../scripts/playtests/full-run.js), both ways round. With `restarts: true` it dies and restarts at every stage. It also lists every line that was cut off or never heard.
- Rerun the replays for every room that shares a door, script or counter. Run up to three browsers at once, each with its own `--out`. Live fights vary, so run yours three times, and compare a failure with the starting commit (`git worktree add --detach`, then `cp -Rc node_modules`). Chase an intermittent failure with hundreds of randomised tries. Fix a stale replay; report an old bug outside your unit.
- Sample draw calls and triangles at the busiest views, with robots present and shattering, against the `level-design` budget.
- Run `npm run typecheck && npm test && npm run build`, then check the exact commit in a clean worktree, which catches an untracked file. After pushing, confirm the Pages run and that the deployed preview boots.
- Mark the unit done, update the level status, and leave a short handoff: the next sill's position, height and event, the dev shortcut, the budget left, and open choices. Report the normal route to the room, what passed, and what still needs hands on it: sound, combat feel and frame rate.

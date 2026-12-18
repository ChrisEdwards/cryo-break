---
name: room-blockout
description: Build a playable checkerboard room in Cryo-Break. Use for Hydroponics blockout units or similar work that connects traversal, combat, room progression, checkpoints, and dialogue.
---

# Playable room blockouts

## Start from the connections

1. Read [CONTEXT.md](../../../CONTEXT.md) and the level's reading index. For Hydroponics, follow the blockout row in [the Level 2 README](../../../docs/level-2/README.md). Open the active unit, its handoff, the room's section, its approved lines, and its part of the map. Use the `level-design` skill for layout, `playtest` for browser checks, and `voice-dialogue` when the room has lines.
2. Find the existing sill, its floor elevation and opening dimensions, the owning door and its event. Sketch a line from entrance to exit with heights, turns, landmark, fight reveal, and any route out of a fall. Sketch the reverse arrival too when the connection runs both ways.
3. Search the docs, scripts, tests and replays for the sill's door id and for "sealed". Objective text, replays and status lines that expect a dead end all change when it opens.
4. Keep the unit's scope. In Hydroponics, spend the blockout pass on the envelope, slopes, cover, sightlines, simple lighting, encounters, and pacing. The unit brief owns the room's dimensions, story, and future connections.

## Build and walk the shell

- Reuse [the checkerboard kit](../../../src/levels/shared/blockout.ts), its color roles and its metre scale: `slabGeometry` with `blockMesh` for irregular footprints, `blockWalls` for portal cuts, `blockIncline` for ramps and stairs. Group heights, portals and route points in the room's layout module, and derive walls, kerbs and routes along a curve from one function.
- Read map footprints as X/Z. Use world-space `[x, y, z]` for game points, feet height for routes and checkpoints, and eye height for sightlines. Match the sill height, clear opening, and headroom on both sides. Give one side ownership of the shared door and jambs. Link the zones' `sees` entries in both directions, gated by the actual door where appropriate.
- Zones are boxes, and the first match wins for the player and for drawing. Where a curved or diagonal room's box covers a neighbour's walls, push its zone first and wrap each side's geometry in `b.claim(zone, …)`. Otherwise walls vanish when a door shuts.
- When joining a finished room, cut every layer: the shell's `open`, the wall dressing's `openings`, and the collider behind a fake door. Dress what the finished room can see in its own materials, and look at it from that room's floor. A raised door leaf stands 3.45 m above its frame and needs a wall behind it.
- Leave room to take a corner at combat pace. Set the approach and landing points beyond each ramp seam before asking the player to turn. Put the objective where it reads at eye height on approach. A landing lip can hide an objective from below even when a plan view shows a clear line.
- Add `playtest.json` routes as you build. Include both sides of each changed threshold, every ramp, and the turn into the objective. Add photo spots on the real entry lines and at the busiest view. Fix collision and sightline problems before tuning combat.

## Make the encounter work from either approach

For a room with no fight, skip this section. Give it a reveal, a reason to look around, and sound or light that points onward.

- Field the opening robots before arrival. Use position and line of sight to stage the reveal. Put cover, a second firing angle, or a pickup inside the room so it rewards moving in.
- Prove the beat with existing enemies, hazards and the weapon a player would use. A debug freeze or kill can pass where the real hit does not.
- Reuse `groundNavigation` for crawlers with supported waypoints across levels and around cover. Test each pit from where the player or robot can actually land, including behind a ramp. Fill under thin ramps, and send robots to its open foot first, as the Coil Vault's [layout](../../../src/levels/hydroponics/coil-layout.ts) and [script](../../../src/levels/hydroponics/coil-script.ts) do.
- If a browser fight fails, log feet position and current waypoint. Probe the exact spot with a live robot and a waiting player. A robot-free walk can pass where a robot stalls.

## Wire real progression and timing

- Use the room's normal entry point, door events, and hand gear. For Hydroponics, reuse [the shared valve contract](../../../src/levels/hydroponics/ring-valves.ts). Keep a committed interaction and a cleared fight as separate facts. Count the entire roster, including delayed spawns, before emitting clearance.
- Select the checkpoint for the side the player actually entered. For Hydroponics, add each side to [the arrivals table](../../../src/levels/hydroponics/ring-checkpoints.ts), including the neighbours that just gained an entrance. Exercise death and Restart Checkpoint after an interaction, during a multi-stage fight where applicable, and after clearance. Finished actions, used pickups and dead robots stay that way, and an unfinished scene is neither consumed nor doubled. Use `game.after()` for simulation timing.
- Wire approved lines as exact speaker and subtitle text early so `node scripts/voices.ts list` can find them. Give entry hints a relevance check, and a `maxWait` long enough to outlast lines the player may still be hearing from the last room. Keep milestone lines behind the fight and any scripted silence, and invalidate queued directions if the player has already advanced. For a guided scene, handle completion and skip in `onEnd` and let an interrupted scene retry when the script calls for it. Use existing positional sounds for the room's actions.
- When the room has lines, start verified retakes as soon as they are wired, one after another because they share a manifest. Read the transcript of a failed take before generating again, and keep pronunciation fixes in `SPOKEN` so subtitles stay exact. Commit each MP3 with its manifest entry.

## Verify and hand off

Run the focused geometry checks in one browser boot. Substitute the level, route, and spot names. A bare `walk` runs every route and takes about a minute, so run it once at the end.

```sh
npm run -s playtest -- hydroponics walk=gallery-coil-sill,coil-vault-climb,coil-pit-recovery shots=coil-vault-entry,coil-vault-high-entry
```

- Read the walk output and open the shots. `walk` covers both directions, offsets, and strafing with locks bypassed and robots removed. Use a live `--run` scenario for real door events, jumps, the encounter, and progression.
- Stage prior units at the nearest useful checkpoint in a browser fixture. Drive the changed route with movement, the fight with live shots, and the interaction with held E. `p.pose()` advances time and cancels guided moments, so cross the trigger on foot when testing its timing. Simulated steps outrun voice clips, which hold lines for random lengths: make `game.dialogue.sink.start` return false so each line lasts its reading time. The HUD survives `c.load`, so restore any method you wrapped before reloading. Observe `hud.logLine` to check which lines actually started. Assert the arrival side, clearance, and checkpoint result. Test both valve orders where affected. If a future adjoining room is sealed, start the reverse fixture just inside that sill and disclose the staging in the report. [ring.js](../../../scripts/playtests/ring.js) has reusable walking, fighting, jumping and death helpers, and plays the ring through its real doors. See also the [progression tests](../../../tests/coil-vault.test.ts).
- Rerun the replays for every room that shares a door, a script or a counter with yours. They can run beside tests and the build, up to three browsers at once with a separate `--out` each. Live fights vary between runs, so repeat a failure a few times on your tree and on the starting commit (`git worktree add --detach`, then `cp -Rc node_modules`) before you blame your change or the load. Fix a stale replay; report an old bug outside your unit.
- Sample draw calls and triangles at the busiest views with the robots present and compare with the `level-design` budget. Report which parts still need a hands-on pass, including sound, combat feel, or actual frame rate.
- Run `npm run typecheck && npm test && npm run build` before pushing. Check the exact outgoing commit in a clean worktree, which catches an untracked file. When publishing on `main`, confirm the Pages run and check that the deployed preview boots.
- Use the level's done checklist. Mark the completed unit, leave a short handoff with the next sill's position, height, event, and any unresolved design choice, and update the level status where readers look for it. Report the normal route to the room, checks that passed, and anything left unverified.

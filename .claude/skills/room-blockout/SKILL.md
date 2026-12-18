---
name: room-blockout
description: Build a playable checkerboard room in Cryo-Break. Use for Hydroponics blockout units or similar work that connects traversal, combat, room progression, checkpoints, and dialogue.
---

# Playable room blockouts

## Start from the connections

1. Read [CONTEXT.md](../../../CONTEXT.md) and the level's reading index. For Hydroponics, follow the blockout row in [the Level 2 README](../../../docs/level-2/README.md). Open the active unit, its handoff, the room's section, its approved lines, and its part of the map. Use the `level-design` skill for layout, `playtest` for browser checks, and `voice-dialogue` when the room has lines.
2. Find the existing sill, its floor elevation and opening dimensions, the owning door and its event. Sketch a line from entrance to exit with heights, turns, landmark, fight reveal, and any route out of a fall. Sketch the reverse arrival too when the connection runs both ways.
3. Keep the unit's scope. In Hydroponics, spend the blockout pass on the envelope, slopes, cover, sightlines, simple lighting, encounters, and pacing. The unit brief owns the room's dimensions, story, and future connections.

## Build and walk the shell

- Reuse [the checkerboard kit](../../../src/levels/shared/blockout.ts). Use `slabGeometry` with `blockMesh` for irregular footprints, `blockWalls` for portal cuts, and `blockIncline` for continuous ramp collision under slopes or stair treads. Reuse the existing color roles and metre scale. Group the room's heights, portal coordinates, and route points in its layout module.
- Read map footprints as X/Z. Use world-space `[x, y, z]` for game points, feet height for routes and checkpoints, and eye height for sightlines. Derive elevations from the existing deck datum. Match the sill height, clear opening, and headroom on both sides. Give one side ownership of the shared door and jambs. Link the zones' `sees` entries in both directions, gated by the actual door where appropriate.
- Leave room to take a corner at combat pace. Set the approach and landing points beyond each ramp seam before asking the player to turn. Put the objective where it reads at eye height on approach. Check both directions in the browser. A landing lip can hide an orange valve from below even when a plan view shows a clear line.
- Add `playtest.json` routes as you build. Include both sides of each changed threshold, every usable climb or recovery ramp, and the turn into the objective. Add photo spots on the real entry lines and at the busiest view. Fix collision and sightline problems before tuning combat.

## Make the encounter work from either approach

- Field the opening robots before arrival. Use position and line of sight to stage the reveal. Put cover, a second firing angle, or a pickup inside the room so it rewards moving in. Introduce each height or attack in an order the player can read from the arriving side.
- Use existing weapons, enemies, and functional hazards to prove the beat. The Coil Vault's shootable coolant uses the shipped frost rules to release a hanging crawler. The charged wrench kills a crawler with the hit before it can freeze a survivor, so a direct debug freeze would have proved the fall without proving the encounter.
- Reuse `groundNavigation` for crawlers with supported waypoints across levels and around cover. Test each pit from where the player or robot can actually land, including behind a ramp. A thin ramp can admit a crawler underneath, and a sloped side can tempt nav to cut across it. The Coil Vault fills under its recovery ramps and routes a fallen crawler to the open foot before it commits to the ramp centerline. Its [layout](../../../src/levels/hydroponics/coil-layout.ts) and [script](../../../src/levels/hydroponics/coil-script.ts) show the geometry and pursuit together.
- If a browser fight fails, log feet position and current waypoint. Probe the exact landing spot with a live robot and a player waiting on the deck. Repeat after the fix. A robot-free walk can pass while a robot stalls or forces the player off the same ledge in combat.

## Wire real progression and timing

- Use the room's normal entry point, door events, and hand gear. For Hydroponics, reuse [the shared valve contract](../../../src/levels/hydroponics/ring-valves.ts). Keep a committed interaction and a cleared fight as separate facts. Count the entire roster, including delayed spawns, before emitting clearance.
- Select the checkpoint for the side the player actually entered. Exercise death and Restart Checkpoint after an interaction, during a multi-stage fight where applicable, and after clearance. Completed actions, consumed pickups or breakables, and defeated robots should retain their intended state. Check that a mid-beat restore neither consumes an unfinished scene nor duplicates its effects. Use `game.after()` for simulation timing.
- Wire approved lines as exact speaker and subtitle text early so `node scripts/voices.ts list` can find them. Give entry hints a relevance check. Keep milestone lines behind the fight and any scripted silence, and invalidate queued directions if the player has already advanced. For a guided scene, handle completion and skip in `onEnd` and let an interrupted scene retry when the script calls for it. Use existing positional sounds for the room's actions.
- Start verified retakes once the exact lines are wired, while geometry and tests are still in progress. Run the retakes in sequence because they write the same manifest. Use the transcript to diagnose a failed take before spending another generation, and keep pronunciation adjustments in `SPOKEN` so approved subtitles stay exact. Include each new MP3, its manifest entry, and any direction or text change in the same commit.

## Verify and hand off

Run the focused geometry checks in one browser boot. Substitute the level, route, and spot names.

```sh
npm run -s playtest -- hydroponics walk=gallery-coil-sill,coil-vault-climb,coil-pit-recovery shots=coil-vault-entry,coil-vault-high-entry
```

- Read the walk output and open the shots. `walk` covers both directions, offsets, and strafing with locks bypassed and robots removed. Use a separate live `--run` scenario for real door events, the encounter, and progression. Use the `playtest` skill for jumps, ladders, or other transitions that need driven input.
- Stage prior units at the nearest useful checkpoint in a browser fixture. Drive the changed route with movement, the fight with live shots, and the interaction with held E. `p.pose()` advances time and cancels guided moments, so cross the trigger on foot when testing its timing. Observe `hud.logLine` to check which lines actually started. Assert the arrival side, clearance, and checkpoint result. Test both valve orders where affected. If a future adjoining room is sealed, start the reverse fixture just inside that sill and disclose the staging in the report. See the [Coil Vault replay](../../../scripts/playtests/coil-vault.js) and [progression tests](../../../tests/coil-vault.test.ts).
- Sample draw calls and triangles at the busiest views with the robots present and compare with the `level-design` budget. Report which parts still need a hands-on pass, including sound, combat feel, or actual frame rate.
- Run `npm run typecheck && npm test && npm run build` before pushing. Check the exact outgoing commit, especially when adding recorded assets. A clean checkout catches a missing tracked clip that a dirty worktree can hide. When publishing on `main`, confirm the Pages run and check that the deployed preview boots.
- Use the level's done checklist. Mark the completed unit, leave a short handoff with the next sill's position, height, event, and any unresolved design choice, and update the level status where readers look for it. Report the normal route to the room, checks that passed, and anything left unverified.

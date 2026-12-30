# Handoff for the quench channel join

Continue from Hydroponics to play the join. For the climb alone use `?level=foundry-refit`.

## Built and checked

1. The main opens through the channel floor. The [room brief](README.md#the-quench-channel) describes the heights, waterline and frozen lid. Both ends share the lining and joint kit. The Level 2 view is in `playtest-out/qhydro`.
2. The grate and control room routes pass in both directions, off centre and strafing. Culling changed none of 568 views.
3. The shelf follows each wall. The tilted slabs leave the lane free. All three stuck tests passed.
4. The six chain hoists park the loads above the waterline. The final four-camera sheets are in `playtest-out/q-before` and `playtest-out/q-after`. See [costs and brightness](rooms.md#quench-channel).
5. The climb uses a private ladder grip. At 3 s the grate is shut. Skip, death and Restart Checkpoint leave it solid at the channel start. The Titan shortcut bypasses the climb with the grate shut and keeps its existing destination at the Titan approach.
6. The recorded arrival line plays on the climb. The freight lift hint waits for channel clearance and expires on entering control. Four story tests passed. Replay with `npm run -s playtest -- foundry-refit --intro --hud --sheet --run scripts/playtests/quench-arrival.js --out playtest-out/arrival`. The final film is in `playtest-out/q5`.

## Campaign join

Both sides use the same 1.78 m bore radius and 1.2 m throat radius. The channel casts cold white light down the last climb, with the small amber lamps still visible. The first view follows the ladder through the fade before turning towards the grate. Replay the handoff with `join: true` in [full-run.js](../../scripts/playtests/full-run.js).

## Verification

- Step 7 — Map syntax, profiles, death, Titan bypass and 568 culling views passed. The map, room costs, skills and eight completed TODO items are updated.
- Step 8 — Local main was already an ancestor. `npm run check -- foundry-refit` passed on `c52e450` with typecheck, build, all 808 tests, 34 of 34 routes and both full runs to the report. That check predates rounds 6 and 7. No merge or push.

- Round 6 — Types and four cameras passed. Corrected inward frost offset and moved two piles after review. Next work — Round 7 kerb, light, silt and final verification.

- Round 7 — Types, 56 tests, 12 walk passes, 568 culling views and four profiles passed. Next work — Review only. Stopped.

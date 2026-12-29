# Handoff for the quench channel join

Branch `quench-join` remains local. Play `?level=foundry-refit`. The campaign still loads the old Foundry.

## Built and checked

1. The main opens through the channel floor. The [room brief](README.md#the-quench-channel) describes the heights, waterline and frozen lid. Both ends share the lining and joint kit. The Level 2 view is in `playtest-out/qhydro`.
2. The grate and control room routes pass in both directions, off centre and strafing. Culling changed none of 568 views.
3. The shelf follows each wall. The tilted slabs leave the lane free. All three stuck tests passed.
4. The six chain hoists park the loads above the waterline. Round four comparisons are in `playtest-out/q4`. The last ramp is still darker than the reference.
5. The climb uses a private ladder grip. At 3 s the grate is shut. Skip, death and Restart Checkpoint leave it solid at the channel start. The Titan shortcut bypasses the climb with the grate shut and keeps its existing destination at the Titan approach.
6. The recorded arrival line plays on the climb. The freight lift hint waits for channel clearance and expires on entering control. Four story tests passed. Replay with `npm run -s playtest -- foundry-refit --intro --hud --sheet --run scripts/playtests/quench-arrival.js --out playtest-out/arrival`. The final film is in `playtest-out/q5`.

## Separate campaign work

Change the light at the upper end of the Level 2 climb when switching the campaign to the refit. Play across the transition then. Leave those two tasks and the parent join open in TODO.md. Sound, mouse feel and real frame rate still need human review.

## Verification

- Step 7 — Map syntax, profiles, death, Titan bypass and 568 culling views passed. Next work — Step 8 rebase and full check.

# Level 3 handoff: the job in hand

**One job, rewritten when it changes. Never add a history:** git has it. How lead and builder work together: skill `level-refit`, *Leading Codex*. Codex paints reference pictures; Claude builds.

Written 2026-12-31. **The job: polish.** The Ingot Gallery (roof, hoist, trench walls, light) and the Tool Crib (vault ribs, ramp cleats), then the weakest view of each other room.

## Codex: paint batch 4 (twenty pictures), then stop and report

Batch 3 is approved, all twelve. Skills for this job: `.claude/skills/level-design/realism.md` only. Change no code and commit nothing.

1. Work in `/Users/chrisedwards/projects/oss/cryo-break/.claude/worktrees/l3-polish` (not the main checkout).
2. The prompts are in `docs/prompts/foundry-images.md`, *Batch 4 · the other nine views, and eleven model sheets*. Views: the entry's own text, then POLISHED, TRUE and STYLE. Model sheets (FM): the entry's own text, then SHEET.
3. Plates for the views are `playtest-out/plates/foundry-refit-<code>.jpg` (small letters, without the `-v2` or `-v3`). Attach the plate first, then the picture the entry names. For a model sheet attach only the picture it names. All pictures are in `reference-images/foundry-refit/`.
4. **Views: CF1-v2, CF2-v2, CF4-v2, CF6-v2, CR2-v3, LB2-v2, RL4-v2, QC2-v2, QC3-v2. Sheets: FM17 to FM27.** In that order. Save each as `reference-images/foundry-refit/<CODE>.jpeg`, quality 90, 1920 wide. Don't overwrite an older picture.
5. Hold from batch 3: camera and floors exact, lettering left blank, no invented numbers, no two bays alike, a pale floor stays pale.
6. Look at each once. Edit once if the camera, a floor, wall, rail or opening moved, or a machine could not work; then go on.
7. Join them into `playtest-out/batch4a.jpg` (views) and `playtest-out/batch4b.jpg` (sheets), 2 across, 960 wide each. Report with `hc send t3q "<codes done, faults you still see, share of the 5-hour limit used>"`, and stop.

## Waiting for Chris

1. Notes from playing the lift, gallery, repair line and tunnel.
2. Sounds nobody has heard yet: `npm run listen`.
3. Heat squads: not switched on in any campaign level.

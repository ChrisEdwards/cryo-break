# Level 3 handoff: the job in hand

**One job, rewritten when it changes. Never add a history:** git has it. How lead and builder work together: skill `level-refit`, *Leading Codex*. Codex paints reference pictures; Claude builds.

Written 2026-12-31. **The job: polish.** The Ingot Gallery (roof, hoist, trench walls, light) and the Tool Crib (vault ribs, ramp cleats), then the weakest view of each other room.

## Codex: paint batch 2 (ten pictures), then stop and report

Batch 1 (IG2-v4, TL3) is approved: right materials, right structure, camera held. Skills for this job: `.claude/skills/level-design/realism.md` only. Change no code and commit nothing.

1. Work in `/Users/chrisedwards/projects/oss/cryo-break/.claude/worktrees/l3-polish` (not the main checkout).
2. The prompts are in `docs/prompts/foundry-images.md`, section *Polish pictures · 31 December*. For each code join its own text, then POLISHED, TRUE and STYLE from the same file (model sheets, FM: its text, then SHEET).
3. The plates are `playtest-out/plates/foundry-refit-<code>.jpg`, 1600×900 (drop the `-v4`). Attach the plate first, then the picture the entry names from `reference-images/foundry-refit/`.
4. **Paint IG1-v4, IG3-v4, IG7, IG8, IG9, TL1-v2, TL2-v2, TL4, FM15, FM16,** in that order. Save each as `reference-images/foundry-refit/<CODE>.jpeg`, quality 90, 1920 wide.
5. What to hold better than in batch 1: the overhead beam keeps the plate's own line. No two bays alike: one chain in a view, not one in each bay. Lamps that are lit in the plate stay lit. Leave small lettering blank rather than garbled.
6. Look at each once beside its plate. Edit once if the camera, a floor, wall or ladder moved, then go on.
7. Join the ten into one contact sheet, `playtest-out/batch2.jpg`, 2 across, 960 wide each. Report with `hc send t3q "<codes done, faults you still see, share of the 5-hour limit used>"`, and stop.

## After that

Batch 3 is the weakest view of each other room. The lead writes it while batch 2 is painted.

## Waiting for Chris

1. Notes from playing the lift, gallery, repair line and tunnel.
2. Sounds nobody has heard yet: `npm run listen`.
3. Heat squads: not switched on in any campaign level.

# Level 3 handoff: the job in hand

**One job, rewritten when it changes. Never add a history:** git has it. How lead and builder work together: skill `level-refit`, *Leading Codex*. Codex paints reference pictures; Claude builds.

Written 2026-12-31. **The job: polish.** The Ingot Gallery (roof, hoist, trench walls, light) and the Tool Crib (vault ribs, ramp cleats), then the weakest view of each other room.

## Codex: paint batch 1 (two pictures), then stop and report

Skills for this job: `.claude/skills/level-design/realism.md` only. Change no code and commit nothing.

1. Work in `/Users/chrisedwards/projects/oss/cryo-break/.claude/worktrees/l3-polish` (not the main checkout).
2. The prompts are in `docs/prompts/foundry-images.md`, section *Polish pictures · 31 December*. For each code join its own text, then POLISHED, TRUE and STYLE from the same file.
3. The plates are `playtest-out/plates/foundry-refit-<code>.jpg`, 1600×900. Attach the plate first, then the picture the entry names from `reference-images/foundry-refit/`.
4. **Paint IG2-v4 and TL3.** 16:9, the highest resolution you have. Save as `reference-images/foundry-refit/IG2-v4.jpeg` and `TL3.jpeg`. JPEG, quality 90, 1920 wide or more.
5. Look at each once beside its plate. If the camera moved or a floor, wall or ladder changed place, edit it once more, then move on.
6. Report with `hc send t3q "<codes done, faults you still see, share of the 5-hour limit used>"`, and stop.

## After that

The lead approves or corrects, then sends the next batch by code. Batch 2 is IG1-v4, IG3-v4, IG7, IG8, IG9, TL1-v2, TL2-v2, TL4, FM15, FM16.

## Waiting for Chris

1. Notes from playing the lift, gallery, repair line and tunnel.
2. Sounds nobody has heard yet: `npm run listen`.
3. Heat squads: not switched on in any campaign level.

# Level 3 handoff: the job in hand

**One job, rewritten when it changes. Never add a history:** git has it. How lead and builder work together: skill `level-refit`, *Leading Codex*. Codex paints reference pictures; Claude builds.

Written 2026-12-31, night. **The job: build Chris's notes of 31 December** (`TODO.md`, *Level 3*). Codex paints close-ups of the station meanwhile.

## Codex: six sheets of the station's outside, then stop and report

Skills for this job: none. Change no code and commit nothing. Chris said yes to this on 2026-12-31.

1. Work in `/Users/chrisedwards/projects/oss/cryo-break/.claude/worktrees/l3-polish`. Claude builds in the same folder: touch nothing but the pictures.
2. Prompts: `node scripts/image-prompt.mjs station SD1` and so on, in `docs/prompts/station-images.md`. Attach `reference-images/station/ST1.jpeg` first, then the second picture the entry names.
3. In this order: **SD1, SD3, SD2, SD6, SD5, SD4.** Save each as `reference-images/station/<CODE>.jpeg`, quality 90, 1920 wide, as soon as it is painted.
4. Count before you save: six wings, six domes, six glasshouses, two docks, six radiator stacks, seven clamps. Radiators shut, glasshouses white. Edit once only if a count or shape is wrong.
5. `hc send t3q "<codes done, faults you see, limit left>"`, and stop.

## Claude: build from batch 8

Skills: `room-finish`, `level-design`, `playtest`; `ice-and-water` for the main. The pictures are `reference-images/foundry-refit/<CODE>.jpeg`; what not to copy from them is at the top of *Batch 8* in `docs/prompts/foundry-images.md`. Each view has a camera of the same name in `playtest.json`, for `compare`.

| Note in `TODO.md` | Pictures | Where |
|---|---|---|
| Glass room | RL11, FM48 | `load-test.ts`, `loft-front.ts` |
| Split mould | RL12-v2, FM45 | high lane, left of the red elbow |
| Workstations | RS1 to RS8, RS3-pump, FM46, FM47 | `repair-stations.ts` |
| Bench by the amber key | RL13 | end of `pattern-loft.ts` |
| Hook track into the wall | RL14 | `repair-track.ts` |
| Ice with no pipe | TN9 | `pipeGallery` in `tunnel-stretches.ts` |
| Freight lift label | FL6 | `casting-ports.ts` |
| Crane ladder's platform | CB4 | `board` in `crane-walk.ts` |
| Gaps on the west track | CB5 | `crane-walk.ts`; `crane-west.js` must still pass |
| Loft secret | IG10, IG11 | `gallery-loft.ts`. Chris approved the hideaway and the climb (2026-12-31) |
| Counterweight's texture slides | none | a bug in the freight shaft |

## Waiting for Chris

1. Notes from playing the lift, gallery, repair line and tunnel.
2. Sounds nobody has heard yet: `npm run listen`.
3. Heat squads during the Titan fight: built off, one switch in `T.foundry`. Try both.
4. Level 2's heat squads: whether every one is Eels ([question](../level-2/README.md)).

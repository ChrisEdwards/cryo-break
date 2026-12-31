# Level 3 handoff: the job in hand

**One job, rewritten when it changes. Never add a history:** git has it. How lead and builder work together: skill `level-refit`, *Leading Codex*. Codex paints reference pictures; Claude builds.

Written 2026-12-31, evening. **The job: heat squads in the Foundry,** round 2. Codex builds; Claude reviews and merges. Round 1 (seven entries, the holds, SPARK's reply, `foundry-squads.js`) is accepted: don't rework it.

## Codex: round 2, hot against cold. Then stop and report

**Skills for this job:** `playtest` only. **Where:** `/Users/chrisedwards/projects/oss/cryo-break/.claude/worktrees/l3-polish`, branch `l3-polish`. Commit after each step. Don't merge or push. The weekly limit is short: few steps, worst first.

1. **The quench gun's lesson comes first.** One crawler unfolds in front of you as you leave the Crib, then two more (`issue()` in `script.ts`), 6 m from the new bay. In the hall, `squadsHeld()` must be true until `casting_live`, and a player who arrives hot gets the first squad only after that. Add the case to `foundry-squads.js` and to `tests/`.
2. **Measure three players,** on both routes, with `foundry-run.js` (`full`): `globalThis.style`
   - `hot`: Pulse, scatter and lance only, never the quench gun or wrench;
   - `mixed`: as it plays now;
   - `cold`: freezes with the quench gun and canisters, shatters with the wrench or Pulse.
   For each: squads promised and in which rooms, peak heat, time in HIGH, health lost, health lost to squad robots, deaths, time. Squads come from `game.director`; `lastDispatch.blame` says what caused one. One line per run. The six runs go two at a time; give each its own `--out`.
3. **Tune until it reads like this:**

   | Player | Squads in the level | The rest |
   |---|---|---|
   | cold | 0 | |
   | mixed | 1 to 3 | not all in one room |
   | hot | 4 or 5 | harder, and still won: no more than about half again the health lost of the same run with `budget: 0` |

   Turn only the Foundry's own knobs: `T.foundry` (budget, weights), which squads, and if you must a `cooldown` of its own for this level. **`T.heat` and `T.reinforce` are shared with Levels 1 and 2: don't change them.** If the targets can't be met without them, stop and say so with the numbers.
4. **Docs:** the table of the six runs goes in `docs/level-3/blockout.md` beside the full runs, replacing nothing else; one line in `docs/DECISIONS.md` if a rule changed.

### Done means

- `npm run check -- foundry-refit --run scripts/playtests/foundry-squads.js` passes on your last commit, once, in the foreground.
- `hc send t3q "<commit, the six runs in one line each, what you changed, what you doubt, limit left>"` and stop.

## Waiting for Chris

1. Notes from playing the lift, gallery, repair line and tunnel.
2. Sounds nobody has heard yet: `npm run listen`.
3. Heat squads during the Titan fight: built off, one switch in `T.foundry`. Try both.
4. Level 2's heat squads: whether every one is Eels ([question](../level-2/README.md)).

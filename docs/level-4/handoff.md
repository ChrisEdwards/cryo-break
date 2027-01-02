# Codex's job: the Porter and the Attendant

Rewritten for each job. The whole plan is in [blockout.md](blockout.md).

**Skills for this job:** read `.claude/skills/new-enemy/SKILL.md`, `.claude/skills/robot-animation/SKILL.md` and `.claude/skills/playtest/SKILL.md`, one file per command. The *Continuous Learning* rule in `AGENTS.md` applies to you: research first, and write what you prove into the skill that covers it, in the same change.

**Where:** your own worktree, `.claude/worktrees/l4-robots`, on branch `l4-robots`. Never edit the main checkout: Claude is building the level there. Don't touch `src/levels/`, `src/audio/` recordings or `TODO.md`. No subagents.

## Build

Two stand-ins: **real behaviour, tells and timing; plain models.** A clear silhouette from simple shapes in the robot kit's materials, no painted skin. Chris will judge the fights with them tomorrow morning.

### Porter (`src/game/porter.ts`, type `'porter'`)

Hauled luggage and furniture. Heavy and fast, about 2.2 m tall, two long forks or arms in front, a flat back.
- **Charges:** a tell of about 0.9 s (lowers its forks, lamps go white, a rising sound), then a straight run at about 13 m/s that it can barely steer. A dash sideways beats it.
- **Pins what it catches:** it carries the player a few metres and holds them for about 1 s with light damage, then lets go. Firing or swinging point blank, a freeze, or its death frees the player at once. Never through a wall, off a ledge or into a place they can't leave. Never twice in a row without a gap of a few seconds.
- **Misses:** hitting a wall or cover stuns it for about 1.5 s with its back open: extra damage there.
- **Gets everywhere:** it follows `chasePoint` exactly as `Crawler` does (`src/game/crawler.ts:22,84-105`), up ramps about 4 m wide and 20° steep. Nobody may stand on an upper floor in safety. Without line of sight it walks the route at about 6 m/s, and charges only along ground it has checked is there (`ballClear`, and a floor under every metre of the lane).
- About 260 health to start with. Numbers in `T.porter`.

### Attendant (`src/game/attendant.ts`, type `'attendant'`)

Runs on a service rail in the ceiling and drops on you.
- `rail?: THREE.Vector3[]`: the polyline it hangs from, set by the level after `spawnEnemy`. If its last point equals its first, it is a loop. It rides the rail towards the player at about 7 m/s, hanging about 1.2 m under it, and can be shot the whole time.
- **The drop:** over or near the player it stops, its arms fold and a light cone marks the floor for about 0.8 s, then it falls. Landing hurts within about 1.6 m. Shot hard enough or frozen during the tell, it falls stunned instead.
- **On the floor** it fights at close range: quick, light, two swipes and a pause. It follows `chasePoint` too. After about 8 s, if it is near its rail and hasn't been hit for 2 s, it climbs back up, which takes about 1 s and can be interrupted.
- Without a rail it is a floor robot and never climbs.
- About 90 health. Numbers in `T.attendant`.

### Both

- Registered everywhere a type must be: `EnemyType` (`src/game/enemies.ts:20`), `spawnEnemy` (`src/game/game.ts:906`), the showroom, and anything a typecheck or test names.
- Answer every question under *What an enemy has to answer* that applies: `standDown`, `onWarp`, freezing and dying in the middle of every attack, tokens released, no colliders left behind, `hold` and `stowed` respected.
- Sounds: reuse existing ones that fit, by name. Record nothing.
- Tests in `tests/porter.test.ts` and `tests/attendant.test.ts` on `tests/hydro-arena.ts`, at 25, 60 and 144 fps: the charge and its miss, the pin and every way out of it, a charge beside a ledge, the drop, the stunned drop, the climb back.

## Done when

- `npm run typecheck` and `npx vitest run tests/porter.test.ts tests/attendant.test.ts` pass, and `npm test` once at the end.
- You filmed each in a real room with `npm run playtest -- foundry-refit --fight --sheet --run <script>` and looked at the sheet. Keep the scripts as `scripts/playtests/porter.js` and `attendant.js`.
- Committed on `l4-robots` in steps, each with a message that says what changed. Don't push or merge.
- Then **stop and report**: write what is built, the numbers, and what you couldn't check at the end of this file, commit, and end your turn.

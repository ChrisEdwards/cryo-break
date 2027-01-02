# Codex's job: everything past the yellow line

Rewritten for each job. Why the level is growing, and the plan both of us agreed: [README.md](README.md#the-rooms).

**Chris, 2027-01-02:** the level must be *"the size and length of play that is the same as the other levels"*. *"What is up with rooms with a parallel upper and lower track? NO MORE OF THESE"*. And: *"Make sure you use the appropriate skills...both of you."*

**Skills, one file per command:** `level-design` (and `realism.md`), `room-blockout`, `playtest`; `new-enemy` if you touch a robot. Write what you prove into the skill that covers it.

**Where:** `npm run worktree -- l4-high`, then reset it to branch `l4-bigger`. Claude works in `.claude/worktrees/l4-bigger` and merges. No subagents. Don't touch recordings, `TODO.md` or `main`.

## Yours, and only yours

`high-layout.ts`, `high-build.ts`, `high-crews.ts`, `high-navigation.ts`, `high-script.ts`, `tram.ts`, new files beginning `high-`, `filter-bay.ts`, `laundry.ts`, `tests/habitation-high.test.ts`, `scripts/playtests/habitation-high.js`. Routes, spots and vaults: `src/levels/habitation/playtest-high.json`, which Claude folds into `playtest.json`. If a shared file (`polar.ts`, `shell.ts`, `ground.ts`, `stage.ts`, `crew-kit.ts`, `script.ts`) needs something, ask, or add to the end of it and say so.

## The contract

- **The door between us:** `serviceDoor`, 46.3 to 51°, sill at y 20, from r 28.6 to your wall at r 31. Claude owns the leaf, the terrace, the pair of truce robots, the crossing and its checkpoint at (36, 50°, 20), so keep the floor there flat. You own the throat and everything beyond.
- **`High` in `high-script.ts`** is called by `script.ts`: `tick` always, `update` from the crossing on while the player lives, `onEmit`, `checkpointAllowed` (decides every checkpoint once `crossed`), `cue`, `next`, `objective`, `onRespawn`, `unlock`, `passed`, `stages`. `Ties` is what you get back: the service door's leaf, `talk`, `sweep`.
- **New events you emit** go in the `events` list in `index.ts`. Tell Claude, or add them.
- **Stages** (`stage.ts`) are cumulative: give each new room one, so `?at=fans`, `?at=filters`, `?at=laundry` work.
- **Robots** find routes by room: one `Ground` for each in `HIGH_GROUNDS`. `holds` must tell your rooms from those above and below at the same x and z. The street's homes reach r 57, y 12 to 17, under bearings 241 to 332.
- **All lines and the tram's last call stay as they are.**
- **Nothing counts on a radius alone:** no sweep that could reach a later crew, and no live straggler swept away to end a fight.

## Done when

- The rooms of the plan play from `?level=habitation&at=walls` to the tram, in about 175 s on the test player. Two runs out of three without a death.
- No room has two ways side by side from its entrance to its exit.
- Typecheck, tests, every new route in `walk`, and someone has looked at a picture of each room from its entrance.
- Restart and death at every stage leave a way on. Nothing can be run past.
- Committed in steps on `l4-high`, not pushed. Report at the end of this file, then `hc send t3q "high half done"`. Say so earlier if you are stuck, or when your layout is settled.

## Report

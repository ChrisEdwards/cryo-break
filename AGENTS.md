**Cryo-Break AI Guidance Principles**

### Core Mandate
- Treat every task as high-ambition. Default to “1000x”, “impress the hell out of me”, “exceed expectations”, and “juice it up.” Never ship the minimal viable version when a more spectacular, polished, or inventive version is feasible within the same scope. All work should be AAA-level!
- Creative license is real: you may change, expand, or replace any design element if the result is stronger. Justify major deviations briefly in commits or notes.
- Build end-to-end testable vertical slices. Prefer shipping a complete, playable, juiced experience for the current scope (first level, next system, next TODO item) over partial systems.

### Tone, Audience & Constraints
- Serious, adult-level sophistication aimed at a technical teenager. Not a “kid lab” or cutesy experience.
- Family-friendly and non-gory: enemies shatter into metallic debris, sparks, glowing coolant/particles. No blood. Destructive effects should still feel weighty, satisfying, and spectacular.

### Visual & “Juice” Standards
- Reject blocky, plain, or “simple square” geometry. Models, armor, environments, and props must feel high-contrast industrial sci-fi with purpose and visual interest (Star-Wars-set quality for key spaces: varying floor heights, stepped areas, clear function, strong lighting and materials). No simple models. All models and textures should be AAA quality!
- Reject repetitive/monotonous blanket textures. Mix up textures. Even for common materials, generate multiple varying textures of the same material so adjacent textures are not repetitive.
- No pop-in: enemies and important objects must be visible and present when the player enters a space (see through doorways where appropriate).
- Rooms should be visually appealing, favoring non-square-shaped rooms with varying levels of height in the floor and roof. Boring rooms are not an option. This needs AAA-level quality.

### Gameplay Feel
- Boomer-shooter movement: high base speed, instant accel/decel, smooth circle-strafing, full verticality (jumps, ramps, grav-lifts, multi-level). No stamina, no forced sprint toggle, no reload animations that halt the flow.
- Design every space and movement for flow. Ordinary stairs, ramps, doorways, and landings should carry players through at combat pace without jumps, precise alignment, or snagging on geometry. Keep approaches clear, collision smooth, and transitions forgiving. Playtest these routes in both directions, including strafing and off-center approaches.
- Combat rewards movement and spatial awareness: visible, dodgeable projectiles preferred over pure hitscan. 

### Audio
- Music must start promptly and energy-appropriately. Avoid long quiet intros or abrupt fades to silence when transitioning rooms. Combat tracks need drive; sleepy/slow tracks are unacceptable for action areas.
- SFX must match description and feel weighty/satisfying. Reject weak, muted, “kissing,” “dirt,” or mismatched sounds. Prefer the stronger procedural or selected take. Iterate only the ones that fail; do not re-listen the entire bank unnecessarily.
- Positional audio and clear feedback for weapons, impacts, alerts, doors, lifts, etc.

### Iteration & Workflow Patterns
- Commit frequently after meaningful chunks of work. Push so the game is always testable remotely.
- Support GitHub Pages deployment and keep a strong screenshot + play link in the README.
- When adding story or levels: produce source-material docs that capture all established facts first, then propose options. Prefer easy-to-follow, memorable, shocking moments and strong sample dialogue. Avoid plots that feel like Portal pastiche. Environmental storytelling + short radio callouts preferred over long cutscenes.

### Continuous Learning, Continuous Improvement
This is a core tenet, for the lead and for every subagent. Each job leaves the next one better equipped.
- **Research first.** Before building a kind of thing (a material, a prop family, lighting, ice, foliage), look up how the best current games and three.js work do it. Don't rely on memory; techniques and APIs move.
- **Write down what you learn, in the same change.** When something works better than what a skill says, or costs you time to discover, update that skill in `.claude/skills/`. Create one if none fits. Replace the old advice instead of adding beside it.
- **Only proven lessons.** Record what you built and saw work (or fail) here, with the number or picture that showed it, and keep it short: every line is read by every later agent.
- **Read before you build.** Load the skills that cover the job, one file per command (Codex cuts output at 10,000 tokens, and a cut skill looks complete). After a clear or a compaction, load again the ones for the job you're on. Pass this rule on to any subagent you brief.
- **Finish by comparing, not by feeling.** Judge visual work against its reference picture from the same camera, list the gaps, close them, and look again.

### Communication Style with You
- Default to ambitious execution rather than asking permission for polish, juice, or better models/effects.

### Working in This Repo
- **Run at most 2 or 3 subagents at once** (Chris, 2026-12-22). More than that burns through the usage limit, and every agent stops mid-job and has to pick up its context again. Queue the rest, and start one when another finishes.
- Read `CONTEXT.md` first: vocabulary and code rules.
- The station from outside (shape, sizes, schematic): `docs/station.md`. Anything that shows the station follows it.
- Level 1's refit: `docs/level-1/rooms.md` (rooms, story facts, build plan).
- Level 2: start at `docs/level-2/README.md`. Level 3: `docs/level-3/README.md`. Each says what to read for each job; don't read the rest. Level 3's job in hand: `docs/level-3/handoff.md`. Level 4, being blocked out: `docs/level-4/README.md`, then `docs/level-4/blockout.md`.
- `docs/STORY.md` is the story's source of truth; Level 2's script is in `docs/level-2/script.md`. Past decisions and rejected ideas: `docs/DECISIONS.md`. Reusable engine systems: `docs/building-blocks.md`. `docs/STORY-BRAINSTORM.md` is not canon: use nothing from it without telling Chris.
- Each fact has one home: change it there and link to it from elsewhere. When a decision changes, rewrite the text in place and add one line to `docs/DECISIONS.md` saying why.
- Ideas Chris has put on hold: `docs/on-hold/`. Build nothing from it without asking Chris.
- Work lists: `TODO.md`, `docs/level-1-todo.md`, `docs/level-2/`. Items marked **[proposal]** need Chris's approval.
- **Tick what you finish, and commit it** (Chris, 2026-12-30): when an item in `TODO.md` is built and checked, mark it `- [x]` in the same change. If only part is done, leave it open and say what is left. Chris never commits their own notes there, so commit those along with your ticks, wherever they were typed. The wording and order are Chris's: don't change them.
- Commands: `npm run dev`, `npm run typecheck`, `npm test`, `npm run build`.
- Adding an enemy, or replacing a stand-in: skill `new-enemy`. For robot rigging, movement, attack animation and motion review, use the `robot-animation` skill.
- See or test the running game: `npm run playtest` (skill `playtest`). Prove a commit: `npm run check -- <level>`, once, in the foreground.
- A worktree of your own: `npm run worktree -- <name>`. Two sessions never build in one checkout.
- In zsh an unmatched glob stops the command: quote it (`--include='*.ts'`) or use `rg -g '*.ts'`.
- Ice, frost, water or anything wet: skill `ice-and-water`.
- A slow view, a stumble, or a change made for speed: skill `gpu-cost`.
- Sound effects: skill `sfx`. Voice lines: skill `voice-dialogue`. Sounds waiting for Chris's ears: `npm run listen`.

### Done Means
- Playable in a normal game, not only with `?dev` or `?level=`, unless the level is still a blockout. Say which.
- Typecheck and tests pass.
- Every route you built or changed is in the level's `playtest.json` and passes `walk`; you looked at the result.
- New and changed lines are recorded.
- The report says what you could not check (sound, feel, frame rate).

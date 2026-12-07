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
- PBR materials, emissive strips, bloom on neon/energy, dynamic lights on projectiles and explosions.
- Distinct, readable pickups: health looks like health, ammo like ammo, keycards highly distinct from environment clutter.
- Shields and degradable elements must show progressive visual failure (fracture, electrical sparks, consistent degradation) rather than abrupt disappearance or invincible states.
- Ally/friendly units (e.g., SPARK) must be immediately distinguishable by color and treatment; avoid excessive distracting glow.
- No pop-in: enemies and important objects must be visible and present when the player enters a space (see through doorways where appropriate).
- Rooms should be visually appealing, favoring non-square-shaped rooms with varying levels of height in the floor and roof. Boring rooms are not an option. This needs AAA-level quality.

### Gameplay Feel
- Boomer-shooter movement: high base speed, instant accel/decel, smooth circle-strafing, full verticality (jumps, ramps, grav-lifts, multi-level). No stamina, no forced sprint toggle, no reload animations that halt the flow.
- Movement must feel forgiving: reduce getting stuck under geometry, keep ramp traversal consistent in speed, minimize anxiety about falling or clipping.
- Combat rewards movement and spatial awareness: visible, dodgeable projectiles preferred over pure hitscan. Aggressive resource loop (drops encourage pushing forward).
- Health regenerates. Shields are temporary and visibly degradable, not invincible.
- Help / controls screen on ESC.

### Audio
- Music must start promptly and energy-appropriately. Avoid long quiet intros or abrupt fades to silence when transitioning rooms. Combat tracks need drive; sleepy/slow tracks are unacceptable for action areas.
- SFX must match description and feel weighty/satisfying. Reject weak, muted, “kissing,” “dirt,” or mismatched sounds. Prefer the stronger procedural or selected take. Iterate only the ones that fail; do not re-listen the entire bank unnecessarily.
- Positional audio and clear feedback for weapons, impacts, alerts, doors, lifts, etc.

### Iteration & Workflow Patterns
- Commit frequently after meaningful chunks of work. Push so the game is always testable remotely.
- Support GitHub Pages deployment and keep a strong screenshot + play link in the README.
- When adding story or levels: produce source-material docs that capture all established facts first, then propose options. Prefer easy-to-follow, memorable, shocking moments and strong sample dialogue. Avoid plots that feel like Portal pastiche. Environmental storytelling + short radio callouts preferred over long cutscenes. Story should support reworking Level 1 if needed for coherence.

### Story Preferences (from later sessions)
- Compelling campaign arc that captivates across multiple levels.
- Memorable, shocking moments and dialogue the player will remember.
- Easy to follow while still feeling high-stakes and personal.
- Integrate with existing Level 1 facts where possible, but rework Level 1 elements if they block a stronger overall narrative.

### Communication Style with You
- Act on specific feedback precisely (audio takes, visual problems, stuck geometry, music timing, etc.).
- When multiple options exist, surface clear choices with sample dialogue or concrete moments so decisions are fast.
- After changes, confirm what is live and playable; provide screenshots or targeted listening links when useful.
- Default to ambitious execution rather than asking permission for polish, juice, or better models/effects.

---
name: new-enemy
description: Take a Cryo-Break enemy from idea to fighting in a level, covering its brief, model, class, hit parts, frost, shatter, sounds, placement, tests, budget and docs. Use when adding a robot, replacing a stand-in with the real one, or reworking an existing enemy's or boss's fight, armour, attacks or weak points. Movement itself is in robot-animation, textures in unique-skin.
---

# Add an enemy

Work in this order. Each step can be judged before the next one starts.

1. **Brief.** One sentence each: what it was built to do, how it moves, how it attacks, how you beat it, what freezing and shattering look like. Level 2's are in `docs/level-2/robots.md`.
2. **Model and skin.** Geometry in `src/render/`, registered in `robot-skins.ts` (skill `unique-skin`). Judge it with `npm run -s showroom -- <robot> 35,14,3 180,10,3 --frost`.
3. **Body.** Motion in a file with no game attached, so it can be tested and posed in the showroom (`eel-body.ts`, `flock.ts`). Skill `robot-animation`.
4. **Enemy class.** Extend `Enemy`. Numbers go in `T.<robot>`. `src/game/` knows nothing about levels: a room passes in what it knows, such as `chasePoint` or `bounds`.
5. **Film it** in a real room with `--sheet`, before building encounters.
6. **Place it, test it, measure it, write it down.** The rest of this page.

## What an enemy has to answer

- **More than one body:** return `parts` (centre and radius). `nearestPart()` then serves blasts, frost and the wrench. Give the parts colliders in `G_ENEMY_PART`, or set `looseParts` and let shots find them.
- **Big enough to run under:** one collider round the whole body stops the player at thin air and puts the wrench out of reach. `Titan.limbs` gives each leg, arm and the hull a ball in `G_ENEMY_PART`, which players pass through, and pushes the player *sideways* off a foot: a push straight back held them on the toe. Test every line across its stance, both ways (`titan-close.js`: 46 runs, 1.02 s at worst, as fast as open floor).
- **Count real contacts across repeated freezes.** A charged wrench swing that breaks ice spends its charge. Let the next hit freeze immediately. Resetting the Titan between swings hid six refused hits in twelve on bbd4cc2. Test the next swing and a third canister (`titan-close.js`). Count strikes between breaks too. Recoil along an open lane let the loader answer in 60/61 intervals without immunity.
- **If a fight needs refilling supplies, the enemy is wrong.** With them the test player took 126–193 damage against 100 health and it looked fine; Chris felt it at once. Tune until a good player wins on one health bar and a clumsy one on a few heals, with nothing refilling (`titan-run.js`, `clumsy`).
- **Breaking up:** return true from `shatter(d, cryo)` to do it yourself. `fx.breakApart(..., only)` takes one bone at a time.
- **Frost:** override `freezeCloud()` if the stock cloud hides the effect. On thaw, drop stale speed, timers and tokens.
- **Interruption:** `standDown`, `onWarp`, death halfway through an attack, and freezing halfway through an entrance. Release the attack token in every one.
- **Losing sight of the player,** and a player who can't be reached. If it can stall, a locked room never opens.
  - Seeing you and reaching you are different questions. Sight passes through guard rails and bodies don't, so plan ways with `physics.ballClear(…, Q_ROBOT_WAY)`, not `los`. A lone Pollinator hung against a rail for over a minute, looking straight at the player.
  - Judge being stuck by ground gained over most of a second. Against a rail a body shudders on the spot, and each step looks like movement.
  - The player's trail is a way in: anywhere they walked, it can go (`Pollinators.follow`). Soak it: spawn one alone, move the player out of sight, a hundred times, and look at the worst.
- **Wall or ledge on a charge:** sweep the chest and low tools before testing the floor ahead. A ray inside the wall looked like missing floor at 25 and 60 fps, so the Porter braked without stunning. A 36 cm crate cleared its chest. Both now stun it at 25, 60 and 144 fps (`tests/porter.test.ts`).
- **Where it shoots from:** a bone (`Object3D`) and an offset, never one of its meshes. `Enemy.spawn` merges the meshes into a skin and detaches them, so `lens.getWorldPosition()` gave a point at the world's origin: the Strider fired there for weeks, unseen, hitting nothing. Test that the shot starts at the robot and reaches the player (`tests/strider.test.ts`).
- **A perch over a room:** its guard is a `physics.addRail`, which shots and sight pass. Behind a `physics_box` drawn as bars, the Strider got off no shot in 3 of 4 fights; with a rail it fired in all 4.
- **Entrances:** spawn it hidden and `stowed`, warn, then emerge. Check landing at `pos.y + centerY - halfH - radius`. The Strider walked out of Foundry 3-F at y = −0.72 with its capsule 3 cm above the floor. No pop-in.

## Costs that hide

- **Shadows:** full detail is drawn into every face of every nearby lamp. The Eel tripled the water tank's triangles. Use a plain stand-in mesh that casts, with `castShadow = false` on the real parts. `Enemy.spawn` turns casting back on, so set it after `super.spawn()`. `castShadows(scene)` does the same to any later mesh without `userData.shadowSet`.
- **Shards:** `fx.shards` copies any material with `emissiveIntensity` above 0.05, one new draw call per burst, and three.js defaults to 1. Pass a shared material with it set to 0.
- **`frustumCulled = false`** draws it from anywhere in the level. Hide it by distance.
- **First use:** compile shaders and bake skins while the level loads.
- **A glow or beam that blacks out the screen:** clamp every varying before `pow`. The Eel's lens beam left out one `clamp`, and 32 of 70 frames had bad pixels, some of them black from edge to edge. Add it to `ROBOTS` in `scripts/playtests/bad-pixels.js` and run `npm run bad-pixels` before it ships; `ice-and-water` lists the other causes.
- Measure with `profile=<spot>` and inside a real fight, then compare with the last commit. A room can be at its limit before you add anything.

## Tests

- `tests/hydro-arena.ts` runs a real robot on real physics without the game.
- Cover: joint limits and finite positions at 25, 60 and 144 fps; one hit per attack; who the attack catches; freezing in every mode; a Cryo-Break; no colliders left behind.
- Then the rooms: update their replays in `scripts/playtests/`, and play the whole level both ways round with `full-run.js`. Its `fights` list shows time and damage per fight. Zero damage everywhere means the robot is no threat.
- `guide.frame.grace` holds attack tokens back after a cue. In a script, call `g.guide.cancelAll()` first.

## Finish

- Showroom entry, objective text, checkpoint and respawn behaviour, every script that counted the stand-in.
- Synth recipes in `src/audio/sfx.ts`, and say they are unheard. Recording costs credits, so ask first.
- Docs: the robot's own section, the rooms it is in, `CONTEXT.md` for new words, `docs/DECISIONS.md` for changed decisions.

## Armour that comes off
Bulwark Prime (`src/game/prime.ts`, `scripts/playtests/prime-looks.js`) loses two layers. What it took:
- Mount each plate on a group of its own (`shedding` in `robots.ts`) **before** `skinify`: every group becomes a bone, `fx.breakApart(root, from, force, mat, only)` throws just those, then scale the group to 0. Plates merged into the torso can't leave.
- Build what is underneath inside the shell's walls, and photograph it from the front: ribs turned the wrong way closed over the reactor and it read as a vent.
- Gate health by layer, or one big hit skips a phase.

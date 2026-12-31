---
name: robot-animation
description: Rig, animate, or improve the movement of game robots, mechanical creatures and the player's own hands. Use for first-person hands, reloads, levers, buttons and grips, and for lifelike locomotion, weight, agility, foot planting, turning, aiming, attack tells, recoil, recovery, and diagnosing stiff, floaty, sliding or wind-up motion.
---

# Animate a machine that feels alive

The player should be able to tell **what it noticed, what carries its weight, and what it will do next**. Make those answers visible in the large shapes before adding small movements.

## 1. Decide how this machine works

Read `CONTEXT.md`. Trace one action from the AI through collision, pose, hit detection and effects. Find every writer of the root and joint transforms, including spawn, idle, freeze, damage and scripted movement. Check who else shares the rig and whether any instance scales it.

Watch the current motion at gameplay speed from player height. Save a baseline if you can. Name the defect in observable terms. “Both feet rotate on the ground when it turns” gives you a fix and a test. “Needs more juice” gives you neither.

Write a short motion brief before editing.

- **Job and temperament.** Pick a verb. A sentry intercepts, a scavenger probes, a loader commits. Give each a characteristic decision the player can see.
- **Mechanism.** Identify the heavy mass, the actuator that moves it, the contact or thrust that supplies force, and the part that must stay accurate. Which joint runs out of travel first?
- **Gameplay.** Record the existing speed, range, turn limits, attack cue, damage window and escape opportunity. Keep these unless changing them is part of the task. Even at the same range and duration, a different acceleration curve changes when the player gets hit.

When unsure, study a real mechanism for load and a moving animal or athlete for timing. Watch reference footage frame by frame. Mark the first thing to move, the support change, the fastest travel, the contact and the last thing to settle. Borrow the sequence of forces. Fit the poses to this robot's joints.

## 2. Block the performance

Start with the hardest transition, such as turning at speed into a strike. Use a few strong poses. Look at them from combat distance with sound, particles and camera shake out of the way.

| Beat | What to show |
| --- | --- |
| Notice | An optic acquires the target. The turret follows. The chassis catches up only when needed. |
| Prepare | Establish support, take up slack, compress the loaded side. Leave a clear gap around the attacking limb. |
| Commit | Push off the support. Move the big mass through an arc. Give the player a point after which aim or direction is committed. |
| Contact | Put the tool, tread or foot at the actual contact. Show where the opposing force travels through the body. |
| Recover | Catch momentum on a new support, let the load settle, then regain a useful stance. |

Vary the spacing between poses. A slow draw, short hold, fast release and longer catch read differently from four equal intervals. Reserve stillness for decisions and tension. A loaded mechanism can be motionless while its sensor tracks.

**Weight comes from the effort to start and stop.** A heavy machine can be very fast. Show stored force before acceleration, fewer decisive pushes at speed where reach allows, and a credible brake. Give a nimble unit earlier target acquisition, quicker support changes and a shorter recovery. Speeding up every joint equally makes both look clockwork.

Try two versions of one action. A turret can track smoothly while the base turns in short corrections. A damaged turret can overshoot once, catch, then hold. The same geometry now communicates a different condition.

## 3. Rig around physical constraints

- Put pivots on bearings, pins and axles. Give each rigid piece one parent. Check the rest pose and both limits of each joint separately. Keep armor clear through the whole arc. Preserve breakable parts, weapon sockets, weak points and shadow ownership.
- For a reversible shutter derive every joint from absolute phase. The freight gate spends 0.9 of 3.6 s on pins. Easing the remaining run symmetrically leaves only 26% open when collision clears halfway. Front-loading the ease restores 50% and keeps a long brake.
- Mark local forward, up, hinge axes, rest rotations and the actual sole or tool offset. Move one axis a little and inspect from the side. In this repo's usual +Y up, −Z forward frame, rotating an upright chassis around X by a negative angle tips its top forward. A hanging arm points down and has a different sign for forward reach.
- Keep physics movement on the root. Put visual compression, twist and weight shift on a child. Work in one space per calculation. Convert world targets into the parent's local frame before setting joints. Account for scale once. Test the largest and smallest users of a shared rig.
- Prefer authored poses for intent and timing, procedural adjustments for changing speed and aim, and inverse kinematics (IK) where something must meet the world. A simple hinge needs only its angle. A piston needs both attachment points. A planted foot needs a position and orientation.
- Measure the floor after the physics controller has settled. A capsule's bottom is `pos.y + centerY - halfH - radius`. Subtract the controller gap to estimate deck height. The Strider's root ends up roughly 0.7 m below the deck. Cast down at the proposed landing and hold the result during stance. A test that compares the foot only with its planner can pass underground.
- To articulate an existing merged model, split the pieces at their mechanical pivots **before** `skinify`. Subtract the entire parent offset from each piece in the authored frame. Compare the bind pose before and after, including the scaled boss. The B-7 shoulders and elbows in [robots.ts](../../../src/render/robots.ts) use this pattern.

## 4. Build the pose in dependency order

Use one simulation clock. Keep persistent state per robot. Apply these steps in order.

1. Read intent and action phase. Save the previous root pose. Move through collision.
2. Measure actual translation and shortest signed yaw change. Separate teleports from motion. Use requested motion for anticipation and actual motion for contacts.
3. Decide which supports stay locked and which can move. Pick destinations before solving limbs.
4. Pose the main mass over those supports. Add the action pose, counterbalance and aim. Give each joint one final writer. Blend through transitions from its current pose.
5. Update parent transforms. Solve constrained limbs, then orient feet, tools, pistons and cables. Update world transforms again before reading final sockets.
6. Resolve contact events and effects from the resulting pose. If gameplay needs a hit before rendering, evaluate the relevant pose in simulation. Avoid a frame of mismatch between the visible weapon and its damage.

### Choose support for this body

| Body | Starting approach |
| --- | --- |
| Biped | Transfer weight to the supporting leg before lifting the other. Let the pelvis follow the leading hip and the shoulders counter-turn. Allow flight only for a deliberate run or jump. |
| Many legs | Pick the most displaced foot that can safely lift. At low speed keep the projected mass inside the remaining support polygon. Try alternating tripods for a fast six-legged gait. Replan when a leg breaks. |
| Wheels or tracks | Integrate signed travel at each side. Wheel angle changes by distance divided by radius. Inside and outside tracks travel different distances in a turn. Let suspension compress under braking while the turret stabilizes. |
| Hover or flight | Show which thrust vector changes velocity. Bank into acceleration, counter-thrust to arrest drift, let the payload follow. Stabilize the sight independently. A constant vertical sine wave says little about propulsion. |
| Jointed train or snake | Let the head draw a line and have every link sit on it by distance travelled. See *Bodies made of links*. |
| Swarm | Animate the clump, then let each drone fly it. See *Swarms*. |
| Fixed mount | Show intent through scanning, taking up backlash, locking aim, recoil along the barrel and return to battery. Let the base take the reaction. |

### For a planted gait

1. Measure the socket, segment lengths, sole thickness and width. From a standing pose, mark the furthest comfortable contact before a knee straightens or armor collides. Leave room for steering and compression.
2. Store the planted sole's world position **and rotation**. On a moving platform store both relative to the platform. During stance the body moves past that contact. A pivot in place still moves hip sockets. Step to unwind a turn.
3. Predict the hip socket at touchdown plus roughly half the next stance, including rotation. Use that as a first landing estimate. Constrain reach, lateral separation and terrain. Lead a sidestep with the outside foot. Shorten the step on a tight turn.
4. A starting estimate for time between contacts is desired advance per step divided by speed. Bound it by joint travel and comfortable cadence. Handle near-zero speed explicitly. Finish an in-flight step on stopping, then settle only feet outside tolerance.
5. Peel off, clear the obstacle, pass, extend and plant. Shape height, horizontal travel and ankle pitch separately. Steer the destination early and commit before impact. Check toe and heel clearance. On uneven ground sample the footprint, reject impossible ledges and limit sole tilt.
6. Solve the leg **after** the hip moves. For two links of lengths a and b, reachable hip-to-ankle distance lies between |a − b| and a + b. Stay just inside both limits. Choose a stable knee bend direction and retain the last valid plane near alignment. If the target is unreachable, change the body height, stride or timing. Clamping the solver alone leaves a sliding or hovering foot.
7. Emit one landing event on contact. Use the same event for compression, positional sound and surface effects. A stomp temporarily owns its leg. Suppress the ordinary footstep at that impact.

For a worked implementation see [the Titan notes](../../../docs/titan-motion.md), including source references and known terrain limitations. Derive proportions and timing anew for each body.

For an asymmetric two-link leg, compute the highest reachable hip for each ankle as `ankleY + sqrt(reach² - horizontalDistance²)`. Use the lower ceiling for the shared pelvis. Ease the rise, respect the ceiling immediately on descent and replan if a horizontal distance exceeds reach. See [the shared biped solver](../../../src/game/biped-motion.ts).

For alternating tripods, draw the actual six contact points and label them by swing group. When the builder appends three left legs followed by three right legs, index parity already alternates the sides. Adding another side offset lifts both front legs together. [These motion tests](../../../tests/robot-motion.test.ts) check all six toe heights. For randomized spawn phases, exercise several fixed starts including a handoff. Verify the order of lifted groups over multiple strides and allow double support during transfer. A single frame can catch both groups on the floor.

### Bodies made of links

Worked example: [eel-body.ts](../../../src/game/eel-body.ts).

- **Floor:** record the head's path as a trail and place each link at its own distance back along it. The S comes from swinging the head's heading. Its amplitude is about `sway × wavelength / 2π`, so one number sets it.
- **Raised:** solve a neck forward from the last link still on the floor, one direction per joint, and blend each joint from its floor direction to its pose. Six joints read as a curve, four as a bent pipe. Start the lift nearest the floor so it travels up.
- **Limit every joint, on the floor too.** A strike across its own trail folds the body flat behind the neck. Walk from the head to the tail, holding spacing and maximum bend, then keep each link above the floor.
- Carry each link's *up* along from its neighbour, so a raised neck never flips over.
- Never scale a bone to exactly 0. Its normals become NaN and bloom turns the whole frame black. Use 1e-4.

### Swinging and climbing

Worked example: [harvester-swing.ts](../../../src/game/harvester-swing.ts). What sells it, in order:

- **One hand carries the body, on an arc about that hand.** Four hands taking turns in pairs looked like a tray on a conveyor, however smooth. Everything else hangs from the holding hand: chest in line with its arm, shoulders turning round it, legs late.
- **Plan one hold beyond the next.** The free hand sets off for it before the body arrives, so it's a promise: re-plan from its far end, never from where the body is.
- **A corner needs its own swing.** Keep full speed through one and the body changes direction in a frame. Start and end those swings nearly still.
- **Climbing, tip the chest upright** (0.98 rad). Flat, it was hoisted like a tray. Make each hand's place a function of height alone and none can slide.
- **Remember each elbow's side.** With a fixed pole the elbow leapt 0.83 m in a frame as the hand passed the shoulder. Carry the old bend along with the arm and turn it toward the new one at a limited rate (`reach`), and keep the wrist 0.85 m clear of its own shoulder.
- **Carry the chest's twist and offset through every change of mode,** or it snaps straight on letting go.
- **Measure hand and elbow travel per frame from the chest** (`tests/harvester-swing.test.ts`). It found every jump; no contact sheet did.
- **Give it a bench:** a bare rail in the showroom and a camera at the robot's mean speed (`harvester-show.ts`). Plants and lamps hide the motion in the room.

### Swarms

Worked example: [flock.ts](../../../src/game/flock.ts).

- Steer by the few nearest neighbours, not by a radius, and add a slow swirl round a moving centre whose axis wanders. That gives the folding.
- Space costs radius: at about 0.4 m each, 14 drones can't form a ring tighter than about 0.7 m.
- For cover, choose the side by which half of the clump the drone is in, and finish each step with a swept check so none ends inside a wall. Losing sight of the player needs its own rule: look for a nearby point that sees both.
- Small bodies vanish in a dark hall. The tell has to be light: halos that grow with the charge read at 10 m when the ring of bodies did not.

### A leap

Worked example: [biped-leap.ts](../../../src/game/biped-leap.ts), planned by [leap-plan.ts](../../../src/game/leap-plan.ts).

- **Let the physics set the timing.** The push lasts `2 × stroke / take-off speed` (0.1 s here), so the hips leave at exactly the arc's speed. The landing folds as a spring struck once at the fall speed: `v·t·e^(−ωt)`. No seam to hide at either end.
- **Order sells the weight:** arms start up 0.1 s before the legs let go, then hips, knees, ankles. Landing runs the other way: legs, trunk, arms, each later and slower. One foot touches 0.045 s before the other.
- **A held pose in the air looks like a pole.** Arms straight up for the whole flight read as a statue. Dive into it, fold the knees unevenly, float the arms down, arch back for the wind-up, whip over: four poses in 1.3 s.
- **Give every joint a value and a speed, and hand both to the next move** (`Channel`). Nothing popped at any join at 30, 60 or 144 Hz. The test's limit is 45 rad/s: a knee taking a 14 m/s fall really does fold at 42.
- On the first landing frame carry the feet down with the last of the fall, or the knee jumps 0.36 rad.
- Pick a landing by the room for shoulders and head, not by the collider. Facing the wall, Prime fits a 3 m walk; facing along it, its shoulders are in the wall.
- **Sell the landing with the room, not with more shake** ([quake.ts](../../../src/game/quake.ts)): quiet for 0.6 s before it, one shared contact frame for sound, lamps, dust, knees and pad, then the slow things (creaks, falling dust) for a second after.
- **Dust has to know the walls.** A plain ring of puffs went straight through a guard rail and Chris saw it at once. `fx.groundBlast` asks each puff's free distance, counts its full width at the end of its life, and turns what is left along the wall and up it. Round puffs over 0.1 m read as bubbles; grit is 0.02 to 0.05.
- Film it from the side, close, with shields off and little steam. Each of those hid the pose.

### A hand that holds something

The player's hands work this way (`src/render/grip.ts`).

- Solve backwards from the bar: the hand goes on it first and may only roll round it, then the arm follows. Turning the hand to meet the forearm is what twisted the fingers.
- Fold each finger bone by bone until it touches, and let the next joint carry on. One curl amount for every joint never fits a bar. Round grips under about 7 cm close properly; the old 8 to 10 cm rungs could not be held.
- Search the elbow's swing for the pose that asks least of wrist and forearm. A fixed elbow bent the wrist 40 degrees sideways; the search keeps it under 20 on every control in the game.
- When the hands are drawn over the world, draw a depth-only copy of the bar first, or the far fingers show through it.
- Look along the bar as well as from the eye: gaps and sunk fingers only show there.
- **Judge an arm from five approaches to the same lever,** near, far and from both sides. An even tube looks thin whenever you see it from the side. Strength is the taper: 40 mm at the wrist to about 64 mm in the first half of the forearm you see, with furrows between the muscles and taut cloth over them. Swelling alone (68 mm and more, no furrows) gave Popeye's arms on a ladder, where both are closest to the eye (`forearm` and `muscle` in `pressure-suit.ts`).
- For a reload, pose the held thing by where it must go and the hand by the held thing. Step the whole act at 1/240 s in a unit test and fail on any wrist jump over 3 cm: that found a 16 cm hop of the grip hand that no contact sheet showed, from the solver changing its mind so near the shoulder.

## 5. Add life with restraint

- Let one system lead and another lag. Fast eyes, heavier head, slower chassis. A stabilizer can deliberately counteract the motion underneath it. Keep some parts quiet so the player can read the others.
- Give secondary motion a cause. Use acceleration, load, a footfall or a change of aim. Let a loose attachment overshoot and decay. Give a precision servo a firm stop. Avoid synchronized bobbing and fresh random offsets every frame.
- Advance phases in seconds or distance. For smooth tracking use a time-based blend such as `1 - exp(-rate * dt)`. For springs retain velocity and substep long frames. Wrap angle errors with `atan2(sin(error), cos(error))`. Never smooth a locked contact toward the moving body.
- For a timed lunge define cumulative distance D(t) with flat ends and the intended final range. Request `D(t + dt) - D(t)` through collision. Compare actual progress with requested progress. Near-zero movement during braking is expected. A wall hit at speed deserves a separate recoil and recovery.
- **Measure who an attack catches.** Run it 50 seconds against scripted players in a test arena ([hydro-arena.ts](../../../tests/hydro-arena.ts)): one stands still, one circles at full speed, one reverses at random, one reverses as it commits. The first should be hit, the last should not. The Eel looked deadly and hit a circling player 0 times in 53. Aim along the player's curve, not a straight line; decide at the commit point; and show the choice in the pose.
- Make each attack distinguishable before damage begins. Check the pose with the player inside, at and beyond its reach. Sweep fast tools between consecutive socket positions if a single sample can miss. Keep a miss readable. Let a broken actuator change the available action.
- Handle interruption deliberately. Freeze holds the current pose. On thaw, remove stale impulses and resume or recover according to gameplay. Replant after a warp. Cancel abandoned hit events. Test switching attacks halfway through a step.

## 6. Diagnose before polishing

| Symptom | Check first |
| --- | --- |
| Wind-up march | Compare joint peaks and left/right timing. Look for equal spacing, no support shift, or every part reversing together. |
| Gliding despite IK | Track the rendered sole against a floor mark. Check reach, parent scale, foot rotation and movement after the solve. |
| Lean looks backward | Draw the chassis up vector and project it onto travel direction. Check the parent rotation and sign from the side. |
| Knee pops or feet cross | Check the bend plane at full extension, steering near touchdown, stance width and which foot leads. |
| Floaty impact | Find the exact contact frame. Align compression, damage, sound and dust. Check for easing to a stop above the floor. |
| Hurts from across the room | Log how far away the attacker is whenever a hit lands (`reach` in `scripts/playtests/titan-run.js`), and film the approach as well as the hit. The Titan's first charge hurt on a timer inside a ground circle while it was still 12 m off. Every damage test passed, and Chris asked what had hit him. Tie damage to the body or to a crash you can see. |
| Looks good in isolation, unfair in combat | Film the windup and hit at every playable height. The −3 m lip hid the Titan’s shoulder draw until we raised the grab and aimed its work lights (`scripts/playtests/casting.js`). |
| Jitters after a hitch | Check frame-dependent damping, unstable springs, alternating state thresholds, stale transforms and multiple joint writers. |
| Flier rocks against a jamb | Log commanded velocity and actual travel separately. Differentiating collision corrections amplifies noise. Drive thrust from the filtered motor command and drag from travel. Check the whole rotor envelope from off-centre approaches and try a group. |
| The best moment is hard to see | Look at the effects first. Steam, frost clouds and water jets hid the Eel's entrance three times. Shorten or shrink them. |
| A limb or link dips through the floor for a frame | Log the root. A small collider on the character controller can sink a whole step at low frame rates. Cast down and lift it back. |
| Wreckage vibrates on the floor | Check the fragment's centre against its collision box after splitting the rig. A joint pivot can be well outside the fragment. Measure displacement over a sustained interval, since contact impulses can reverse every frame. Test a slide and a tumble alongside the resting pieces. |

## 7. Prove it in motion

Change one thing per comparison. If the silhouette is wrong, fix the pose. If the poses work in stills but feel wrong in sequence, adjust timing and spacing. If both work until the body turns or hits a wall, inspect the constraints.

Watch a continuous sequence at full speed first. Check anticipation, contact and recovery frame by frame, then watch again at full speed. Use the same camera and action for comparisons. A tracking camera can hide sliding. Include a stationary view with floor marks.

- **Side** shows pitch, push-off, toe clearance and braking. **Front** shows balance, crossing and readable gaps. **Player view** shows what the player can predict and dodge.
- Test rest → start → turn → reverse → stop, blocked movement, off-axis approaches, damage and interruption. Include the awkward transitions. Inspect the worst frame.
- Judge a sequence as one contact sheet: `npm run playtest -- <level> --sheet --run film.js`, with a `shot()` at each beat, and `p.camera(from, at)` to watch from outside. Pose a robot without the game with `npm run showroom -- <robot> 35,14,3.4 --pose rear`.
- Repeat randomised tests a dozen times before trusting them. Most faults in the Eel and the Pollinators showed up in one run in five.
- In the playtest harness, set the camera with `p.pose` before spawning the subject. It advances the simulation to settle lighting. For a repeatable 30 fps sequence, call `p.step(1 / 30)` then `await shot(name)` with zero-padded names. Check the same attack with shields visible and hidden. Log the mode and contact height alongside each frame.
- In tests sample actual world transforms after posing. Across each stance compare the same point on the sole with its first contact and check angular drift. Check joint limits, finite transforms, event counts, reach and recovery at multiple time steps. Use tolerances meaningful for that model. See [motion tests](../../../tests/titan-motion.test.ts).
- Keep tunables in `src/tuning.ts`. Reuse temporary vectors in hot paths. Check a group at normal encounter size. Run typecheck, focused tests, the full suite and build for code changes. Use the `playtest` skill for gameplay checks. A showroom proves only the motions wired into it.
- Report the visible changes, any change to gameplay timing or reach, what you watched and what remains unverified. State whether a recording used a staged controller or a real encounter.

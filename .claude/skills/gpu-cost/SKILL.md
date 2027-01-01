---
name: gpu-cost
description: Find and cut what a frame costs the graphics card, and prove that the picture and the smoothness survived. Use when a view is slow, a frame stumbles, or before changing a shader, a render pass or how things are drawn for speed.
---

# GPU cost

Measurements and what is built: `docs/performance.md`. This is how to get them right. It was learnt on an Apple M4 Max, but for the part on Windows' compiler; other cards are untested.

## Find it
- **Shader code costs time even when its branch never runs.** `hw3`: 24.8 ms with every lamp's shadow call skipped, 12.0 with the code compiled out. Test by compiling it out (a define), not with an `if`.
- **Shrink the scissor to one pixel** to tell vertex cost from pixel cost.
- **One `discard` draw among the solid ones is dear:** the card then shades everything drawn before it, hidden or not. Draw such things after the last solid (`hw1` 18.6 to 15.4 ms).
- **A long frame with little script time is often a shader's first draw.** The driver finishes it for that buffer's format, sample count and vertex attributes, whatever `renderer.compile` did. To find which: call `gl.getError()` before and after each draw, a round trip that returns once the driver has taken the draw. New lit shaders need nothing special if their mesh is in the scene when the level loads (`Warming` in `moving-shadow-draws.ts`). Things first made in play (wrecks, loot) need a hidden stand-in: `Fx.rehearse`.

- **A pause on entering a room:** `node scripts/pauses.ts [level] --walk a,b` plays the built game with its own frame loop, every shader new to the driver, and names the mesh behind each long frame. A playtest can't see one.

## Keep the page answering while shaders compile
- **Everything the level will show is in the scene, in the material it will wear, before `compileScene`:** made in `preload`, `build` or the script's `init`, with `visible = false` if it comes later. What `start()` or the first tick adds compiles in view. The Foundry's hanging frames got their skin in `start()`: 0.8 s in the control room, 0.3 s in the gallery.
- **Ask a program nothing before `program.isReady()` says so:** no status, uniform or draw. On Windows each is seconds, and the whole browser stands still. `ShaderWatch` waits the right way. Test a change with `npm run load-time -- <level> --windows`: no wait in its last line should be over about 0.2 s.
- **Linked isn't drawn.** Send first draws a few at a time, each behind a `fenceSync`. One a frame without a fence piled up into a frame of 10 s.
- **The driver takes programs in order.** Ask last for what can wait: a queue of shadow shaders held the next level's first shader for 11 s.
- **On Linux a link holds up the whole browser's drawing** (likely: reported, then imitated). Ask through `ShaderWatch.turn`, one mesh at a time there, and check with `npm run load-time -- <level> --linux`.
- **Count what workers hold.** Eleven of them took Level 2's load to 7.9 GB; five take 5 GB and 0.7 s longer (`scripts/load-memory.ts`).
- **A loop with a constant count is written out by Windows' compiler,** a big body once per lamp. Let a uniform end it as well (`&& k < int( count )`): 4.7 to 2.0 s a shader, same picture.

## Time it
- **Alternate before and after in one boot.** The same view read 39 and 52 ms in different runs.
- **Ask for a quiet Mac first,** and throw out any run whose "before" is off. Someone else's playtest shows up as your regression.
- **Try it small too.** At 640x360 only the script counts, and a change that saves pixels can lose there.
- **`p.pose()` is not a frame of a walk:** it runs 1.5 s of game and draws twice. Count long frames with `scripts/playtests/stumbles.js`.
- A driver keeps finished shaders between runs. Give each run a new line of shader source to see a first visit.

## Prove the picture
- `scripts/playtests/same-picture.js` compares both ways on the same held frame, grain off. `clearRobots()` is for good: check the empty rooms in a run of their own.
- **Check that the test edit applied and compiled.** A broken shader is fast.
- Two meshes at the same depth: a second draw must keep to exactly the same pixels as the first, or the loser shows.

## three.js, when one material is drawn in two versions
- three.js writes `side` and `version` on see-through double-sided materials as it draws. A copy made with `Object.create` must pass those two on.
- A `BatchedMesh` fills its index texture in its own `onBeforeRender`. Drawn without that, it fails with GL error 1282, which surfaces calls later: check `gl.getError()` after the multi-draw extension's calls too.
- Uniforms are resent only when the material changes: two draws of one material in a row need theirs sent by hand.
- `movingShadows.update()` turns `active[i].world` into view space.
- Never take a derivative of a derivative in GLSL: it is undefined. To drop a pixel early but keep its 2x2 neighbours, make one looser test, widened by the pixel's size. Testing all four places cost 3 ms at 4K (`hw1` 14.0 to 16.6).
- Group repeated machines by fitted assemblies before instancing. Eight hanging frames, six sets of rams and three pairs of jaws use three batches with one 269 px/m skin (chassis.ts). The original stripped Titan used 17 by joint.
- A nearest-only detail tier put solid slabs 4 m from IG4. Select each visible bay independently and retain the folded front and open channels in both tiers. At 10.57 and 10.63 m the profile held while the frame dropped from 88,987 to 69,501 triangles.
- **A mesh that picks its version in `onBeforeRender` must pick again in `onBeforeShadow`, by distance alone.** The gallery racks' shadows kept the last view's choice and changed as the player turned. `culling.js` showed it: 1 view of 360 differed by 56 pixels, and 0 after.
- **`shadowCalls` counts every shadow draw,** the lamps' maps and the surfaces drawn again where a moving shadow falls. Until 2026-12-30 it left the second kind out: the Tower Hall's pile-up read anything from 309 to 471 draws for a picture that is a steady 214, and its replays failed on it.
- **A robot that casts from a light stand-in still breaks into its full model.** Mark its heavy meshes `userData.noShadow`, or each lamp redraws every piece of the wreck (`Harvester.spawn`).
- **Anything added to the scene by hand is drawn in every room** until `g.tagZone(object, at, true)` files it under its own. The heat squads' housing in the casting hall added 27 draws all over the gallery, behind a wall (IG2 123, back to 96; shadows apart). Within 2.5 m of a doorway the whole room beyond is drawn on purpose (IG1).
- **Draws with shadows in them jump by 100 from one frame to the next,** as the lamps take turns. Compare `calls - shadowCalls` over a dozen frames. One reading of each sent me after the wrong cause.

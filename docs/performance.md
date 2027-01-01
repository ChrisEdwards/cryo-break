# Performance: what a frame costs, and the plan

**Status, 2026-12-24: step 1 (moving shadows, the lamp filter) and the 1440p rule are built. The rest of the plan is a [proposal] for Chris.** By Claude, reviewed by Codex. How to measure: skill `gpu-cost`.

Measured on an M4 Max (40-core GPU), headless Chrome, High quality, 3840×2160, robots cleared. Frames are timed back to back with the GPU drained. Not measured: fights, a real window, any other GPU.

## Where it stands

| | Median view | Worst view |
|---|---|---|
| Level 1 | 19.3 ms (52 fps) | 26.4 ms (38 fps) |
| Level 2 (176 views) | 23.0 ms (43 fps) | 50.7 ms (20 fps) |

These four were taken on battery. On mains power the worst views ran about 25% faster (`hw3` 39 ms, not 51).
The page's own work (game update and three.js) is 2 to 5 ms. The rest is the GPU, and it follows the pixel count.

## Built: moving shadows only where they can fall

The code for a moving thing's shadow was in every lit shader, once a lamp, and cost its full time even with nothing near (`hw3`: 39.5 ms with it, 14.7 without). Skipping the call saved nothing; the code has to be out of the shader.

Now each lit material has two versions (`src/render/moving-shadow-draws.ts`):
- **Plain**, without that code, draws the whole surface.
- **Patch** draws it again, only where a cone from a lamp past a moving thing meets the surface, inside scissor rectangles, after everything solid is down. Merged surfaces redraw only the pieces reached.

See-through surfaces a shadow may reach keep one draw with the whole shader. So does a card with room for fewer than 1024 fragment uniforms (untested).

3840x2160, High, mains, alternating in one boot, robots cleared. Both columns have the new lamp filter:

| View | Before | After | Draws |
|---|---|---|---|
| `hw3` | 36.1 ms | 16.3 ms | 238, 287 |
| `hw1` | 29.1 | 14.0 | 184, 272 |
| `gh1` | 25.8 | 19.1 | 169, 166 |
| `heart-look-back` | 26.5 | 19.6 | 169, 191 |
| `water-tank-across` | 29.6 | 24.5 | 227, 267 |
| `cs4` (Level 1) | 23.9 | 19.3 | 347, 373 |
| The atrium purge, all 11 robots at once | 21.9 | 18.0 | |
| The same fight at 1920x1080 | 8.8 | **10.2** | |

At 1080p that fight is slower: choosing and sending the patches is processor work.

**What is left in the four views over 16.7 ms** is mostly the scene itself. With no moving shadows at all, measured before the filter change: `water-tank-across` 22.2 ms, `heart-look-back` 19.9, `gh1` 17.8, `cs4` 16.3.

**The lamp filter** turns its five taps once a pixel, not once a lamp: 0.3 to 1.2 ms on top, at most 1/255 different.

**Shaders are ready before they are needed, and nothing waits for one that isn't.** The driver finishes a shader at its first draw, so each is drawn once, small (`Warming`), but only when its program is linked, and the next few only once a fence shows the card has done the last. The plain ones come first, behind the loading screen. Those with moving shadows follow behind the title, or before play for at most 12 s (`PATIENCE`, `src/main.ts`); a surface whose shader is late goes without moving shadows until it is ready. What a kill leaves behind is made with the level (`Fx.rehearse`).

First ever visit (imitated by changing every lit shader's source), 1920x1080, Start pressed the moment the title is up, on a busy Mac:

| | Level 1, before | Now | Level 2, before | Now |
|---|---|---|---|---|
| Title up after | 12.3 s | 13.1 s | 18.5 s | 21 s |
| From Start to play | 5.8 s | 7.9 s | 14.8 s | 12.3 s |
| Longest the page didn't answer in that time | 5.7 s | 0.3 s | 14.7 s | 0.4 s |
| Worst frame in the first 20 s of play | 0.7 s | 0.5 s | 0.4 s | 0.25 s |

On a normal visit loading is as fast as before or a little faster (`load-time --against main`: Level 1 0.07 s, Level 2 0.4 s, medians of 7 pairs).

**The picture:** all 215 photo spots, a live robot near in each, two moments, against the whole shader on the same frame. 191 are identical. 24 have stray pixels, 10 of them over 2/255: 2 to 9 pixels each, worst 41/255 (`jacket-lane-south`, once, not seen again). In empty rooms the worst are `ip1` and `last-climb-up`: about 150 scattered pixels over 2/255, up to 46. No missing shadow was found in the crops looked at. At least the `ip1` ones come with the patch shader's early discard; why is not known. Without it they go, and so does much of the gain.

## Built: no pauses on entering a room

2026-12-31, Foundry, built game, 1920x1080, every shader new to the driver (`scripts/pauses.ts`). Frames of 0.8 to 0.9 s and 0.2 s on entering the control room, 0.11 s as the Titan came in, 0.3 and 0.2 s in the ingot gallery. After: none over 50 ms (worst 31) on a quiet run, and no shader made in play on that route.

- The hanging frames' skin, the quench gun on its cradle and the bolts' batches joined the scene after its shaders were made. They are there from the load now. So is the Titan, unseen.
- The Titan's skin (three pictures, 113 MB) went to the card in one frame. `Uploads` (`src/render/uploads.ts`) sends what the first picture didn't show, one picture a frame, behind the title or the loading screen. The card holds the Titan's 144 MB from the start, not from the control room on.
- One of each kind of shadow caster is drawn with the first picture (`Warming.casters`): the first instanced thing to come near a spot lamp cost 40 to 60 ms.
- Loading takes as long as before: 4.21 s against 4.11 (medians of 6 pairs, faster in 3).

## Windows: why the browser froze

Reported 2026-12-23 from an RTX 3060: Opera reached the title and froze, Chrome never got that far. **Likely cause: shader compiling. Not yet proven on that machine.**

On Windows, Chrome and Opera hand every shader to Microsoft's compiler, fxc. It inlines every call and writes out every loop whose count is a constant, and our lit shaders are 110 KB each. We ran the real `libGLESv2.dll` and `d3dcompiler_47.dll` (under Wine, in a container on the Mac, five at a time) on every shader the game makes:

| Compiler time, all shaders together | Before | Now |
|---|---|---|
| Level 1 | 450 s | 225 s |
| of that, the 40 with moving shadows | 318 s | 108 s |
| Level 2 | 511 s | 260 s |
| Level 1, safe start (`?safe`) | | 55 s |

All of them linked. The compiler works on other threads, but asking an unfinished shader anything (its status, a uniform, a draw) holds the page, and the graphics process that draws the whole browser. The old build asked behind the title. With those times imitated on the Mac (8 threads, a guess), it held the page for 105 s at the title, and for 46 s after a quick Start. Now the longest hold is 0.7 s, during the load.

- **The gain came from one line:** the patch's loop over the lamps also stops at a count from a uniform, so fxc keeps it a loop (`lampshadows.ts`). A shader alone went from 4.7 to 2.0 s. The picture and the frame time on the Mac are the same.
- **Imitate it:** `npm run load-time -- <level> --windows` (`scripts/windows-shim.js`) prints how long the page was held.
- **Not covered:** a real Windows driver, its memory use, and shaders that Direct3D compiles again at their first draw.
- **When it still fails** the load report says where: "Copy load report" on the loading screen or the title, also after a freeze and a reload.

Others hit the same: [67.8 to 2.4 s](https://github.com/hazeglow/hazeglow/pull/17), [73 s, then a lost context](https://github.com/dongnguyenvie/the-unfinished-hand-online/pull/124), [ANGLE compiling again at a draw](https://groups.google.com/g/angleproject/c/yQb5DaCzcWg).

## Linux (Chris's BC-250, Chrome)

Three faults seen there on 2026-12-31. None can be tried on the Mac; each fix was measured against an imitation or by its cost.

- **The browser stood still while shaders compiled.** Likely cause: the driver links each one on the thread that draws the browser. `ShaderWatch.turn` asks for one at a time and waits for a frame. `npm run load-time -- <level> --linux` (`--unpaced` for the old way): longest standstill 12.7 s before, 0.3 s now, Level 1 up 3 s later.
- **The Foundry died with "Error code: 5".** Likely cause: memory. `node scripts/load-memory.ts` measures it. Peak for the page, 12 threads: Level 1 4.2 GB, Level 2 7.9, Level 3 6.4. Most of it was 11 workers. `staffing` (`src/staff.ts`) gives a machine with 16 GB or less 2 builders and 3 painters: 3.3, 5.0 and 4.5 GB, at most 0.7 s slower.
- **The sound dropped out:** skill `sfx`, *When the sound cuts out*.

## Built: the 1440p rule

Contact shadows and the copy of the frame that glass and water bend go to half size by the size of the screen, not the size drawn (`src/render/output-size.ts`). Before, lowering RENDER RESOLUTION on a 4K screen could switch them to full size and cost more. On a 4K screen at reduced resolution they are now coarser than they were. At 1440p and below, 100%, nothing changes.

## Other results

- **One loop for the point lamps, coordinates worked out per pixel:** about 3 ms more, but with the spots' moving shadows off it changed 16% of `gh1`. Not safe until that is explained. The test changed several things at once, so the loop itself may be fine.
- **Resolution, `hw3`:** 100% 39.1, 77% 24.3, 67% 19.1, 50% 12.4 ms.
- **Small in `hw3`:** two edge samples 1.3 ms, AO 0.4, redrawing see-through things for AO 2.4, bloom 0.5, redrawing shadow maps 0.7.
- **Lamps:** 5.8 of the pooled lamps light an average pixel in `hw3`, and unlit ones are already skipped, so clustered lighting is not the first fix.

## Quality settings today

| `hw3` at 4K | ms |
|---|---|
| High | 38.6 |
| Medium | 9.7 |
| Low | 7.8 |

- Medium and Low turn every lamp shadow off. There is nothing between them and High, and Low saves little over Medium.
- Quality can only be chosen with `?q=` in the address. The menu has RENDER RESOLUTION (50 to 100%) and an AO switch.
- `docs/DESIGN.md` §9.4 promises quality that steps down by itself. It isn't built.

## Plan [proposal]

1. **Free speed, same picture:** built, above.
2. **Upscaling and automatic resolution.** Draw the 3D world at 50 to 100%, upscale to the screen with FSR 1, keep HUD and film grain at full sharpness. FSR 1 wants an anti-aliased, tone-mapped picture without grain, so `post.ts` must be split there. Browser timing shows missed frames, not spare capacity: drop quickly, rise slowly, remember a step that failed. **Fix the 1440p step first:** AO and the refraction copy switch from half to full size at or below 2560×1440 (`post.ts`, `scene-snapshot.ts`), so scaling down past it makes them 4 times the pixels. Going from 68% to 66.5% gained nothing in `hw3` and cost about 0.6 ms in `water-tank-across`.
3. **Real quality levels in the menu,** picked by a short test on first run: Ultra, High, Medium, Low. Medium keeps lamp shadows, with smaller maps or fewer samples, before it drops any lamp's: a lamp without shadows shines through walls. Low is for integrated graphics.
4. **Ultra, for the best cards:** never scales down unless asked. Spend what step 1 frees on full-size AO at 4K, four edge samples, sharper shadow maps, more reflection steps and full 2x pixel density (today's cap is 1.5).
5. **A frame-time gate:** the dearest views in both levels, plus a fight, run before a release.

**Not now: WebGPU.** It would bring temporal upscaling (`TAAUNode` ships with our three.js) and clustered lights. But `onBeforeCompile`, `ShaderMaterial` and `EffectComposer` don't run on it, and 70 of our source files patch or write shaders. One benchmark also had the WebGL renderer ahead on many separate meshes (7 against 29 ms).

## Smaller things to try

- Still water counts as reachable everywhere, so any shadow in the room puts all of it on the whole shader. Give it real bounds.
- `gather` compares every pair of rectangles over and over; that and the piece search are the processor cost above.
- `cs4`: compact the ranges of batched meshes, so empty slots aren't sent. Matters most on Windows without multi-draw.
- Shorten the first ever visit: get ready only the shaders near the start, the rest while you play. The game can already play while the ones with moving shadows are missing.
- The five whole shaders of see-through surfaces take fxc 4 to 9 s each: they still have a copy of the moving-shadow code for every lamp.
- AO draws see-through things twice more, in two full-size passes, even when one has nothing in it. Skip the empty ones: up to 2.4 ms in `hw3`.
- Redraw lamp shadow maps only when a lamp or a caster moved. Little to gain in a still view (0.7 ms), perhaps more at doorways.

## Sources

- FSR 1: [scale factors and cost](https://gpuopen.com/fidelityfx-superresolution/), [where it goes in the frame](https://gpuopen.com/manuals/fidelityfx_sdk/techniques/super-resolution-spatial/), [an MIT WebGL port](https://github.com/Hajime-san/web-fsr)
- [Adaptive resolution without a GPU timer](https://discourse.threejs.org/t/adaptive-pixel-ratio-on-phones-step-up-only-what-the-device-sustains/96534)
- WebGPU: [what breaks](https://www.utsubo.com/blog/webgpu-threejs-migration-guide), [benchmarks](https://github.com/uno-build/webgpu-webgl-benchmarks), [`TAAUNode`](https://github.com/mrdoob/three.js/blob/dev/docs/pages/TAAUNode.html.md)

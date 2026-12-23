---
name: volumetric-mist
description: Make smoke, ground fog, coolant mist or steam that reads as a real volume, not sprites or sheets. Use when adding or fixing low-lying fog, smoke you can walk through, a vapour pool, or any mist that has to hide things or react to movers and light.
---

# Volumetric mist

Engine block: `src/render/groundmist.ts` (`GroundMist`). Worked example: the atrium purge, `src/levels/wake-cycle/coolant-purge.ts` (`MIST_FIELD`). A big room with a pit: `src/levels/hydroponics/tower-fog.ts`. Placement summary: `docs/building-blocks.md#ground-mist`.

## The method (what reads as real)

Stacked transparent planes and big soft sprites never read as fog: seen edge-on they are stains, seen up close they are balls. Use a **ray-marched post pass that stops at the depth buffer**. Then the mist thickens with distance, swallows the floor and whatever stands in it, and lights up under lamps. What makes it convincing, in order of payoff:

1. **A density field from the space itself.** The level writes `vec3 mistBase(vec3 p)`: extinction per metre, how full the cover is (0..1), and how much movers clear it. Build it from the room: an exponential blanket off the floor (`exp(-height / 0.3)`), a thinner creep that hugs every floor including stairs, a dense pool wherever cold gas would collect, and jets at the vents. Gate it with an arrival front (`mistAge`) so it spreads in rather than appearing.
   **Where a bank ends at a rim, let it run over.** Coolant that stopped at the well's edge drew a hard circle. Low tongues on the deck whose length comes from drifting noise (squared, so a few run far) broke it, with the depth and the hiding rule unchanged; the frost on the floor had to stop raggedly too (`coolant-purge.ts`).
2. **Noise heaves the surface; it doesn't punch holes.** Look the field up at a height shifted by the noise (`HEAVE`) so the top rolls and puts up tendrils, then scale the body with `mix(0.22, 1.45, ...)`. Pure coverage gating (`remap(shape, 1-cover, 1)` multiplied straight in) made distant fog vanish: a grazing ray has few samples in a thin layer and they land in gaps.
3. **Flow-map motion.** Use two noise lookups offset along `mistFlow(p)` at phases half a cycle apart, crossfaded. The fog drifts downhill and round obstacles and never stretches.
4. **Light.** Use Beer-Lambert with energy-conserving steps, `light += T * L * (1 - exp(-σ dt))`. Fake self-shadow with one or two `mistBase` taps above the sample, so a bank is bright on top and dark underneath. Rank nearby point lamps, spots and flashes together. Keep eight and reject out-of-range samples before evaluating the light phase function. Use a Henyey-Greenstein phase with g ≈ 0.38. `lightGain` ≈ 2.5 matched this game's floors. At 0.5 the mist read darker than the floor and vanished.
5. **Sampling.** Use about 26 steps packed toward the eye (`s = x^1.7`) and dither the start with interleaved gradient noise. Clip the ray to the box first. The film grain hides the dither.
6. **Disturbance.** Run a small CPU wake field (72²): movers stamp a cleared disc plus a push vector, it refills over about 1.5 s, and the shader also bends the noise by the push. Feed it the player, robots, projectiles, hitscan shots (`carve`) and landing canisters.
7. **A clear bubble round the eye** (`nearClear`, 1.6 m). Walking down into a bank should never blind the player outright.

## Ankle-deep mist without the pass

For a skin of vapour on a dais, march a shallow box in its own surface, from where you look in down to the deck (`src/levels/wake-cycle/bay-mist.ts`: nine steps, one draw for five beds). Make the steps shorter towards the deck: evenly spaced, only the last one met the vapour, and its dither showed as white dots. It replaced three patterned sheets a bed, which read as grey stains. It doesn't know what stands in it, so keep it under 10 cm thick, and thickest round the feet of whatever is cold. At twice that depth it buried the pods' bases.

## A pit nobody stands in: no pass at all

Seen only from above, vapour can be worked out by the surfaces under it. Each one's shader marches the part of its own view ray below the vapour's top, then does `color * T + light` (`pitCloud`, `src/levels/wake-cycle/thaw-light.ts`). No depth buffer, no draw, no half-size target. Everything below the deck must be in that material, and robots over the pit stay clear.

- **Two layers.** Eight noisy steps for a thin bank under the lip, then a closed form for air that thickens with depth. The closed form has no steps to see, and it's what makes the pit deep: columns fade out at different heights.
- **Light it from the room's bounce volume, and dimly.** The first try scattered six times too much: a pale lid that hid the machinery. Thicker and darker (extinction up, light down) reads deeper than brighter.
- **Give the eye a ladder to count.** Repeated rings, girders and short broken strips going down. Unbroken strips read as a neon grid.

## Gameplay rules it must keep

- **Readability.** A knee-high blanket goes opaque at grazing angles a dozen metres out, so keep it thin: σ about 0.15 to 0.4 at the floor, and in a hall 80 m across only 0.005 to 0.012 in the open, with the banks (0.09 to 0.18) against walls and pit sides. At 0.02 the open floor and its reflections were gone. Robots on the deck must stay visible. Keep dense volumes to places the design says hide things.
- **If the mist hides robots** (`script.obscures`), put the shape's numbers in one exported constant read by both the GLSL and the rule (`WELL_MIST`). Keep the wake's clearing weak there (`stir` about 0.2), or a moving robot carves itself a window.

## Pitfalls that cost time

- **Read camera matrices at render time** (`Effect.update`), never in game update. One frame stale makes the mist swim when you turn, and makes `p.pose` shots look broken.
- **GLSL ES 3 reserved words compile-fail silently in game.** `patch` (and `sample`, `input`, `output`, `filter`) kill the shader, and the old rime film never rendered because of it. Treat any `Shader Error` in playtest output as yours. To see the real line, hook `console.error` in a `-e` script.
- **postprocessing renames effect identifiers** (prefix plus capitalised uniform name). Plain names work, but uniforms, defines and functions must be declared the way its regex finds them.
- **The march and composite use different shaders.** Debug density or transmittance in `MARCH` (a standalone shader). Only `RESOLVE` goes through the effect identifier renaming above. When an empty ray misses the box, write zero radiance and unit transmittance.

## Performance at 4K

- Keep the world, weapon and HUD sharp. March only the mist at half width and height, capped by `T.render.mistPixels` even on high-DPI and ultrawide displays. At 3840×2160 this gives 768×432 rays, 25 times fewer than a full-screen march. Preserve the 26 steps for the shallow grazing views. Two extra density evaluations per step to guess whether to skip noise made the atrium slower.
- Store scattered light in RGB and transmittance in A of a half-float target. Sample the scene depth at the same ray centres during both passes. At full resolution, weight four neighbours by bilinear proximity and **linear** depth agreement. Compose `scene * transmittance + light`. Check rails, robot edges, jets and the underside of the well. Avoid blending old frames into muzzle flashes and fast turns.
- Measure a **live purge** with the following command. A plain photo spot leaves the mist off. The amber card is required before lockdown. The flag below grants it, skips the dialogue, allows the well to fill, verifies the pass and density, and keeps the wave alive. Clearing robots can end the purge.

```sh
npm run -s playtest -- wake-cycle --purge --size 3840x2160 profile=atrium-mist-deck,atrium-mist-well,atrium-mist-under
```

- Compare active simulation batches and the same frozen scene with the mist pass off and on. Drain the GPU by reading one pixel at batch boundaries. Draw counts and JavaScript submission time alone missed this regression. On the development Mac the old full-resolution mist added about 33–53 ms to held 4K frames. The bounded march and depth-aware composite added about 1–3 ms. Measure again on the target device, including real camera motion and the vent opening.
- Use `--purge shots=atrium-mist-deck,atrium-mist-well,atrium-mist-under --size 960x540` for quick inspection. Also check a native 4K crop before signing off on edges.

## Further reading

- [Arm’s smoke example](https://developer.arm.com/community/arm-community-blogs/b/mobile-graphics-and-gaming-blog/posts/inside-the-demo-gpu-particle-systems-with-astc-3d-textures) and [NVIDIA’s volumetric lighting presentation, slide 46](https://developer.nvidia.com/sites/default/files/akamai/gameworks/downloads/papers/NVVL/Fast_Flexible_Physically-Based_Volumetric_Light_Scattering.pdf#page=46) cover reduced-resolution buffers and bilateral upsampling.
- [GPU Gems 3, chapter 23](https://developer.nvidia.com/gpugems/gpugems3/part-iv-image-effects/chapter-23-high-speed-screen-particles) shows what happens at depth discontinuities. [Epic’s volumetric fog guide](https://dev.epicgames.com/documentation/unreal-engine/volumetric-fog-in-unreal-engine) explains the temporal trails from fast-changing lights.
- [Hillaire’s Frostbite presentation](https://advances.realtimerendering.com/s2015/index.html) covers volumetric integration. [Wronski’s SIGGRAPH 2014 presentation](https://bartwronski.com/publications/) describes a volume grid for larger scenes. For flow and noise see Vlachos, *Water Flow in Portal 2*, and Schneider, *The Real-time Volumetric Cloudscapes of Horizon Zero Dawn*.

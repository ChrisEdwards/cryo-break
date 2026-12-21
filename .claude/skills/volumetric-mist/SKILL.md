---
name: volumetric-mist
description: Make smoke, ground fog, coolant mist or steam that reads as a real volume, not sprites or sheets. Use when adding or fixing low-lying fog, smoke you can walk through, a vapour pool, or any mist that has to hide things or react to movers and light.
---

# Volumetric mist

Engine block: `src/render/groundmist.ts` (`GroundMist`). Worked example: the atrium purge, `src/levels/wake-cycle/coolant-purge.ts` (`MIST_FIELD`). Placement summary: `docs/building-blocks.md#ground-mist`.

## The method (what reads as real)

Stacked transparent planes and big soft sprites never read as fog: seen edge-on they are stains, seen up close they are balls. Use a **ray-marched post pass that stops at the depth buffer**. Then the mist thickens with distance, swallows the floor and whatever stands in it, and lights up under lamps. What makes it convincing, in order of payoff:

1. **A density field from the space itself.** The level writes `vec3 mistBase(vec3 p)`: extinction per metre, how full the cover is (0..1), and how much movers clear it. Build it from the room: an exponential blanket off the floor (`exp(-height / 0.3)`), a thinner creep that hugs every floor including stairs, a dense pool wherever cold gas would collect, and jets at the vents. Gate it with an arrival front (`mistAge`) so it spreads in rather than appearing.
2. **Noise heaves the surface; it doesn't punch holes.** Look the field up at a height shifted by the noise (`HEAVE`) so the top rolls and puts up tendrils, then scale the body with `mix(0.22, 1.45, ...)`. Pure coverage gating (`remap(shape, 1-cover, 1)` multiplied straight in) made distant fog vanish: a grazing ray has few samples in a thin layer and they land in gaps.
3. **Flow-map motion.** Use two noise lookups offset along `mistFlow(p)` at phases half a cycle apart, crossfaded. The fog drifts downhill and round obstacles and never stretches.
4. **Light.** Use Beer-Lambert with energy-conserving steps, `light += T * L * (1 - exp(-σ dt))`. Fake self-shadow with one or two `mistBase` taps above the sample, so a bank is bright on top and dark underneath. Take the 8 strongest live lights near the box (pool lamps, spots with cones, fx flashes). Muzzle flashes and blasts lighting the fog are free and look great. Use a Henyey-Greenstein phase with g ≈ 0.38. `lightGain` ≈ 2.5 matched this game's floors. At 0.5 the mist read darker than the floor and vanished.
5. **Sampling.** Use about 26 steps packed toward the eye (`s = x^1.7`) and dither the start with interleaved gradient noise. Clip the ray to the box first. The film grain hides the dither.
6. **Disturbance.** Run a small CPU wake field (72²): movers stamp a cleared disc plus a push vector, it refills over about 1.5 s, and the shader also bends the noise by the push. Feed it the player, robots, projectiles, hitscan shots (`carve`) and landing canisters.
7. **A clear bubble round the eye** (`nearClear`, 1.6 m). Walking down into a bank should never blind the player outright.

## Gameplay rules it must keep

- **Readability.** A knee-high blanket goes opaque at grazing angles a dozen metres out, so keep it thin: σ about 0.15 to 0.4 at the floor. Robots on the deck must stay visible. Keep dense volumes to places the design says hide things.
- **If the mist hides robots** (`script.obscures`), put the shape's numbers in one exported constant read by both the GLSL and the rule (`WELL_MIST`). Keep the wake's clearing weak there (`stir` about 0.2), or a moving robot carves itself a window.

## Pitfalls that cost time

- **Read camera matrices at render time** (`Effect.update`), never in game update. One frame stale makes the mist swim when you turn, and makes `p.pose` shots look broken.
- **GLSL ES 3 reserved words compile-fail silently in game.** `patch` (and `sample`, `input`, `output`, `filter`) kill the shader, and the old rime film never rendered because of it. Treat any `Shader Error` in playtest output as yours. To see the real line, hook `console.error` in a `-e` script.
- **postprocessing renames effect identifiers** (prefix plus capitalised uniform name). Plain names work, but uniforms, defines and functions must be declared the way its regex finds them.
- **Testing the purge:** `p.clearRobots()` ends the wave and the purge with it. Patch `g.script.atrium.finish = () => {}` first. Start the purge with `g.emit('cold_return'); g.emit('lockdown'); p.step(0.5); g.script.atrium.respawn();` and give it about 13 s (`p.step(0.5)` in a loop) to spread and pool. The `atrium-mist-*` spots in `wake-cycle/playtest.json` are the views to judge.
- **Debug the march, not the picture.** Swap the output line with `effect.setFragmentShader(src.replace(...)); mist.pass.recompile()`. Show `mistBase(world)` to check the field, `1.0 - T` to check the march, and a red `ambTop` to see where the density sits.
- **Cost.** Time `p.render()` with `gl.finish()` around it, the pass on and off, at `--size 1920x1080`. The pass is one full-screen draw. In the atrium the difference was inside run-to-run noise (about 10 to 13 ms a frame either way, headless Metal). Real frame rate on weaker GPUs still needs a human. Lower `steps` first.

## References

Hillaire, "Physically Based and Unified Volumetric Rendering in Frostbite" (SIGGRAPH 2015). Wronski, "Volumetric Fog" (SIGGRAPH 2014). Schneider, "The Real-time Volumetric Cloudscapes of Horizon Zero Dawn" (SIGGRAPH 2015). Vlachos, "Water Flow in Portal 2" (SIGGRAPH 2010). Counter-Strike 2's reactive smoke (bullets and grenades carve it). Quílez, "Better fog" (iquilezles.org/articles/fog).

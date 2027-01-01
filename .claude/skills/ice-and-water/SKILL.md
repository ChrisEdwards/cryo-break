---
name: ice-and-water
description: Place, tune or extend ice, frost, icicles, ponds, puddles and wet steel. Use when a room needs a frozen lake, iced coils or pipes, hoarfrost on an edge, dripping or running water, wet floors with reflections, or when a glassy surface renders black, smears, shimmers or costs too much.
---

# Ice and water

What exists and how to call it: `docs/building-blocks.md#water-and-ice`. Worked examples: `pump-ice.ts`, `coil-vault.ts` (racks), `heart.ts` (`pondWater`), `tank-shell.ts`, `riser-bore.ts` and `riser-script.ts` (wet tank and pipe), all in `src/levels/hydroponics/`.

## Pick by what the eye should read

| It should look | Use |
|---|---|
| thick, clear, cracked, seen into | `iceSheet` + `lakeIce`. Mark ice that will break with `stressAt`: it goes pale right through. Give it frost lines along every edge and object, or it reads as plastic |
| white and heavy, hiding what is under it | `coilIce` for racks, `hoarfrost(mat, { grown: true })` for your own lumpy shape. Geometry makes the silhouette; a material alone looks painted |
| dusted, cold | `hoarfrost(mat, { cover, up, pool })`, then `frostLip` along the edges seen against something dark |
| frozen, from across the room | `feather` along every top edge and joint (`materials/hoar-feather.ts`). It did more for Cold Storage than any tube of `rime`, at about 4 triangles a segment |
| dripping cold | `icicleRow` / `icicleLoop` in clumps: use `skip`, never an even comb |
| frosted glass with something behind it, many times over | One opaque pane that works out frost, light and contents in its shader (`src/render/materials/canopy.ts`). Nothing to sort or blend, and 160 pods are one draw |
| standing water, or a level that moves | `StillWater`. One mesh runs from lake to puddles as `level` drops below the bed |
| ice that appears in play, on whatever is there | `IceSheet` in `src/game/quench.ts`. 36 arms creep outwards by short rays, over kerbs and up walls, so it never floats past an edge or cuts a corner: 0.06 ms a sheet. Thick and blue-black in the middle, white fingers at the rim, crystals for the outline |
| damp walls and floors | `wetten(mat)` over any lit material, `wetSteel` for ready-made ones; `round` on any curved wall |

## What makes it convincing

1. **Refract the real room.** `scene-snapshot.ts` copies the frame once, just before the first refracting mesh draws. No second scene render. Every such mesh goes through `refracts()`.
2. **Depth from parallax.** Look the cracks up several times along the refracted ray at growing depth. A few long fissures plus a fine web beat one busy texture.
3. **From below, light comes through.** Set `below` for the glow and list what is frozen in as `shadows`. Ragged dark shapes sell the thickness more than detail does, but let a fifth of the light through: full black reads as a hole.
4. **Frost creeps unevenly.** Multiply edge frost by slow noise (`creep`). An even white border looks like an outline.
5. **Film on a wall is combed downwards.** Stretched noise in the normal turns a lamp into a soft brush of light. A disc or a hot white streak means the film is too flat.
6. **Water light on a wall is out of focus.** A crisp caustic net belongs on a pond bed. On walls it reads as worms: use `waterLight` with a high mip, and `soft` for a dark tank.
7. **Photographs beat painted noise** for frost, cracks and lining. Bake them with `scripts/ice-photos.ts` and `scripts/wet-photos.ts` (AVIF).

8. **Feather frost is grown, not drawn, and in two sizes.** `scripts/canopy-frost.ts` grows fine ferns for your nose at the glass; from 5 m their barbs melt into torn white paper. So in front of them stand sprigs of stout needles (4 to 6 mm wide, 15 to 25 mm apart) with dark glass between. Vary length by stretches of frame and let leans wander, or a row reads as teeth.
   **On a pane at your nose, grow plumes:** stem, boughs, twigs, in four layers, each blurred and dimmed before the next goes over it (`scripts/pod-frost.ts`, one grey picture, 5 s). Draw the picture twice in the shader, the second mirrored, blurred and slid with the eye. Colour it pale blue on a deeper blue, never white on grey, and lighter than what is behind it. Thicken rime at the rim until no edge of the glass shows, and build the frame's inside: half of what looked wrong with the first pod was open room past the pane. 1152 texels across the pane are enough, one channel.
   **Frost on the visor lies over the whole game:** take its alpha to exactly zero in the middle (a haze of 1 in 255 covered the crosshair), and measure old against new over the health bar, the weapons and the crosshair, frost on minus frost off. Make the level wait for the picture.
9. **A figure behind frosted glass is a shadow, not a model.** Draw the real model to a small mask, blur it by about 5 of 128 texels, lay it 36 cm behind the pane so it slides as you pass, and lose it toward the feet. Rolls and gaps in the suit made a voodoo doll until solid limbs filled them.

## Pitfalls that cost time

- **A black frame** is one NaN or overflowing pixel spread by bloom. Causes so far: zero normals from `ExtrudeGeometry` bevel slivers (`whole()` in `crop-raft.ts` drops them), highlights past half-float range (`capGloss`), and `pow()` of a varying: edge samples read it a little outside its triangle, so `pow(1. - v, 2.4)` meets a negative number at the end where `v` is 1. Clamp it where it's read, and put `capGloss` and the normals guard in any glossy shader. One such pixel in the plants, in 1 view of 20, blacked out the whole Tower Hall, and the Heart. `bloom-guard.ts` now keeps a bad pixel to one dot, and the refraction copy only makes a small bright glint of it (282 pixels at 960×540). Still find the cause: `npm run bad-pixels -- <level> [zone]`.
- **Smears at the screen edge:** refraction reads outside the picture. Nudge with `snapNudge`.
- **Coloured patches in reflections:** a lost ray must fall back to the blurred picture, not the environment map. At `low` there is no copy: dim `indirectSpecular` or the water turns sky-coloured.
- **Facets on round walls:** patterns and normals follow each flat face. Pass `round`. With `r: 0` patterns still wrap the axis but shapes keep their own shading: use it for a round room full of fittings, or every rail is lit as if it were the wall.
- **Lamps on a wet floor look like dots.** A film stretches each into a long broken smear. Real specular can't: most lamps are lenses with no light. Use `wetStreaks`. Make them narrow and strong, and the film nearly whole: 0.2 m wide, strength 2 to 3, `fray` 0.45 gave the Heart's dock the picture's separate upright streaks. Wide ones (0.45 to 0.7 m) in a broken film ran together into a pale fog that looked like leaf shadow. Lay the plan 1 cm above the deck's frames, or the z-fight test fails.
- **Threads of water that loop look like worms or cracks.** Give each its own lane and let it wander only inside it, gently, as a function of distance.
- **Lime runs drawn from one smooth noise come out as wide tongues.** Mix a coarse and a fine noise, and let each run fade along its length.
- **Wet walls look like cloth from across the room** until broad dark streaks run floor to roof. `ringWet` adds them wherever it has lime `lines`.
- **Glow that isn't there in shots:** photos load late. In a script, `p.render()`, wait 700 ms, render again, then shoot.
- **Tests build levels without a DOM.** Make or load textures inside `onBeforeCompile`, never at module or build time.
- **A big fringe is costly.** Real icicles only near the player. Beyond about 13 m use a card per row whose alpha is a distance to the edge, not a mask: it stays whole as it shrinks. With a coarser far build in a `THREE.LOD`, three racks went from 507,000 triangles to 75,000 and looked denser.
- **White ice with nothing dark in it is a flat slab.** Contrast sells it: near-black, matt coil in the slots, one bare copper pipe, and dark round it. Metal fins under a spot turn as pale as the ice.
- **A light shaft in front of the ice washes it out.** Keep `beam` near 0.005 where a projector points at the hero.
- **Put one warm lamp inside or under hanging ice** in a cold room. It lights the icicles from behind, and did more for the Coil Vault than all its other lamps.

- **A pond in a warm room turns to milk.** Make its `body` nearly black and `absorb` strong in red, and let reflections carry the colour. Pass `sky` and `room`: without them, rays that leave the screen find nothing and the water goes flat.
- **A dark dry floor that mirrors teal is showing the shared environment.** Tint it with `wet.sky`. For lamps 11 m up `glint` wants a power near 60 to 70, for lamps close by 4 to 9; 26 at the foot of a wall burnt out.
- **A cyan glow on ice that no lamp explains is the environment's white panel.** At the foot of the rink's ramp it stayed with every lamp, sheet and mist switched off. `envMapIntensity` alone does nothing there: three applies it only to a material's own `envMap`, never to `scene.environment`. Set both (`envMap: g.scene.environment, envMapIntensity: 0.05`). A surface that draws its own mirror needs next to none.
- **Mirror tall things by what they are, not as streaks.** The rink smeared its towers into vertical bars. `towerTwin` (`tower-water.ts`) crosses the ray with each tower's box and paints trays, crops and lit drum at their true heights: sharp at the foot, softer with height.
- **In a shader of your own, three r187's blurred environment is a real cube.** Use `textureLod(envMap, envMapRotation * dir, roughnessToMip(r))`; `textureCubeUV` is gone.
- **Heavy frost on dark plate reads as lichen.** Over about 0.4 cover, the speckle hides the rivets and seams. Keep plates near 0.2, and let `rime`, `fringe` and `glaze` on the edges say frozen.
- **Ice on a floor must not share a falling sheet's vertex sway or its clock.** The brine spill breathed in and out for ever: neighbouring frames still differed by 4 of 255 long after it froze. Give the floor its own still vertex shader and a time that stops (`SET` in `gallery-brinefall.ts`), and check two frames a quarter second apart.
- **A frozen floor is flat, with cracks.** Sine ripples in the mirror made the Tower Hall's rink look like wet sand. Hold the mirror level, and draw thin white lines along cell borders at two scales with a fainter copy deeper down (`iceCrack` in `tower-water.ts`).
- **Clear icicles vanish against a pale wall, and opaque blue ones look like plastic.** Use `clearIce`: see-through body, bright rim, cracks inside, white at the root and down one side. White at the root alone was lost at 10 m.
- **Ice that arrives later** is best built with the level in its own material that discards above a rising height, and collapses to nothing before it starts. No pop, and no load when it comes.
- **Frost in big blotches is camouflage on paint and plaster on quilting.** Use fine crystals (a pattern repeating every 20 cm or less), only high up. White seams over dark quilt read as chain-link: keep them under 0.3.
- **Frost paint on a shape's own shaded side is grey rock.** The channel's wall crust looked like a stone ledge from below (QC5). Keep frost on what faces up, and build the face and underside into the `lakeIce` mesh beside it (`glass` in `quench-lid.ts`): no extra draw, and about the same triangles.
- **Pale things behind a mesh fight the room.** Take racks behind a guard almost to black (0.04 to 0.24 of full) and keep hoar off the wire, or it's a milky veil over the view.
- **Give a tank a liquid line:** hoar along it, a few ferns just below, bare enamel under that (`propellant` in `coldstorage-props.ts`). Cut the ferns hard-edged: soft white over orange is pink, and frost over the whole lower half read as patchy pink paint.
- **The ice is only the palest thing if you let it be.** Pearl beams and white mains over the gantry hid the frozen crane in a white tangle. Dark steel and ink-lagged pipe, white only on top, gave it the view back.
- **Frost made of value noise shows its cells at 2 m.** `frostify(…, crystal: true)` uses real needles. Use it on anything the player stands beside.

- Keep the angle of a stationary tilted vessel in the geometry, then hang icicles straight down from the transformed rim. Merging the bowl into the hanger by paint kept the frozen Foundry ladle at six draws with both icicle sizes.
- **A collapse is hidden by its own powder.** Smoke sprites add up to a white wall: at alpha 0.03 to 0.13 the falling slabs stay readable (Pump Hall ice).
- **Trigger a break from the player's view, not a clock.** Test line of sight from where they will really stand: a pedestal's and a wheel's invisible colliders blocked both the test and the robot's drawing (`cullEnemies`).

## Cost

Measure by hiding the meshes in a held frame, several times, and keep the fastest: other work on the machine doubled some readings. Numbers are in `docs/building-blocks.md`; correct them when you change a shader. What fills the screen decides it, so check the closest pose and 3840×2160. Skip the reflected-ray march where there is little to mirror. `--quality low` must still look right.
- A live patch must own its material. Removing the last static puddle in the channel left the burst patch without its SHEET registration and stopped the level loading. Constructing it with sheetIceMaterial() restored all three QC views.
- For tipped plates using lakeIce, copy the settled position to aRest after rotating. When a face tips past 60°, the shader samples vertical coordinates. The old flat rest plane stretched the cracks into stripes on the QC1 slab in round 6.
- For individual drips use b.waterFlow with kind 'drip'. WaterEffects already plays Level 2’s drip at impact within 8 m at volume 0.7. The Quench Channel uses eight points without separate emitters.
- Overlapping lake ice needs dark fracture edges. In the Quench Channel the first snowy caps merged into one white bank (QC2 median 95). Keeping cap frost off the undercut and reducing backlight on fallen pieces alone brought out the seams (87) without dimming the crawler span.

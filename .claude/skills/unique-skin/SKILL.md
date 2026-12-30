---
name: unique-skin
description: Give a model (robot, prop, hero machine) its own generated per-piece textures — markings, wear, oil, heat painted for each piece — instead of tiling materials. Use when asked to texture a model "specifically", add texture detail to a robot, or do for a model what the Titan skin does.
---

# Unique skins

A model gets ONE atlas in which every piece owns a region, painted in code for that piece. References: the Foundry Titan (`src/render/titan.ts`, `titan-skin.ts`); every enemy robot (`robots.ts` / `robots-foundry.ts` geometry, `robots-skin.ts` / `robots-foundry-skin.ts` art, `robot-skins.ts` registry).

## Engine (`src/render/skin/`)
- `atlas.ts` — `SkinAtlas`: projects each piece in its own frame (`box` / `wrap` round an axis / `native` uv for tubes), skyline-packs all faces at one density, writes UVs. Two passes: `measure(build)` then `build(fn)`, same piece calls in the same order.
- `paint.ts` — `FacePaint`: draws one face in metres (origin top-left, y DOWN, as seen from outside, upright) into 4 layers: col, hgt (relief), mat (rough/metal/painted), fx (heat/soot/oil). Helpers named for real parts: `seam panel bolt(s) rivet weld grille hazard text plate warn gauge tag arrow scratches scuff dent heat soot oil scorch spatter braid brushed`.
- `weather.ts` — pure: chips paint → primer → bare metal on real edges and raised detail, gravity grime/rust streaks from seams and bolts, oil runs (glossy), dust on tops, cavity AO, temper colours, soot. Outputs albedo/normal/ORM.
- `index.ts` — `bakeSkin(atlas, {edge})` → textures; `skinMaterial()`.
- `model.ts` — `ModelSkin(name, size, builder, {edge})`: layout from the builder, `build(root, mats)`, `materials()` baked once (plain stand-ins in node). Builders call `P(g, spec)`; `measuring()` says don't cache geometry. `marks.ts` — shared station marks.

## Recipe
1. Register `new ModelSkin('name', 1024-2048, buildX, { edge })` in `robot-skins.ts` (or a SkinAtlas by hand, as the Titan).
2. Wrap every piece BEFORE placing it: `at(P(cbox(...), XS.part()), x, y, z)`. Pieces already placed (`rod()`): pass `axis` for `wrap`.
3. Art in `<model>-skin.ts`: finishes (enamel, frame, cast, steel, chrome, rubber, braid) + one spec per part with a `decal(p)` that switches on `p.axis` (`-z` = front; `±x` outer side depends on the side `s`; wrap faces: front at `p.front`).
4. Scale before mapping (`P(S(g, [sx,sy,sz]), spec)`), rotate/place after: the skin isn't stretched.
5. Enemy: `super(g, hp, skin.materials().paint, .frame)`, then `skin.build(this.root, this.rm)` (rm routes steel/rubber to the frame half). `Game` bakes the level's fielded types at load. Large robots: turn `userData.uEAmt` down.

## Budget and options
- Aim for ≥ 120 px/m (test it). Log faces / density / bake ms. Titan: 440 faces, 148 px/m, ~0.9 s at 3072.
- `share: 'key'` for identical pieces (pistons, fingers): one region; shapes must match (it throws).
- `hide: ['+z']` for faces nobody sees (backs of bolted-on plates): 1/5 density. `detail: 1.7` for hero faces. Box undersides get 1/2 automatically.

## Check it
- `npm run dev`, open `/showroom.html`: keys 1-5 light rigs, W walk, F frost, A atlas board; `__show.view(az, el, dist, targetY)` for scripted shots. Look close (3–5 m) and far, front/side/back, foundry + cold light, frost.
- Dump the atlas to a 2D canvas overlay to see every face at once: uniform rims or blank faces jump out.
- `tests/skin.test.ts`: no overlaps, stable UVs, density floor, weathering behaviour.

## Lessons (learned the hard way)
- Look at the hero small and blurred. Does the pattern make a symbol? Two crossing white looms did in the satellite scene. Check every cue at 360 px wide, mirrored and rotated too.
- Hiding a cap in the atlas does not open a vessel. The ladle still had an orange lid in the 37 m window shot. End the lathe at the lip and run the inner profile back down to the base.
- Check a weapon in hand beside the others (`foundry-refit --sheet --run scripts/playtests/quench-view.js`). Chamfered Q-10 bars still merged at 1600×900. Flat 5 mm bars at 12 mm pitch over black slots read as 10, 3 and 0 (add `-e 'globalThis.fills=true'` without `--sheet`).
- Edge wear must be PATCHY (blotch noise × edge), or every panel gets a rust outline.
- Strokes thinner than a texel alias to dashes (the painter floors them at 1.2 texels).
- Scratches: few, fine, bright, clustered by direction. Dense dark ones read as pencil scribbles.
- Bare-metal plates need roughness ≥ 0.5 or they mirror the cyan env and look like screens.
- Hidden faces waste ~20% of the atlas: measure where the area goes before raising the atlas size.
- Text goes through `p.text` (it resets to pixel space): tiny metre-sized font sizes render badly.
- Never put HALCYON's name on its machines: use station/maker marks (AEGIS-9, HEAVY WORKS, model numbers).
- Small machines: pass `edge` < 1 (crawler 0.25, wasp 0.3, bipeds ~0.45) or the 3.5-8.5 cm edge-wear band swallows whole parts (camo blotches).
- Wrap strips of domed lathes: only the steep band is on the side face (the rest maps to the ±y caps): paint labels inside it.
- Check what other meshes cover (keels, grilles, vents, ab plates): put the art in the strips left visible.
- `wrap` centres on the piece's own bounding box. A curved plate that only goes part way round needs `map: 'native'` and its own UVs.
- `norm(g)` multiplies UVs by 3. For `native` pieces pass `norm(g, 1)`.
- `wrap` pieces need at least 11 segments, or the triangles at the seam run off the atlas.
- `share` compares shapes before placement: two sizes of the same tooth need two keys.
- Frost that spreads from a point is `localFrost` (`src/render/materials/frost-front.ts`).
- **Black and red on something lit at arm's length** (the suit's gloves): the tone mapper lifts 6% reflectance to mid grey and turns orange-red `#ff5214` pink. Black needs about 1% albedo *and* less sheen, because an ordinary matt surface returns 4% of sheen alone: `MeshPhysicalMaterial` with `specularIntensity` 0.13 to 0.4. Let glossier rubber pads carry the shape in the dark. Red ink is `#650000` with a little emissive of its own. A blue tint in the sheen cancels a warm lamp but goes navy under a cold one: keep it faint, and check white, amber, cold and dark rooms.
- At 1 m in PM2 the tee's black prints disappeared when the flat joint won the paint mask. Give the prints priority on both faces. Carry the blank coordinates through placement and seed wear by placement, so dropping twelve plugs at 5 m leaves the other pieces' grain in place.
- PM2 at 1600×900 showed pale loops in the mustard core cavity when noise alone could break the paint. Gate the chip and its dark border on convexity. Leave 0.06 of the fine grain in the coat and use separate brush relief.

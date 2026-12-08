---
name: unique-skin
description: Give a model (robot, prop, hero machine) its own generated per-piece textures — markings, wear, oil, heat painted for each piece — instead of tiling materials. Use when asked to texture a model "specifically", add texture detail to a robot, or do for a model what the Titan skin does.
---

# Unique skins

A model gets ONE atlas in which every piece owns a region, painted in code for that piece. Reference: the Foundry Titan (`src/render/titan.ts` geometry, `src/render/titan-skin.ts` art).

## Engine (`src/render/skin/`)
- `atlas.ts` — `SkinAtlas`: projects each piece in its own frame (`box` / `wrap` round an axis / `native` uv for tubes), skyline-packs all faces at one density, writes UVs. Two passes: `measure(build)` then `build(fn)`, same piece calls in the same order.
- `paint.ts` — `FacePaint`: draws one face in metres (origin top-left, y DOWN, as seen from outside, upright) into 4 layers: col, hgt (relief), mat (rough/metal/painted), fx (heat/soot/oil). Helpers named for real parts: `seam panel bolt(s) rivet weld grille hazard text plate warn gauge tag arrow scratches scuff dent heat soot oil scorch spatter braid brushed`.
- `weather.ts` — pure: chips paint → primer → bare metal on real edges and raised detail, gravity grime/rust streaks from seams and bolts, oil runs (glossy), dust on tops, cavity AO, temper colours, soot. Outputs albedo/normal/ORM.
- `index.ts` — `bakeSkin(atlas)` → textures; `skinMaterial()`.

## Recipe
1. `const SKIN = new SkinAtlas<SkinSpec>(3072); const P = (g, s) => SKIN.piece(g, s);`
2. Wrap every piece BEFORE placing it: `at(P(cbox(...), XS.part()), x, y, z)`. Pieces already placed (`rod()`): pass `axis` for `wrap`.
3. Art in `<model>-skin.ts`: finishes (enamel, frame, cast, steel, chrome, rubber, braid) + one spec per part with a `decal(p)` that switches on `p.axis` (`-z` = front; `±x` outer side depends on the side `s`; wrap faces: front at `p.front`).
4. `<model>Atlas()` = measure once (dummy materials); `<model>Skin()` = bake once per session, cached; the builder uses only the layout (tests run in node, no DOM).
5. Enemy: pass the skin materials as `paint` and `frame` to `Enemy`'s constructor (it frostifies/energizes clones). Large robots: turn `userData.uEAmt` down (the 10 cm energy lattice hides the skin).

## Budget and options
- Aim for ≥ 120 px/m (test it). Log faces / density / bake ms. Titan: 440 faces, 148 px/m, ~0.9 s at 3072.
- `share: 'key'` for identical pieces (pistons, fingers): one region; shapes must match (it throws).
- `hide: ['+z']` for faces nobody sees (backs of bolted-on plates): 1/5 density. `detail: 1.7` for hero faces. Box undersides get 1/2 automatically.

## Check it
- `npm run dev`, open `/showroom.html`: keys 1-5 light rigs, W walk, F frost, A atlas board; `__show.view(az, el, dist, targetY)` for scripted shots. Look close (3–5 m) and far, front/side/back, foundry + cold light, frost.
- Dump the atlas to a 2D canvas overlay to see every face at once: uniform rims or blank faces jump out.
- `tests/skin.test.ts`: no overlaps, stable UVs, density floor, weathering behaviour.

## Lessons (learned the hard way)
- Edge wear must be PATCHY (blotch noise × edge), or every panel gets a rust outline.
- Strokes thinner than a texel alias to dashes (the painter floors them at 1.2 texels).
- Scratches: few, fine, bright, clustered by direction. Dense dark ones read as pencil scribbles.
- Bare-metal plates need roughness ≥ 0.5 or they mirror the cyan env and look like screens.
- Hidden faces waste ~20% of the atlas: measure where the area goes before raising the atlas size.
- Text goes through `p.text` (it resets to pixel space): tiny metre-sized font sizes render badly.
- Never put HALCYON's name on its machines: use station/maker marks (AEGIS-9, HEAVY WORKS, model numbers).

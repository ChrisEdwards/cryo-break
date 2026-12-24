---
name: living-plants
description: Plant, extend or tune living vegetation that holds up at 1 m and fills a room: beds, vines, trees, pond plants. Use when planting a garden, adding a crop or tree, cutting new leaf textures from a photograph, or when foliage looks flat, dark, sparse, costly, or pops between detail levels.
---

# Living plants

Engine: `src/render/foliage-living/`. Planting: `src/levels/shared/garden-planter.ts`. Worked example: `src/levels/hydroponics/garden.ts`. API summary: [building-blocks.md, Foliage](../../../docs/building-blocks.md#foliage). Plants frozen while still green are the same system with [`frozen`](#frozen-while-still-green). The nursery's and the Pump Works' crops still use an older frozen kit, `foliage.ts` and `foliage-hero.ts`: don't build on it.

## Look

```sh
npm run playtest -- garden-lab --run scripts/playtests/garden-lab.js --sheet --size 640x640         # each kind; 'bed' is GH5
npm run playtest -- hydroponics --run scripts/playtests/garden.js --size 1600x900 --out playtest-out/garden   # reference poses, 1 m close-ups, plant-only cost
```

`globalThis.KINDS`, `ONLY` and `SWEEP` narrow or widen them (see each file's head). Judge the lab for shape, the room for colour: its light changes everything.

## What makes it read as real, in order of payoff

1. **Leaves cut from a photograph**, on a mesh that follows the cut-out's outline, cupped and folded along the midrib. Painted leaves never got close.
2. **Plants of one crop in blocks**, low in front, tall behind, over a floor of creepers. Mixing plant by plant reads as weeds.
3. **Edges broken by vines**, with bare gaps between bunches. An even curtain reads as a hedge.
4. **Light through leaves:** brightest looking toward the lamp, blue removed. The room's lamps skip surfaces facing away, so the material turns that off.
5. **Shade baked per leaf** (`Shade` in `mesh.ts`), strong on ambient light and weaker on direct. Ease it at the coarser meshes: the few leaves left stand for the outside of the plant.
6. **Dots of another colour:** fruit and blossom must survive at every level, fewer and larger, and grow brighter with distance (×2 by 30 m), or wheat and flowers turn brown. Without them all crops look alike past 10 m.
7. **No two leaves alike.** Give each leaf its own shade (`vLeafOwn`): most old and deep, a few young and yellow, dark where it leaves its stalk. One flat green is what makes a crop pale and lets leaves melt together.
8. **A soft limit on direct light** (`KNEE`), on fruit too. Without it every leaf within 5 m of a lamp is milky lime and tomatoes turn pink. Limit the shine as well.
9. **Colour:** the film curve pales sunlit green. Raise saturation near the eye, but hold red below green, or the leaf edges rust. **Don't lift brightness with distance:** the Heart's ×2.1 by 34 m was what made its wide views pale (GH3's saturation 29 against the picture's 50; ×1.15 and a darker old leaf gave 37). Spread the leaves' own shades instead: old ones deeper, few young ones, brighter (cube `vLeafOwn`, don't square it). Petals and ears need the garden's warm tint undone, or yellow flowers turn orange.

## Far plants are cards

Past about 15 m every plant but a tree is a **card**: two triangles that turn to the eye and show a baked picture of the plant (`cards.ts`). Nothing to call. A new kind gets one by having `budget[3]` of 1000 or less.

- **It paid:** the Heart's view from the door went from 922,000 triangles to 491,000 with the same planting, and the terraces read better than the 60-triangle meshes did, because each leaf, tomato and ear is in the picture.
- **Few views are enough** when plants stand turned at random and lean a little: 4 sides × 2 heights (3 for hanging kinds). A full octahedral grid of 64 to 256 views would not fit 36 kinds in 16 MB.
- **Don't blend two views.** Choose one per pixel by dither, and only near the middle between them. A blend shows two ghosts.
- **Bake colour, never light:** the albedo, which way each spot faces, how much open sky it has, and whether it's leaf, wood or bloom. The room's lamps, bounce and dimming then work as on the mesh.
- **Use the same GLSL for the mesh's albedo and for the bake** (`ALBEDO` in `living.ts`), or the two drift apart with the next colour change.
- **Store colour times coverage, as a square root,** and divide by coverage when reading, or edges go dark. Raise coverage with the mip level, or far plants thin out. In three.js a clear colour is multiplied by its alpha: clear a data target with alpha 1.
- **Check the change by running past:** draw each frame with the old levels and the new. At 12 m/s no blurred patch changed by more than 12 of 255 between frames, and a full second of changes averaged under 1.5.

## Frozen while still green

`b.foliage({ pos, garden, frozen: 0.42, cap: 240_000 })`: nothing moves, leaves are rimed and glassy, and a shot breaks off a fistful as pale ice. `climb(height, more)` thickens the frost from below. Set `garden.snap` for the sound.

- **It borrows the first garden's far cards** when that garden grows the same kinds, so a second garden costs no texture. One kind the first doesn't grow costs a whole second atlas (15.7 MB), so give it a stand-in card in `LIKE` (`living.ts`): romaine borrows lettuce's from about 12 m and nobody can tell.
- **Frost is drawn in the shader.** White along the leaf's edge is what says frozen from 5 m; frost only on what faces up read as pale leaves. For heavier frost thicken the edge and darken the leaf by a fifth; a thin film over the whole leaf goes beige, because light coming through it is yellow, and the plant looks withered.
- **Find the edge by feeling for it on four sides.** The mipmaps keep their coverage, so a blurred look-up is never thin at an edge and gave no rim at all.
- **Fade the rim with distance** (0.6 to 0.12 between 10 and 30 m) or far leaves go pale yellow-lime while near ones are jade. Clamp the hue as well: red at most a third of green.
- **Two rows make a crammed tray:** low plants at the rim, tall upright ones behind. One row leaves the back wall showing.
- **Tint for the light it stands in.** The Heart's yellow-green looked lime under jade lamps; `[0.66, 0.9, 0.98]` put it right.

## Bounced light on leaves

Give walls and kerbs the whole of a room's [bounce volume](../../../docs/building-blocks.md#bounced-light), and leaves about 0.3 of it, times open sky squared. All of it washed the far terraces out to pale lime. **Shade inside the plant is what makes the lit leaves stand out.** Raise the baked open sky to a power (`DEEP` in `living.ts`, 2.8 in the Heart): leaf pixels at 5 % fell from 49 to 29 (picture 34) and the median from 88 to 74 (73), while the brightest leaves stayed at 139 (143). Turning down fog, ambient or environment hardly moved any of them. Trim the bounce as well: walls at 9.5 lit everything alike, 4.2 left dusk between the lamps.

## Pale leaves: how to find the cause

Compare **leaf pixels only** (green to yellow, saturated) with the picture's: brightness at 5, 25, 50, 75 and 95 %, and median saturation. The whole frame's histogram hides it. Then switch off one term at a time. In the Heart, ambient, environment, fog and bloom hardly mattered; direct light that hit every leaf alike did, and so did the visible cone of a spotlight, which laid a hard-edged pale wedge over everything behind it. After the fixes the median was 88 against the picture's 82.

## Planting a whole room

- **Fruit has its own share of the triangles** (0.24 in `mesh.ts`), and swells with distance. At 0.13 no harvest was visible from the door.
- **Vines are separate strands.** Hang them every 0.35 to 0.5 m with a third left bare, and make most of each length random. Closer than that they are square curtains. For a drop over about 2.5 m pass `strands: true`: it hangs plants end to end at their own size. One plant scaled up to reach has leaves like plates, and a row of them closes into a sheet (GH1, right).
- **Put one crop within 2 m of the first view,** at its edge. Big dark leaves and ripe fruit there make the depth.
- **A crop meant to be seen across the room is a field, not a mix.** Wheat strewn through the beds never showed. Whole arcs of it, grown 1.6 to 2.1 times as tall, read gold at 25 m but were a thin line at 45 m: you see a flat bed edge-on. **Step the bed up the wall** (`WALL_STEPS`: two steps of 0.75 m) and it stands up as a field from the door. The garden's warm tint also browns it: give the tier its own `tint` (the Heart's wheat has `[1.75, 1.5, 0.7]`).
- **Flowers belong where you walk.** Lavender and marigold in drifts of one colour, 0.3 to 1.25 m outside both edges of a path (`border`), changed the walk more than any planting further off.
- **Fill the height, not only the ground.** Looking up a tall garden, two thirds of the frame was bare dome. A planted trough hung round it (`heart-gallery.ts`), with a rail, pipes and struts, ties wall and dome together. Its front row needs 1.7 to 2.3 times the usual size to show over the lip from 15 m below.
- **Keep vines 2 m clear of a lamp's own position,** or a white blot hangs in the leaves.
- **`clear` looks at a plant's foot, not its leaves.** Beds that kept their feet off the Heart's walk still leaned over it, and one fig's crown stood in it. Call `garden.keepClear(ways)` before `build`: whatever reaches in is grown smaller, or left out (380 and 300 plants of 12,300), so the edge stays lush. Trees are yours to move. Prove it with `inTheWay`, as `tests/heart.test.ts` does.
- **Bare ground reads as unfinished.** Lay a `carpet` bed over everything nobody paved, with `clear` to keep it off the walks. `clear` runs for every throw: give each outline its bounds first, or it costs a second of loading.
- **Warm the plants, not the light.** `new GardenPlanter(seed, warm)` tints every leaf (the Heart uses `[1.4, 1.06, 0.44]`; 1.52 red turned it yellowish). Yellower lamps turn the walls brown.
- **Keep the environment low on leaves** (`LEAF_SKY`). Ambient fills the shade between them, and the shade is what makes them look lush.

## Add a kind

One entry in `KINDS` (`species.ts`): grow it at its natural size with `Grower`'s `leaf`, `stalk`, `tube`, `fruit`, `bloom` and `flower`. `budget` is triangles at the four levels; the first is only a guide, the rest are enforced. Only trees use the fourth: other kinds are [cards](#far-plants-are-cards) by then. Mark details that only matter up close `near`, and leaves that carry the outline `keep`. Hanging kinds are rooted at the edge and face local +X. Low plants don't cast (`casts: false`).

## Add a leaf texture

Ask for clean cut-outs on flat grey, evenly lit, no overlap. Add its box, base and tip to `scripts/leaf-sheet.json` and its name to `layers.json`, then run `uv run scripts/leaf-sheet.py --proof playtest-out/leaves.jpg --pictures <folder>` and look at the proof.

## Cost

- **A `BatchedMesh` for near plants, one instanced quad for all the cards.** A batch counts as one draw and isn't: the browser makes a separate GPU draw of each thing in it, about 2.5 µs apiece here. The Heart's 8,500 plants in view cost 29 ms that way and 11 ms with the cards out of the batch, for the same picture.
- To find what a garden costs, push its vertices off screen (`gl_Position = vec4(2.0)`). If the time stays, it's the number of things drawn: fix that first. If it goes, it's lighting leaves that other leaves hide.
- **A cover: the same plants drawn first, cut out and not coloured** (`coverOf`). It took the west terrace from 19.4 to 15.4 ms, same picture, for 2 draws and the near plants' triangles again. Set it back a hair (`polygonOffset`) and leave the plants' own shader and depth test alone. Asking for exactly equal depth lost every far card, and let through a bad pixel that bloom spread over the whole screen. The frozen crops gained nothing from one.
- **The lamps' shadow maps have to keep up with the wind.** Redrawing one a frame costs the Heart 2 to 3 ms, but with the sway stopped up to 15 % of the picture changed.
- `LIVING_CAP` holds the view: the levels draw in when it fills up. Vines cost the most, being many and near. Trees near the eye are 50,000 to 70,000 triangles each.
- **Shadows cost as much as the view if you let them.** A lamp over the garden redraws every caster. They have their own batch with the furthest level's budget, and only tall plants and vines are in it.
- Leaves need alpha test with coverage-preserving mipmaps and one array layer per tile. Level 2's two edge samples don't smooth a cut-out: alpha-to-coverage hasn't been tried.
- Change levels by a timed dither, old and new sharing the pixels. By distance alone, plants stay half-dissolved when you stop. When every ghost is busy, a plant waits; it never pops.
- Measure plants from a settled camera. A pose in mid-air drops the player, and the levels follow the player. Right after a jump the levels are still drawing in, and the count reads up to 300,000 too high.

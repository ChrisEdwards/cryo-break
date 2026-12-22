---
name: living-plants
description: Plant, extend or tune living vegetation that holds up at 1 m and fills a room: beds, vines, trees, pond plants. Use when planting a garden, adding a crop or tree, cutting new leaf textures from a photograph, or when foliage looks flat, dark, sparse, costly, or pops between detail levels.
---

# Living plants

Engine: `src/render/foliage-living/`. Planting: `src/levels/shared/garden-planter.ts`. Worked example: `src/levels/hydroponics/garden.ts`. API summary: [building-blocks.md, Foliage](../../../docs/building-blocks.md#foliage). Frozen crops are a separate system, `foliage.ts` and `foliage-hero.ts`: leave them alone.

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
5. **Shade baked per leaf** (`Shade` in `mesh.ts`), strong on ambient light and weaker on direct. Ease it at far levels: the few leaves left stand for the outside of the plant.
6. **Dots of another colour:** fruit and blossom must survive at every level, fewer and larger. Without them all crops look alike past 10 m.
7. **Colour:** the film curve pales sunlit green. Raise saturation and lower brightness near the eye; do the reverse with distance.

## Planting a whole room

- **Bare ground reads as unfinished.** Lay a `carpet` bed over everything nobody paved, with `clear` to keep it off the walks. `clear` runs for every throw: give each outline its bounds first, or it costs a second of loading.
- **Warm the plants, not the light.** `new GardenPlanter(seed, warm)` tints every leaf (the Heart uses `[1.32, 1.08, 0.62]`). Yellower lamps turn the walls brown.
- **Keep the environment low on leaves** (`LEAF_SKY`). Ambient fills the shade between them, and the shade is what makes them look lush.

## Add a kind

One entry in `KINDS` (`species.ts`): grow it at its natural size with `Grower`'s `leaf`, `stalk`, `tube`, `fruit`, `bloom` and `flower`. `budget` is triangles at the four levels; the first is only a guide, the rest are enforced. Mark details that only matter up close `near`, and leaves that carry the outline `keep`. Hanging kinds are rooted at the edge and face local +X. Low plants don't cast (`casts: false`).

## Add a leaf texture

Ask for clean cut-outs on flat grey, evenly lit, no overlap. Add its box, base and tip to `scripts/leaf-sheet.json` and its name to `layers.json`, then run `uv run scripts/leaf-sheet.py --proof playtest-out/leaves.jpg --pictures <folder>` and look at the proof.

## Cost

- One `BatchedMesh` draws every plant, culled and detailed one by one. An `InstancedMesh` never culls and needs a draw per kind and level.
- `LIVING_CAP` holds the view: the levels draw in when it fills up. Vines cost the most, being many and near. Trees near the eye are 50,000 to 70,000 triangles each.
- **Shadows cost as much as the view if you let them.** A lamp over the garden redraws every caster. They have their own batch with the furthest level's budget, and only tall plants and vines are in it.
- Leaves need alpha test with coverage-preserving mipmaps and one array layer per tile. This renderer has no multisampling, so alpha-to-coverage does nothing.
- Change levels by a timed dither, old and new sharing the pixels. By distance alone, plants stay half-dissolved when you stop. When every ghost is busy, a plant waits; it never pops.
- Measure plants from a settled camera. A pose in mid-air drops the player, and the levels follow the player. Right after a jump the levels are still drawing in, and the count reads up to 300,000 too high.

# Foundry model studies [proposal]

These are the original standalone studies. See the [casting floor](rooms.md#casting-floor) for the installed ladle and its measured cost.

## Casting ladle · references before modelling

- [Acetarc transfer and casting ladles](https://acetarc.co.uk/transfer-casting-ladles/) separate the liner from the vessel. An air gap at the centre band protects the arms and drive from heat. [Wesman crane ladles](https://www.wesman.com/products/wesman-ladle/) show the load path through a holding ring on a welded shell, and a tilt drive in an enclosed case. Use a lip pour, two trunnions, vented reinforcing rings and a refractory throat.
- [Yun Hee's solidified aluminium pours](https://www.mk.co.kr/en/culture/12057002) show the dent at impact and bead ends on the material thrown back up. Keep the returning folds attached. The station is cold. Expose silver only on torn ridges of the dark skin.
- Blockout envelope in `build.ts` uses 2.6 and 3.8 m radii, 6 m height, tilt 0.76 radians, centre height 13 m and hangers up to 21 m. Register on the mould at 3.8 m. The checkerboard pipe intersects the bowl. Move the bowl back just enough for metal to clear its lip while keeping the stream over the mould. Recheck the crane alignment before any integration.

### Comparison

Run `npm run -s playtest -- hydroponics --size 1600x900 --out /tmp/ladle --run scripts/playtests/foundry-models.js`. The study uses the loaded game's material bank on a separate photography rig above the map. The study rig is independent of the level placement. Each pair shares lens, target, lighting and camera offset. The reference is the finished Level 2 pump's painted geometry without its level labels and lights.

| View | Camera distance | Gap in the first plate | Second plate |
|---|---:|---|---|
| Pit | 18.0 m | A smooth foot on the stream read as a pipe end. | The spreading puddle turns back into bead tips. The profile now breaks at the mould. |
| Window | 37.0 m | A flat orange cap closed the vessel. | Open rolled lip, dark scored lining and a silver curl. The number disappears at this distance. The tilt still reads. |
| East | 23.6 m | The face beside the pivot was bare against the pump's stepped silhouette. | Reduction case, motor fins, return lines and clamps give the driver a heavier side. |
| West | 23.6 m | The first study was symmetrical. | The idler side keeps the stamped drum visible. Both views carry the same silver fold to the foot. |

Single colour pass, counting meshes and geometry before shadows. The pump body is 44,392 triangles in one draw. The ladle went from 26,492 in five to 34,150 in six. No emissive metal. This is a prop count, not a frame-rate measurement.

## Satellite

Dropped. The study was built round an eye that followed you, and Chris found it creepy. Model it from `reference-images/foundry-refit/LB1`, `LB2` and `FM3` instead.

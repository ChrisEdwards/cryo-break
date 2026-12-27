# Foundry model studies [proposal]

Standalone studies only. The checkerboard, lights, routes and collision stay as built.

## Casting ladle · references before modelling

- [Acetarc transfer and casting ladles](https://acetarc.co.uk/transfer-casting-ladles/) separate the liner from the vessel. An air gap at the centre band protects the arms and drive from heat. [Wesman crane ladles](https://www.wesman.com/products/wesman-ladle/) show the load path through a holding ring on a welded shell, and a tilt drive in an enclosed case. Use a lip pour, two trunnions, vented reinforcing rings and a refractory throat.
- [Yun Hee's solidified aluminium pours](https://www.mk.co.kr/en/culture/12057002) show the dent at impact and bead ends on the material thrown back up. Keep the returning folds attached. The station is cold. Expose silver only on torn ridges of the dark skin.
- Blockout envelope in `build.ts` uses 2.6 and 3.8 m radii, 6 m height, tilt 0.76 radians, centre height 13 m and hangers up to 21 m. Register on the mould at 3.8 m. The checkerboard pipe intersects the bowl. Move the bowl back just enough for metal to clear its lip while keeping the stream over the mould. Recheck the crane alignment before any integration.

### Comparison

Run `npm run -s playtest -- hydroponics --size 1600x900 --out /tmp/ladle --run scripts/playtests/foundry-models.js`. The study uses the loaded game's material bank on a separate photography rig above the map. Neither model is placed by the level. Each pair shares lens, target, lighting and camera offset. The reference is the finished Level 2 pump's painted geometry without its level labels and lights.

| View | Camera distance | Gap in the first plate | Second plate |
|---|---:|---|---|
| Pit | 18.0 m | A smooth foot on the stream read as a pipe end. | The spreading puddle turns back into bead tips. The profile now breaks at the mould. |
| Window | 37.0 m | A flat orange cap closed the vessel. | Open rolled lip, dark scored lining and a silver curl. The number disappears at this distance. The tilt still reads. |
| East | 23.6 m | The face beside the pivot was bare against the pump's stepped silhouette. | Reduction case, motor fins, return lines and clamps give the driver a heavier side. |
| West | 23.6 m | The first study was symmetrical. | The idler side keeps the stamped drum visible. Both views carry the same silver fold to the foot. |

Single colour pass, counting meshes and geometry before shadows. The pump body is 44,392 triangles in one draw. The ladle went from 26,492 in five to 34,150 in six. No emissive metal. This is a prop count, not a frame-rate measurement.

## Satellite · reference before modelling

[Story sequence](script.md#7-the-satellite) puts a serviced civilian weather instrument in a cradle. Keep the cover intact. [NASA's TIRS engineering account](https://science.nasa.gov/missions/landsat/engineering-the-future-by-building-on-the-landsat-legacy/) describes a black baffle ahead of the telescope to reject stray light. Recess the glass inside stepped dark rings. Use the stand-in's pivot (0.45, 0.1, 1.55) and the script's 3.3 m inspection distance.

### Satellite comparison

The same command photographs the Level 1 CS-7 pod body and the satellite at 7.1 m, 3.3 m and 3.6 m. The pod reference uses its painted kit geometry without glass or screen overlays. At the approach, the first satellite lacked the service connections visible on the pod. Three looped lines now expose the open side of the bus. At inspection the first plate looked down because the viewer aimed at a local point from a world-space rig. The revised rig targets the camera in world space. The second plate shows the full black aperture and twelve reflected lamps. From the side, the new bearing caps outline the turn and the reflection shifts across the glass. The hood reflection is procedural, not a live capture of room lighting.

The pod body draws 18,830 triangles in one mesh. The satellite went from 17,720 in five to 20,656 in six. The returned eye pivots independently. Leave the existing service screen and its script with the room.

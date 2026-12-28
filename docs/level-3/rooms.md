# Foundry room checks

## Casting floor

The refit is still a blockout level. Start with `?level=foundry-refit`. The Crib entrance looks across the pouring trench toward the twelve moulds. The load hangs on the north side of the wheel. A single flood throws its silhouette onto the western lining. The old collision shell, including the crane cab and all four launches, still owns movement and shots.

The floor and raised decks share a plate material. The ramps use the collider triangles, including the diagonal at each bend. The control room owns the view behind the glazing. The hall owns the continuous sill, glass and head. The gate in CF1 sits partly behind the wheel because the built opening is farther west than in the concept.

### Measurements

High quality, 1280 × 720, cold start, December 28. The original cast zone held 297,274 triangles including the ladle and ice. The ladle uses one 1024 skin (16 MB). The level's deck arrays and plan accounted for 33 MB together. The limit for the whole level is 1 GB.

| View | Reference draws | Reference triangles | Settled draws | Settled triangles | Active points / spots |
| --- | ---: | ---: | ---: | ---: | ---: |
| CF1 · Crib | 227 | 548,060 | 276 | 607,096 | 10 / 2 |
| CF2 · east deck | 224 | 610,008 | 275 | 672,624 | 10 / 2 |
| CF3 · trench | 147 | 386,187 | 196 | 441,605 | 10 / 2 |
| CF4 · blue door | 186 | 512,697 | 227 | 558,275 | 10 / 2 |
| CF5 · tunnel | 156 | 441,334 | 212 | 512,308 | 10 / 2 |
| CF6 · lift | 151 | 413,124 | 203 | 473,562 | 10 / 2 |
| CB1 · cab | 114 | 313,937 | 166 | 369,878 | 10 / 2 |

Reference columns come from `npm run -s playtest -- foundry-refit compare`. Settled columns use the same cameras with 15 additional step/render pairs and the player's equipment visible. Both exclude lamp shadow passes. The original room alone peaked at 50 draws in `cost.js`. These are quiet views. Enemy attacks, drops and debris add work.

CF1's grayscale 10th, 50th and 90th percentiles were 5, 36 and 98 against the picture's 9, 39 and 117. The darkest side of the crane and the far wall still hold less light than in the picture. Review the trench from below as well as the long views when changing the wheel.

## Quench channel

The tipped load hangs dry. Frost follows the slings and rims, icicles hang vertically from the low arc, and the wall and floor share a drift at the foot of the basket. The collar has a raised needle and a local 12-step vapour volume. Its burst owns the ice it leaves on the deck. The ramp flood aims through the middle carrier to project its silhouette on the opposite wall.

High quality, 1280 × 720, December 28. Same convention as the casting floor. The channel route through the control threshold had 0 differing views out of 432 in culling.js.

| View | Reference draws | Reference triangles | Settled draws | Settled triangles | Active points / spots |
| --- | ---: | ---: | ---: | ---: | ---: |
| QC1 · hanging load | 135 | 466,511 | 162 | 522,727 | 10 / 2 |
| QC2 · collar | 155 | 478,497 | 181 | 553,361 | 10 / 2 |
| QC3 · climb | 94 | 292,795 | 118 | 304,555 | 10 / 2 |

## Control room · first pass

The planning table follows the cover box. Ten instrument stations follow the glazing, leaving a clear bay at the pan. The crossing was photographed at 0.7 s intervals from the live scene. The floor still needs more light from the window.

| View | Reference draws | Reference triangles | Settled draws | Settled triangles | Active points / spots |
| --- | ---: | ---: | ---: | ---: | ---: |
| CR1 · entrance | 189 | 591,994 | 214 | 599,060 | 10 / 2 |
| CR2 · glass | 285 | 651,067 | 287 | 559,149 | 10 / 2 |

## Ingot gallery · first pass

Three instanced sections fill the ten racks. The ends face down the aisle, with open sides and local saw arcs. The low beam test dealt 0 / 22 / 22 damage for away / turn / stay. The ramp is darker than the reference.

| View | Reference draws | Reference triangles | Settled draws | Settled triangles | Active points / spots |
| --- | ---: | ---: | ---: | ---: | ---: |
| IG1 · entrance | 151 | 417,341 | 178 | 465,169 | 10 / 2 |
| IG2 · trench | 118 | 256,907 | 140 | 257,691 | 10 / 2 |
| IG3 · stock | 132 | 318,661 | 161 | 341,563 | 10 / 2 |

## Tool Crib · first pass

The padded jaws pivot from their trunnions when the player owns the quench gun. A live pickup check at z −7.9 confirmed ownership and full opening after 0.6 s. A separate control, trench and rack route culling check before the crib pass found 0 differences in 1,584 views.

| View | Reference draws | Reference triangles | Settled draws | Settled triangles | Active points / spots |
| --- | ---: | ---: | ---: | ---: | ---: |
| TL1 · issue arch | 237 | 622,025 | 261 | 627,643 | 10 / 2 |
| TL2 · ramp | 53 | 194,457 | 111 | 265,771 | 10 / 1 |

## Repair line and pattern loft · first pass

The six hanging loaders instance the Titan’s pelvis, legs and open torso. Alternate stations lose a shin or their side armour. The amber shutter is still the scripted placeholder. The high lane needs a wood finish and less fill.

| View | Reference draws | Reference triangles | Settled draws | Settled triangles | Active points / spots |
| --- | ---: | ---: | ---: | ---: | ---: |
| RL1 · split | 127 | 309,561 | 176 | 362,315 | 10 / 1 |
| RL2 · slot | 118 | 230,476 | 166 | 280,441 | 10 / 1 |
| RL3 · patterns | 130 | 293,882 | 180 | 360,589 | 10 / 1 |
| RL4 · loft | 105 | 228,669 | 155 | 310,085 | 10 / 1 |
| RL5 · shutter | 83 | 68,280 | 140 | 132,924 | 10 / 1 |

## Last bay · first pass

The hood lights the open trays, stacked arrays, square covered sensor and bell. The scripted mount retains its work order and the trolley collision. The turntable keeps the blockout’s 1.35 m rise. The inspection sequence reached a camera distance of 3.3 m.

| View | Reference draws | Reference triangles | Settled draws | Settled triangles | Active points / spots |
| --- | ---: | ---: | ---: | ---: | ---: |
| LB2 · bench | 64 | 36,286 | 117 | 94,292 | 10 / 0 |
| LB1 · doorway | 79 | 46,397 | 133 | 106,803 | 10 / 0 |

## Return tunnel · first pass

The roof impressions use the Titan’s 1.24 × 2 m sole, three toes and heel spur. Six rib lights trip in sequence when the player rounds the bend. The warning silhouette and the route through the mouth remain the script’s.

| View | Reference draws | Reference triangles | Settled draws | Settled triangles | Active points / spots |
| --- | ---: | ---: | ---: | ---: | ---: |
| TN1 · bend | 118 | 353,529 | 179 | 430,715 | 10 / 2 |
| TN2 · mouth | 179 | 533,006 | 229 | 601,862 | 10 / 2 |

## Freight lift · first pass

The ribbed platform and six frosted weights follow the scene’s original transforms. In the ride check the player rose from 0.1 to 18.1 m while the counterweight descended from 19 to 1 m. The button stays on the existing pedestal. Both cameras now open the gate independently.

| View | Reference draws | Reference triangles | Settled draws | Settled triangles | Active points / spots |
| --- | ---: | ---: | ---: | ---: | ---: |
| FL1 · gate | 104 | 183,558 | 155 | 241,928 | 10 / 2 |
| FL2 · platform | 188 | 557,808 | 225 | 610,980 | 10 / 1 |

## First review · December 28

All 26 walk routes passed in both directions, including offset and strafe passes. Both full runs reached the report with 27 lines, in 433 s via the racks and 467 s via the trench. The final culling sample covered the crib, both repair lanes, loft, last bay, tunnel and lift with 0 differing views in 2,336. These were staged checks. Input feel, audio and sustained frame rate still need a player.

The high-quality texture estimate was 695 MB on entry and 679 MB after visiting all 28 cameras. The latter run held 109 MB of geometry. Each total is a snapshot of textures still in the scene. The GPU budget check covers the quiet cameras only. CR2 peaked at 285 reference draws and 287 settled after grouping loader parts by assembly. CF2 reached 672,624 settled triangles.

### Art review

The first pass used room-finish, level-design and playtest throughout, with level-refit for the comparison and gpu-cost for render checks. The table rates shape, lighting, materials, density, hero and close-up in that order, out of ten. These are review scores. Further art rounds, unframed corner coverage and final sign-off are pending.

| Room | Scores | Checked | Remaining gaps |
| --- | --- | --- | --- |
| Channel | 8 / 7 / 7 / 8 / 8 / 7 | ice-and-water, volumetric-mist, unique-skin. Dry basket silhouette, chain frost, short hanging ice, wall and deck drifts, dial and collar volume. | The flood beam is too solid. The gauge and basket use kit finishes and prints, without dedicated atlases. |
| Control | 8 / 6 / 7 / 6 / 7 / 7 | unique-skin, ice-and-water. Open pan, dead gauges, seats and gasket frost. | Window light falls short on the floor. The consoles share a decal atlas. |
| Gallery | 8 / 6 / 7 / 6 / 7 / 6 | gpu-cost, unique-skin, ice-and-water. Instanced bars, saw arcs, frosted supports, clear warning beam. | Low ramp, roof and cable runs are sparse. Hoist and cart use shared paints. |
| Crib | 8 / 6 / 6 / 6 / 7 / 6 | unique-skin, ice-and-water, volumetric-mist, robot-animation. Weapon ownership drives the jaws. Frost and vapour stay at the arch. | Repeated spanners need variety. The gun silhouette is missing from the board. Pickup glow competes with the shared-paint sleeve. |
| Repair | 8 / 5 / 5 / 6 / 7 / 6 | unique-skin, gpu-cost. The six chassis share the Titan’s skin and preserve the drop columns. | The patterns still read as metal. Loft lighting, the dark lower wall and the scripted shutter need attention. |
| Last bay | 8 / 6 / 6 / 7 / 7 / 6 | unique-skin. Guided approach, blank square sensor, boards and paperwork. | The new kit shell surrounds the scripted stand-in. The foil needs finer creases and tape. A dedicated skin is pending. |
| Tunnel | 8 / 6 / 6 / 7 / 6 / 6 | unique-skin. Damper springs, segmented lining, six tripping lamps. | The sole shapes are on the roof per TN1. The later brief also calls for pressed floor plates. The ramp needs more visible cleats. |
| Lift | 8 / 6 / 7 / 7 / 7 / 6 | unique-skin, ice-and-water, robot-animation. Full ride, button sightline, frost and casting edges. | The shaft is bright. Slabs share cast paint. The dressing attaches by scene position pending direct mount references. |

## Shared walls and lighting, 28 December

Full-frame Rec. 709 luma at the 10th, 50th and 90th percentiles on the 1280 × 720 comparison sheets. Costs are for the staged reference cameras. The five side rooms now share flush joints, shading measured from the room floor and roof, and recessed frame inserts where the webs are punched. The quench channel also uses the inserts.

| Camera | Reference | b4c351f | 5b5624d | Draws | Triangles |
|---|---|---|---|---:|---:|
| CR1 | 12/30/89 | 1/26/72 | 1/26/62 | 189 | 451,500 |
| CR2 | 4/27/98 | 1/18/71 | 1/18/69 | 287 | 539,363 |
| FL1 | 16/59/149 | 27/90/153 | 23/78/147 | 106 | 148,854 |
| FL2 | 15/61/127 | 34/108/174 | 17/53/133 | 197 | 440,694 |
| IG1 | 9/40/111 | 8/56/111 | 3/46/92 | 135 | 306,837 |
| IG2 | 12/41/107 | 5/40/96 | 4/37/87 | 118 | 187,597 |
| IG3 | 8/38/109 | 26/68/159 | 13/57/129 | 131 | 250,635 |
| RL1 | 17/59/151 | 4/54/157 | 4/50/118 | 127 | 209,263 |
| RL2 | 16/46/136 | 1/23/128 | 1/23/90 | 118 | 167,198 |
| RL3 | 17/56/133 | 19/75/167 | 18/68/142 | 130 | 203,000 |
| RL4 | 14/42/117 | 3/49/125 | 2/35/98 | 105 | 172,665 |
| RL5 | 6/42/120 | 2/48/182 | 2/47/133 | 83 | 55,462 |
| TL1 | 17/39/94 | 18/65/132 | 13/49/111 | 235 | 552,617 |
| TL2 | 10/42/109 | 8/33/116 | 8/30/88 | 67 | 149,061 |

FL2 and RL5 recovered highlight detail. IG3 still runs bright along the stock. RL2 and CR1 need local light on the machines and desks. The upper lane is still black in RL1. The room scores above predate this pass.

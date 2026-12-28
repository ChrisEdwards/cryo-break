# Foundry room checks

## Casting floor

The refit is still a blockout level. Start with `?level=foundry-refit`. The Crib entrance looks across the pouring trench toward the twelve moulds. The load hangs on the north side of the wheel. A single flood throws its silhouette onto the western lining. The old collision shell, including the crane cab and all four launches, still owns movement and shots.

The floor and raised decks share a plate material. The ramps use the collider triangles, including the diagonal at each bend. The control room owns the view behind the glazing. The hall owns the continuous sill, glass and head. The gate in CF1 sits partly behind the wheel because the built opening is farther west than in the concept.

### Measurements

High quality, 1280 × 720, cold start, December 27. The cast zone held 297,274 triangles including the ladle and ice. The ladle uses one 1024 skin (16 MB). The level's deck arrays and plan accounted for 33 MB together. The measurement before the last fittings was 459 MB of textures. The limit for the whole level is 1 GB.

| View | Reference draws | Reference triangles | Settled draws | Settled triangles | Active points / spots |
| --- | ---: | ---: | ---: | ---: | ---: |
| CF1 · Crib | 207 | 210,106 | 219 | 218,760 | 10 / 1 |
| CF2 · east deck | 228 | 232,512 | 241 | 240,614 | 10 / 1 |
| CF3 · trench | 141 | 146,652 | 154 | 155,098 | 10 / 1 |
| CF4 · blue door | 166 | 195,518 | 171 | 189,212 | 10 / 1 |
| CF5 · tunnel | 138 | 157,236 | 156 | 169,040 | 10 / 1 |
| CF6 · lift | 153 | 189,910 | 167 | 205,232 | 10 / 1 |

Reference columns come from `npm run -s playtest -- foundry-refit compare=cf1,cf2,cf3,cf4,cf5,cf6`. Settled columns use the same cameras with 15 additional step/render pairs and the player's equipment visible. Both exclude lamp shadow passes. The room alone peaked at 50 draws in `cost.js`. These are quiet views. Enemy attacks, drops and debris add work.

CF1's grayscale 10th, 50th and 90th percentiles were 5, 36 and 98 against the picture's 9, 39 and 117. The darkest side of the crane and the far wall still hold less light than in the picture. Review the trench from below as well as the long views when changing the wheel.

## Quench channel

The tipped load hangs dry. Frost follows the slings and rims, icicles hang vertically from the low arc, and the wall and floor share a drift at the foot of the basket. The collar has a raised needle and a local 12-step vapour volume. Its burst owns the ice it leaves on the deck. The ramp flood aims through the middle carrier to project its silhouette on the opposite wall.

High quality, 1280 × 720, December 28. Same convention as the casting floor. The channel route through the control threshold had 0 differing views out of 432 in culling.js.

| View | Reference draws | Reference triangles | Settled draws | Settled triangles | Active points / spots |
| --- | ---: | ---: | ---: | ---: | ---: |
| QC1 · hanging load | 127 | 309,838 | 154 | 366,054 | 10 / 2 |
| QC2 · collar | 147 | 315,334 | 173 | 390,198 | 10 / 2 |
| QC3 · climb | 90 | 119,592 | 114 | 131,352 | 10 / 2 |

## Control room · first pass

The planning table follows the cover box. Ten instrument stations follow the glazing, leaving a clear bay at the pan. The crossing was photographed at 0.7 s intervals from the live scene. The floor still needs more light from the window.

| View | Reference draws | Reference triangles | Settled draws | Settled triangles | Active points / spots |
| --- | ---: | ---: | ---: | ---: | ---: |
| CR1 · entrance | 171 | 236,222 | 196 | 243,288 | 10 / 2 |
| CR2 · glass | 278 | 304,797 | 278 | 227,831 | 10 / 2 |

## Ingot gallery · first pass

Three instanced sections fill the ten racks. The ends face down the aisle, with open sides and local saw arcs. The low beam test dealt 0 / 22 / 22 damage for away / turn / stay. The ramp is darker than the reference.

| View | Reference draws | Reference triangles | Settled draws | Settled triangles | Active points / spots |
| --- | ---: | ---: | ---: | ---: | ---: |
| IG1 · entrance | 146 | 368,555 | 170 | 378,005 | 10 / 2 |
| IG2 · trench | 110 | 194,601 | 132 | 195,385 | 10 / 2 |
| IG3 · stock | 123 | 238,021 | 152 | 260,923 | 10 / 2 |

## Tool Crib · first pass

The padded jaws pivot from their trunnions when the player owns the quench gun. A live pickup check at z −7.9 confirmed ownership and full opening after 0.6 s. A separate control, trench and rack route culling check before the crib pass found 0 differences in 1,584 views.

| View | Reference draws | Reference triangles | Settled draws | Settled triangles | Active points / spots |
| --- | ---: | ---: | ---: | ---: | ---: |
| TL1 · issue arch | 226 | 492,310 | 250 | 496,952 | 10 / 2 |
| TL2 · ramp | 67 | 209,181 | 125 | 280,495 | 10 / 1 |

## Repair line and pattern loft · first pass

The six hanging loaders instance the Titan’s pelvis, legs and open torso. Alternate stations lose a shin or their side armour. The amber shutter is still the scripted placeholder. The high lane needs a wood finish and less fill.

| View | Reference draws | Reference triangles | Settled draws | Settled triangles | Active points / spots |
| --- | ---: | ---: | ---: | ---: | ---: |
| RL1 · split | 140 | 283,596 | 163 | 283,722 | 10 / 1 |
| RL2 · slot | 131 | 194,981 | 153 | 192,318 | 10 / 1 |
| RL3 · patterns | 143 | 263,557 | 167 | 277,636 | 10 / 1 |
| RL4 · loft | 118 | 198,336 | 142 | 226,914 | 10 / 1 |
| RL5 · shutter | 85 | 33,145 | 116 | 45,161 | 10 / 1 |

## Last bay · first pass

The hood lights the open trays, stacked arrays, square covered sensor and bell. The scripted mount retains its work order and the trolley collision. The turntable keeps the blockout’s 1.35 m rise. The inspection sequence reached a camera distance of 3.3 m. Settled readings precede the nozzle adjustment.

| View | Reference draws | Reference triangles | Settled draws | Settled triangles | Active points / spots |
| --- | ---: | ---: | ---: | ---: | ---: |
| LB2 · bench | 66 | 33,766 | 93 | 39,144 | 10 / 0 |
| LB1 · doorway | 81 | 31,347 | 114 | 45,422 | 10 / 0 |

## Return tunnel · first pass

The roof impressions use the Titan’s 1.24 × 2 m sole, three toes and heel spur. Six rib lights trip in sequence when the player rounds the bend. The warning silhouette and the route through the mouth remain the script’s.

| View | Reference draws | Reference triangles | Settled draws | Settled triangles | Active points / spots |
| --- | ---: | ---: | ---: | ---: | ---: |
| TN1 · bend | 129 | 332,265 | 156 | 368,187 | 10 / 2 |
| TN2 · mouth | 192 | 543,154 | 224 | 574,414 | 10 / 2 |

## Freight lift · first pass

The ribbed platform and six frosted weights follow the scene’s original transforms. In the ride check the player rose from 0.1 to 18.1 m while the counterweight descended from 19 to 1 m. The button stays on the existing pedestal. Both cameras now open the gate independently.

| View | Reference draws | Reference triangles | Settled draws | Settled triangles | Active points / spots |
| --- | ---: | ---: | ---: | ---: | ---: |
| FL1 · gate | 106 | 183,582 | 131 | 189,324 | 10 / 2 |
| FL2 · platform | 214 | 571,096 | 242 | 584,948 | 10 / 1 |

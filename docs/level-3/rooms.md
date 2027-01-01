# Foundry room checks

## Casting floor

The Crib entrance looks across the pouring trench toward the twelve moulds. The load hangs on the north side of the wheel. A single flood throws its silhouette onto the western lining. The old collision shell, including the crane cab and all four launches, still owns movement and shots.

The floor and raised decks share a plate material. The ramps use the collider triangles, including the diagonal at each bend. The control room owns the view behind the glazing. The hall owns the continuous sill, glass and head. The gate in CF1 sits partly behind the wheel because the built opening is farther west than in the concept.

### Casting walls · D3 round 3

The 220 m shell changes lining at three deep frames. The arcs including openings are 105 m of splash tile around Freight 1 and the hood, 63 m of steel around the stair and mains, and 52 m of refractory courses around the store. A girder at 9 m carries the services below broad, dimmer upper sheets. The stair reaches an 8 m landing behind a guard. The mould cage rises to 8.5 m. The hood turns its flue out over the service tray. The repaired breast beside Freight 1 carries hooks, a rammer and a scrap skip. The five recesses keep the old collision outline.

The girder lights graze the lining through the existing bounce volume. The return fades near the loader opening and above the upper girts. The mains now have a gauge board, tagged isolators and flanged spools. The walk skirts and deck undersides use the original slab faces.

Reference comparisons use the standard CF cameras. The last column is the mean absolute difference between picture and game cell medians over a 10 × 6 grid. The viewpoints differ most at CF5 where the built gate is offset.

| View | Reference median | Round 2 | Round 3 | Cell error before → after |
| --- | ---: | ---: | ---: | ---: |
| CF1 | 40 | 30 | 45 | 25.1 → 17.5 |
| CF2 | 45 | 29 | 45 | 24.7 → 20.5 |
| CF3 | 45 | 41 | 46 | 20.7 → 16.4 |
| CF4 | 44 | 21 | 41 | 29.8 → 20.0 |
| CF5 | 42 | 37 | 43 | 33.7 → 29.6 |
| CF6 | 48 | 27 | 45 | 25.4 → 21.3 |

High quality, 1280 × 720, shadow passes excluded. Rounds 2 and 3 share the closed gate, ten points and four spots. The first eight cameras turn clockwise at the wheel centre with the eye 1.62 m above its deck.

| View | Before draws | Before triangles | After draws | After triangles |
| --- | ---: | ---: | ---: | ---: |
| North | 182 | 531,456 | 182 | 532,675 |
| NE | 172 | 400,066 | 173 | 401,555 |
| East | 152 | 362,137 | 153 | 363,645 |
| SE | 120 | 293,175 | 120 | 293,883 |
| South | 148 | 261,569 | 148 | 265,019 |
| SW | 131 | 233,976 | 131 | 237,160 |
| West | 134 | 421,741 | 134 | 425,145 |
| NW | 148 | 529,373 | 148 | 530,183 |
| CF1 · Crib | 228 | 594,959 | 228 | 597,608 |
| CF2 · east deck | 270 | 720,036 | 270 | 725,935 |
| CF3 · trench | 191 | 425,664 | 191 | 426,997 |
| CF4 · blue door | 203 | 513,882 | 203 | 516,291 |
| CF5 · tunnel | 198 | 456,043 | 199 | 458,006 |
| CF6 · lift | 193 | 355,206 | 193 | 359,842 |
| Cast entry | 217 | 587,455 | 217 | 589,836 |

Veteran Titan shortcut, cold trial 1, one sample per simulated second. Both pairs won with different paths. No median, p95 or peak increased by more than 5%. Combat still exceeds the 300 draw goal. At CF2 the wall pass added 0.82% triangles and zero draws.

| Fight | Samples | Draws median / p95 / peak | Triangles median / p95 / peak |
| --- | ---: | --- | --- |
| A before | 117 | 227 / 333 / 384 | 433,170 / 751,314 / 783,050 |
| A after | 127 | 226 / 327 / 385 | 431,096 / 707,855 / 760,343 |
| B before | 95 | 231 / 338 / 383 | 416,413 / 703,456 / 791,847 |
| B after | 91 | 229 / 313 / 383 | 430,373 / 691,277 / 803,831 |

## Quench channel

[The drained tank](README.md#the-quench-channel) starts at the feed grate. The tipped basket hangs dry on unequal chains. Frost follows the slings and rims. The coolant collar has a raised needle and a local 12-step vapour volume. Its burst owns the ice it leaves on the deck.

The old lid crosses the trench twice. The thicker span carries the crawlers at +2.08 on the original colliders. The coolant return turns up at x 4.45 beside the rail. A continuous root holds the broken shelf against the ribs. Overlapping plates and smaller fragments line both banks, with flat slush running into the lane. On the last ramp, two gutters run down from the broken +1.5 ledge to the crossbar lights’ reflections.

High quality, 1280 × 720, active profiles including shadows. Separate headless runs before and after the bank and ramp pass. Draw counts held steady.

| View | Before ms | After ms | Draws | Triangles before | Triangles after |
| --- | ---: | ---: | ---: | ---: | ---: |
| QC1 · hanging load | 6.6 | 6.8 | 258 | 590,463 | 672,182 |
| QC2 · collar | 6.3 | 6.2 | 277 | 642,397 | 714,094 |
| QC3 · climb | 5.1 | 5.5 | 218 | 416,043 | 493,406 |

## Control room · dispatch

The operators matched ladle tallies to mould drawings and sent orders to the crane from the curved instrument bank. Heat 214 is still on the plotting table. The shift clerk left the key register open with two returns outstanding. The counter sits 3.88 m from CR1, between the plotting table and the walk to the glass. Its chair faces the entrance. The counter, chair and stool are solid. The direct door line, dispatch aisle and window approach keep the original walks.

Five ceiling lights pick out the aisles. The hooded console lamps have shaded reflectors and a separate bulb. Warm light on the instrument panels remains visible beyond the point light pool. The deck carries boot transfers, crossing caster marks and traffic polish. The chair coat and striped towel use the open cloth patterns from `heat-coat.ts`. The tea tray, tins and spoon crock sit beside the urn, with the upper drawer left open.

The control wall holds lockers 35–39, a hose reel and sand bucket, the escape plan and a clock hung below the entrance pipe. The open door, safety gear, benches and window chairs are solid. The bank carries a PA horn and microphone, breakers, a load scope, direct phones, a strip chart, hoist controls, a circular bridge plot, pyrometers, index levers, patch cords and quench gauges. In the 302 × 67 crop at (1370, 472) of CR1 at 1672 × 941, the median rose from 35 to 43 against 51 in CR1-v2.

Round six at 480 × 270. Active figures are 24-frame profiles with shadows. Times compare the start and end of this round in separate boots.

| View | Still draws | Still triangles | Active draws | Active triangles | Before → after |
| --- | ---: | ---: | ---: | ---: | ---: |
| CR1 · entrance | 280 | 880,913 | 349 | 970,925 | 6.8 → 7.1 ms |
| CR2 · glass | 352 | 1,265,812 | 448 | 1,419,339 | 8.7 → 8.2 ms |

Both exceed the active targets of 214 and 287. The lining and furniture share the kit batch. In round five’s 24-frame draw trace, the control zone accounted for nine main draws per camera and 11 / 9 shadow draws. Casting and repair together averaged 108 / 145 draws including shadows. Draws without a zone averaged 115 / 189. Merging the remaining control materials alone cannot close the gap.

## The polish · 31 December

What each part is for and where it is built. It adds to the tables below; costs are still draws and thousands of triangles at the reference cameras (1600 × 900, robots out).

| Room | What was added | Code | Cost |
|---|---|---|---|
| Casting hall, the wall at working height | One job to a bay, in the order a casting meets them: skimmers (106°), sand (155), core stove (169), moulding boxes (207), slag pots (221), scrap going back (245), fettling (338), inspection (352), stacked to go (6). Each has a guarded enamel lamp whose light is laid on tile and floor and fed to the hall's bounce. New cover, with colliders | `casting-stations.ts` | WS1–WS8 42–131, 43–469; CF1 262, 1277 |
| The pit round the mould table | Ring gear, oilers; the plate wall with tide mark, rungs, drain, coping, cables and a lamp to every ninth plate | `casting-pit.ts` | CF9 130, 616 |
| Control room, the end behind the table | Drawings rolled and flat, the pour board stopped part-way down its fifth row, duty hooks, the urn; stools, an open plan drawer, paint walked off round the table; the dropped ceiling | `control-planning.ts`, `control-ceiling.ts` | CR3 71, 329; CR4 48, 79 |
| Ingot gallery, under the loft | A riveted loft tied to the wall, lockers, coats and boots, a wash trough with a frozen tap, the time clock, hand lamps and a notice board | `gallery-loft.ts` | TL7 70, 303; TL8 130, 671 |
| Quench channel, below the old waterline | Agitator jets, thermocouple wells, risers with valves, sealed lamps: one to a bay | `quench-services.ts` | QC4 114, 472; QC1 146, 896 |
| Repair line, the glazed front | Steel windows, one starred, one boarded; behind them a store with a lamp still on | `loft-front.ts` | RL9 178, 700 |
| Dispatch tunnel | The dust lock's suction hose, dust-count lamps and notice | `tunnel-stretches.ts` | TN8 66, 262 |

The dark under each standing thing is `Part.shade` ([building blocks](../building-blocks.md)).

## Four rooms given a job · 30 December

What each part is for, and where it's built. These replace the look described in the first passes below.

| Room | What happens there, in order | Code |
|---|---|---|
| Freight lift | Control stand on the back rail: green button, red stop, brake, load dial, height glass. On the shaft wall: height marks every 3 m, the fitters' ladder, cables with limit switches, a landing chained shut, buffers. The ride watches the counterweight drop past | `freight-console.ts`, `freight-walls.ts` |
| Ingot gallery | One job to each gap between the racks: timber bearers, rolling steps, a wash-down branch that split and froze, switchgear, long bar on end, fire point, stock board, gas bottles, cold saw; the scrap skip at the east end; track spares and the winch's isolator in the west | `gallery-stores.ts` |
| Repair line, low lane | One loader's arm (`loader-arm.ts`) in nine steps: parts in (172°), strip (180), wash (184), weld (188), hydraulics (196), fit (200), paint (204), out (212), packing (216). Ladders at 176, 192 and 208. Shared benches, cabinets, lamps and tool boards: `shop-kit.ts` | `repair-bays.ts`, placed by `repair-stations.ts` |
| Repair line, the glazed front | The load-test cell at 192°: an arm proving itself against hung weights, its burst hose frozen; waiting arms at 200°, control desk outside at 195° | `load-test.ts` |
| Repair line, high lane | How an elbow is cast, left of the red one at 194°: half pattern, opened mould, casting, each with its plate | `split-mould.ts` |
| Pattern loft, its end | The pattern maker's bench by the amber key, lit by its own lamp | `pattern-bench.ts` |
| Repair line, high lane | The pattern store, named over its ramp: varnished giants wedged and tied to the wall, a hoist rail over the row | `patterns.ts` |
| Dispatch tunnel | Ribs 1–6 dust lock, 7–16 weighbridge bay, 17–23 tug charging row, 24–29 split pipe gallery, 30–39 winch climb. Amber floor lines stay lit when the lamps trip | `tunnel-stretches.ts` |

## Chris's notes of 31 December

Built from batch 8's pictures; each has a camera of the same name.

| What | How it is now | Where |
|---|---|---|
| Hook track (RL14) | The inner rail ends at 219.5°, short of where the hall narrows. The outer one comes down, turns in front of the door and ends in a red stop with an empty trolley against it, 2 m clear of the wall | `repair-track.ts` |
| Burst main (TN9) | A 25 cm main and a thin one on the ice side, from gland to gland; the seam torn open over the ice, the shut valve, the clamp and spanner left on the deck. A guard collider keeps the eye 0.7 m off both walls' pipes | `burst-main.ts` |
| Freight door (FL6) | No sign: FREIGHT 1 stencilled at shoulder height, a small caged beacon on the header | `casting-ports.ts`, `freight-drive.ts` |
| Step under the crane's ladders (CB4) | Hangs from the crane's own ties on braced flat bar, 5 cm clear of the walkway, its guards on its hangers. Both ends | `craneStep` in `crane-walk.ts` |
| West track (CB5) | Three gaps of 6° (3.2 m) at 90, 127.5 and 147°, each with a painted edge and two lamps a side. 19 of 20 shaky runners who jump cross. Without a jump you drop 1.1 m: a third catch the far edge with their hands, the rest fall; you can't stand on the rail beside a gap | `GAPS` in `crane-walk.ts`, `crane-west.js` |
| The gallery's secret (IG10, IG11) | Rungs and a board on the far side of the last stock rack, a jump to the gap in the loft's rail. Behind the crates: a bed, a hand of cards, a kettle, a lamp, 27 nights marked on the wall, a shield in the locker. From the floor, only warm light on the wall | `loft-hideaway.ts`, `loft-secret.js` |
| Counterweight | Its frost and wear travel with it, as do the platform's and the door weights' | `rides` in `kit/live.ts` |

## Ingot gallery · first pass

The ten racks hold pyramids of round bar between stakes, crossed billets on dunnage and flat plates. The stock test checks every support to 5 mm. The ends face down the aisle, with open sides and local saw arcs. The low beam test dealt 0 / 22 / 22 damage for away / turn / stay. The ramp is darker than the reference.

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

## Repair line and pattern loft · round 6

Eight stationary chassis hang from wheeled carriers. A ninth sits clamped behind the LOAD TEST window with the weights raised, one shoulder open and a burst hose frozen beside the gauges. The next bay stores spare arms. All share the HX skin at 269 px/m. The low carrier leaves 2.67 m under the hook. A second bank of floods below the upper deck lights the lower lane.

Three ladders at 176°, 192° and 208° cross the full 6 m between the two floors at −3 m and +3 m. Rail openings allow a straight drop. In the loft, the split tee and volute face the six-spoke wheel, impeller and hook block across the clear path to the amber pickup. The [aisle and shelf pictures](../prompts/foundry-images.md#pattern-store-paintovers) show the paint conventions. Each rack bay changes detail at 5 and 10 m. At 1600×900 with a shadow refresh, RL4 drew 1,028,292 triangles in 190 calls and PM2 drew 542,286 in 104. The sheeted trolley stands opposite the empty hook at the shutter.

The floor pass before dressing brought the red/blue ratio of the twelve sampled deck views into 0.99–1.06, including CF1 at 1.06. Scores against RL1–5 follow the room-finish order.

| Round | Shape | Light | Materials | Density | Hero | Close-up | Largest gaps |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 1 | 6 | 4 | 5 | 5 | 5 | 6 | Distant frames, empty roof and dark slot |
| 2 | 7 | 5 | 6 | 5 | 6 | 6 | Missing workshop, glare, black lane sides |
| 3 | 7 | 5 | 6 | 7 | 6 | 6 | Peach door, missing cart, open backs on ribs |
| 4 | 8 | 6 | 7 | 7 | 7 | 7 | Low contrast inside the slot, frame highlights, bench and door smaller in the fixed views |

| 5 | 8 | 6 | 7 | 7 | 8 | 7 | Dark floor, light reflections in the window, sparse shelves |
| 6 | 8 | 7 | 8 | 8 | 8 | 7 | Softer pools, lower RL3 frame, smaller bench and distant shutter |

| View | Colour draws | Triangles | Reference median / P90 | Game median / P90 |
| --- | ---: | ---: | ---: | ---: |
| RL1 · split | 138 | 340,910 | 59 / 151 | 65 / 130 |
| RL2 · slot | 120 | 276,300 | 46 / 136 | 45 / 115 |
| RL3 · patterns | 139 | 376,046 | 56 / 133 | 66 / 128 |
| RL4 · loft | 107 | 253,896 | 42 / 117 | 45 / 102 |
| RL5 · shutter | 92 | 77,564 | 42 / 120 | 49 / 104 |
| Load test · glass | 148 | 383,446 | — | — |
| Spare arms | 155 | 397,702 | — | — |

All seven settled views used ten points and four spots. The 32 walk routes passed. The repair ladder script checked nine climbs and drops and same-deck pursuit at all six landings. The high and low runs reached the report at 467 s and 459 s, with 31 lines each. Culling changed none of 1,464 views along the repair routes and ladder approaches.

## Last bay · round 4

The 3.6 m interceptor sits 15 cm higher on extended caster posts. The six collision boxes follow the machine, dolly and detached hatch. The wheels, hatch and coiled cable stay on the floor. The open bay faces the original guided lens. Seven tied cables descend beside staggered avionics and split into three tails. The four titanium tanks have welded cradles. A 10.71 m hood lights the resin deck between walls clad in roughly 2.4 m panels.

The 1536² skin covers 114 faces at 380 px per model metre (about 36 MiB with mipmaps). The folded insulation and silver tape share a 1024² normal and height map (5.3 MiB) made by `node scripts/inspection-film.ts` with ImageMagick and avifenc. The satellite and dolly use ten meshes before the paperwork.

High quality, 1280 × 720, regular field of view, shadow passes excluded. Each view used ten points and four spots. For the LB3 and LB4 picture comparisons only, use 1080 × 720 and camera zoom 2.1 from the same positions.

| View | Draws | Triangles |
| --- | ---: | ---: |
| Last entry | 72 | 170,080 |
| LB1 · doorway | 72 | 167,962 |
| LB2 · bench | 54 | 150,068 |
| LB3 · rib side | 53 | 161,600 |
| LB4 · nozzle side | 54 | 148,824 |
| Nose | 70 | 204,168 |
| Cards | 46 | 148,518 |
| Nozzle | 55 | 152,471 |
| Rear blanket | 128 | 500,305 |

LB1 luma p10 / p50 / p90 reached 105 / 167 / 204 against 117 / 168 / 199. LB2 remains dimmer at median 164 against 187. The dolly loop and bay crossing passed all six walk directions. Both full runs reached the report (470 s high, 465 s low). All twelve guided cues kept the opening visible. Culling matched in 240 views.

## Loader bay · the Titan's dock

`titan-dock.ts`, sizes in `DOCK` (`layout.ts`). Two laced towers with clamp arms thrown open, a portal beam marked HX-8, a charging head on a slide with three copper jaws on ribbed insulators (an arc jumps between them now and then), hip pads, six cables, two cabinets and a charge gauge readable from across the hall. The dock keeps within 2.5 m of the back wall, apart from the arms overhead and flat foot plates; the Titan still starts 10 m out. One block collider covers the dock from wall to wall. The bay's deck is the hall's `steelDeck`: tread plate there mirrored teal.

## Ingot gallery · the trench

`trench-cart.ts`: two sprung four-wheel bogies on the through track, riveted channel sills, stakes, buffers, drawhook and brake hose, two sawn ingots strapped into saddles. Its collider (`CART.half`) keeps the old footprint and now covers the load. Both walls carry conduits and a sagging hose. `gallery-track.ts` follows the existing 5 m inclines with paired winches, then rounds the east landing on a 3.6 m radius to the rack aisle. See IG6 for the return and `ig-points` for the turnout to the pit-side siding. All three ends stop inside the gallery. At `ig-siding`, the two chocked cars sit behind the aisle guard. T-12 still has a bar in its slings and T-03 has been stripped down to the deck. The two ladders step onto clear deck, the outer one beyond the siding buffer. `scripts/playtests/gallery-ladders.js` checks the climbs and descents at three offsets. The four `ig-*-foot` and `ig-*-top` walks cover their approaches. IG2 went from 214,806 to 242,642 triangles at 116 draws. Still short of the picture: arched roof frames, raking light through the frames on the right wall, floor plates, frost along the lip, a hoist over the trench.

## Tool Crib · terraces and tool walls

**Nobody works on a slope** (Chris). The ramp keeps the middle; down each side runs a terrace: two level platforms at 1.33 and 0.67 m joined by short flights (`terraces` in `layout.ts`, `crib-terrace.ts`). Each platform crosses the ramp's own height about half-way along, so you can step on or off anywhere: 0.4 m at most, and the player walks up 0.45.

**Ten stations, a trade each** (`STATIONS` in `tool-board.ts`, tools in `tools.ts`): spanners, dies, hammers, tongs, pipework, gauging, the gun's own issue board with its outline empty, lifting gear, fitting, ladles. Each is a chest, a timber top with a job on it, a punched board with a painted pocket round every tool, and a hood with a strip light. Where the floor in front can't be level there is no chest, only what you take in passing: racks and extinguishers beside the flights, the air panel, bar stock beside the ramp's toe, the tally of tools signed out. `tests/tool-crib.test.ts` checks every station for level floor 1.1 m out, clearance from the wall, and tools of its own.

The ribbed vault is `crib-vault.ts`, the arch and the gun's jaws `crib-arch.ts`. The dark slab that stood left of the exit was the end wall of the casting floor's pipe bay, 3 m inside the Crib; that bay now starts one wall length later (`shops` in `casting-bays.ts`).

| View | Before: draws, triangles | Now | Brightness 10/50/90 %, picture | Game |
| --- | ---: | ---: | ---: | ---: |
| TL1 · issue arch | 218, 641,457 | 221, 756,382 | 19/40/92 | 8/34/89 |
| TL2 · up the ramp | 60, 167,117 | 63, 307,757 | 12/42/104 | 10/41/99 |

The level loads in 2.9 s, 5.5 before it had a bake and a crew ([how](../building-blocks.md)).

Still short of the pictures: TL2 is a little warm (red over blue 1.12 against 0.98), the vault's ribs are plainer, and the ramp's cleats still break up slightly at mid distance.

## Last bay · a working test lab

Chris found it plain, then unrealistic, then empty; this is the answer. `lab-gear.ts`: two three-bay test racks (scopes, tape decks, patch bays with hanging cords, a unit pulled out on its slides, tagged HOLD) and two repair benches with a job half done under the lamp. `lab-room.ts`: a thermal vacuum chamber with its door open, the transit case, gas bottles, spares shelving, rolling steps, lockers with one open, a drawing board, trays and mains round the walls. `lab-wall.ts` places the racks and benches, runs their leads to the stand and draws the floor's shading (`labShade`): soft shadows under everything that stands there, worn paths, trolley marks. Colliders match; `FIT` in `lab-room.ts` is the list. The thruster's bell has hoops.

Light: fill 1.79 to 0.62, four ring lamps for six, one small lamp at each bench and one in the chamber, walls graded from the ring's band to the roof and foot. LB1 is 271,957 triangles at 73 draws (177,276 at 73 before), LB3 261,201 at 56. Darker than the pictures on purpose (LB1's median 125 against 168): the even white was what looked fake. The papers on the board and benches have lines but no words yet: wording waits for Chris.

## Return tunnel · first pass

The roof impressions use the Titan’s 1.24 × 2 m sole, three toes and heel spur. Six rib lights trip in sequence when the player rounds the bend. The warning silhouette and the route through the mouth remain the script’s.

| View | Reference draws | Reference triangles | Settled draws | Settled triangles | Active points / spots |
| --- | ---: | ---: | ---: | ---: | ---: |
| TN1 · bend | 118 | 353,529 | 179 | 430,715 | 10 / 2 |
| TN2 · mouth | 179 | 533,006 | 229 | 601,862 | 10 / 2 |

## Freight gate · round 2

FG1 uses the existing 7.60 × 12 m chord. The carrier plates recess into the 24 cm slide pocket. A separate drive moves four locking pins, sheaves, chain, weights and projected floor light. Pins withdraw from the top down in 0.9 s. The seal parts and the leaves run out to their stops at 3.6 s. Collision releases halfway as before. A reverse or checkpoint snap uses the same phase.

High quality at 1280 × 720, shadows excluded, before the casting wall pass. Shut and halfway use the same draws. All six passes on the 47 m lift route succeeded.

| View | Shut draws | Shut triangles | Open draws | Open triangles |
| --- | ---: | ---: | ---: | ---: |
| Casting floor 18 m | 133 | 225,836 | 122 | 207,626 |
| Pins 3 m | 84 | 120,593 | 73 | 102,383 |
| Looking back from the lift | 228 | 502,180 | 217 | 483,970 |
| Chain 3 m | 80 | 143,418 | 74 | 126,238 |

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
| Repair | 8 / 5 / 5 / 6 / 7 / 6 | unique-skin, gpu-cost. The six chassis share the Titan’s skin and preserve the drop columns. | The patterns still read as metal. Loft lighting and the scale of the suspended machines need attention. |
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

## Part 1 review · 28 December

The casting deck finish now carries across the industrial floors and inclines. Only the casting hall has the wheel tracks. The last bay retains its resin. Four shop roofs carry girders, purlins, a duct and cables. The crib's structural bays are 4 m apart. The new side floods use the four shadowed spots, shared with the hall. The repair line lights cross from the slot side so the raised deck cannot shield the whole lower lane.

Each pair of luma triples uses the same camera and the same percentiles as above. Draws and triangles exclude the shadow passes. The last column counts active pooled lights in the staged views.

| Camera | Reference | Part 1 | Draws | Triangles | Points / spots |
|---|---|---|---:|---:|---:|
| CR1 | 12/30/89 | 1/29/82 | 188 | 446,650 | 10 / 4 |
| CR2 | 4/27/98 | 3/30/92 | 285 | 561,727 | 10 / 4 |
| FL1 | 16/59/149 | 22/72/146 | 105 | 153,834 | 10 / 4 |
| FL2 | 15/61/127 | 12/45/123 | 192 | 433,806 | 10 / 4 |
| IG1 | 9/40/111 | 3/36/86 | 146 | 319,337 | 10 / 4 |
| IG2 | 12/41/107 | 8/41/96 | 115 | 178,424 | 10 / 4 |
| IG3 | 8/38/109 | 7/40/112 | 132 | 245,595 | 10 / 4 |
| LB1 | 117/168/199 | 96/147/191 | 80 | 43,929 | 10 / 4 |
| LB2 | 72/187/206 | 99/147/193 | 65 | 36,684 | 10 / 4 |
| QC1 | 14/51/134 | 10/54/133 | 104 | 329,051 | 10 / 4 |
| QC2 | 16/61/152 | 20/70/140 | 157 | 458,453 | 10 / 4 |
| QC3 | 11/50/140 | 13/60/124 | 98 | 265,539 | 10 / 4 |
| RL1 | 17/59/151 | 22/66/129 | 126 | 229,639 | 10 / 4 |
| RL2 | 16/46/136 | 5/51/121 | 117 | 192,984 | 10 / 4 |
| RL3 | 17/56/133 | 18/63/144 | 126 | 208,184 | 10 / 4 |
| RL4 | 14/42/117 | 3/36/97 | 99 | 186,175 | 10 / 4 |
| RL5 | 6/42/120 | 4/59/136 | 81 | 62,846 | 10 / 4 |
| TL1 | 17/39/94 | 10/38/112 | 232 | 502,465 | 10 / 4 |
| TL2 | 10/42/109 | 12/51/104 | 53 | 124,951 | 10 / 4 |
| TN1 | 13/46/137 | 14/65/142 | 118 | 285,179 | 10 / 4 |
| TN2 | 14/46/133 | 11/42/107 | 173 | 389,776 | 10 / 4 |

All 26 walks passed. The high and low runs reached the report at 504 s and 440 s respectively with 27 lines each. Culling found no differences in 6,560 views. The scores below judge the final sheets against the pictures, including the work still pending in each room. Close-up scores are provisional where there is no close camera.

| Room | Shape | Light | Materials | Density | Hero | Close-up | Largest gap |
|---|---:|---:|---:|---:|---:|---:|---|
| Repair | 7 | 5 | 5 | 4 | 3 | 4 | The hanging machines read as small pale boxes on poles. The loft lacks the bench and opposing shelves. |
| Last bay | 6 | 3 | 4 | 4 | 4 | 4 | The light ring blooms into the ceiling. The satellite loses its foil, wiring and support structure in the haze. |
| Tunnel | 6 | 4 | 5 | 4 | 3 | 4 | The exit is dark beyond the last rib. The roof impressions resemble lights. |
| Lift | 6 | 5 | 5 | 4 | 4 | 5 | The orange gate header falls outside FL1. The shaft and counterweight lack depth. |
| Crib | 7 | 5 | 5 | 4 | 5 | 5 | The issue light hides the gun and the uphill wall has empty bays. |
| Gallery | 7 | 6 | 5 | 5 | 5 | 5 | The trench walls lack services. The stock ends and aisle remain too uniform. |
| Control | 7 | 6 | 6 | 6 | 6 | 6 | The window bars reach only the right part of the floor. Dark areas still lose the desk silhouettes. |
| Channel | 8 | 6 | 7 | 7 | 7 | 6 | The climb remains dark. The basket needs more exposed metal under the white frost. |

## Heat squads

The [Heat Director](../building-blocks.md#heat-squads) can spend five squads. On the casting floor the first warning waits until the three lesson crawlers are dead. After a dispatch the next warning waits at least 44 s. Two crawlers are the common response on Veteran. The service gate can also send a Bulwark or a Strider followed by two crawlers. Operator drops the last crawler. Ironclad keeps three so every load still fits.

| Room | Entries |
|---|---|
| Ingot gallery | Two branches of the extract main above the rack aisle and trench |
| Casting floor | Wall extracts at 168° and 336°. Unit egress 3-F at 132° beside the Tool Crib |
| Repair line | Low lane at 186° and pattern store at 202°, between the hanging loads |

Leaving those rooms, taking the crane stairs, track or cab, watching the freight door or inspecting the satellite cancels any outstanding warning. The jam recalls the gallery and hall squads. The satellite scene’s completion clears the line. Only the scripted crews count toward progress. From the return through the tunnel the Titan gets the hall to itself unless `T.foundry.titanSquads` is enabled. The lift ride stays quiet.

# Aegis-9 from outside

**The source of truth for the station's outside: shape, sizes, and what each level needs from it** **[locked unless marked]**. Chris approved it on 2026-12-29 (decisions 278–281). Why the station is built this way is in [STORY.md, Part 3](STORY.md#station-layout-locked).

![To-scale schematic: side view, the built levels from above, the route](img/station-schematic.png)

| Side | From above | From below |
|---|---|---|
| ![side](img/station/side.jpg) | ![above](img/station/above.jpg) | ![below](img/station/below.jpg) |

These three show the shape, not the finish. The realistic picture comes next (*What is still to do*).

## The shape

**A great wheel with a tower on it, the same all the way round.** Chris: "I want it to be symmetrical and look nice from the outside." Everything stands on one centre line. The bottom end always faces Earth.

Heights are metres above Level 1's floor.

| Part, top to bottom | Level | Height | Radius | From outside |
|---|---|---|---|---|
| **Reactor** | 5 | 336 to 392 | 33 | Small, dark and alone. Six stacks of radiators hang round it, **folded shut** until Level 5 opens them |
| **Boom** | tram | 154 to 340 | 11 | Six-sided open lattice. The tram runs in a pale tube inside it |
| **Habitation** | 4 | 107 to 156 | 57 | A pale drum with three rows of small windows |
| **Foundry** | 3 | 67 to 107 | 93 | A dark, heavy, ribbed ring. **Two matching docks** on opposite sides, each with a yellow crane frame, where satellites, freight and people come in |
| **Hydroponics** | 2 | 27 to 68 | 105 | **Six glasshouses like petals, all frozen** |
| **Cryo vault** | 1 | −12 to 34 | **155** | **The widest part, all the way round:** a pale wheel, ribbed at the edge, in six wings, each with a dome and a round window on top |
| **Clamps** | 8 | −20 to −12 | 38 | Seven, yellow |
| **Command module** | 7 | −70 to −20 | 51 | Black and plain, docked under the centre |
| **Transmitter dish** | 7, 8 | −116 to −70 | 38 | Faces Earth |

Sizes for Levels 1 to 3 come from the rooms as built. **[proposal]** Those for Habitation, the boom, the reactor and the command module are guesses until those levels are designed: change them here first.

## Why it is right

- **The vault is a wheel because of the people.** The station held 2,184. Level 1 is one wing of six; the other five hold the sleepers you never see.
- **The atrium's round window really does see stars.** It is 102 m from the centre line, out on the wheel, in the gap between two glasshouses and clear of the Foundry above.
- **No built room had to move.** Levels 1 and 2 already share coordinates. The centre line stands at x 100, z −60 in them, beside the Heart.
- **The living garden can't be seen from outside.** It is hidden in the middle of Hydroponics (STORY.md, decision 51), so no glasshouse may glow or show green. A warm green window would also have drawn a satellite.
- **Level 3 is turned a quarter and centred** to sit in its ring. Nothing in the game shows the turn. Its docks are outside the rooms you play; you pass their landing on the freight lift.
- **Seven clamps** match HALCYON's count in Level 8: *"Clamp four released. …I can hold three more."*

## What each level needs from it

- **Level 3, the last bay:** a child's crayon drawing of it ([below](#the-crayon-drawing)).
- **Level 4, the way in:** the freight lift climbs [48 m](../src/levels/foundry-refit/layout.ts) from casting (64.6), passing the docks at +30 (94.6) and stopping at receiving (112.6, rounded to 113). The shaft roof is at +54 (118.6). Its shaft stands 39 m from the centre line. Both are measured up Level 2's last ladder as built; the schematic draws Level 3 about 4 m lower and turned a little further. At 107 the hull is only 48 m in radius, so the shaft is narrowed there.
- **Level 4, your quarters:** the little model over your daughter's bunk is this shape. So is anything else that shows the station.
- **Every level before 6:** no window shows Earth. Level 1's looks straight up. Habitation's look level or up, with deep sills.
- **Level 5:** the radiators unfold.
- **Level 6, the walk:** out of the reactor's roof, down the boom, over Habitation, the Foundry and Hydroponics, out across the vault's roof between the domes, over **the vault's rim**, under the wheel to the command module. **Earth comes into view all at once at that rim:** you learn Earth is dead while standing on top of the sleepers.
  - **[open] Hiding Earth until then.** From 1,200 km up, Earth's edge is only 33° below level, so from the boom, Habitation and the Foundry you would see it past the wheel. Something must block it: raised panels along the walkway, say. Settle it when Level 6 is designed.
- **Level 8:** the command module drops away from under the vault, and you jump the gap back to the vault's underside.

## The crayon drawing

Taped inside the open locker in Level 3's last bay. The words of the other papers there are in [level-3/script.md](level-3/script.md#the-papers-in-the-room).

- **The player's daughter drew it,** on Earth, before the families were flown up. **It is unsigned and nobody mentions it.** In Level 4 the model over her bunk has the same shape, and the player works out whose locker that was.
- It shows this station as a child would: the wheel, the tower, the ball on top, the big dish, a stick figure waving from the Foundry, and **all six glasshouses bright green**, because then they were.
- In her writing: *"Come home soon."*
- No name, no date, nothing military. The dish is only a big dish to her.

## Files

- [`img/station-schematic.svg`](img/station-schematic.svg) and `.png`, drawn by `scripts/station/schematic.py`.
- `scripts/station/model.js`, the rough 3D shape. `node scripts/station/shot.mjs` photographs it into `img/station/`.
- When the shape changes: this page first, then both of those, then run them.

## What is still to do

1. [ST2](../reference-images/station/ST2.jpeg) (side) and [ST3](../reference-images/station/ST3.jpeg) (from below) match [ST1](../reference-images/station/ST1.jpeg). Done; Chris approved them on 2026-12-31.
2. Close-ups of each part for the model, `SD1` to `SD6` ([prompts, and what not to copy from them](prompts/station-images.md)). Done; approved the same day.
3. A textured 3D model from it, for Level 4's bunk and the hull in Levels 6 and 8 (`TODO.md`).

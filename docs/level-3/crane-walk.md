# The crane walk

**How you get from the casting floor into the repair line: up to the crane, out along it, and open the door from its cab.** Agreed with Chris on 2026-12-29 (decisions 285–288). Built twice: Chris turned down how the first crane, stairs and cab looked (decision 293), and the second build, on this page, was finished on 2026-12-30. Chris hasn't judged it yet. Chris: "Must be AAA-level quality. The views up there should be breathtaking."

This page is the home for the route, its rules and its views. The words are in [script.md](script.md). The bar for detail is the Tool Crib.

## Why it is there

- The way on is a door that won't open, and you can see why. The Titan put its foot on the button.
- The crane driver brought loads to that door, so the cab has a button of its own.
- It is the quiet after the hall's fight. You climb above the place where you were just under attack and see how big it is.
- It sets up the boss: something huge stepped on the button.

Nothing on the way is a puzzle or a fight. It is a run with a view, about 15 s flat out.

## What happens

| # | Where | You | The moment |
|---|---|---|---|
| 1 | Casting floor, last robot down | hear SPARK, follow the marker to the freight door | |
| 2 | Freight door, west wall | find the button post squashed flat, its lamp flickering | SPARK names the crane cab. A lamp comes on over the orange stairs, across the hall |
| 3 | Orange stairs, south wall, +2 to +18.4 | run up two long flights | Open steel stairs in plain sight from the hall. Lamps wake one ahead of you, each with a clack |
| 4 | Stair head | step out onto an open platform | **View 1.** The whole hall at once, 18 m below |
| 5 | Track walk, east side, about 35 m | run a hanging strip of grating beside the rail, then the top of the track where the grating is gone | **View 2.** The hall turns under you and the crane grows. You look down into the control room you came through |
| 5, 6 | **Or left at the stair head,** the west side, about 65 m | run the same grating, whole all the way, to the ladder on the crane's west end, 3 m from the cab | The crane swings across the hall as you come round under it, the freight door below you |
| 6 | The crane's east end | climb the ladder bolted to the crane's own end | The crane's wheels standing on the rail, close enough to touch |
| 7 | The beam, +23.1, about 50 m | run it | **View 3.** Dead straight to the lit cab, with the floor showing through the grating |
| 8 | The winch | go round it on a bay that hangs out over the south side | **View 4.** Straight down into the ladle and along the frozen pour |
| 9 | Ladder down to the cab's landing at +16, in by the door | take the shield (`overcharge`) from the landing's corner, slap the button on the wall panel | **View 5.** The view cuts down to the freight door as it rolls up, light spreads across the floor, and SPARK says it's open (6 s, skippable; `showDoor` in `story.ts`, [freight-door.js](../../scripts/playtests/freight-door.js)) |
| 10 | The cab's west side door | jump from a small platform, or walk back | Clear floor, straight at the open door |

## How it must feel

**Dangerous, and off the normal path** (Chris, 2026-12-29: "a scary, adventurous walk", "not a stroll down a normal walkpath"). This is where the crane's grease man went once a month, clipped to a line. Nobody ever ran here.

- **Thin, and you see through it.** A strip of open steel grating 0.95 m wide hangs from light brackets off the side of the track's girder. The floor is 18 m down, sharp and lit, between your feet. Nothing solid, no concrete, no smooth plate.
- **Almost nothing to hold.** On the drop side one thin slack cable runs through bent posts. On the other side is only the crane's own rail, greasy, at your knee.
- **A stretch of the grating is gone.** For about 4 m its panels have fallen, and torn clips hang from the brackets. You cross on the top of the track's girder itself, 0.7 m wide, beside the rail, with no cable at all. You see the gap from the stair head.
- **One panel lets go.** Near the crane, a panel drops at one corner with a bang as you step off it, swings, tears loose and falls. The clang comes up from the deck a long second later. Once only. It leaves a hole you can hop, with the girder beside it.
- **The crane is no wider.** Between the girders the deck is a 0.9 m strip of the same grating down the middle, with open air on both sides of it and one cable each side. The steps up through its end are as narrow, and so is the way round the winch, which hangs right out over the ladle.
- **It answers you.** Grating rings and gives a centimetre underfoot, posts tick, frost shakes loose and sifts down past the lamps, wind gets louder where the cable stops. Don't sway the camera.
- **Scary, but fair.** You can still run it. A low toe strip on both edges steers a small mistake back, the way ahead is always lit, joints never snag, and a fall costs only the climb.

## Rules

- **The crane never moves, and the pour stays whole.** It must be obvious that it could turn.
- **One card in the level: amber.** Nothing here is blue. The freight door is bare worn steel, because orange or amber would make it look like the lift's.
- **Both buttons are the same box** with the same picture of a door, so the crushed one teaches you the whole one. Use the kit's `button` ([Climbing](../building-blocks.md#climbing)): one tap of E, an open palm.
- **The stairs are shut during both fights** by a barred gate at their foot that you can see through. It is shut from the hall's first alarm until the last robot falls, and again for the Titan. Nobody fights from up there. There is no padlock.
- **No other way up.** The jump pad from the north-west deck to the cab goes. The three pads to the +6 decks stay.
- **You don't have to find the crushed button first.** If you go straight up, the cab's button works and SPARK's line about it is dropped.
- **The door opens once and stays open** until you are well inside the repair line and clear of the threshold. Then it drops, buckles and jams. It never lands on you. Behind you is shut, so you leave by the dispatch tunnel, where the Titan is waiting.
- **Pressing the button is a checkpoint.** Death, Restart Checkpoint and a reload keep the door open, or jammed if you are past it. The `?titan` shortcut starts with it all done.
- **You can jump off anywhere.** Rails stop a stumble, not a jump. No fall hurts yet. Every landing below the route is clear floor, the casting wheel, the ladle or the rim, and nothing wedges you. **The rim** is the girder and cable tray that run round the wall 10 m up, over the doors: it bears you, and so do the heads of the two tall doors (`casting-rim.ts`). No pad, dash or grab reaches it from below, so it is no refuge from the Titan (`tests/casting-rim.test.ts`). When fall damage comes (`TODO.md`), the way down may be beam, ladle, wheel, so keep pipes and lamps out of that line.
- **The cab's glass stops shots both ways.**

## Measurements

x east, z south, metres. The hall is an oval, half-axes 37 × 33, middle [-52, -30]. The roof is at 28, with frames down to 27.1 and two ducts down to 25.2 over the south half.

- **What the crane is** (Chris, 2026-12-29): one straight bridge right across the middle of the hall, whose two ends rest on wheels, on a round track on the wall. It turns like a clock hand, about the middle.
- **The ring track is a true, flat circle,** radius 32 about [-52, -30], with its rail head at one height the whole way round, about +18.6. Never uphill, never an oval, no kinks. It sits close to the wall north and south, and stands off it on deep brackets at the west and east ends. Brackets hang from the wall frames: no posts to the floor, none in front of the freight door, the lift gate, the Titan's bay or the control room window.
- **The wheels are real end trucks.** At each end the girders sit on an end beam. Under it, on big pins, hang two rocking bogies, each with two separate flanged wheels about 0.9 m across: axle, bearing housing and side plate all visible, clear air between the wheels, standing on the rail and touching nothing else. One bogie has a motor, brake and gearbox. It must not look like a car or cart carrying the bridge. (The first build followed "set into its underside, half hidden" and the wheels merged with the frame.)
- **The girders are riveted lattice,** deeper in the middle, plate only in the end panels. You see the hall through them.
- **The bridge lies on the diameter,** along z = -30, from x = -84 to -20. Today it is at z = -37, a chord 7 m off the middle, so it could never turn. Its underside is at 21 and its deck at 23.1.
- **What moves with it:** the ladle hangs plumb under the bridge with its middle at [-58.15, -30], spout to the south as now, so the pour comes down at [-58.15, -27.6]. Turn the wheel of moulds about 21° so that one mould is under it. The cab's middle goes to [-72, 16, -30], 6 × 5. The two floodlights by the ladle, the lamp rods, and every collider for the beam, ladle, pour and cab go along.
- **Clear the roof hub.** The hood in the middle hangs down to 24.45, only 1.35 m over the new deck, and two ducts at 25.2 cross it. Raise them so that everything over the deck is 2.6 m clear.
- **The stairs** stand on the +2 walk between 64° and 91° in a recess 17.2 m wide. Today's model has short flights to +8 and is dressing only. Rebuild it as two flights of about 13.7 m, 31° steep, at least 1.5 m clear, up at the east end. The recess can go about 1 m deeper before it meets the gallery.
- **The track walk** is inside the rail, 0.95 m wide, hung from the track's girder, deck at +18.4, **all the way round the hall.** Both ends of the crane have a ladder (Chris), so either way round gets you to the cab: right is the gap, the loose panel and the bridge; left is the longer run and comes up beside the cab. Lamps wake along both.
- **Up onto the crane:** a ladder bolted to each end beam, down to 30 cm above the walk; `board()` in `crane-walk.ts` builds both, half a turn apart. It would turn with the crane; nothing fixed to the wall touches the bridge.
- **The beam's deck** is a 0.9 m strip of open grating you really see through, with open air between it and each girder. Full width only over the cab's hatch.
- **The winch** fills the beam from x = -63 to -53, over the ladle. The bay round it stands out over the south side, where the pour is, 0.9 m wide and 10 m long.
- **The freight door** is the opening the code calls `blue`, 4.6 m wide and 5 m high at [-89, -30]. From the cab it is dead ahead, 17 m away and about 45° below you, so the west glass runs down to the floor and some of the floor is glass. The bridge's west end and the brackets must not hide it.
- **The crushed button:** the post is squashed flat into the deck, the plate round it buckled, the lamp still flickering. No footprints anywhere: Chris doesn't want them (2026-12-29).

## The views

Seven cameras, `CW1` to `CW7`, in [crane-plates.js](../../scripts/playtests/crane-plates.js). Photographed on 2026-12-29 before any work:

| View | What it must do | What is wrong today |
|---|---|---|
| **CW1** stair head | One look takes in the wheel, the pour, the crane, the freight door, the bay and the lift gate. Dark rail close by, bright pour in the middle, the far wall fading into cold air | Good shape already. The floor is one even grey, and nothing in the air gives it depth |
| **CW2** track walk | The curve of the track leads the eye to the crane's end | A lamp's hanging cable glows like a white sword through the middle. The wall beside you was never meant to be seen from 2 m |
| **CW7** the gap | On the bare girder beside the rail, looking along it and down: torn clips, no cable, the lit deck 18 m under your feet. The most frightening picture of the seven | New, no picture yet |
| **CW3** along the beam | One line, 45 m long, to a warm lit cab. Black drop on both sides | The roof is plain and close overhead. Lamp rods pierce the deck. The cab is dark |
| **CW4** over the ladle | You look down into the ladle at solid metal with a skin of frost, and follow the pour nine metres to the mould | The ladle is a black hole with a grey blob at its lip. The winch drum is a smooth grey ball |
| **CW5** cab, west | The freight door opening, and its light coming at you across the floor | The deck hides the door. The orange paint looks like varnished wood |
| **CW6** cab, east | The ladle fills one side, the whole hall the other, through clean glass | Milky blue glass, a thick timber-looking sill, a black box for a desk |

**The target pictures** `reference-images/foundry-refit/CW1.jpeg` to `CW6.jpeg` were painted before the crane's shape was put right. **Chris turned down the crane in them** (2026-12-29): the track climbs and isn't round, the bridge misses the middle, and its ends are drawn as carts. Follow them only for light, materials and wear. When the route stands in plain shapes, photograph it and paint all six again over those plates, so the shape comes from the model.

| Picture | Follow it for | Don't copy |
|---|---|---|
| CW1 | The rail at your hands, the pour as the brightest thing, pools of light with real dark between, brown and grey tile walls | The track, the bridge's place and both its ends. The dark cab: ours glows warm |
| CW2 | The polished rail, the grating, chipped orange paint, the pipes and caged lamp on the near wall | The climbing track, and the engine on wheels at the crane's end. The dark cab |
| CW3 | Grating you see the floor through, the roof as a deep web of icy steel, the winch in your way | The bay beside the winch bulges like a pond: ours is a straight strip, 0.9 by 10 m |
| CW4 | Cracked metal in the ladle, the pour as a frozen rope, hoar on the cable and rails | The footprints on the floor (in CW1 and CW5 too) |
| CW5 | White light fanning out across the floor, the crushed post, the drag scars, the button on its box | The plain empty walls: keep the hall's frames, pipes and lamps |
| CW6 | Slim chipped frames, clear glass with frost only at the edges, the seat, sticks and gauge | The second mouth in the ladle's side, and the stairs hung on a bare wall: they stand in their recess |

**How to make them breathtaking**

- **The stairs are a landmark.** Chris wants them seen from the floor, so the climb shows the hall opening up flight by flight.
- **Three depths in every frame:** something at arm's length, the thing you look at, and the far wall going pale and cold behind it.
- **Light the hall for the view from above.** A few hard white pools on the deck with real dark between them, the pour the brightest thing in the room, a rim of light on the wheel. Today's light was set for people on the floor, so check CF1 to CF6 again afterwards.
- **Air you can see through.** Thin cold haze low over the deck and motes in the lamp beams. Never a veil over the picture (skill `volumetric-mist`).
- **A floor worth looking down on.** Worn traffic lanes, painted ring marks round the wheel, drag scars to the freight door, frost in the still corners.
- **The light follows you.** Work lamps wake ahead of you up the stairs, round the track and out along the beam. They are motion lamps. Caged amber ones mark the way on, as everywhere else in the level.
- **The payoff is light.** When the door rolls up, white light from the repair line spreads across the dark floor toward the crane. From the cab it didn't read (Chris: "you can't really see it"), so a short guided moment shows it from the floor (decision 306).
- **Something moves:** frost sifting off the girders as you run, a chain that sways, your own lamp shadows. The pour never does.

**Up close.** Things that were seen from 20 m are now at arm's length: the bridge's ends, wheels and rail, the girders, the winch, hooks and cable, the roof frames and ducts, the top of the wall, the lamps. Each needs the Crib's level of making: bolts, welds, grease, stencilled numbers, chipped paint over primer. Put `wear: 'chipped'` with low relief on the orange, or it is timber again.

**The cab** is a compact operator's cabin, about 3.6 × 3.0 × 2.5 m, hung from the girders by its own frame, with a roof, raked front glass, a real door on a small railed landing, a high-back seat at human size with joystick consoles, and the button on a control panel bolted to the wall. It is where a person worked all day: a worn seat, two joystick pedestals, a load gauge, a wiper, a lamp, a thermos, a glove, a rag. Slim frames, clear glass with frost only at the edges. The gauge still shows the load. No new words: anything written has to come from the script.

## Sound

Quiet after the fight: the music falls to its lowest layer until the button. Steel steps on the stairs, ringing grating on the beam, wind through the roof, one long creak from the crane as you step onto it, a clack for each lamp, a heavy slap for the button, a long rolling rumble and a boom for the door, a crash when it jams. Skill `sfx`. Chris has the last word on every sound.

## Cost

Second build, 1600 × 900, draws and triangles just after a cut, while the lamps' shadows are still being drawn. Poses are in [crane-plates.js](../../scripts/playtests/crane-plates.js).

| View | Draws | Triangles |
|---|---|---|
| Hall from the floor, `cf1` / `cf2` | 392 / 399 | 1.36 M / 1.24 M |
| Stairs, `ST1` to `ST4` | 163 to 241 | 0.56 to 1.12 M |
| Wheels, `WH1` / `WH2` | 174 / 251 | 0.53 M / 0.84 M |
| Along the beam, `BR2` | 349 | 1.32 M |
| Cab's landing, looking in, `CB7` | 380 (250 settled) | 1.72 M (1.16 M settled) |

`CB7` is the heaviest place on the walk: 0.53 M of it is the hall, the rest is the rooms seen past the cab. Don't add to it.

Files: `crane-stairs.ts`, `crane-truck.ts` (wheels), `crane-girder.ts`, `crane-cab.ts` with `crane-cab-gear.ts`, `crane-wreck.ts` (crushed button), `crane-walk.ts` (track, catwalk, deck), `casting-rim.ts` (the rim you can land on). Replays: `crane-balance.js` (east), `crane-west.js` (west, and jumps off the track all the way round), `foundry-doors.js` (every ladder).

## What to change

| | |
|---|---|
| Layout, build | `pads[3]` and `cabPad` go. Stair recess, track walk, beam deck and winch bay get real colliders. The beam's solid block and the cab's old walls go |
| New files | the ring and the bridge's ends, the walk, the crushed post, and the script for shutter, button, door and lamps |
| `script.ts` | the blue door's card rule becomes `freight_open` and `freight_jammed`. Objective and marker: freight door, then orange stairs, then freight door |
| `entry.ts` | `card_cyan` goes. The gallery's booth gets health or cells instead |
| `story.ts`, `lines.ts` | the lines in [script.md](script.md), then retakes, then `voices.ts prune` |
| Tests, replays | `foundry-refit.test.ts`, `casting.test.ts`, `grav-lift.test.ts`, `foundry-doors.js`, `foundry-run.js`, the `cab-approach` walk |
| When it is built | [README](README.md) rows and the map (`public/level-3-map.html` still shows the blue card), [rooms.md](rooms.md), `TODO.md` |

**In this order:** route and rules in plain shapes, walked and proved; then track, bridge ends, stairs and beam; then the cab and the door; then light, air and floor from the six cameras; last, the smallest things.

## Done when

- Walks pass both ways: stairs, track, beam, cab, and off the cab to the door. Strafing and off-centre too, with no snag.
- A script plays it with real input: fight, crushed button, climb, button, door, jam. It also tries the shutter in both fights, the button before the hall is clear, going up without visiting the door, walking back through the jam, and dying at every stage.
- Jumps from 40 places along the route never leave the player stuck.
- Both full runs pass, and culling shows no difference.
- CW1 to CW7 score 8 or more against their pictures, by the lead's eye at full size, and CF1 to CF6 haven't lost anything.
- Chris has played it.

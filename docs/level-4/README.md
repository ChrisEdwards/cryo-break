# Level 4: Habitation

**Start here.** Direction agreed with Chris on 2027-01-02 (decisions 323–332), from plans by Claude and Codex. **Nothing is built.** [The first plan, to scale](https://chrisedwards.github.io/cryo-break/level-4-map.html) (`public/level-4-map.html`) waits for his review. Codex reviewed it and its faults are fixed; `tests/level-4-map.test.ts` walks the map's own floors, throws its jump pads and checks headroom.

**HALCYON leads you home, hoping your family's things will make you stop. She doesn't know Chief Briggs's message is waiting there.** Ride in, go home, catch the tram. If a detail doesn't serve that, cut it. This is where 2,184 stops being a number.

Freight lift → receiving → galley and dining hall → commons → your street → home → the sealed doors → behind the walls → tram terminal → tram.

| Your job | Read |
|---|---|
| Lines and triggers | [STORY.md, Level 4](../STORY.md#level-4--habitation-your-own-voice-locked) |
| Shapes and coordinates | The map's script: rooms, routes, heights. Once a room is built, its code wins |
| Where it sits in the station | [station.md](../station.md) |
| Build the blockout | [blockout.md](blockout.md): who does what, units, handoff |
| Method | skills `level-design`, `room-blockout`, `new-enemy` |

Items marked **[proposal]** are Claude's and need Chris's word before they are built.

## Joins

| | In, from Level 3 | Out, to Level 5 |
|---|---|---|
| **Way through** | The freight lift, **still climbing**: the same round deck, 5.6 m in radius, in the same 20 m shaft, with the same rail, console and counterweight. Built by the Foundry's own functions, not redrawn | The reactor tram: a cabin that climbs 186 m straight up the tube inside the boom. Seats, handrails, a glass roof. **Level 5 starts in this same cabin,** slowing down |
| **State** | The Titan is dead. Level 3 fades out with the deck 16 m up; this level fades in at about 20 | HALCYON has refused you, and you went anyway |
| **Senses** | Dim tile and work lamps; the lift's rumble never stops across the fade. Scorched tile gives way to painted wall above the docks | The fight's noise shut out by the doors, the terminal's lights falling away below |
| **Said** | Last: *"…I will not let you near it."* First: *"I have sealed Habitation, Engineer. You may go home. You may not go further."* | Last: *"I cannot stop the tram, Engineer. I can stop you."* First: *"Engineer. I have kept them hidden for eleven years…"* |

No stop at the results screen between levels (decision 326). The fade is short, and the lift is moving on both sides of it.

### The ride past the docks

Chris: *"we need to show the doors to the docking bay. Perhaps a landing there, but we keep going through it. Thus it shows the dock where things could go down to foundry, or up to habitation."*

- **Where:** about 30 m above the casting floor, a little past half-way. Lower, it would cut into the casting hall, whose roof is at 28 m on that side. It is still within the height of the docks outside ([station.md](../station.md)). The nearer dock is round to one side, so a passage leads to it from behind the doors.
- **The doors are 8 m wide and no more than 4 m high,** or the passage would rise past the top of the dock.
- **What you see,** for about 3 s, without stopping: a wide landing, its bridge plate folded up, and behind it a pair of heavy pressure doors marked for the docks.
- **[proposal] The two ways are shown by what was left waiting.** On the side marked **up to Habitation**: luggage trolleys and a queue rail. On the side marked **down to the Foundry**: an empty cradle the size of the satellite in Level 3's last bay. Nobody mentions it.
- **The doors stay shut.** There is vacuum and a way off the station behind them, and the view must not show Earth.
- **The lamp over it is lit** because it is on the lift's own circuit and comes on as the deck nears.
- **All three landings are on the same side of the shaft:** the Foundry's gate, the docks, receiving. The gap in the deck's rail already faces that way.

**The families came this way too** (decision 327): off the shuttles at the docks, up on this lift, into receiving. You arrive as your daughter did.

## The rooms

Heights are metres above the floor where the lift lands, which is 113 m in [station.md](../station.md). About 560 m of running. The target is 10 to 12 minutes for a first clear, a guess until the blockout is timed.

| | Room | Type | Intensity | Shape and heights | What happens |
|---|---|---|---|---|---|
| 1 | **Freight lift** | ride | 0 | Round shaft, up to 0 | About 13 s: past the docks, then level with the floor |
| 2 | **Receiving** | quiet | 0–1 | A wedge, 21 × 24 m, at 0; loading platform +1.2 | HALCYON's line as the shutters slam. Scales, bedding, cabin-tagged luggage in cages, queue rails |
| 3 | **Galley and dining hall** | loop fight | 2–3 | A 65 m crescent along the hull. Galley 0, hall +1, window walk +4.5; all three leave one floor and meet on another at +4 | The first fight. One **Attendant** over the tables by the entrance, then the whole crescent opens up. The serving counter lets galley and hall flank each other |
| 4 | **Commons** | arena | 4 | Round, 57 m across, 21 m high. Plaza +4 with a sunk middle, running track +12, upper terrace +20 | The tram's core up the middle, named and shut. The first **Porter**, which must reach the upper floors: nobody may stand on the +20 ring and shoot in safety. Everything is shut until the last robot falls; then one shutter lifts on the +12 terrace and morning comes up behind it |
| 5 | **Your street** | truce | 1 | A 62 m curve at +12, homes both sides | The robots lower their tools and part. The light comes on ahead of you and goes out behind |
| 6 | **Home** | story | 0 | One family cabin, about 60 m² | The bunk, Briggs, the war room, *"The best."* |
| 7 | **Sealed doors** | story | 0–1 | Back along the street, up to +20, out on a bridge to the core | The master key on the way. She says no, and offers the bargain |
| 8 | **Behind the walls** | running fight | 3–4 | A bend, **a straight fan chamber 34 m long**, a bend: +20, +18 with a walk at +20, +28 | SPARK winds open a service door. You cross the yellow line: **the morning goes out and every robot turns on you.** SPARK calls the tram from the panel there, and its lights move beyond the fans |
| 9 | **Tram terminal** | finale | 5 | Round, 48 m across. +28, gallery +33, boarding +37 | The tram's last descent starts as you come in. Fight up round the tube, then hold the platform until the doors open |
| 10 | **Tram** | ride | 0 | The tube, up | Into Level 5 |

- **Nobody runs past the commons** (as decision 231): the way home opens when it is clear. It also gives HALCYON her turn: force didn't work, so she tries home.
- **The service door** to the walls is shut until SPARK opens it after her offer, so the back way can't be found early.
- **Going to the sealed doors first** is allowed. They are shut and nobody speaks. The talk there waits until the bunk and Briggs's message are done or skipped.
- **After home,** SPARK leads past the lit arch to the upper ramp, so nobody runs back down.

## The truce

Agreed with Chris (decision 323). It makes *"You may go home"* literally true, and HALCYON never lies.

- **From the lit shutter to the yellow line,** robots show pale-blue optics, tools down, and step out of your way. They never follow. **Two stand at the service door,** so you see their eyes turn amber when you cross the line; the ones on your street are out of sight by then.
- **Shoot one** and the ones near it defend themselves. The rest hold.
- **Nothing may follow you in.** The dining hall shuts behind you, and the lit shutter lifts only when no robot and no heat squad is left or on its way. No squads in this stretch.
- **Nothing comes into your home,** even if you shot one on the street.
- **The crossing is saved,** so dying behind the walls never replays the talk. The trigger covers the whole doorway, or a dash could miss it.
- **It ends when you cross the line,** not when you remember the key: she can't hear the suit radio, so until then you haven't refused her.
- **The risk is the length:** about three and a half minutes without a fight. If it drags in the blockout, move lines onto the walk first. Cuts to locked lines go to Chris. Don't add a fight.

## Morning

The station once made its own day with strips of light in the ceilings. They have been dark for eleven years. HALCYON lights a few, in order, on the way home only. **No heating and no whole-station sunrise:** she hoards every degree. Nobody explains it. The last light stays on in your home after the street behind you has gone dark.

## Home

- Small, and like its neighbours, so it doesn't give away your rank. The parents' bed is close enough to the bunk that the cold-feet line makes sense where you stand.
- **No pickups, no secret, no fight.**
- **Suits:** everyone sleeps in theirs (STORY.md, Part 4). So three spares hang on the hooks, one of them small, over three empty cradles where the family's own suits were. Their coats from Earth hang beside them.
- **Briggs's message is on a store of its own, off HALCYON's network, and plays only in your helmet.** Otherwise she would have erased it, and she would already know the name AEGIS at the sealed doors. The terminal wakes as you come in and waits until the bunk scene is over.

## Robots

Two new ones, from the household staff (Chris approved the ideas; each gets a brief through the `new-enemy` skill first):
- **Porter:** hauled luggage and furniture. Heavy and fast. It charges, and pins what it catches.
- **Attendant:** runs on a service rail in the ceiling and drops on you. The rail is always visible, and there is a clear place to shoot it before it drops.

The rest are robots you know. Their own colours, as on every level (decision 144): **[open]**.

**Cold to fight with:** the galley's cold store and marked fire-suppression bottles in working areas. No coolant pipes where people lived. Quench canisters before the commons. No new weapon, no keycard.

## The look

**Put away for a few months, eleven years ago.** Level 3 froze mid-shift; this was tidied by people who knew they were going to sleep. Beds made, tables cleared, plants under covers.

- **Warm materials gone cold:** ivory panels, walnut veneer, deep red and blue wool, brushed metal, under frost at the vents and window seals.
- **[proposal] A handsome place that had to take in too many people:** tables pushed together, a class held in a corner, cots folded against a wall.
- **Service side and home side look different.** Receiving, the galley and the walls are bare and practical. The back way out is the same kind of place as the way in.
- **No window shows Earth.** Its edge is 33° below level from up here. Set each window into the wall at least twice as deep as its glass is tall: then the steepest view down is 27°, from any spot, even in mid-jump.

## The tram

- **HALCYON can't stop it** because it was the reactor crew's way home in an emergency: its own batteries, its own controls, no link to her.
- **It was parked at the reactor end.** SPARK calls it in front of you, at the local panel; you have no switch to press.
- **You always see it come down.** Called at the yellow line, its lights move in the distance; the last descent starts when you enter the terminal, however long you took.
- **No timer, and no early exit.** It docks and waits with its doors shut until the platform is won.

## What Level 3 has to change

1. **The shaft goes on up.** Its roof is 26 m above the casting floor and the ride needs about 48. Roof, guides, cables and ladder go up together, and the dock landing shows above you before the fade.
2. **The counterweight falls at a third of the deck's speed.** At today's one to one it reaches the floor when you are 19 m up. At a third it falls 16 m in all, stops clear of its buffers and passes you at about 14 m. It must look three times as heavy, and the camera shot needs timing again, turning towards the gate side before the fade.
3. **The shaft is tight where Habitation begins.** The hull is 48 m in radius at its foot and the shaft's far side reaches about 49. Narrow the lining there on that side; the deck's rim reaches only 45.

## To settle

- **The exact climb.** About 48 m, measured up Level 2's last ladder as built (casting floor at 64.6 in station.md's heights). The schematic puts that floor at 61. Fix one number in code when the ride is built, and use it on both sides.
- **Ramps:** fill the space under each low end up to jump height, so nobody running beside one gets wedged.
- **Loading without the results screen.** The next level loads while that screen is up. Two levels in memory at once may be too much for a 16 GB machine ([performance.md](../performance.md#linux-chriss-bc-250-chrome)). Measure it before promising a join with no wait.
- **[proposal] Passenger lift to the vault:** a shut door in the plaza, as scenery, so nobody wonders how 2,184 people got down. No line.
- **Level 5's start** in the same cabin waits for its review.

## Build order

1. Chris reviews the map.
2. The ride: Level 3's changes, the dock landing and the join, played across.
3. Blockout, in units like [Level 3's](../level-3/blockout.md). Play the quiet stretch early.
4. Porter and Attendant.
5. Reference pictures, then the refit.
6. Music.

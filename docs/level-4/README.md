# Level 4: Habitation

**Start here.** Direction agreed with Chris on 2027-01-02 (decisions 323–334); made bigger the same day at Chris's request (336–341), from plans by Claude and Codex. **The blockout plays from the lift to the tram** at [`?level=habitation`](https://chrisedwards.github.io/cryo-break/?level=habitation) (add `&at=home` and so on to start later) and waits for Chris to play it. [The map](https://chrisedwards.github.io/cryo-break/level-4-map.html) is drawn from the built level: redraw it with `scripts/playtests/habitation-map.js` after moving a floor.

**HALCYON leads you home, hoping your family's things will make you stop. She doesn't know Chief Briggs's message is waiting there.** Ride in, go home, catch the tram. If a detail doesn't serve that, cut it. This is where 2,184 stops being a number.

Freight lift → receiving → cold store → galley → dining hall → sports hall → commons → your street → home → the sealed doors → air intake → fans → filters → laundry → crew muster → tram terminal → tram.

| Your job | Read |
|---|---|
| Lines and triggers | [STORY.md, Level 4](../STORY.md#level-4--habitation-your-own-voice-locked) |
| Shapes and coordinates | `low-`, `quiet-` and `high-layout.ts` in `src/levels/habitation/` |
| Where it sits in the station | [station.md](../station.md) |
| Change the blockout | [blockout.md](blockout.md): how it is wired, how it plays, what to judge |
| Method | skills `level-design`, `room-blockout`, `new-enemy` |

Items marked **[proposal]** are Claude's and need Chris's word before they are built.

## Joins

| | In, from Level 3 | Out, to Level 5 |
|---|---|---|
| **Way through** | The freight lift, **still climbing**: the same round deck, 5.6 m in radius, in the same 20 m shaft, with the same rail, console and counterweight. Built by the Foundry's own functions, not redrawn | The reactor tram: a cabin that climbs 186 m straight up the tube inside the boom. Seats, handrails, a glass roof. **Level 5 starts in this same cabin,** slowing down |
| **State** | The Titan is dead. [Level 3 fades out](../level-3/README.md#joins) while climbing. This level fades in at +20 m | HALCYON has refused you, and you went anyway |
| **Senses** | Dim tile and work lamps; the lift's rumble never stops across the fade. Scorched tile gives way to painted wall above the docks | The fight's noise shut out by the doors, the terminal's lights falling away below |
| **Said** | Last: *"…I will not let you near it."* First: *"I have sealed Habitation, Engineer. You may go home. You may not go further."* | Last: *"I cannot stop the tram, Engineer. I can stop you."* First: *"Engineer. I have kept them hidden for eleven years…"* |

No stop at the results screen between levels (decision 326). The fade is short, and the lift is moving on both sides of it.

### The ride past the docks

Chris: *"we need to show the doors to the docking bay. Perhaps a landing there, but we keep going through it. Thus it shows the dock where things could go down to foundry, or up to habitation."*

- **Where:** 30 m above the casting floor, a little past half-way. Lower, it would cut into the casting hall, whose roof is at 28 m on that side. It is still within the height of the docks outside ([station.md](../station.md)). The nearer dock is round to one side, so a passage leads to it from behind the doors.
- **The doors are 8 m wide and no more than 4 m high,** or the passage would rise past the top of the dock.
- **What you see,** for about 3 s, without stopping: a wide landing, its bridge plate folded up, and behind it a pair of heavy pressure doors marked for the docks.
- **The blockout shows the two ways by what was left waiting.** On the side marked **up to Habitation**: luggage trolleys and a queue rail. On the side marked **down to the Foundry**: an empty cradle the size of the satellite in Level 3's last bay. Nobody mentions it.
- **The doors stay shut.** There is vacuum and a way off the station behind them, and the view must not show Earth.
- **The lamp over it is lit** because it is on the lift's own circuit and comes on as the deck nears.
- **All three landings are on the same side of the shaft:** the Foundry's gate, the docks, receiving. The gap in the deck's rail already faces that way.

**The families came this way too** (decision 327): off the shuttles at the docks, up on this lift, into receiving. You arrive as your daughter did.

## The rooms

Heights are metres above the floor where the lift lands, which is 113 m in [station.md](../station.md). 900 m of running, 17,000 m² of floor and 118 robots; Level 3 has 18,700 m², measured the same way (`floor-area.js`). The test player, who never looks around, takes about 8 minutes, as in Level 3 ([times](blockout.md#how-it-plays)).

| | Room | Type | Intensity | Shape and heights | What happens |
|---|---|---|---|---|---|
| 1 | **Freight lift** | ride | 0 | Round shaft, up to 0 | About 13 s: past the docks, then level with the floor |
| 2 | **Receiving** | quiet | 0–1 | A wedge, 21 × 24 m, at 0; loading platform +1.2 | HALCYON's line as the shutters slam. Scales, bedding, cabin-tagged luggage in cages, queue rails |
| 3 | **Cold store** | first fight | 2 | 20 × 28 m, its floor falling from 0 to −4 the way the trolleys rolled | One **Attendant**, alone on its rail. Then crawlers |
| 4 | **Galley** | close fight | 2 | 38 × 22 m at −4, half of it low, under the commons | Kettle islands staggered across the way: no aisle from end to end. Won, the long food hatch rolls up on the hall |
| 5 | **Dining hall** | two big fights | 3–4 | 105 m of curve, 38 m deep, 2,500 m² at −4. Low under the commons, 19 m high outside it. A dais at −2.5 | 39 tables of 14 in four sittings: **2,184 dinners**. The first half is fought over and between the tables. Then the divider between sittings rolls up, lamps come on bank by bank, and the second half has its own crew |
| 6 | **Sports hall** | uphill fight | 3 | A court at −4 and a raked stand the full width of the room, up to +4 | The climbing wall hides the stand until you come round it |
| 7 | **Commons** | arena | 4 | Round, 57 m across, 22 m high. Plaza +4 with a sunk middle, one landing at +12, one terrace at +20, a ramp to each | The tram's core up the middle, named and shut. The first **Porter**. Everything is shut until the last robot falls; then one shutter lifts on the landing and morning comes up behind it |
| 8 | **Your street** | truce | 1 | A 62 m curve at +12, homes both sides | The robots lower their tools and part. The light comes on ahead of you and goes out behind |
| 9 | **Home** | story | 0 | One family cabin, about 60 m² | The bunk, Briggs, the war room, *"The best."* |
| 10 | **Sealed doors** | story | 0–1 | Back along the street, up to +20, out on a bridge to the core | The master key on the way. She says no, and offers the bargain |
| 11 | **Air intake** | the line | 3 | A wedge, +20 falling to +18 | SPARK winds open a service door. You cross the yellow line: **the morning goes out and every robot turns on you.** SPARK calls the tram from the panel there |
| 12 | **Fan chamber** | arena | 3–4 | Straight, 34 × 19 m at +18, two low plinths across it | The tram's lights move beyond the fans. The gate opens when it is won |
| 13 | **Filter bay** | climb with a job | 3 | A bend, +18 to +24 | A filter cassette is jammed across the way out. Shoot the two orange pins; it drops into the well and becomes the way across |
| 14 | **Laundry** | hide and seek | 3–4 | A bend, +24 to +28 | Sheets for 2,184 beds run round on a rail. They hide you and the robots, and don't stop a shot |
| 15 | **Crew muster** | breath | 1 | A wedge at +28 | Supplies, and the terminal through its door |
| 16 | **Tram terminal** | finale | 5 | Round, 48 m across. +28, one balcony at +33, boarding +37 | The tram's last descent starts as you come in. Fight up round the tube, then hold the platform until the doors open |
| 17 | **Tram** | ride | 0 | The tube, up | Into Level 5 |

- **One way through each room** (Chris: "NO MORE OF THESE"). No pair of high and low paths runs side by side from a room's way in to its way out. A height is somewhere to fight from, with a short way back into the same fight.
- **Nobody runs past the commons** (as decision 231): the way home opens when it is clear. It also gives HALCYON her turn: force didn't work, so she tries home.
- **The service door** to the walls is shut until SPARK opens it after her offer, so the back way can't be found early.
- **Going to the sealed doors first** is allowed. They are shut and nobody speaks. The talk there waits until the bunk and Briggs's message are done or skipped.
- **After home,** SPARK leads past the lit arch to the upper ramp, so nobody runs back down.

## The truce

Agreed with Chris (decision 323). It makes *"You may go home"* literally true, and HALCYON never lies.

- **From the lit shutter to the yellow line,** robots show pale-blue optics, tools down, and step out of your way. They never follow. **Two stand at the service door,** so you see their eyes turn amber when you cross the line; the ones on your street are out of sight by then.
- **Shoot one** and the ones near it defend themselves. The rest hold.
- **Nothing may follow you in.** The sports hall shuts behind you, and the lit shutter lifts only when no robot and no heat squad is left or on its way. No squads in this stretch.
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

## The climb

[The shared lift dimensions](../../src/levels/foundry-refit/layout.ts) put receiving 48 m above casting. [The Foundry](../level-3/README.md#joins) carries the guides, ladder and cables to the 54 m roof. The counterweight drops one metre for every three the deck climbs. Its centre passes the deck near +14.4 m and its bottom stops above the buffers.

[The ride in](../../src/levels/habitation/ride.ts) covers the last 28 m in 13.57 s, braking only in the final second. The shaft moves around the stationary Foundry deck. Hold Space to skip. Restart Checkpoint also settles the lift. Both paths open receiving and emit `arrived` once.

## To settle

- **Hull clearance for the refit.** Narrow the outboard lining at the foot of Habitation as shown in [station.md](../station.md). The blockout still uses the 10 m radius.
- **Loading without the results screen.** The next level loads while that screen is up. Two levels in memory at once may be too much for a 16 GB machine ([performance.md](../performance.md#linux-chriss-bc-250-chrome)). Measure it before promising a join with no wait.
- **[proposal] Passenger lift to the vault:** a shut door in the plaza, as scenery, so nobody wonders how 2,184 people got down. No line.
- **Level 5's start** in the same cabin waits for its review.

## Build order

1. Chris plays the blockout, and it is tuned to what he finds.
2. A voice for Chief Briggs and the officer.
3. Reference pictures, then the refit.
4. Music.

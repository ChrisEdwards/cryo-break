# Hydroponics: image prompts

Reference pictures for building Level 2: 58 prompts, grouped by room. Each block is complete, so copy one and paste it as it is.

The rooms and sizes follow the [map](../../public/level-2-redesign.html) and [rooms.md](../level-2/rooms.md).

**The look these follow** is in [rooms.md](../level-2/rooms.md#the-look). Each prompt already includes it. If the look changes, update the prompts too.

## How to run them

**Paint over the blockout.** Every room below is built, so its picture starts from the real room. That makes the picture a target the finished room can be laid against, from the same camera.

1. **Shoot the plates:** `npm run playtest -- hydroponics --run scripts/playtests/reference.js --size 1600x900 --out playtest-out/plates`. Each plate has its picture's code and is taken from that code's pose in `playtest.json`.
2. **Attach three things** to a room view: its plate, a style picture, and the code's prompt below.
   - **The plate decides** the camera, the size and shape of the room, and where every floor, ramp, wall, opening, valve, pipe and cover block is. Keep all of it. A checkerboard surface is unpainted: replace every square with real construction.
   - **The prompt decides** what things are made of, how they are dressed and how they are lit. Where its layout disagrees with the plate, the plate wins.
   - **The style picture** is `TH2.jpeg` for a frozen room and the chosen `GH1` for a garden room. Match its realism, materials and density, not its layout.
3. **Make GH1 before the other garden pictures**, with no frozen picture attached: the garden must look different.
4. **Model sheets, surfaces and leaves** have no plate. Attach the style picture only for a model sheet.
5. **Save** as `reference-images/hydroponics/<CODE>.jpeg`. Keep a second version as `<CODE>-b.jpeg` only if it has something the first lacks.

The first Tower Hall set (TH1–TH8) predates this and was made from text alone; [its upgrade](#the-upgrade-plates-for-th1th4-th8-and-six-new-views) is painted over plates.

**Where a picture is wrong,** follow the room instead:

- **CV2** shows green racks. The vault is white and silver: match CV1 and CV3.
- **HS1**'s pipe banks narrow the passage. Keep the blockout's full width clear.
- **JL1** adds a second teal pipe on the hull side and frosted shelving through the archive's mouth. The lane has one drain line, and the archive is dark green drawers (SA1).
- **SA1** puts a table in front of the island. Build the lit work place into the island itself, so the loop round it stays clear.
- **BG2** shows an ice basin where the room has a shallow trench. **BG3** shows a blank screen: ours reads 1,472.
- **NU1** and **EL1** were made without a plate. Take their materials and light, not their layout.
- **TH1–TH4, TH8, TH9, TD1 and TF1** are evenly bright. Take their colour, planting, frost and materials, and keep deeper shade between the pools of light, so the towers are what glows. **TH9**'s carts stand against the drum: keep them out of the fighting lanes.
- **HW1** to **HW3** are brighter than the passage should be: low, dim and quiet comes first. **HW1**'s cart must leave the full width clear to run through.
- **PH3** has an extra rear hatch, and **GH1** an extra service door high on the back wall. Neither leads anywhere, so leave them out or make them plainly sealed plant access.

**Make it again if you see:** brown or wilted plants, a glass roof or sky, a view into space, vines growing on walls, bridges or water pipes, vines that look limp, bare or stringy, red or orange fruit in a frozen room, people or robots, or the usual dark corridor with blue light.

## What I'll use them for

- **Room views:** shape, layout of light, colour and how dressed each area is. Sizes come from the map, so a picture that gets them slightly wrong is still useful.
- **Model sheets:** building the objects in code. The views won't agree perfectly, so I'll treat the three-quarter view as the one to follow.
- **Surfaces and leaves:** the game paints its own textures in code today. I'll either match these or use the pictures directly. Few image tools make a truly seamless tile, so expect me to fix the edges.

---

## Tower Hall

**Feel:** awe, then exposure. A huge, silent crop hall where every plant stopped at once. **Its own note:** long curtains of frozen vines hanging from the towers, with pale jade light shining through the leaves. You see it twice, so TH4 repeats TH2's camera after the water breaks loose.

### TH1. First view from the entrance

The master image. Sets the look for everything else.

```text
A vast, very tall crop hall, 84 metres long, 56 metres wide and 34 metres high, like the inside of a cathedral built as a spacecraft. Its roof is a vault of huge curved hull ribs. Cylindrical grow towers, 3.5 metres thick and between 12 and 26 metres tall, stand like giant trees on a dark drained floor, packed with frozen green crops from top to bottom. Long curtains of frozen vines hang from their trays, tier below tier, like green glass waterfalls that stopped in mid-fall. The tops of the towers fade into pale mist. Ahead, the floor drops away into a deep basin, and four of the tallest towers rise out of it. Thin overhead rails link the towers. On the far left, more rows of towers stand behind clear partition panels, so the farm seems to go on and on. A steel walkway 5 metres up runs round the walls. In the middle distance a straight, narrow bridge at the same height crosses high over the basin from the walkway on the left to a heavy pressure door on the right. The right side of the hall is a huge, smooth curved wall of quilted silver insulation: the outside of a separate sealed chamber. A large teal water pipe, 1.5 metres thick, climbs that silver wall beside the door.

Camera: a person's eye height, 1.6 metres, just inside the entrance, under the raised walkway, looking down the length of the hall and slightly up. The walkway's dark underside and one support post frame the top and left of the picture. Towers fill the middle, the bridge crosses behind them, and the silver wall curves in from the right. Wide 20 mm lens. The lit door is the brightest point.

Setting: the inside of a real, working orbital space station with gravity from rotation. It looks like an Antarctic plant-growth laboratory and a commercial vertical farm built into a spacecraft pressure hull. Everything is engineered: curved hull ring frames at regular spacing, removable wall panels with visible fasteners, cable trays, colour-coded pipe runs on brackets, equipment on bolted skids, handrails, pressure doors with thick seals. No greenhouse roof, no sky, no windows to space, no stone, no wood, no ornament, no fantasy shapes.

Look: a bright green farm that froze in one instant, eleven years ago, and has been kept dark and cold since. Sage-green enamelled panels, pale anodised aluminium, frosted translucent polycarbonate, stainless steel, matt white and teal plastic water pipes, black rubber. Copper only on cooling lines, dulled green at the joints. Clear ice and white frost collect where water and cold air would really leave them. Light: mostly dark, lit only by fixtures you can see: frosted light panels on low standby glowing pale jade through the ice, a few small rose-pink grow-light strips still on standby, and an occasional warm amber work lamp marking the way on. Mood: silent, beautiful, tense. Avoid the usual dark grey sci-fi corridor with blue-teal light.

Plants: flash-frozen while healthy, in two layers. Leafy crops stand upright and full-leaved in the tower trays. Vining crops (runner beans, peas, cucumbers and sweet potato) spill over the tray edges and hang down the towers in long, graceful curtains, 2 to 6 metres long. The curtains overlap at different lengths, thick with heart-shaped leaves at the top and thinning to single fine strands, curled tendrils, slim green pods and small white blossoms at the tips. Some were caught mid-sway. Every plant is clearly green, bottle green to blue-green, sealed in thin clear ice with white frost along the leaf edges, as if cast in glass, and pale jade light glows through the hanging leaves. The vines hang only from the tower trays, in the gaps between the tower rails, so the rails and hoops still show, and their tips end above head height. None grow on the walls, roof, bridge, overhead rails or water pipes. Not brown, black, limp, bare, dead or overgrown. No red or orange fruit.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### TH2. Crossing the bridge

The room's best view, and the goal.

```text
On a straight steel bridge, 3.5 metres wide and 24 metres long, crossing 13 metres above the bottom of a deep basin in a vast frozen crop hall 34 metres high. Open grating underfoot, solid handrails. Grow towers stand close on both sides. They rise from the basin floor far below, pass you, and climb another 20 metres into pale mist, packed with frozen green crops all the way. Long frozen vines hang from their trays on both sides, above you and below you, framing the way ahead like tall green glass curtains without touching the bridge. Ahead, the bridge meets a small landing at a thick round-cornered pressure door set in a huge curved wall of quilted silver insulation. Beside the door a 1.5 metre teal water pipe climbs the wall with a tall, narrow glass level gauge, full of water and softly lit.

Camera: eye height, 1.6 metres above the deck, standing at the start of the bridge and looking straight along it at the door. Symmetrical composition. The basin floor is visible far below through the grating and past the rails, and huge curved hull ribs arch high overhead. 20 mm lens.

Setting: the inside of a real, working orbital space station with gravity from rotation. It looks like an Antarctic plant-growth laboratory and a commercial vertical farm built into a spacecraft pressure hull. Everything is engineered: curved hull ring frames at regular spacing, removable wall panels with visible fasteners, cable trays, colour-coded pipe runs on brackets, equipment on bolted skids, handrails, pressure doors with thick seals. No greenhouse roof, no sky, no windows to space, no stone, no wood, no ornament, no fantasy shapes.

Look: a bright green farm that froze in one instant, eleven years ago, and has been kept dark and cold since. Sage-green enamelled panels, pale anodised aluminium, frosted translucent polycarbonate, stainless steel, matt white and teal plastic water pipes, black rubber. Copper only on cooling lines, dulled green at the joints. Clear ice and white frost collect where water and cold air would really leave them. Light: mostly dark, lit only by fixtures you can see: frosted light panels on low standby glowing pale jade through the ice, a few small rose-pink grow-light strips still on standby, and an occasional warm amber work lamp marking the way on. Mood: silent, beautiful, tense. Avoid the usual dark grey sci-fi corridor with blue-teal light.

Plants: flash-frozen while healthy, in two layers. Leafy crops stand upright and full-leaved in the tower trays. Vining crops (runner beans, peas, cucumbers and sweet potato) spill over the tray edges and hang down the towers in long, graceful curtains, 2 to 6 metres long. The curtains overlap at different lengths, thick with heart-shaped leaves at the top and thinning to single fine strands, curled tendrils, slim green pods and small white blossoms at the tips. Some were caught mid-sway. Every plant is clearly green, bottle green to blue-green, sealed in thin clear ice with white frost along the leaf edges, as if cast in glass, and pale jade light glows through the hanging leaves. The vines hang only from the tower trays, in the gaps between the tower rails, so the rails and hoops still show, and their tips end above head height. None grow on the walls, roof, bridge, overhead rails or water pipes. Not brown, black, limp, bare, dead or overgrown. No red or orange fruit.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### TH3. Under the floor

The low route through the drained channel.

```text
A long drained water channel sunk 3 metres below the floor of a crop hall. It is about 4 metres wide, with a sloped moulded bottom, a shallow ribbon of clear ice along the centre, drain grilles, and stainless return pipes along one wall. Sections of steel grating cover it overhead, and pale jade light falls through in bars, showing the bases of tall grow towers above. A short ramp leads up and out at the far end, marked by one amber work lamp.

Camera: eye height, 1.6 metres above the channel bottom, looking along its length toward the ramp. 22 mm lens. The space is low and tight but clearly open enough to run through.

Setting: the inside of a real, working orbital space station with gravity from rotation. It looks like an Antarctic plant-growth laboratory and a commercial vertical farm built into a spacecraft pressure hull. Everything is engineered: curved hull ring frames at regular spacing, removable wall panels with visible fasteners, cable trays, colour-coded pipe runs on brackets, equipment on bolted skids, handrails, pressure doors with thick seals. No greenhouse roof, no sky, no windows to space, no stone, no wood, no ornament, no fantasy shapes.

Look: a bright green farm that froze in one instant, eleven years ago, and has been kept dark and cold since. Sage-green enamelled panels, pale anodised aluminium, frosted translucent polycarbonate, stainless steel, matt white and teal plastic water pipes, black rubber. Copper only on cooling lines, dulled green at the joints. Clear ice and white frost collect where water and cold air would really leave them. Light: mostly dark, lit only by fixtures you can see: frosted light panels on low standby glowing pale jade through the ice, a few small rose-pink grow-light strips still on standby, and an occasional warm amber work lamp marking the way on. Mood: silent, beautiful, tense. Avoid the usual dark grey sci-fi corridor with blue-teal light.

Plants: none down here; only the frozen green crops and hanging vines on the towers, seen through the grating above.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### TH4. The same bridge, during the last fight

Attach TH2 and ask for the same camera.

```text
The same bridge, towers, silver wall and door as the reference image, changed. The basin below is now part filled with clear green ice, like a rink, with the towers frozen into it and a thin sheet of water still spreading across the top. New icicles hang from the bridge and rails, and waist-deep white fog lies on the floor around the basin. Frost has climbed the towers, and the hanging vines are whiter and heavier, with a new icicle at the tip of every strand. The glass level gauge beside the door is nearly empty. Amber warning lamps near the door are lit.

Camera: exactly the same position, direction and lens as the reference image of the bridge.

Setting: the inside of a real, working orbital space station with gravity from rotation. It looks like an Antarctic plant-growth laboratory and a commercial vertical farm built into a spacecraft pressure hull. Everything is engineered: curved hull ring frames at regular spacing, removable wall panels with visible fasteners, cable trays, colour-coded pipe runs on brackets, equipment on bolted skids, handrails, pressure doors with thick seals. No greenhouse roof, no sky, no windows to space, no stone, no wood, no ornament, no fantasy shapes.

Look: a bright green farm that froze in one instant, eleven years ago, and has been kept dark and cold since. Sage-green enamelled panels, pale anodised aluminium, frosted translucent polycarbonate, stainless steel, matt white and teal plastic water pipes, black rubber. Copper only on cooling lines, dulled green at the joints. Clear ice and white frost collect where water and cold air would really leave them. Light: mostly dark, lit only by fixtures you can see: frosted light panels on low standby glowing pale jade through the ice, a few small rose-pink grow-light strips still on standby, and an occasional warm amber work lamp marking the way on. Mood: silent, beautiful, tense. Avoid the usual dark grey sci-fi corridor with blue-teal light.

Plants: flash-frozen while healthy, in two layers. Leafy crops stand upright and full-leaved in the tower trays. Vining crops (runner beans, peas, cucumbers and sweet potato) spill over the tray edges and hang down the towers in long, graceful curtains, 2 to 6 metres long. The curtains overlap at different lengths, thick with heart-shaped leaves at the top and thinning to single fine strands, curled tendrils, slim green pods and small white blossoms at the tips. Some were caught mid-sway. Every plant is clearly green, bottle green to blue-green, sealed in thin clear ice with white frost along the leaf edges, as if cast in glass, and pale jade light glows through the hanging leaves. The vines hang only from the tower trays, in the gaps between the tower rails, so the rails and hoops still show, and their tips end above head height. None grow on the walls, roof, bridge, overhead rails or water pipes. Not brown, black, limp, bare, dead or overgrown. No red or orange fruit.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### TH8. The basin, looking up

The bottom of the pit under the bridge.

```text
At the bottom of a deep drained basin, about 26 metres across and 8 metres deep, in the middle of a vast frozen crop hall. Four cylindrical grow towers, 3.5 metres thick, stand on the basin floor and rise past its edge, past a narrow steel bridge 13 metres overhead, and on up more than 20 metres into pale mist, packed with frozen green crops all the way. Seen from below, curtains of frozen vines hang from tray after tray, lit from behind so that every leaf, tendril and pod glows jade through the ice. High above the mist are the huge curved ribs of the hall's roof. The basin walls are pale moulded panels with mineral tide marks, drain grilles and pipe mouths. Straight ramps climb the walls on the left and right. A thin sheet of clear ice covers the floor.

Camera: eye height, 1.6 metres, standing near the middle of the basin floor, looking steeply up between the towers at the underside of the bridge. 18 mm lens. The strong sense of height is the subject.

Setting: the inside of a real, working orbital space station with gravity from rotation. It looks like an Antarctic plant-growth laboratory and a commercial vertical farm built into a spacecraft pressure hull. Everything is engineered: curved hull ring frames at regular spacing, removable wall panels with visible fasteners, cable trays, colour-coded pipe runs on brackets, equipment on bolted skids, handrails, pressure doors with thick seals. No greenhouse roof, no sky, no windows to space, no stone, no wood, no ornament, no fantasy shapes.

Look: a bright green farm that froze in one instant, eleven years ago, and has been kept dark and cold since. Sage-green enamelled panels, pale anodised aluminium, frosted translucent polycarbonate, stainless steel, matt white and teal plastic water pipes, black rubber. Copper only on cooling lines, dulled green at the joints. Clear ice and white frost collect where water and cold air would really leave them. Light: mostly dark, lit only by fixtures you can see: frosted light panels on low standby glowing pale jade through the ice, a few small rose-pink grow-light strips still on standby, and an occasional warm amber work lamp marking the way on. Mood: silent, beautiful, tense. Avoid the usual dark grey sci-fi corridor with blue-teal light.

Plants: flash-frozen while healthy, in two layers. Leafy crops stand upright and full-leaved in the tower trays. Vining crops (runner beans, peas, cucumbers and sweet potato) spill over the tray edges and hang down the towers in long, graceful curtains, 2 to 6 metres long. The curtains overlap at different lengths, thick with heart-shaped leaves at the top and thinning to single fine strands, curled tendrils, slim green pods and small white blossoms at the tips. Some were caught mid-sway. Every plant is clearly green, bottle green to blue-green, sealed in thin clear ice with white frost along the leaf edges, as if cast in glass, and pale jade light glows through the hanging leaves. The vines hang only from the tower trays, in the gaps between the tower rails, so the rails and hoops still show, and their tips end above head height. None grow on the walls, roof, bridge, overhead rails or water pipes. Not brown, black, limp, bare, dead or overgrown. No red or orange fruit.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Keep the camera upright with no sideways roll, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### TH5. Grow tower

The most repeated object in the room.

```text
A cylindrical hydroponic grow tower, 12 metres tall and 3.5 metres thick, built from identical stacked sections so it can be made taller, shown in four views: front, top, a three-quarter view of the whole tower, and a close-up of one 2 metre section. A central stainless pipe feeds stacked rings of removable white planting trays. Each ring holds rows of plant pockets. Sturdy exposed vertical rails and horizontal hoops surround the trays so a maintenance robot can climb and swing from them. Small mist nozzles, a drip tray and pump base at the bottom, a bearing and cable feed at the top. About half the pockets hold crops: lettuce, kale, basil and strawberries, flash-frozen while healthy, still upright and bottle green under thin clear ice and white frost. From every third ring of trays, vining crops (runner beans, peas, cucumbers and sweet potato) spill over the tray edge and hang down in layered curtains 2 to 4 metres long, thick with leaves at the top and thinning to fine strands, curled tendrils, green pods and small white blossoms, frozen in the same clear ice. The vines hang in the gaps between the vertical rails, so every rail and hoop stays clear to grip, and they cover about half of the tower so its construction still shows. The close-up shows a vine rooted in its pocket and falling over the edge of the tray. No ripe or red fruit. Short icicles hang under the trays.

Style: photorealistic model reference sheet for a 3D artist. Plain mid-grey background, soft even light, no dramatic shadows, no scene. The same object in every view, matching in proportion and detail. Show construction clearly: panel seams, bolts, welds, hinges, brackets, hoses, wear at the points people touch. It belongs on a real space station: compact, serviceable, bolted down. Format: 16:9, highest resolution. No readable words, labels, dimension lines or watermark.
```

### TH6. Garden door, pipe and gauge

The level's most important door.

```text
A heavy sliding pressure door, 3 metres wide and 3 metres high, with rounded corners, set into a curved wall of quilted silver insulation. Shown in three views: straight front, three-quarter, and a close-up of the frame. Thick black seals, a small blank status lamp, and a small round service port beside it sized for a football-sized drone. Next to the door, a teal water pipe 1.5 metres thick, with flanges and wall brackets, and a tall glass level gauge in a stainless guard.

Style: photorealistic model reference sheet for a 3D artist. Plain mid-grey background, soft even light, no dramatic shadows, no scene. The same object in every view, matching in proportion and detail. Show construction clearly: panel seams, bolts, welds, hinges, brackets, hoses, wear at the points people touch. It belongs on a real space station: compact, serviceable, bolted down. Format: 16:9, highest resolution. No readable words, labels, dimension lines or watermark.
```

### TH7. Walkway, bridge and stair parts

Parts to build the routes from.

```text
A kit of matching walkway parts, laid out separately: one straight walkway section with grating, one bridge section, one stair flight about 5 metres high, one handrail length, one support post with a wall bracket, and one corner piece. Pale anodised aluminium and sage-green enamelled steel, black rubber edge strips, light frost on upward faces.

Style: photorealistic model reference sheet for a 3D artist. Plain mid-grey background, soft even light, no dramatic shadows, no scene. The same object in every view, matching in proportion and detail. Show construction clearly: panel seams, bolts, welds, hinges, brackets, hoses, wear at the points people touch. It belongs on a real space station: compact, serviceable, bolted down. Format: 16:9, highest resolution. No readable words, labels, dimension lines or watermark.
```

### The upgrade: plates for TH1–TH4, TH8 and six new views

The first TH pictures set the look but were made from text, so they don't fit the room as built. The second set is painted over plates like every other room, and replaces all of the first, whose pictures also disagreed with each other (Chris, 2026-12-22).

**One master, then the rest.** Make TH2 first. Attach it as the style picture to every other view, so these things look the same in all of them:

- **Towers:** ringed white trays with black bands, pale jade panels glowing between them, slim dark guard rails outside, dense frozen crops and long vine curtains, small rose-pink strips at the crown only.
- **Hull walls and basin walls:** sage-green enamelled panels with pale metal ring frames. Not grey.
- **The drum wall:** quilted silver, every pad crinkled differently, frost along the seams. Not a repeated tile.
- **The garden door** is cream with rounded corners under a warm amber lamp. **The main** is one fat teal pipe with a sight glass.
- **Floor:** dark deck plate in zones with a cart rail, drains and thin clear ice.
- **Light:** jade from the towers, cold white from a few fixtures, amber only where the way on is.

### TH9. The floor, beside a tower

```text
A person stands on the main floor of a vast frozen crop hall, right beside the foot of a cylindrical grow tower 3.5 metres thick. The tower fills the left of the picture: a ringed white tray packed with frozen leafy crops, more tiers above, a pale jade glow shining out through ice and leaves from between the trays, long frozen vines hanging in thick curtains, icicles on the rims. To the right, the floor runs past the edge of a deep basin to a huge curved wall of quilted silver insulation, each pad a different crinkle, held by hull frames with frost gathered along the seams. High on that wall a heavy round-cornered pressure door is lit warm amber, at the end of a bridge, with a big teal water pipe beside it. The floor is dark wet-looking deck plate in zones, with drain gratings, a cart rail, hose reels, crop trolleys and crates parked where people left them, thin ice in the low places.

Camera: exactly the plate's.

Setting: the inside of a real, working orbital space station with gravity from rotation. It looks like an Antarctic plant-growth laboratory and a commercial vertical farm built into a spacecraft pressure hull. Everything is engineered: curved hull ring frames at regular spacing, removable wall panels with visible fasteners, cable trays, colour-coded pipe runs on brackets, equipment on bolted skids, handrails, pressure doors with thick seals. No greenhouse roof, no sky, no windows to space, no stone, no wood, no ornament, no fantasy shapes.

Look: a bright green farm that froze in one instant, eleven years ago, and has been kept dark and cold since. Sage-green enamelled panels, pale anodised aluminium, frosted translucent polycarbonate, stainless steel, matt white and teal plastic water pipes, black rubber. Copper only on cooling lines, dulled green at the joints. Clear ice and white frost collect where water and cold air would really leave them. Light: mostly dark, lit only by fixtures you can see: frosted light panels on low standby glowing pale jade through the ice, a few small rose-pink grow-light strips still on standby, and an occasional warm amber work lamp marking the way on. Mood: silent, beautiful, tense. Avoid the usual dark grey sci-fi corridor with blue-teal light.

Plants: flash-frozen while healthy, in two layers. Leafy crops stand upright and full-leaved in the tower trays. Vining crops (runner beans, peas, cucumbers and sweet potato) spill over the tray edges and hang down the towers in long, graceful curtains, 2 to 6 metres long. The curtains overlap at different lengths, thick with heart-shaped leaves at the top and thinning to single fine strands, curled tendrils, slim green pods and small white blossoms at the tips. Some were caught mid-sway. Every plant is clearly green, bottle green to blue-green, sealed in thin clear ice with white frost along the leaf edges, as if cast in glass, and pale jade light glows through the hanging leaves. The vines hang only from the tower trays, in the gaps between the tower rails, so the rails and hoops still show, and their tips end above head height. None grow on the walls, roof, bridge, overhead rails or water pipes. Not brown, black, limp, bare, dead or overgrown. No red or orange fruit.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### TD1. The tending deck, down into the basin

```text
From a steel walkway five metres above the floor, looking down across a vast frozen crop hall. Four cylindrical grow towers rise out of a deep square basin below the walkway, so their feet are far beneath and their tops far above. Every tower is wrapped in frozen green crops and long hanging vine curtains, glowing pale jade from inside. Stairs and ramps lead down into the basin. Left, the curved quilted silver wall with its amber-lit door. Behind, more towers fading into pale mist under curved hull ribs. The walkway has frosted handrails, a cable tray, small lamps low on the posts, and icicles hanging from its edge.

Camera: exactly the plate's.

Setting: the inside of a real, working orbital space station with gravity from rotation. It looks like an Antarctic plant-growth laboratory and a commercial vertical farm built into a spacecraft pressure hull. Everything is engineered: curved hull ring frames at regular spacing, removable wall panels with visible fasteners, cable trays, colour-coded pipe runs on brackets, equipment on bolted skids, handrails, pressure doors with thick seals. No greenhouse roof, no sky, no windows to space, no stone, no wood, no ornament, no fantasy shapes.

Look: a bright green farm that froze in one instant, eleven years ago, and has been kept dark and cold since. Sage-green enamelled panels, pale anodised aluminium, frosted translucent polycarbonate, stainless steel, matt white and teal plastic water pipes, black rubber. Copper only on cooling lines, dulled green at the joints. Clear ice and white frost collect where water and cold air would really leave them. Light: mostly dark, lit only by fixtures you can see: frosted light panels on low standby glowing pale jade through the ice, a few small rose-pink grow-light strips still on standby, and an occasional warm amber work lamp marking the way on. Mood: silent, beautiful, tense. Avoid the usual dark grey sci-fi corridor with blue-teal light.

Plants: flash-frozen while healthy, in two layers. Leafy crops stand upright and full-leaved in the tower trays. Vining crops (runner beans, peas, cucumbers and sweet potato) spill over the tray edges and hang down the towers in long, graceful curtains, 2 to 6 metres long. The curtains overlap at different lengths, thick with heart-shaped leaves at the top and thinning to single fine strands, curled tendrils, slim green pods and small white blossoms at the tips. Some were caught mid-sway. Every plant is clearly green, bottle green to blue-green, sealed in thin clear ice with white frost along the leaf edges, as if cast in glass, and pale jade light glows through the hanging leaves. The vines hang only from the tower trays, in the gaps between the tower rails, so the rails and hoops still show, and their tips end above head height. None grow on the walls, roof, bridge, overhead rails or water pipes. Not brown, black, limp, bare, dead or overgrown. No red or orange fruit.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### TF1. The lane under the deck

```text
A long straight service lane on the main floor of a vast frozen crop hall, running away under a raised steel walkway. Left: a sage-green panelled wall with pipe runs, cable trays, valve boxes, pressure cabinets and clear partition panels with rows of dark frozen towers behind them. Above: the underside of the walkway, real beams and gratings with pipes and work lamps slung beneath. Right: the open hall, a great grow tower glowing pale jade through its frozen vines, and others beyond it. The floor changes from plank-like deck plate to steel plate to grating, with a frosted drain channel and a cart rail along it.

Camera: exactly the plate's.

Setting: the inside of a real, working orbital space station with gravity from rotation. It looks like an Antarctic plant-growth laboratory and a commercial vertical farm built into a spacecraft pressure hull. Everything is engineered: curved hull ring frames at regular spacing, removable wall panels with visible fasteners, cable trays, colour-coded pipe runs on brackets, equipment on bolted skids, handrails, pressure doors with thick seals. No greenhouse roof, no sky, no windows to space, no stone, no wood, no ornament, no fantasy shapes.

Look: a bright green farm that froze in one instant, eleven years ago, and has been kept dark and cold since. Sage-green enamelled panels, pale anodised aluminium, frosted translucent polycarbonate, stainless steel, matt white and teal plastic water pipes, black rubber. Copper only on cooling lines, dulled green at the joints. Clear ice and white frost collect where water and cold air would really leave them. Light: mostly dark, lit only by fixtures you can see: frosted light panels on low standby glowing pale jade through the ice, a few small rose-pink grow-light strips still on standby, and an occasional warm amber work lamp marking the way on. Mood: silent, beautiful, tense. Avoid the usual dark grey sci-fi corridor with blue-teal light.

Plants: flash-frozen while healthy, in two layers. Leafy crops stand upright and full-leaved in the tower trays. Vining crops (runner beans, peas, cucumbers and sweet potato) spill over the tray edges and hang down the towers in long, graceful curtains, 2 to 6 metres long. The curtains overlap at different lengths, thick with heart-shaped leaves at the top and thinning to single fine strands, curled tendrils, slim green pods and small white blossoms at the tips. Some were caught mid-sway. Every plant is clearly green, bottle green to blue-green, sealed in thin clear ice with white frost along the leaf edges, as if cast in glass, and pale jade light glows through the hanging leaves. The vines hang only from the tower trays, in the gaps between the tower rails, so the rails and hoops still show, and their tips end above head height. None grow on the walls, roof, bridge, overhead rails or water pipes. Not brown, black, limp, bare, dead or overgrown. No red or orange fruit.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### HW1. The passage, from the nursery door

```text
The start of a low, narrow, dim service passage, seen from inside an open pressure door. Warm amber light from the room behind falls in and fades softly along the first panels. The passage goes a few metres to a wall and turns left. Low ceiling, about three metres, crowded with real pipes, cable trays and one caged lamp; the pipes come through the bulkhead above the door in sealed collars and lead the eye round the corner. Walls: sage-green removable liner panels above, pale padded bumpers below, with a cart bumper rail, fasteners, small signs and an open access hatch. Floor: deck plate with a recessed cart rail and a parked crop cart. First frost on the pipes.

Camera: exactly the plate's.

Setting: the inside of a real, working orbital space station with gravity from rotation. It looks like an Antarctic plant-growth laboratory and a commercial vertical farm built into a spacecraft pressure hull. Everything is engineered: curved hull ring frames at regular spacing, removable wall panels with visible fasteners, cable trays, colour-coded pipe runs on brackets, equipment on bolted skids, handrails, pressure doors with thick seals. No greenhouse roof, no sky, no windows to space, no stone, no wood, no ornament, no fantasy shapes.

Look: a bright green farm that froze in one instant, eleven years ago, and has been kept dark and cold since. Sage-green enamelled panels, pale anodised aluminium, frosted translucent polycarbonate, stainless steel, matt white and teal plastic water pipes, black rubber. Copper only on cooling lines, dulled green at the joints. Clear ice and white frost collect where water and cold air would really leave them. Light: mostly dark, lit only by fixtures you can see: frosted light panels on low standby glowing pale jade through the ice, a few small rose-pink grow-light strips still on standby, and an occasional warm amber work lamp marking the way on. Mood: silent, beautiful, tense. Avoid the usual dark grey sci-fi corridor with blue-teal light.

Plants: flash-frozen while healthy, in two layers. Leafy crops stand upright and full-leaved in the tower trays. Vining crops (runner beans, peas, cucumbers and sweet potato) spill over the tray edges and hang down the towers in long, graceful curtains, 2 to 6 metres long. The curtains overlap at different lengths, thick with heart-shaped leaves at the top and thinning to single fine strands, curled tendrils, slim green pods and small white blossoms at the tips. Some were caught mid-sway. Every plant is clearly green, bottle green to blue-green, sealed in thin clear ice with white frost along the leaf edges, as if cast in glass, and pale jade light glows through the hanging leaves. The vines hang only from the tower trays, in the gaps between the tower rails, so the rails and hoops still show, and their tips end above head height. None grow on the walls, roof, bridge, overhead rails or water pipes. Not brown, black, limp, bare, dead or overgrown. No red or orange fruit.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### HW2. The passage, its long leg

```text
A low, narrow, dim service passage about twelve metres long, running straight to a dead-end wall where it turns right. It gets colder as it goes: near the camera bare metal and sage-green panels, further on white frost creeping along the pipes and panel seams, icicles on the joints, ice on the floor by a drain. The ceiling is low and full: insulated pipes, copper cooling lines, cable trays, hull frames at regular spacing, two caged lamps, one of them dead. A recessed cart rail leads down the middle of the floor. At the far end a cold, pale jade light spills round the corner from something very large and unseen. Quiet, close and a little frightening.

Camera: exactly the plate's.

Setting: the inside of a real, working orbital space station with gravity from rotation. It looks like an Antarctic plant-growth laboratory and a commercial vertical farm built into a spacecraft pressure hull. Everything is engineered: curved hull ring frames at regular spacing, removable wall panels with visible fasteners, cable trays, colour-coded pipe runs on brackets, equipment on bolted skids, handrails, pressure doors with thick seals. No greenhouse roof, no sky, no windows to space, no stone, no wood, no ornament, no fantasy shapes.

Look: a bright green farm that froze in one instant, eleven years ago, and has been kept dark and cold since. Sage-green enamelled panels, pale anodised aluminium, frosted translucent polycarbonate, stainless steel, matt white and teal plastic water pipes, black rubber. Copper only on cooling lines, dulled green at the joints. Clear ice and white frost collect where water and cold air would really leave them. Light: mostly dark, lit only by fixtures you can see: frosted light panels on low standby glowing pale jade through the ice, a few small rose-pink grow-light strips still on standby, and an occasional warm amber work lamp marking the way on. Mood: silent, beautiful, tense. Avoid the usual dark grey sci-fi corridor with blue-teal light.

Plants: flash-frozen while healthy, in two layers. Leafy crops stand upright and full-leaved in the tower trays. Vining crops (runner beans, peas, cucumbers and sweet potato) spill over the tray edges and hang down the towers in long, graceful curtains, 2 to 6 metres long. The curtains overlap at different lengths, thick with heart-shaped leaves at the top and thinning to single fine strands, curled tendrils, slim green pods and small white blossoms at the tips. Some were caught mid-sway. Every plant is clearly green, bottle green to blue-green, sealed in thin clear ice with white frost along the leaf edges, as if cast in glass, and pale jade light glows through the hanging leaves. The vines hang only from the tower trays, in the gaps between the tower rails, so the rails and hoops still show, and their tips end above head height. None grow on the walls, roof, bridge, overhead rails or water pipes. Not brown, black, limp, bare, dead or overgrown. No red or orange fruit.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### HW3. The passage, its last corner

```text
The last corner of a low dark service passage, where it opens under a raised walkway into a vast frozen hall. The near half is close and dim: a thick frosted door frame with rubber seals and warning stripes, pipes passing overhead through collars, frost thick on every edge, a cart rail in the floor leading out. Through the opening, far brighter than the passage: the foot of a stair, dark wet floor, and the lower tiers of great cylindrical towers wrapped in frozen green vines, glowing pale jade, their tops hidden by the walkway above.

Camera: exactly the plate's.

Setting: the inside of a real, working orbital space station with gravity from rotation. It looks like an Antarctic plant-growth laboratory and a commercial vertical farm built into a spacecraft pressure hull. Everything is engineered: curved hull ring frames at regular spacing, removable wall panels with visible fasteners, cable trays, colour-coded pipe runs on brackets, equipment on bolted skids, handrails, pressure doors with thick seals. No greenhouse roof, no sky, no windows to space, no stone, no wood, no ornament, no fantasy shapes.

Look: a bright green farm that froze in one instant, eleven years ago, and has been kept dark and cold since. Sage-green enamelled panels, pale anodised aluminium, frosted translucent polycarbonate, stainless steel, matt white and teal plastic water pipes, black rubber. Copper only on cooling lines, dulled green at the joints. Clear ice and white frost collect where water and cold air would really leave them. Light: mostly dark, lit only by fixtures you can see: frosted light panels on low standby glowing pale jade through the ice, a few small rose-pink grow-light strips still on standby, and an occasional warm amber work lamp marking the way on. Mood: silent, beautiful, tense. Avoid the usual dark grey sci-fi corridor with blue-teal light.

Plants: flash-frozen while healthy, in two layers. Leafy crops stand upright and full-leaved in the tower trays. Vining crops (runner beans, peas, cucumbers and sweet potato) spill over the tray edges and hang down the towers in long, graceful curtains, 2 to 6 metres long. The curtains overlap at different lengths, thick with heart-shaped leaves at the top and thinning to single fine strands, curled tendrils, slim green pods and small white blossoms at the tips. Some were caught mid-sway. Every plant is clearly green, bottle green to blue-green, sealed in thin clear ice with white frost along the leaf edges, as if cast in glass, and pale jade light glows through the hanging leaves. The vines hang only from the tower trays, in the gaps between the tower rails, so the rails and hoops still show, and their tips end above head height. None grow on the walls, roof, bridge, overhead rails or water pipes. Not brown, black, limp, bare, dead or overgrown. No red or orange fruit.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

## Header Stair

**Feel:** a breath between two enormous rooms. **Its own note:** the plumbing that feeds the whole deck, close enough to touch.

### HS1. The lull

```text
A service passage 5 metres wide between two huge halls, inside the pipe-header compartment of an orbital farm. Along both walls run the main water headers of the whole deck: banks of large matt-white and teal pipes on cast saddles, with flanges, isolation valves, small sight gauges and tagged branch lines that turn up through sealed collars. Above the pipes the walls lean inward as curved hull ring frames with removable sage-green enamel panels between them, and the ceiling is stepped: a lower centre spine of cable trays, a duct with frosted grilles, and raised coffers between the frames. The floor is a walkway of ribbed plank and fitted grating with a shallow drained trough under it, rubber matting where people stood, and steel trim at every joint. Clear icicles hang from flange undersides and a thin glaze has run down the coldest pipe and frozen on the floor edge, leaving the middle dry. A live instrument screen in a rugged case is mounted on the left wall.

Camera: as the attached plate. The far end is where the passage bends, lit from round the corner by a warm amber work lamp: the way on.

Setting: the inside of a real, working orbital space station with gravity from rotation. It looks like an Antarctic plant-growth laboratory and a commercial vertical farm built into a spacecraft pressure hull. Everything is engineered: curved hull ring frames at regular spacing, removable wall panels with visible fasteners, cable trays, colour-coded pipe runs on brackets, equipment on bolted skids, handrails, pressure doors with thick seals. No greenhouse roof, no sky, no windows to space, no stone, no wood, no ornament, no fantasy shapes.

Look: a bright green farm that froze in one instant, eleven years ago, and has been kept dark and cold since. Sage-green enamelled panels, pale anodised aluminium, frosted translucent polycarbonate, stainless steel, matt white and teal plastic water pipes, black rubber. Copper only on cooling lines, dulled green at the joints. Clear ice and white frost collect where water and cold air would really leave them. Light: mostly dark, lit only by fixtures you can see: frosted light panels on low standby glowing pale jade through the ice, a few small rose-pink grow-light strips still on standby, and an occasional warm amber work lamp marking the way on. Mood: silent, beautiful, tense. Avoid the usual dark grey sci-fi corridor with blue-teal light.

Plants: none.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

## Pump Hall

**Feel:** a frozen lake in a machine room. Wide open, with nowhere to hide. **Its own note:** deep bottle-green ice and massive pale pumps.

### PH1. View from the high entrance

The whole arena at a glance.

```text
A pump hall about 50 metres wide, 65 metres long and 18 metres high. An oval water basin, 27 by 38 metres, fills the middle, frozen solid into deep green, slightly clear ice. White plastic crop rafts with frozen green lettuces are locked into the surface at slight angles. A round equipment island, 9 metres across, sits in the centre of the ice with one large hand-turned valve wheel on it, lit by an amber lamp. A wide deck runs all the way round the basin. Three giant vertical water pumps, each about 9 metres tall, stand along the left wall with thick pipes running overhead.

Camera: on a landing 5 metres above the deck at one end of the hall, eye height, looking down the length of the basin to the far wall. The stair down starts at the bottom of the picture. 20 mm lens. The lit valve in the centre is the focus.

Setting: the inside of a real, working orbital space station with gravity from rotation. It looks like an Antarctic plant-growth laboratory and a commercial vertical farm built into a spacecraft pressure hull. Everything is engineered: curved hull ring frames at regular spacing, removable wall panels with visible fasteners, cable trays, colour-coded pipe runs on brackets, equipment on bolted skids, handrails, pressure doors with thick seals. No greenhouse roof, no sky, no windows to space, no stone, no wood, no ornament, no fantasy shapes.

Look: a bright green farm that froze in one instant, eleven years ago, and has been kept dark and cold since. Sage-green enamelled panels, pale anodised aluminium, frosted translucent polycarbonate, stainless steel, matt white and teal plastic water pipes, black rubber. Copper only on cooling lines, dulled green at the joints. Clear ice and white frost collect where water and cold air would really leave them. Light: mostly dark, lit only by fixtures you can see: frosted light panels on low standby glowing pale jade through the ice, a few small rose-pink grow-light strips still on standby, and an occasional warm amber work lamp marking the way on. Mood: silent, beautiful, tense. Avoid the usual dark grey sci-fi corridor with blue-teal light.

Plants: flash-frozen while healthy. Still upright, full-leaved and clearly green, bottle green to blue-green, sealed in thin clear ice with white frost along the leaf edges, as if cast in glass. Not brown, black, wilted, dead or overgrown. No vines on the walls: crops grow only in their trays and towers.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### PH2. Standing at the valve

What you see when the fight starts.

```text
On the round equipment island in the middle of a frozen green basin inside a large pump hall. In the near foreground, a waist-high red valve wheel on a stainless pipe stand. Beyond it: clear green ice with trapped white bubbles, rafts of frozen lettuces, the wide deck, and giant pale pumps against the wall. On one side, an area of ice about 12 metres wide is paler and cracked, with support struts just visible underneath. Three capped pipe openings, each about 60 centimetres wide, face the basin from the walls.

Camera: eye height, 1.6 metres, standing at the valve and looking across the ice toward the pumps, with the cracked area on the right. 20 mm lens.

Setting: the inside of a real, working orbital space station with gravity from rotation. It looks like an Antarctic plant-growth laboratory and a commercial vertical farm built into a spacecraft pressure hull. Everything is engineered: curved hull ring frames at regular spacing, removable wall panels with visible fasteners, cable trays, colour-coded pipe runs on brackets, equipment on bolted skids, handrails, pressure doors with thick seals. No greenhouse roof, no sky, no windows to space, no stone, no wood, no ornament, no fantasy shapes.

Look: a bright green farm that froze in one instant, eleven years ago, and has been kept dark and cold since. Sage-green enamelled panels, pale anodised aluminium, frosted translucent polycarbonate, stainless steel, matt white and teal plastic water pipes, black rubber. Copper only on cooling lines, dulled green at the joints. Clear ice and white frost collect where water and cold air would really leave them. Light: mostly dark, lit only by fixtures you can see: frosted light panels on low standby glowing pale jade through the ice, a few small rose-pink grow-light strips still on standby, and an occasional warm amber work lamp marking the way on. Mood: silent, beautiful, tense. Avoid the usual dark grey sci-fi corridor with blue-teal light.

Plants: flash-frozen while healthy. Still upright, full-leaved and clearly green, bottle green to blue-green, sealed in thin clear ice with white frost along the leaf edges, as if cast in glass. Not brown, black, wilted, dead or overgrown. No vines on the walls: crops grow only in their trays and towers.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### PH3. Below the ice

The lower level you fall into.

```text
A maintenance level under a frozen water basin, about 3 metres high. The ceiling is the underside of thick green ice, glowing softly and showing the dark shapes of crop rafts above, held by a grid of slim stainless struts. One section has broken through, leaving a jagged bright opening with slabs of ice on the floor below. Pipes and valves line the wall. A ramp leads back up at the far side under one amber lamp.

Camera: eye height, 1.6 metres, looking across the space toward the broken opening and the ramp beyond. 20 mm lens.

Setting: the inside of a real, working orbital space station with gravity from rotation. It looks like an Antarctic plant-growth laboratory and a commercial vertical farm built into a spacecraft pressure hull. Everything is engineered: curved hull ring frames at regular spacing, removable wall panels with visible fasteners, cable trays, colour-coded pipe runs on brackets, equipment on bolted skids, handrails, pressure doors with thick seals. No greenhouse roof, no sky, no windows to space, no stone, no wood, no ornament, no fantasy shapes.

Look: a bright green farm that froze in one instant, eleven years ago, and has been kept dark and cold since. Sage-green enamelled panels, pale anodised aluminium, frosted translucent polycarbonate, stainless steel, matt white and teal plastic water pipes, black rubber. Copper only on cooling lines, dulled green at the joints. Clear ice and white frost collect where water and cold air would really leave them. Light: mostly dark, lit only by fixtures you can see: frosted light panels on low standby glowing pale jade through the ice, a few small rose-pink grow-light strips still on standby, and an occasional warm amber work lamp marking the way on. Mood: silent, beautiful, tense. Avoid the usual dark grey sci-fi corridor with blue-teal light.

Plants: none down here; only the dark shapes of crop rafts in the ice above.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### PH4. Giant water pump

Three of these define the room.

```text
A large vertical industrial water pump for a space station, about 9 metres tall, shown in front, side and three-quarter views plus a close-up of the base. A sage-green cast volute at the bottom, a pale ribbed motor housing above, thick flanged inlet and outlet pipes, a bolted skid on vibration mounts, a small service ladder and platform halfway up. Light frost on top surfaces, ice around the lower flange.

Style: photorealistic model reference sheet for a 3D artist. Plain mid-grey background, soft even light, no dramatic shadows, no scene. The same object in every view, matching in proportion and detail. Show construction clearly: panel seams, bolts, welds, hinges, brackets, hoses, wear at the points people touch. It belongs on a real space station: compact, serviceable, bolted down. Format: 16:9, highest resolution. No readable words, labels, dimension lines or watermark.
```

### PH5. Valve wheel and crop raft

The valve also appears in the Coil Vault.

```text
Two separate objects. First, a large hand-turned water valve: a red spoked wheel, 70 centimetres across, on a waist-high stainless stand with a flanged 40 centimetre pipe and a simple open-or-shut pointer, in front, side and three-quarter views. Second, a floating white plastic crop raft, 2 by 1 metres, with rows of holes holding frozen but still green lettuces, in top, side and three-quarter views, its underside showing frozen white roots.

Style: photorealistic model reference sheet for a 3D artist. Plain mid-grey background, soft even light, no dramatic shadows, no scene. The same object in every view, matching in proportion and detail. Show construction clearly: panel seams, bolts, welds, hinges, brackets, hoses, wear at the points people touch. It belongs on a real space station: compact, serviceable, bolted down. Format: 16:9, highest resolution. No readable words, labels, dimension lines or watermark.
```

## Brine Gallery

**Feel:** close, low and quiet after two enormous rooms. **Its own note:** one soft silver wall and one hard wall of pipes.

### BG1. The curved lane

The main walk.

```text
A long curving service lane, 7 metres wide and only 4 metres high. The right wall is the swelling, quilted silver insulation of a huge round chamber, bulging out overhead. The left wall is a dense, orderly stack of brine pipes, valves and cable trays. The floor is ribbed rubber over pale panels with a thin skin of frost. Low frosted light panels run along the foot of the left wall, most of them off.

Camera: eye height, 1.6 metres, in the middle of the lane, looking along the curve so the end is hidden. 22 mm lens. One amber lamp glows just out of sight round the bend.

Setting: the inside of a real, working orbital space station with gravity from rotation. It looks like an Antarctic plant-growth laboratory and a commercial vertical farm built into a spacecraft pressure hull. Everything is engineered: curved hull ring frames at regular spacing, removable wall panels with visible fasteners, cable trays, colour-coded pipe runs on brackets, equipment on bolted skids, handrails, pressure doors with thick seals. No greenhouse roof, no sky, no windows to space, no stone, no wood, no ornament, no fantasy shapes.

Look: a bright green farm that froze in one instant, eleven years ago, and has been kept dark and cold since. Sage-green enamelled panels, pale anodised aluminium, frosted translucent polycarbonate, stainless steel, matt white and teal plastic water pipes, black rubber. Copper only on cooling lines, dulled green at the joints. Clear ice and white frost collect where water and cold air would really leave them. Light: mostly dark, lit only by fixtures you can see: frosted light panels on low standby glowing pale jade through the ice, a few small rose-pink grow-light strips still on standby, and an occasional warm amber work lamp marking the way on. Mood: silent, beautiful, tense. Avoid the usual dark grey sci-fi corridor with blue-teal light.

Plants: none in this space.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### BG2. The dosing bay

A small fight, with a pipe joint to hit.

```text
A wider bay, about 18 metres across, opening off the left side of a low curving service lane. Neat rows of nutrient-dosing equipment stand on skids: small metering pumps, translucent white tanks as tall as a person with frozen green and amber liquid inside, and thin coloured tubes. A thick brine pipe crosses the bay at head height just below the ceiling, with one obvious bulging joint wrapped in heavy ice, marked by a yellow band and lit by an amber lamp.

Camera: eye height, 1.6 metres, from the lane looking into the bay. The iced pipe joint is the focus, centred in the upper half of the picture. 20 mm lens.

Setting: the inside of a real, working orbital space station with gravity from rotation. It looks like an Antarctic plant-growth laboratory and a commercial vertical farm built into a spacecraft pressure hull. Everything is engineered: curved hull ring frames at regular spacing, removable wall panels with visible fasteners, cable trays, colour-coded pipe runs on brackets, equipment on bolted skids, handrails, pressure doors with thick seals. No greenhouse roof, no sky, no windows to space, no stone, no wood, no ornament, no fantasy shapes.

Look: a bright green farm that froze in one instant, eleven years ago, and has been kept dark and cold since. Sage-green enamelled panels, pale anodised aluminium, frosted translucent polycarbonate, stainless steel, matt white and teal plastic water pipes, black rubber. Copper only on cooling lines, dulled green at the joints. Clear ice and white frost collect where water and cold air would really leave them. Light: mostly dark, lit only by fixtures you can see: frosted light panels on low standby glowing pale jade through the ice, a few small rose-pink grow-light strips still on standby, and an occasional warm amber work lamp marking the way on. Mood: silent, beautiful, tense. Avoid the usual dark grey sci-fi corridor with blue-teal light.

Plants: none in this space.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### BG3. The screen

Where SPARK stops. I'll add the number 1,472 in the game.

```text
The quiet end of a low curving service lane on a space station. A single wall-mounted status screen, about 1 metre wide, glows with a blank, soft pale light, with no text or pictures on it. Frost has crept in from the corners of the glass. Around it are pipes, a folded-down work shelf and an empty wall bracket. On the other side, quilted silver insulation catches the glow.

Camera: eye height, 1.6 metres, about 4 metres from the screen and slightly to one side, so the lane continues into darkness past it. 28 mm lens.

Setting: the inside of a real, working orbital space station with gravity from rotation. It looks like an Antarctic plant-growth laboratory and a commercial vertical farm built into a spacecraft pressure hull. Everything is engineered: curved hull ring frames at regular spacing, removable wall panels with visible fasteners, cable trays, colour-coded pipe runs on brackets, equipment on bolted skids, handrails, pressure doors with thick seals. No greenhouse roof, no sky, no windows to space, no stone, no wood, no ornament, no fantasy shapes.

Look: a bright green farm that froze in one instant, eleven years ago, and has been kept dark and cold since. Sage-green enamelled panels, pale anodised aluminium, frosted translucent polycarbonate, stainless steel, matt white and teal plastic water pipes, black rubber. Copper only on cooling lines, dulled green at the joints. Clear ice and white frost collect where water and cold air would really leave them. Light: mostly dark, lit only by fixtures you can see: frosted light panels on low standby glowing pale jade through the ice, a few small rose-pink grow-light strips still on standby, and an occasional warm amber work lamp marking the way on. Mood: silent, beautiful, tense. Avoid the usual dark grey sci-fi corridor with blue-teal light.

Plants: none in this space.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### BG4. Dosing equipment

Props for the bay.

```text
Nutrient-dosing equipment for a space-station farm, as three separate objects, each in front and three-quarter views: a skid with four small metering pumps and colour-coded tubes; a translucent white tank, 1.8 metres tall, in a stainless cage with frozen liquid inside; and a 2 metre length of thick brine pipe with one large iced flange joint and a yellow warning band.

Style: photorealistic model reference sheet for a 3D artist. Plain mid-grey background, soft even light, no dramatic shadows, no scene. The same object in every view, matching in proportion and detail. Show construction clearly: panel seams, bolts, welds, hinges, brackets, hoses, wear at the points people touch. It belongs on a real space station: compact, serviceable, bolted down. Format: 16:9, highest resolution. No readable words, labels, dimension lines or watermark.
```

## Coil Vault

**Feel:** a tall, white, hushed shaft of old ice. **Its own note:** nearly all white and silver, the palest room in the level.

### CV1. From the bottom, looking up

The climb ahead.

```text
A tall chamber about 41 by 43 metres wide and 24 metres high, where a farm's moisture is removed from the air. In the middle hang three huge vertical racks of finned metal cooling coils, completely covered in eleven years of thick white frost and long hanging ice. A walkway with handrails climbs round the walls from the bottom to a door 8 metres up. Halfway up, on a wide landing, a large red hand-turned valve wheel stands in plain sight under an amber lamp. Big round air ducts enter near the top.

Camera: eye height, 1.6 metres, on the lowest floor just inside the entrance, looking up and across the room. Slight upward view. The lit valve is in the upper middle, and the ice-covered racks fill the centre. 18 mm lens.

Setting: the inside of a real, working orbital space station with gravity from rotation. It looks like an Antarctic plant-growth laboratory and a commercial vertical farm built into a spacecraft pressure hull. Everything is engineered: curved hull ring frames at regular spacing, removable wall panels with visible fasteners, cable trays, colour-coded pipe runs on brackets, equipment on bolted skids, handrails, pressure doors with thick seals. No greenhouse roof, no sky, no windows to space, no stone, no wood, no ornament, no fantasy shapes.

Look: a bright green farm that froze in one instant, eleven years ago, and has been kept dark and cold since. Sage-green enamelled panels, pale anodised aluminium, frosted translucent polycarbonate, stainless steel, matt white and teal plastic water pipes, black rubber. Copper only on cooling lines, dulled green at the joints. Clear ice and white frost collect where water and cold air would really leave them. Light: mostly dark, lit only by fixtures you can see: frosted light panels on low standby glowing pale jade through the ice, a few small rose-pink grow-light strips still on standby, and an occasional warm amber work lamp marking the way on. Mood: silent, beautiful, tense. Avoid the usual dark grey sci-fi corridor with blue-teal light.

Plants: none in this space.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Keep the camera upright with no sideways roll, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### CV2. From the top, looking down

The same room when you arrive the other way.

```text
The same tall frost-covered chamber from above: three giant racks of iced cooling coils dropping into a deep pit, a walkway winding down round the walls, the landing with its red valve wheel and amber lamp partway down, and faint fog on the floor far below.

Camera: eye height, 1.6 metres, at the handrail on the top landing, looking down and across the room. 20 mm lens.

Setting: the inside of a real, working orbital space station with gravity from rotation. It looks like an Antarctic plant-growth laboratory and a commercial vertical farm built into a spacecraft pressure hull. Everything is engineered: curved hull ring frames at regular spacing, removable wall panels with visible fasteners, cable trays, colour-coded pipe runs on brackets, equipment on bolted skids, handrails, pressure doors with thick seals. No greenhouse roof, no sky, no windows to space, no stone, no wood, no ornament, no fantasy shapes.

Look: a bright green farm that froze in one instant, eleven years ago, and has been kept dark and cold since. Sage-green enamelled panels, pale anodised aluminium, frosted translucent polycarbonate, stainless steel, matt white and teal plastic water pipes, black rubber. Copper only on cooling lines, dulled green at the joints. Clear ice and white frost collect where water and cold air would really leave them. Light: mostly dark, lit only by fixtures you can see: frosted light panels on low standby glowing pale jade through the ice, a few small rose-pink grow-light strips still on standby, and an occasional warm amber work lamp marking the way on. Mood: silent, beautiful, tense. Avoid the usual dark grey sci-fi corridor with blue-teal light.

Plants: none in this space.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Keep the camera upright with no sideways roll, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### CV3. Coil rack

Three of these fill the room.

```text
A large hanging cooling-coil rack for drying air on a space station, about 10 metres tall and 12 metres long, shown in front, side and three-quarter views plus a close-up of one corner. Rows of finned aluminium coils and copper cooling lines in a stainless frame, with a drip gutter along the bottom. Half of the rack is clean to show its construction, and half is buried in thick white frost with hanging ice.

Style: photorealistic model reference sheet for a 3D artist. Plain mid-grey background, soft even light, no dramatic shadows, no scene. The same object in every view, matching in proportion and detail. Show construction clearly: panel seams, bolts, welds, hinges, brackets, hoses, wear at the points people touch. It belongs on a real space station: compact, serviceable, bolted down. Format: 16:9, highest resolution. No readable words, labels, dimension lines or watermark.
```

## Jacket Lane and Seed Archive

**Feel:** a breath between fights, then a small treasure room. **Its own note:** bare silver curves outside; rows of dark green drawers inside.

### JL1. Jacket Lane

A short walk with nothing happening.

```text
A curved service passage 6 metres wide and about 6 metres high, squeezed between two surfaces. On the right, a huge convex wall of quilted silver insulation. On the left, the bare inside of the station's outer hull, with deep ring frames, stringers and folded insulation blankets. One large teal drain pipe runs along the right wall at shoulder height, wet and freshly frosted. A few small light panels are spaced far apart.

Camera: eye height, 1.6 metres, looking along the curve so the far end is hidden. 22 mm lens. Simple, calm composition.

Setting: the inside of a real, working orbital space station with gravity from rotation. It looks like an Antarctic plant-growth laboratory and a commercial vertical farm built into a spacecraft pressure hull. Everything is engineered: curved hull ring frames at regular spacing, removable wall panels with visible fasteners, cable trays, colour-coded pipe runs on brackets, equipment on bolted skids, handrails, pressure doors with thick seals. No greenhouse roof, no sky, no windows to space, no stone, no wood, no ornament, no fantasy shapes.

Look: a bright green farm that froze in one instant, eleven years ago, and has been kept dark and cold since. Sage-green enamelled panels, pale anodised aluminium, frosted translucent polycarbonate, stainless steel, matt white and teal plastic water pipes, black rubber. Copper only on cooling lines, dulled green at the joints. Clear ice and white frost collect where water and cold air would really leave them. Light: mostly dark, lit only by fixtures you can see: frosted light panels on low standby glowing pale jade through the ice, a few small rose-pink grow-light strips still on standby, and an occasional warm amber work lamp marking the way on. Mood: silent, beautiful, tense. Avoid the usual dark grey sci-fi corridor with blue-teal light.

Plants: none in this space.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### SA1. Seed Archive

The optional side room.

```text
A small, cold, very dry seed vault on a space station, about 23 by 25 metres and 7 metres high, in a horseshoe shape. Every wall is covered to the ceiling with thousands of identical small sealed drawers in dark green enamelled metal with plain brushed metal handles and tiny blank label holders. The drawer racks step back in tiers like giant stairs. A narrow work table with a lens lamp stands in the middle. It is orderly and cared for, with only a light dusting of frost.

Camera: eye height, 1.6 metres, in the doorway, looking into the curve of the horseshoe. 20 mm lens. A few pale light panels shine down the drawer fronts, with one amber lamp on the table.

Setting: the inside of a real, working orbital space station with gravity from rotation. It looks like an Antarctic plant-growth laboratory and a commercial vertical farm built into a spacecraft pressure hull. Everything is engineered: curved hull ring frames at regular spacing, removable wall panels with visible fasteners, cable trays, colour-coded pipe runs on brackets, equipment on bolted skids, handrails, pressure doors with thick seals. No greenhouse roof, no sky, no windows to space, no stone, no wood, no ornament, no fantasy shapes.

Look: a bright green farm that froze in one instant, eleven years ago, and has been kept dark and cold since. Sage-green enamelled panels, pale anodised aluminium, frosted translucent polycarbonate, stainless steel, matt white and teal plastic water pipes, black rubber. Copper only on cooling lines, dulled green at the joints. Clear ice and white frost collect where water and cold air would really leave them. Light: mostly dark, lit only by fixtures you can see: frosted light panels on low standby glowing pale jade through the ice, a few small rose-pink grow-light strips still on standby, and an occasional warm amber work lamp marking the way on. Mood: silent, beautiful, tense. Avoid the usual dark grey sci-fi corridor with blue-teal light.

Plants: none in this space.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### SA2. Seed drawers

The repeated wall, and a match for SPARK's dock.

```text
A seed-storage drawer unit for a space station: a 1 metre wide, 2 metre tall block of 40 small drawers in dark green enamelled metal with brushed metal handles, blank label holders and black rubber seals. Shown straight front, in three-quarter view with two drawers open, and as a close-up of one open drawer holding rows of small sealed foil seed packets.

Style: photorealistic model reference sheet for a 3D artist. Plain mid-grey background, soft even light, no dramatic shadows, no scene. The same object in every view, matching in proportion and detail. Show construction clearly: panel seams, bolts, welds, hinges, brackets, hoses, wear at the points people touch. It belongs on a real space station: compact, serviceable, bolted down. Format: 16:9, highest resolution. No readable words, labels, dimension lines or watermark.
```

## The garden

**Feel:** relief. The only warm, living place on the station, hidden inside all that ice. **Its own note:** golden light, and moving green that hangs and spills from every level. It should look like a different world from every other picture here.

### GH1. The reveal

The most important picture after TH1.

```text
A round, warm, living garden inside a sealed chamber on a space station, 72 by 54 metres across and 24 metres high. Curved terraces of planting beds step down from where you stand to a clear round pond in the middle. From the centre of the pond one enormous teal water pipe, about 4 metres thick with ladder rungs and small platforms, rises straight up through the leaves and out through the ceiling like a tree trunk. Living vines spill over the edge of each terrace onto the one below and hang in long, loose curtains from the rails overhead, framing the pond and the pipe without hiding them. Paths of pale grating wind down between the beds. On the far left, beside the water, is a tiny workshop corner with a small warm lamp. The walls and ceiling are padded white insulation and curved hull frames, half hidden by plants and grow-light panels.

Camera: eye height, 1.6 metres, on the top terrace, 5 metres above the pond, having just stepped through the door. Looking across the whole garden, with large soft leaves and a few trailing vines close on both sides framing the view. 20 mm lens. The great pipe is slightly right of centre.

Setting: the inside of a real, working orbital space station with gravity from rotation. It looks like an Antarctic plant-growth laboratory and a commercial vertical farm built into a spacecraft pressure hull. Everything is engineered: curved hull ring frames at regular spacing, removable wall panels with visible fasteners, cable trays, colour-coded pipe runs on brackets, equipment on bolted skids, handrails, pressure doors with thick seals. No greenhouse roof, no sky, no windows to space, no stone, no wood, no ornament, no fantasy shapes.

Look: the one living room on a frozen station. Warm, humid, lush and cared for. Plants fill engineered beds, trays and trellises with overhead service rails and irrigation lines. Light: banks of grow-light panels overhead give warm golden sunlight with a faint rose tint, fading into soft green shade. Water beads on leaves and metal; light haze in the air. Plants are fresh yellow-green and full of variety: leafy greens, tomatoes and beans on strings, herbs, ferns, wheat, dwarf citrus and fig trees. Vining crops (beans, peas, cucumbers and trailing tomatoes) pour over the edges of the beds and hang from the overhead service rails in long, soft curtains of different lengths, with curling tendrils, white and yellow blossoms and ripening fruit, golden light glowing through their leaves. They are tended and trimmed: paths, rails and ladders stay clear. The calm, hopeful opposite of ice. Still clearly inside a machine, not a jungle or a park.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### GH2. SPARK's dock

Where the confession happens.

```text
A small, lovingly kept workshop corner at the edge of a pond in a warm indoor garden on a space station. A round charging cradle sized for a football-sized drone, empty, sits on a low bench under a single grow lamp. Around it, neatly hung: pruning shears, a small mister, a soil probe, a hose patched many times. Trays of seedlings at different stages, one with a blank tag. Half hidden at the back, a dented metal coffee mug and an old security badge hanging from a lanyard. Everything is worn, tidy and personal.

Camera: eye height, 1.6 metres, about 3 metres from the bench, facing it straight on. The empty cradle is in the centre, with a loose curtain of hanging bean vines and soft pond light behind. 35 mm lens. Intimate, with clear space above the cradle.

Setting: the inside of a real, working orbital space station with gravity from rotation. It looks like an Antarctic plant-growth laboratory and a commercial vertical farm built into a spacecraft pressure hull. Everything is engineered: curved hull ring frames at regular spacing, removable wall panels with visible fasteners, cable trays, colour-coded pipe runs on brackets, equipment on bolted skids, handrails, pressure doors with thick seals. No greenhouse roof, no sky, no windows to space, no stone, no wood, no ornament, no fantasy shapes.

Look: the one living room on a frozen station. Warm, humid, lush and cared for. Plants fill engineered beds, trays and trellises with overhead service rails and irrigation lines. Light: banks of grow-light panels overhead give warm golden sunlight with a faint rose tint, fading into soft green shade. Water beads on leaves and metal; light haze in the air. Plants are fresh yellow-green and full of variety: leafy greens, tomatoes and beans on strings, herbs, ferns, wheat, dwarf citrus and fig trees. Vining crops (beans, peas, cucumbers and trailing tomatoes) pour over the edges of the beds and hang from the overhead service rails in long, soft curtains of different lengths, with curling tendrils, white and yellow blossoms and ripening fruit, golden light glowing through their leaves. They are tended and trimmed: paths, rails and ladders stay clear. The calm, hopeful opposite of ice. Still clearly inside a machine, not a jungle or a park.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### GH3. Foot of the pipe, looking up

The start of the climb.

```text
Standing at the base of an enormous teal water pipe, about 4 metres thick, that rises 24 metres through a warm indoor garden on a space station. Ladder rungs run up it beside a slim safety rail, with small grating platforms at intervals. Climbing beans, fig branches and broad leaves crowd around it, and long vines hang down on every side from rails high above, glowing against the light. The rungs stay clear. Golden grow-light panels shine through the leaves high above, and the pipe passes out through a round collar in the ceiling.

Camera: eye height, 1.6 metres, close to the rungs, looking steeply up the pipe. 18 mm lens.

Setting: the inside of a real, working orbital space station with gravity from rotation. It looks like an Antarctic plant-growth laboratory and a commercial vertical farm built into a spacecraft pressure hull. Everything is engineered: curved hull ring frames at regular spacing, removable wall panels with visible fasteners, cable trays, colour-coded pipe runs on brackets, equipment on bolted skids, handrails, pressure doors with thick seals. No greenhouse roof, no sky, no windows to space, no stone, no wood, no ornament, no fantasy shapes.

Look: the one living room on a frozen station. Warm, humid, lush and cared for. Plants fill engineered beds, trays and trellises with overhead service rails and irrigation lines. Light: banks of grow-light panels overhead give warm golden sunlight with a faint rose tint, fading into soft green shade. Water beads on leaves and metal; light haze in the air. Plants are fresh yellow-green and full of variety: leafy greens, tomatoes and beans on strings, herbs, ferns, wheat, dwarf citrus and fig trees. Vining crops (beans, peas, cucumbers and trailing tomatoes) pour over the edges of the beds and hang from the overhead service rails in long, soft curtains of different lengths, with curling tendrils, white and yellow blossoms and ripening fruit, golden light glowing through their leaves. They are tended and trimmed: paths, rails and ladders stay clear. The calm, hopeful opposite of ice. Still clearly inside a machine, not a jungle or a park.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Keep the camera upright with no sideways roll, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### GH4. Halfway up, looking down

The garden shrinking below you.

```text
The same warm indoor garden seen from high on the great central pipe: a round green world below, with a small bright pond directly under you, curved terraces around it, winding pale paths, and one tiny warm lamp at the workshop corner. The tops of fig and citrus trees are below, with long vines trailing down among them from the service rails and spilling from terrace to terrace. A curved hull wall with light panels surrounds it all.

Camera: on a small grating platform 18 metres up, at eye height, looking steeply down past the platform's edge. Part of the pipe and its rungs run down one side of the picture. 20 mm lens.

Setting: the inside of a real, working orbital space station with gravity from rotation. It looks like an Antarctic plant-growth laboratory and a commercial vertical farm built into a spacecraft pressure hull. Everything is engineered: curved hull ring frames at regular spacing, removable wall panels with visible fasteners, cable trays, colour-coded pipe runs on brackets, equipment on bolted skids, handrails, pressure doors with thick seals. No greenhouse roof, no sky, no windows to space, no stone, no wood, no ornament, no fantasy shapes.

Look: the one living room on a frozen station. Warm, humid, lush and cared for. Plants fill engineered beds, trays and trellises with overhead service rails and irrigation lines. Light: banks of grow-light panels overhead give warm golden sunlight with a faint rose tint, fading into soft green shade. Water beads on leaves and metal; light haze in the air. Plants are fresh yellow-green and full of variety: leafy greens, tomatoes and beans on strings, herbs, ferns, wheat, dwarf citrus and fig trees. Vining crops (beans, peas, cucumbers and trailing tomatoes) pour over the edges of the beds and hang from the overhead service rails in long, soft curtains of different lengths, with curling tendrils, white and yellow blossoms and ripening fruit, golden light glowing through their leaves. They are tended and trimmed: paths, rails and ladders stay clear. The calm, hopeful opposite of ice. Still clearly inside a machine, not a jungle or a park.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Keep the camera upright with no sideways roll, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### GH5. Planting bed

Built many times along the terraces.

```text
A curved planting bed module for a space-station garden, about 4 metres long, 1.2 metres deep and 0.8 metres high, shown in front, side, top and three-quarter views. Sage-green enamelled sides with rounded edges, a stainless irrigation line, a drain, a fold-down tool ledge, and a slim overhead frame with strings and a grow-light panel. Planted with lush, healthy lettuce and herbs, and tomato vines climbing the strings. Beans and peas spill over the front edge in a soft curtain of leaves, tendrils and small white blossoms that hangs almost to the floor. It covers half of the front and leaves the other half clear to show the panel.

Style: photorealistic model reference sheet for a 3D artist. Plain mid-grey background, soft even light, no dramatic shadows, no scene. The same object in every view, matching in proportion and detail. Show construction clearly: panel seams, bolts, welds, hinges, brackets, hoses, wear at the points people touch. It belongs on a real space station: compact, serviceable, bolted down. Format: 16:9, highest resolution. No readable words, labels, dimension lines or watermark.
```

### GH6. SPARK's dock, as objects

Small props worth getting right.

```text
Five separate objects from a maintenance drone's workshop: a round charging cradle, 50 centimetres across, with three padded arms and worn contacts; a wall rack holding pruning shears, a mister and a soil probe; a hose patched with several different clamps and tapes; a dented metal coffee mug with a chipped enamel finish; and an old plastic security badge with a blank front on a faded lanyard.

Style: photorealistic model reference sheet for a 3D artist. Plain mid-grey background, soft even light, no dramatic shadows, no scene. The same object in every view, matching in proportion and detail. Show construction clearly: panel seams, bolts, welds, hinges, brackets, hoses, wear at the points people touch. It belongs on a real space station: compact, serviceable, bolted down. Format: 16:9, highest resolution. No readable words, labels, dimension lines or watermark.
```

## Inside the pipe

**Feel:** dark, wet and echoing, with a small light above. The end of the level.

### WT1. The water tank

A short fight, then a quiet talk.

```text
Inside a huge, round, freshly drained water tank on a space station: a drum 26 metres across and 8 metres high. A teal water pipe 4 metres thick rises through the exact centre like a column, with an open floor hatch at its base. The floor is a shallow steel dish sloping to a drain, shining wet, with the last shallow water running across it. Curved perforated metal baffles stand out from the wall at wide intervals. Two narrow ring-shaped inspection shelves with handrails run round the wall, one 3 metres up and one 6 metres up, joined by ramps. From the upper shelf a short gangway crosses to a round hatch with a hand crank in the central pipe. Two open side pipes, each about 60 centimetres wide, face each other across the drum.

Camera: eye height, 1.6 metres, standing on the floor beside the central pipe, looking across the drum and up to the gangway and hatch. 20 mm lens. The lit hatch is the brightest point.

Setting: the inside of a real, working orbital space station with gravity from rotation. It looks like an Antarctic plant-growth laboratory and a commercial vertical farm built into a spacecraft pressure hull. Everything is engineered: curved hull ring frames at regular spacing, removable wall panels with visible fasteners, cable trays, colour-coded pipe runs on brackets, equipment on bolted skids, handrails, pressure doors with thick seals. No greenhouse roof, no sky, no windows to space, no stone, no wood, no ornament, no fantasy shapes.

Look: the inside of a water tank emptied minutes ago. Pale grey-green lining with mineral tide marks at several heights, weld seams, stainless baffles, beads and runs of water everywhere. Light: one amber work lamp over the upper hatch, two small pale inspection lamps on the shelves, and their long reflections in the wet floor. Dark, bare and echoing, the opposite of the garden just below.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Keep the camera upright with no sideways roll, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### IP1. The last climb

From the water tank up to the Foundry. The last seconds of the level.

```text
Inside an enormous vertical water pipe, about 4 metres wide, just drained. Smooth curved teal-grey lining with mineral tide marks, weld seams and bolted joint rings every few metres. Water still runs down the walls in thin streams and drips from the rings. A ladder of wet steel rungs climbs one side toward a round opening about 12 metres above.

Camera: eye height at the bottom of this section, close to the rungs, looking steeply up. 18 mm lens. The rings of the pipe lead the eye to the opening.

Setting: the inside of a real, working orbital space station with gravity from rotation. It looks like an Antarctic plant-growth laboratory and a commercial vertical farm built into a spacecraft pressure hull. Everything is engineered: curved hull ring frames at regular spacing, removable wall panels with visible fasteners, cable trays, colour-coded pipe runs on brackets, equipment on bolted skids, handrails, pressure doors with thick seals. No greenhouse roof, no sky, no windows to space, no stone, no wood, no ornament, no fantasy shapes.

Look: the inside of a huge water pipe that has just been emptied. Wet, dark and bare. Light: pale amber work light from the tank spills in from an open hatch just below, and a cold, dim orange industrial glow comes from the far opening above.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Keep the camera upright with no sideways roll, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

## The rooms already built

These guide a later pass to bring the built rooms into the new look.

### EL1. The stranded elevator car

The scene where the Engineer and SPARK talk.

```text
Inside a stopped freight elevator car on a space station, about 4 metres wide, with glazed cage walls. Frost grows across the glass from the corners in fine feathers. Outside the glass are only a dark shaft wall, guide rails and cables. In the ceiling is a hinged metal grille hatch.

Camera: eye height, 1.6 metres, standing at the back of the car, looking at the frosted glass with the roof hatch visible at the top of the picture. 20 mm lens.

Setting: the inside of a real, working orbital space station with gravity from rotation. It looks like an Antarctic plant-growth laboratory and a commercial vertical farm built into a spacecraft pressure hull. Everything is engineered: curved hull ring frames at regular spacing, removable wall panels with visible fasteners, cable trays, colour-coded pipe runs on brackets, equipment on bolted skids, handrails, pressure doors with thick seals. No greenhouse roof, no sky, no windows to space, no stone, no wood, no ornament, no fantasy shapes.

Look: still, cold and almost black. Light: one small amber emergency lamp in the car, and a soft mint-green glow coming through the roof grille from above.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

### NU1. The nursery

To match the new look and the green plants.

```text
A seedling nursery on a space station, about 29 by 34 metres with a low vaulted ceiling. A raised grating gallery looks over a sunken, drained bay, with a ramp straight down into it and a raised freight lane along the far side. Rows of waist-high germination benches hold shallow trays of hundreds of tiny seedlings, all frozen upright and green under a glaze of clear ice. Slim grow-light frames stand over the benches; one still glows faint rose. Two stands hold bright blue coolant canisters. A wide clear aisle leads to a heavy shutter at the far right, marked by a light.

Camera: eye height, 1.6 metres, on the raised entrance landing, looking down the length of the room. 20 mm lens.

Setting: the inside of a real, working orbital space station with gravity from rotation. It looks like an Antarctic plant-growth laboratory and a commercial vertical farm built into a spacecraft pressure hull. Everything is engineered: curved hull ring frames at regular spacing, removable wall panels with visible fasteners, cable trays, colour-coded pipe runs on brackets, equipment on bolted skids, handrails, pressure doors with thick seals. No greenhouse roof, no sky, no windows to space, no stone, no wood, no ornament, no fantasy shapes.

Look: a bright green farm that froze in one instant, eleven years ago, and has been kept dark and cold since. Sage-green enamelled panels, pale anodised aluminium, frosted translucent polycarbonate, stainless steel, matt white and teal plastic water pipes, black rubber. Copper only on cooling lines, dulled green at the joints. Clear ice and white frost collect where water and cold air would really leave them. Light: mostly dark, lit only by fixtures you can see: frosted light panels on low standby glowing pale jade through the ice, a few small rose-pink grow-light strips still on standby, and an occasional warm amber work lamp marking the way on. Mood: silent, beautiful, tense. Avoid the usual dark grey sci-fi corridor with blue-teal light.

Plants: flash-frozen while healthy. Still upright, full-leaved and clearly green, bottle green to blue-green, sealed in thin clear ice with white frost along the leaf edges, as if cast in glass. Not brown, black, wilted, dead or overgrown. No vines on the walls: crops grow only in their trays and towers.

Style: photorealistic environment concept art for a AAA first-person game, physically believable materials and light, crisp detail from near to far, natural contrast with readable shadows. Format: 16:9, highest resolution. Level horizon, no tilt, no fisheye, no shallow focus. Leave out: people, robots, creatures, weapons, hands, game interface, readable words or logos, watermark.
```

## Surfaces

Square, flat and evenly lit. Each covers 2 × 2 m, the game's texture size.

### MT1. Quilted silver insulation

The garden's outer wall, seen in almost every room.

```text
Quilted multilayer spacecraft insulation: soft matt silver fabric stitched into 25 centimetre squares, with gentle puckers at the seams, small round fasteners at some corners, and a few neat repair patches.

Style: a seamless, tileable texture photograph. Square 1:1, highest resolution. It covers exactly 2 by 2 metres of real surface, seen perfectly straight on and filling the whole frame. Completely even, shadowless light: no gradient, glare, vignette, perspective or depth of field. Detail is spread evenly with no single standout mark, so the repeat doesn't show. The left edge continues into the right and the top into the bottom. No words, no objects, no border.
```

### MT2. Sage-green wall panel

The level's main wall.

```text
Painted aluminium wall panels in sage-green enamel, 1 metre square, with thin dark joints, flush fasteners, light scratches, faint water marks and a very light haze of frost along the joints.

Style: a seamless, tileable texture photograph. Square 1:1, highest resolution. It covers exactly 2 by 2 metres of real surface, seen perfectly straight on and filling the whole frame. Completely even, shadowless light: no gradient, glare, vignette, perspective or depth of field. Detail is spread evenly with no single standout mark, so the repeat doesn't show. The left edge continues into the right and the top into the bottom. No words, no objects, no border.
```

### MT3. Frosted light panel

Ceiling and wall lights.

```text
A frosted translucent polycarbonate light-diffuser panel, pale milky jade, with a fine ribbed pattern, slight yellowing, hairline scratches and thin frost feathers.

Style: a seamless, tileable texture photograph. Square 1:1, highest resolution. It covers exactly 2 by 2 metres of real surface, seen perfectly straight on and filling the whole frame. Completely even, shadowless light: no gradient, glare, vignette, perspective or depth of field. Detail is spread evenly with no single standout mark, so the repeat doesn't show. The left edge continues into the right and the top into the bottom. No words, no objects, no border.
```

### MT4. Farm floor

The frozen rooms' floor.

```text
Pale grey-green non-slip composite floor with a fine raised dot pattern, subtle panel joints, scuffs, dried mineral stains and scattered thin patches of clear ice.

Style: a seamless, tileable texture photograph. Square 1:1, highest resolution. It covers exactly 2 by 2 metres of real surface, seen perfectly straight on and filling the whole frame. Completely even, shadowless light: no gradient, glare, vignette, perspective or depth of field. Detail is spread evenly with no single standout mark, so the repeat doesn't show. The left edge continues into the right and the top into the bottom. No words, no objects, no border.
```

### MT5. Basin ice

The Pump Hall.

```text
Deep bottle-green clear ice seen from directly above, with fine white cracks at different depths, trapped strings of small bubbles and faint cloudy areas. No objects frozen inside.

Style: a seamless, tileable texture photograph. Square 1:1, highest resolution. It covers exactly 2 by 2 metres of real surface, seen perfectly straight on and filling the whole frame. Completely even, shadowless light: no gradient, glare, vignette, perspective or depth of field. Detail is spread evenly with no single standout mark, so the repeat doesn't show. The left edge continues into the right and the top into the bottom. No words, no objects, no border.
```

### MT6. Thick frost

The Coil Vault.

```text
Very thick white hoarfrost covering a surface: dense feathery crystals, small rounded clumps and slight bluish hollows.

Style: a seamless, tileable texture photograph. Square 1:1, highest resolution. It covers exactly 2 by 2 metres of real surface, seen perfectly straight on and filling the whole frame. Completely even, shadowless light: no gradient, glare, vignette, perspective or depth of field. Detail is spread evenly with no single standout mark, so the repeat doesn't show. The left edge continues into the right and the top into the bottom. No words, no objects, no border.
```

### MT7. Wet pipe lining

Inside the pipe.

```text
Smooth teal-grey coated metal pipe lining, slightly worn, with faint horizontal mineral tide lines, small rust blooms and tiny water beads.

Style: a seamless, tileable texture photograph. Square 1:1, highest resolution. It covers exactly 2 by 2 metres of real surface, seen perfectly straight on and filling the whole frame. Completely even, shadowless light: no gradient, glare, vignette, perspective or depth of field. Detail is spread evenly with no single standout mark, so the repeat doesn't show. The left edge continues into the right and the top into the bottom. No words, no objects, no border.
```

### MT8. Garden path

The warm room's floor.

```text
Pale grey composite path surface, damp, with fine non-slip ribs, small soil crumbs and a little soft green moss only along the joints.

Style: a seamless, tileable texture photograph. Square 1:1, highest resolution. It covers exactly 2 by 2 metres of real surface, seen perfectly straight on and filling the whole frame. Completely even, shadowless light: no gradient, glare, vignette, perspective or depth of field. Detail is spread evenly with no single standout mark, so the repeat doesn't show. The left edge continues into the right and the top into the bottom. No words, no objects, no border.
```

### MT9. Pale anodised aluminium

Pump casings, coil frames, archive drawers.

```text
Pale anodised aluminium plate that has been in service for years: fine brushed grain in one direction, a faint cloudy oxide bloom, a few handling scratches and soft smudges, pin-prick frost gathering in patches.

Style: a seamless, tileable texture photograph. Square 1:1, highest resolution. It covers exactly 2 by 2 metres of real surface, seen perfectly straight on and filling the whole frame. Completely even, shadowless light: no gradient, glare, vignette, perspective or depth of field. Detail is spread evenly with no single standout mark, so the repeat doesn't show. The left edge continues into the right and the top into the bottom. No words, no objects, no border.
```

### MT10. Stainless tank wall

Water tank, day tanks.

```text
The inside of a stainless steel water tank a few minutes after it was drained: brushed steel plate with faint horizontal tide lines, thin mineral bloom, streaks where water ran down and scattered clinging droplets. No seams or welds.

Style: a seamless, tileable texture photograph. Square 1:1, highest resolution. It covers exactly 2 by 2 metres of real surface, seen perfectly straight on and filling the whole frame. Completely even, shadowless light: no gradient, glare, vignette, perspective or depth of field. Detail is spread evenly with no single standout mark, so the repeat doesn't show. The left edge continues into the right and the top into the bottom. No words, no objects, no border.
```

### MT11. Coil ice

Coil Vault racks.

```text
Eleven years of ice grown on a cooling coil: thick, white and pale silver, in overlapping vertical ribs and rounded lobes with clear glassy ridges, trapped bubbles and feathery hoarfrost in the hollows.

Style: a seamless, tileable texture photograph. Square 1:1, highest resolution. It covers exactly 2 by 2 metres of real surface, seen perfectly straight on and filling the whole frame. Completely even, shadowless light: no gradient, glare, vignette, perspective or depth of field. Detail is spread evenly with no single standout mark, so the repeat doesn't show. The left edge continues into the right and the top into the bottom. No words, no objects, no border.
```

### MT12. Planting soil and moss

Heart beds and terraces.

```text
Dark, damp growing medium of fine bark, perlite and coir, with patches of bright living moss, a few fallen green leaves and thin exposed roots.

Style: a seamless, tileable texture photograph. Square 1:1, highest resolution. It covers exactly 2 by 2 metres of real surface, seen perfectly straight on and filling the whole frame. Completely even, shadowless light: no gradient, glare, vignette, perspective or depth of field. Detail is spread evenly with no single standout mark, so the repeat doesn't show. The left edge continues into the right and the top into the bottom. No words, no objects, no border.
```

## Leaves and vines

### LF1. Frozen crop leaves

Cut out for the frozen towers and trays.

```text
Twelve single leaves and small sprigs: lettuce, kale, basil, strawberry, spinach and chard, two of each. All were flash-frozen while healthy: full shape, bottle green to blue-green, coated in thin clear ice with white frost along the edges and veins. None brown, wilted or curled.

Style: photographic plant reference sheet for a 3D artist. Flat, even light, no cast shadows, plain solid mid-grey background. Each leaf is separate, flat to the camera, fully visible and not touching another. Square 1:1, highest resolution. No pots, soil, words or watermark.
```

### LF2. Living garden leaves

Cut out for the garden.

```text
Sixteen single leaves and small sprigs: lettuce, basil, tomato, bean, fig, citrus, fern and wheat, two of each. All fresh, healthy and bright yellow-green to mid green, with natural variation and a few water drops.

Style: photographic plant reference sheet for a 3D artist. Flat, even light, no cast shadows, plain solid mid-grey background. Each leaf is separate, flat to the camera, fully visible and not touching another. Square 1:1, highest resolution. No pots, soil, words or watermark.
```

### LF3. Frozen hanging vines

Whole strands to hang from the tower trays.

```text
Eight separate hanging lengths of crop vine, side by side: runner bean, pea, cucumber and sweet potato, two of each, one full and leafy and one thin and delicate. Each hangs from a cut stem at the top, thick with overlapping leaves, and tapers to a fine tip with curled tendrils, small new leaves, slim green pods and a few white blossoms. All were flash-frozen while healthy: full shape, bottle green to blue-green, coated in thin clear ice with white frost along the edges and veins, and tiny icicles at the leaf tips. None brown, limp, bare or curled up. No red or orange fruit.

Style: photographic plant reference sheet for a 3D artist. Flat, even light, no cast shadows, plain solid mid-grey background. Each strand is separate, facing the camera, hanging straight, fully visible from top to tip and not touching another. Portrait 2:3, highest resolution. No pots, strings, soil, words or watermark.
```

### LF4. Living hanging vines

Whole strands for the garden's terraces and rails.

```text
Eight separate hanging lengths of crop vine, side by side: bean, pea, cucumber and trailing tomato, two of each, one full and leafy and one thin and delicate. Each hangs from a cut stem at the top, thick with overlapping leaves, and tapers to a fine tip with curling tendrils and small new leaves. White and yellow blossoms, green pods and a few ripening tomatoes hang along them. All fresh, healthy and bright yellow-green to mid green, with natural variation and a few water drops.

Style: photographic plant reference sheet for a 3D artist. Flat, even light, no cast shadows, plain solid mid-grey background. Each strand is separate, facing the camera, hanging straight, fully visible from top to tip and not touching another. Portrait 2:3, highest resolution. No pots, strings, soil, words or watermark.
```

### LF5. More living leaves

The Heart's beds, trees and pond. Cut out like LF2.

```text
Sixteen separate leaves, one of each: rainbow chard leaf with pink stem, rainbow chard leaf with yellow stem, taro leaf, whole banana leaf laid straight, round lotus leaf seen from above, water lily pad, cucumber leaf, sweet potato heart-shaped leaf, pea leaf pair with tendril, flat-leaf parsley sprig, mint sprig, kale leaf, citrus twig with eight leaves, clover patch seen from above, whole fern frond laid straight, pink lotus petal. All fresh, healthy and bright yellow-green to mid green, with natural variation.

Style: photographic plant reference sheet for a 3D artist. Flat, even light, no cast shadows, plain solid mid-grey background. Four rows of four. Each leaf is separate, flat to the camera, stem pointing straight down, fully visible and not touching another. Square 1:1, highest resolution. No pots, soil, words or watermark.
```

### LF6. Bark, moss and ground cover

Four surfaces in one picture, for the Heart's trees and beds.

```text
Four square surface photographs in a 2 by 2 grid with no gaps, each filling its quarter edge to edge: smooth grey-brown fig tree bark; fissured citrus tree bark with a little moss; dense bright green cushion moss seen from above; a dense bed of small creeping thyme and clover leaves seen from above.

Style: flat, even light, no cast shadows, evenly detailed with no single feature that stands out. Square 1:1, highest resolution. No words or watermark.
```

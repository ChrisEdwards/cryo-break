# Holes, seams, colliders and backs

Read before you replace walls, floors, roofs or doorways, and when light leaks, a shape vanishes or a sign goes wrong. Part of the `room-finish` skill: each line was paid for in a real room.

- A kit `plate` has an open back unless you set `back: true`. Check both sides of free-standing pieces. The first RL3 ribs showed bare dowels through the missing face.
- **A black backing pokes through a twisted roof.** Two flat pieces bent to the same slope split along different diagonals. Set the backing well behind.
- **Puffed foil reaches further than its wall.** It bellied into a pipe 40 cm away. Look through glass and behind pipes.
- **A plain sheet behind a curved wall cuts through it.** Give it facets as fine as the wall's and stand it 10 cm back, then look at every bay: the hole shows only where the bend is tightest.
- **Close the back of a well.** Its end wall had no outer face, and the corridor's pit looked straight into it. `culling.js` found it: when the whole picture shows more than the culled one, the hole is in the room, not in the culling.
- **A wall behind its collider needs two colliders.** Put a guard that shots pass (`physics.addRail`) on the old line and a trimesh along the wall you see. Keep the trimesh's foot 10 cm behind the guard: its facets cut the corners, and a walk snagged on one.
- **Plain black sheets behind the walls and under the thresholds** took the corridor's leaks from 8,806 pixels to 194. The shadow slabs don't do it: they aren't drawn.
- **Coves on an angled plan need true mitres.** Interpolated corner normals twist the ribs and open holes in the roof.
- **A new floor needs new footsteps.** The sound comes from `b.surface`, which a floor that is only drawn doesn't set.
- **Hidden faces do harm.** A flange's inner face shared the pipe's surface, and the pass that parts coincident planes pushed facets of the pipe in, leaving a slit. Leave out what can't be seen.
- **A part moves as one when planes are parted.** One more tread in a stair's `Part` shared a plane with something, and every tread's edge strip sank out of sight with it. Give a late addition its own `Part`.
- **Mirroring with `scale(-1)` turns a shape inside out,** and it vanishes. Rotate it, or build the other hand.
- **Panel joints and corners are see-through.** They look like dark seams until a lamp next door shines in them. Call `backing(b, { outline, floor, roof, openings })` for every room (0.26 m back behind walls with recessed panels: at 0.1 m it hid them) and prove it with `scripts/playtests/leaks.js`. It cut the Seed Archive from 102,919 leaking pixels to 2,126, with `sa1` at 114 draws before and after. Then run it with `HOLES=1`, every room drawn: what is left is a hole anyone can see. It found the Tower Hall's 40 cm deck edge missing all round the pit (286,663 pixels, 728 with a steel edge), which had passed for shadow in every picture.
- **An open `sweep` with a corner in it faces the wrong way,** and draws nothing you can see. Sweep each flat separately, listed floor to roof.
- **`shell` runs each wall half a metre past an outside corner,** in the collision too. Dress it as a pier; a black slab there is the blockout showing.
- **Tall labels fill the shared sheet,** and then signs in other rooms go wrong. Stack one-metre hazard tape. `tests/zfight.test.ts` fails when a label finds no room.
- **A dome needs a level roof round it.** Cut into a roof of two heights, its rim dips where the step is.
- **`backing` and `shadowShell` stand 16 cm in front of the outline** unless `back` is more than that. At 0.12 the shadow wall covered the panels and the room went black.

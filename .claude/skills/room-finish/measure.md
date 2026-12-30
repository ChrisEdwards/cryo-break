# Finding a fault by numbers

Read when you can see that something is wrong but not what, or before you claim that a change altered nothing. Part of the `room-finish` skill: each line was paid for in a real room.

- **Measure every sign and screen before and after,** from the same camera: the 97th percentile of a crop is its letters, the median its ground. By eye the pod bay's signs were the same; *BAY 2* had lost a quarter, and a new bench lamp had lifted the crew log's black from 9 to 42. Move the lamp, not the sign.
- **Name a stray shape by ray, not by eye.** Merged meshes are culled in cells, so a normal raycast misses them. Copy the mesh's position and index into a plain two-sided `Mesh`, cast through the bad pixel and read the corners of the triangle. A bar over one canopy was a 22 m kerb turned the wrong way.
- **Look for a missing panel by numbers.** Render the view before and after, blur the difference and take its maximum: a lost or recoloured panel stands far above the noise of moved edges, which hides it from an average.
- **Time a render change with nothing else running,** both ways in turns within one frozen view, `readPixels` after each frame, and rest before each reading: `scripts/playtests/frame-time.js` does all this and says what each part of the picture costs. Readings drift under steady load (one still view went from 20 to 37 ms in 12 s, and back after 4 s of rest), beside other jobs readings were 2 to 5 ms too high, and the browser's GPU timer counts overlapping work twice.
- **Lamp shadows refresh one a rendered frame, while the clock runs.** After a jump in a script, alternate `p.step(1/60)` and `p.render()` about 20 times before you trust a shadow in a picture.
- **A slab you can't explain may be next door's.** Cast a ray at it and read which zone its triangles are filed under. The dark wall in the Tool Crib was the end of the casting floor's pipe bay, 28 m tall and 3 m through the wall. It had passed for a half-open door.

- For a round mark, replay the same camera sequence and hide moving caster **roots**. Hiding individual meshes left the 100 px locker disc intact. Hiding SPARK or switching off the nearest overhead ring light removed it. Limiting that lamp to 5.3 m kept the door clear.
- A locked camera prompt still repainted the rail line in PM3. Composite just the changed stands over the original plate with an explicit alpha mask. At 1600×900 the rightmost 700 columns then had zero changed pixels.

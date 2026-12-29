# Level 3 handoff: the job in hand

**One job, rewritten when it changes. Never add a history:** git has it. The lead writes this file; the builder adds only the last section. How the two work together: skill `level-refit`, *Leading Codex*. Later rooms: [next-rooms.md](next-rooms.md).

Written 2026-12-28 from the lead's notes of 2:10 PM.

## Skills for this job

Builder: `room-finish`, `unique-skin`, `level-design`, `playtest`, and `gpu-cost` if a view is over budget. Lead, before reviewing: `level-refit`, `room-finish`, `unique-skin`. Load them again after every clear or compaction, one file per command.

## The job: the satellite and its bay, round 3, then stop and report

Pictures: `LB1` to `LB4` in `reference-images/foundry-refit/`. The four pictures are approved. LB3 and LB4 are superb: that machine is what Chris asked for. Two cautions: FG1 follows the built opening; TN3's invented words are NOT ours (no company name, no "abandoned", no years, no brand): only DISPATCH, WEIGHBRIDGE, plain cradle numbers, and the civilian cover on the board (WEATHER, SURVEY, RELAY satellites).

**Lead's review of the satellite: shape 8, hero 6, materials 5, light 6, density 6, close-up 5.** The silhouette, dolly, ribs, bay and nozzle are right: it is now unmistakably flight hardware. Round 3, worst first:
1. **The foil is leopard skin.** It is an even field of small light and dark blobs. Crumpled foil in LB3 is large flat facets (10 to 30 cm) with long sharp creases running between them, mostly ONE dark amber tone, and thin bright lines only where a fold catches the ring. So: fewer, larger folds in the geometry (a coarse crumple, flat-shaded facets with a few radiating from each corner and lacing point), low roughness, a deep amber base (about 0x8a5a12 lit), no noise in colour or in the normal. Try it on the leaning panel alone, at 1 m, until it holds; then the rest. Strips of silver tape are straight-edged rectangles, not white splashes.
2. **The tanks are marble** (warped black and white bands). Brushed titanium: soft grey, a clean curved reflection of the ring lamp and a dark horizon line, a weld seam round the middle, two bosses. A mirror of the room worked out in the shader for a sphere, blurred, is enough.
3. **Everything else is one light, clean grey.** In the pictures: machined aluminium rails with bolts every 5 cm, darker cast gussets, brass fittings, warm tube, black strap, frost and scuffs on the dolly's legs. Give it five metals, not one, and shadows in the joints. The solar cells need the fine silver grid.
4. **The leaning panel is hexagonal** in the picture and gives away the shape of the bus. The open bay: bigger bundle of white looms, tied, in front of the boxes; more contrast.
5. **The room:** wall seams every 30 cm read as pinstripes. Panels about 1.2 m wide, seams 15 mm and soft, a horizontal joint, small fasteners (LB3). The ring lamp's underside is noisy green-grey: dark smooth steel. The ceiling is brown: neutral white with ribs. The floor is missing the long reflection of the ring (cf. wet.reach lesson).
6. The machine is small in the room from the door (LB1): scale to 3.6 m if the walk round it allows, and put a pool of light on it with the walls half a stop darker.
Then report with sheets in `playtest-out/lb-round3`. Scores under 7 on materials or hero: another round before anything else.

What the whole job asks for (rounds 1 and 2 built most of it):

1. **Build the machine from LB3 and LB4, from scratch, in its own file; delete the old satellite.ts.** Work alone on it first at 1 m and at 5 m until it holds beside the pictures, then place it. The parts, in order of what the eye reads: the folded rib nose with its fabric, strap and hub; the hexagonal bus with machined frame rails and gussets; crumpled gold foil that is real geometry (facets and folds with sharp highlights, taped edges, laced seams), not a flat gold paint; the open bay with boxes, white looms tied every few centimetres, connectors, tube; the row of titanium spheres with weld seams and bosses; the dark nozzle with its gimbal ring; the red cloth cap, tied at four corners; the red ribbons; the two stowed solar wings with fine cells. The leaning panel, the clipboard, the coiled cable.
2. **No plinth: the wheeled dolly from the pictures.** Scale the machine to about 3.2 m so that it fills the guided camera. Replace the plinth's collider with boxes that match dolly and machine, clear all round for walking. You may move the one constant `lens` in story.ts to the middle of the open bay (and nothing else in that file); check every camera of the scene, with the words on screen.
3. **The foil needs something to mirror.** Bright ring above, dark seams, the dark doorway, near-black strips of padding low on the wall. A gold foil in an even white room is yellow plaster.
4. **The room, from LB1/LB2:** wall panels with dark open joints and small fasteners, a drain ring in the floor, polished floor with the ring lamp's long reflection, the ring a segmented lamp housing with a dark body and not a blown white disc. Remove the milky veil by measuring (percentiles against LB3's background and LB1). Tool chests with real drawers, the terminal on its arm with the plain work order 0412, a stand with a detached solar panel.
5. Red ribbons and a hanging tag may sway once, very slightly, when you come near. Nothing else moves.
Sheets: LB1 to LB4 from matching cameras, the machine at 1 m from four sides, and one frame from each stage of the guided scene.

## Rules

- `TODO.md` has Chris's own words. Read it first; it outranks this file. Tick what you finish (rule in `AGENTS.md`); never reword or revert it.
- The blockout wins on every position and size. Read *The same in every picture* and *Where the pictures are wrong* in [the prompts](../prompts/foundry-images.md).
- **The lead's files:** script.ts, story.ts (except `lens`), lines.ts, staging.ts, `src/audio`, `src/tuning.ts`, `src/game/weapons.ts`, `src/game/player.ts`, `src/ui`, `public/voice`.
- Work in your own worktree, commit there, don't push. Finish with `npm run check -- foundry-refit --cull=bay` on your last commit. At most two browsers, none beside the full tests.
- Measurements for each camera go in [rooms.md](rooms.md). A lesson goes in its skill in the same commit.
- At 4% of the 5-hour limit: commit what is whole, fill in the last section, stop.

## Where the builder stopped

The second pass is committed: 804 tests, walks, both full runs and the build passed.

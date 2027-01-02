---
name: playtest
description: Screenshot, walk, profile or script the running game. Load before running `npm run playtest` or `npm run check`, before writing or changing a script in scripts/playtests, and to check any level, movement or visual change.
---

# Playtest

```sh
npm run -s playtest -- <level> [info] [shots[=a,b]] [walk[=a,b]] [vault[=a,b]] [profile=a,b] [-e 'js']
```

It starts its own dev server and headless Chrome (about 5 s), so put everything you want into one call. Use `foundry-refit` for Level 3. The old URL is an alias.

## Use the cheapest check that answers the question

| Question | Command | Costs |
|---|---|---|
| Is a value or state right? | `-e` | a line of text |
| Does a route flow? | `walk=name` | a line per route |
| Can you fall, snag or hang in a doorway? | `--run scripts/playtests/doors.js` | every door 40 ways (off-centre, strafe, dash, jump, under a falling leaf); lists the bad ones. `-e 'globalThis.DOORS=["dCD"]'` picks doors |
| Do the player's hands hold things properly? | `--run scripts/playtests/hands.js` (`hydroponics`, `wake-cycle`, `foundry-refit`, `climb-course`) | every ladder, wheel, lever, crank, button and ledge at several moments, and each wrist's range in degrees. `-e 'globalThis.CLOSE=true'` adds the view along the bar, which shows gaps and fingers sunk in |
| Can anything hold the player for good? | `npx vitest run tests/stuck.test.ts` (a sample; all of it in shards: the command is in the file), then `--run scripts/playtests/stuck.js` | every place a body meets something, sunk into it and blundered at. The live one adds what scripts build (consoles, gates); after changing a room, `-e 'globalThis.ZONE="E"'` sweeps all of it in 30 s |
| Can you jump off this rail? | `vault=name` | a line per rail |
| Does one spot look right? | `shots=name` | one 960×540 image, draw calls and triangles |
| Does the level look right? | `shots` | one contact sheet, draw calls and triangles per view |
| How close is a room to its reference picture? | `compare=ph1,ph2` | one 2568×720 image per camera: picture left, frame right |
| Does the whole level still play, line by line? | `node scripts/level-1-run.ts` (Level 1, title to Level 2, 50 s; exits 1 only if it stopped short; `--to pulse` ends at a stage), `full-run.js` (Level 2) | a line of totals; the events in `events.txt`, to `diff` with another checkout's |
| Can the Titan be beaten, and what does it cost in heat? | `foundry-refit -e 'globalThis.trial=1;globalThis.cold=true' --run scripts/playtests/titan-run.js` | time, damage, peak heat; `cold=false` uses the hot guns only. Run two or three trials |
| Do its legs, the wrench and the quench gun work up close? | `foundry-refit --run scripts/playtests/titan-close.js` | fails with the numbers. Clear other robots first when you time a run: a stray crawler shoved the test player and looked like a collision bug |
| Do lines keep their order however fast you run? | `wake-cycle --sheet --run scripts/playtests/card-return.js` (`globalThis.ONLY` picks cases) | the crane to the strike at five paces, each line timed by its real clip. Copy its `sink` for other scenes: stepped play runs faster than the audio, so unstubbed voice timings mean nothing |
| Does the visor's focus come up, stay, and drop when it should, and can the smallest note be read? | `wake-cycle --hud --sheet --size 1920x1080 --run scripts/playtests/focus.js` | a line of checks; a sheet of the log, the tablet and the hull monitor, before and through it. For any other text: `p.step(1/60,{keys:["KeyF"]}); p.step(.4)` turns it on, `g.focus.drop()` off. The prompt under the crosshair is the pod glass's until the flag `awake` is set |
| Does Level 4 play from the lift to the tram? | `habitation --intro --hud --fight -e 'globalThis.trial=1; return 0' --run scripts/playtests/habitation-run.js` (60 s; its first lines list `from`, `to`, `clumsy`, `restarts`, `film`, `costs`) | when each thing happened, what it cost, where it stuck, what woke too early or broke the truce. Three stretches at once: `to="commons_clear"`; `from="street"`, `to="chamber"`; `from="walls"`. `habitation-quiet.js` does the talking stretch wrong: shoots a robot, skips, goes ahead, dies |
| Can a room be won standing in its doorway? | `habitation --intro --hud --fight --run scripts/playtests/habitation-threshold.js` (`globalThis.STAGE` picks one) | won, died or stalled, with the time, for each room |
| How big is a level? | `<level> --fight --run scripts/playtests/floor-area.js` (10 s) | m² by room, number of robots. Use it to compare levels: a looser count that took in roofs made Level 4 look a fifth bigger |
| Is Level 4's map page out of date? | the two commands at the top of `scripts/playtests/habitation-map.js` (5 s) | redraws the page from the built level; fails if the route leaves the floor |
| Does the board's shot in the strike keep time with the words? | `wake-cycle --hud --sheet --run scripts/playtests/strike-board.js` | the move frame by frame, played and skipped, starting where you couldn't see the board |
| Does the Prime fight hold up, layer by layer? | `wake-cycle --hud --sheet --run scripts/playtests/prime.js` (`-e 'globalThis.only="pictures"'` or `"trials"`) | a sheet of every beat, throw distance, time to kill with wrench, guns and coolant. A script that spawns its own fight must set `g.script.hostilitiesHeld = () => false`, or every robot stands still |
| What does SPARK teach in the Prime fight, and when? | `wake-cycle --run scripts/playtests/prime-coach.js` | every line with its second, for a player who does nothing, uses the wrench, uses coolant; fails if he explains what you have done |
| Does Prime get at a player up on the walk, and down again? | `wake-cycle --sheet --size 640x480 --run scripts/playtests/prime-leap.js -e 'globalThis.only="close"'` (`eye`, `punch`, `leap`, `crash`; `dust` and `trials` without `--sheet`); `prime-soak.js` for minutes of it at random (`globalThis.SEED`) | film strips; who it catches from nine places; time per frame. Leave out `--hud` for poses: it covers them |
| Does the quench gun's reload look right and keep its time? | `foundry-refit --run scripts/playtests/quench-reload.js`; film it with `--sheet -e 'globalThis.FILM="every"'` | fails with the numbers: timing, switching away, a button, the pad, empties, death |
| Does SPARK lead the way down the garden? | `hydroponics --hud --sheet --size 960x540 --run scripts/playtests/heart-lead.js` | a film from the player's eyes, and how far ahead he is; fails under 3 m. `heart.js` plays the whole scene |
| Does the way to the crane cab hold up, and what do you land on if you jump? | `foundry-refit --run scripts/playtests/crane-west.js`; `crane-balance.js` for the east side | time, shaky runners who made it, landings, anywhere that kept you |
| Does the gallery's secret work: up, over, counted, and down again? | `foundry-refit --sheet --run scripts/playtests/loft-secret.js` | times, landings, a sheet of what is up there |
| Does the crane cab's button show the freight door opening? | `foundry-refit --hud --sheet --size 960x540 --run scripts/playtests/freight-door.js` | a strip of it; played, skipped, died in, restarted. Copy its setup for a scene after `c.load`: skip the arrival, wait 1.6 s for the loading card, cut the `issue` lines |
| How costly are Foundry squads? | `foundry-refit -e 'globalThis.full=true; globalThis.high=true; globalThis.trial=1; globalThis.style="hot"' --run scripts/playtests/foundry-run.js` | One line through the report. Use `false` and trial 3 for low, `mixed` or `cold` for the other styles, `globalThis.noSquads=true` for the control. The hot replay needs the arena cells and aims below the plate until it breaks. Both routes timed out at 190 s aiming high throughout |
| Do heat squads land, get through and stand down? | `foundry-refit --run scripts/playtests/foundry-squads.js` | Nine arrivals. Add `--sheet --size 1600x900 -e 'globalThis.PICTURES = true'` for all seven entry pairs. Time the 4.6 s from the promise. The band changes a tick or more after `c.heat(0.7)` |
| Does a boss reset cleanly? | `foundry-refit --run scripts/playtests/titan-check.js` | Check again after the zone changes. Death returned us to the right place but the tunnel replaced the next checkpoint one frame later. |
| Do the guided moments hold up played, skipped, died in and restarted? | `--intro --hud --run scripts/playtests/lift-scene.js`; `--hud --sheet --run scripts/playtests/garden-door.js` | a line per case; a labelled strip. `lift-spark.js` checks where SPARK is in every frame of the lift |
| Does sound come from the right place, through this level's walls? | `--fight --run scripts/playtests/sound.js` | what each ear gets by direction, walls, doorways, smoothness, cost; read `result.json` |
| What does an active frame cost? | `profile=name` | median draws and triangles (including shadow costs), mean ms/frame over 24 frames with GPU readback at batch boundaries. Compare at the same `--size` |
| Where does the frame time go, and which view is dearest? | `--run scripts/playtests/frame-time.js` | ms per view, the page's share, what each part costs, median and worst. Needs a quiet machine |
| Does any room flash black? | `npm run bad-pixels -- <level> [zone ...]` | stands, walks its routes and fights in every zone, a minute at a time; lists each zone, names the mesh and shader to blame, and fails on a zone it missed. For a scripted scene, `watch` in `scripts/playtests/bad-pixels.js` |
| Does a walk stumble? | `--run scripts/playtests/stumbles.js` | counts frames over 50 ms on the level's routes and in a fight; compare with a copy of main, on a quiet Mac |
| Does the game pause on entering a room? | `node scripts/pauses.ts [level] --walk a,b` (no `playtest`; the built game in its own time, 2 min) | every frame over 50 ms, with the mesh and shader behind it; fails if a shader was made or a big picture sent in one |
| Do moving shadows change the picture? | `--run scripts/playtests/same-picture.js` | every photo spot, both ways of drawing, robots in (`CLEARED` for empty rooms) |
| Is the loading screen's picture out of date? | `--png --size 2560x1440 --run scripts/playtests/loading-art.js` | one PNG to turn into `public/loading/<id>.avif` |
| Is the level-select card out of date? | `--run scripts/playtests/level-card.js` | the card, gun in hand, no prompts. Reshoot after a refit; show an early room, never a surprise |

For atrium lockdown, add `--purge` to `wake-cycle` shots or profiles. It verifies full mist density and keeps combat running. Use `--size 3840x2160 profile=atrium-mist-deck,atrium-mist-well,atrium-mist-under` for 4K. Each profile also times the same held frame with and without mist. See the `volumetric-mist` skill for interpretation.

After a campaign change, run `npm run build && node scripts/campaign-check.ts <out>` for the built game at `/cryo-break/`, including six carried and fresh views. Check the workers in `npm run load-time -- foundry-refit --continue` too. The title worker bundled Deck 6 even with a lazy page import. Splitting it took the worker from 2.48 to 2.06 MB unpacked.

How long does a level take to load, and why? `npm run load-time -- hydroponics --profile` (built game, several runs; `--continue` times the title's Continue). A playtest's own first load after you change a level is about 10 s slower than the next. "Planes searched for" there means the build's bake was refused: some name or shape differs between Node and Chrome. One unrounded number in a paint's name cost Level 1 2.3 s. What fills the GPU's memory? `--run scripts/playtests/memory.js`.

Open an image only when the question is visual.

`compare=a,b` saves each pair, one sheet of them all, and prints brightness percentiles and red over blue for picture and game. Don't write your own sheet or histogram script. `compare` and `reference.js` work for any level: every spot named with two letters and a digit (`ph1`) is a reference camera. A view that needs the room in some state (drained, struck, purging) gets an entry in `after` in `scripts/playtests/reference.js`. Don't clear robots while stepping a fight's state: with its wave dead the purge ended itself, and the plate showed 0.24 of the mist. Play it out, then clear them on the last frame (`held: true`).

## Spots and routes: `src/levels/<id>/playtest.json`

```json
{ "spots":  { "lever": { "from": [24, 14.8, -92], "at": [26.8, 16.2, -92.4] } },
  "routes": { "intake-nursery": [[31.1, 15.1, -90.2], [39.4, 14.5, -90.2]] },
  "vaults": { "mezzanine": { "from": [12.3, 19.25, -97.8], "over": [12.3, 20.3, -95.06] } } }
```

`from` and route points are **feet** positions. Every zone checkpoint is already a spot, and `info` lists zones and doors to draft from. Add a route for every path you build or change.

**vault** runs from `from` at `over` (a point on the rail), jumps and holds forward. It fails as `ceiling` (jump cut short), `blocked` (full jump, guard still in the way) or `perched` (landed on something at deck height past the rail).

**walk** runs each route there, back, 0.5 m off-centre on each side, and strafing both ways. It never jumps, ignores story locks and removes robots (`--fight` keeps both). Cut a gap in a floor and every route over it fails: end them at its edges (`rg` the route file for the old points). A `FAIL` names the pass, the position and any door nearby, and saves one picture. Treat it as a level bug until the picture shows the route was drawn wrong.

Habitation has scripted shutters outside the normal door list. Use `habitation --intro --hud --fight --run scripts/playtests/habitation-review.js` for reverse dashes and tram restart, or `habitation-truce.js` for skips and backtracking (add `-e 'globalThis.breakTruce = true'` for shield hits and death). A dash crossed the line while the service shutter was only 71% open.

For the freight lift use `foundry-refit --sheet --run scripts/playtests/freight-join.js` for both sides with recorded timings (the fade started at +11.4 m). Also boot `habitation` directly. Loading it after the Foundry hid a missing material because the shaft paint was already loaded.

For the join between Hydroponics and the Foundry use `--run scripts/playtests/pipe-join.js` on each level (30 s; its first lines give both commands). To play the whole of Level 2 across the join, `full-run.js` with `{ join: true }` takes several minutes. Omit `--hud`: the keycard banner covers both ladders.

**What a replay can't see:** it steps the game itself, so the normal frame loop never runs. The title also turns the player's view while it waits, so a level played by its address starts facing anywhere unless its script sets `player.yaw` in `start()`: Habitation opened on a blank wall, with the docks going by behind you, and every film looked right. For a report of a freeze, drive the page without `playtest` (see `load-time.ts` for the browser setup) and watch `pageerror` and the frame count. An error in play is kept in the load report with where it happened: ask for *Copy load report* on the title screen.

## `-e` and `--run file.js`

`-e` runs first in its own scope: pass values to a `--run` script through `globalThis`, never `const`. Put a space somewhere in the string: without one npm leaves it unquoted and the shell expands `{a:[1,2]}` (`unknown command "globalThis.PATHS=2"`). In scope: `c` (`__cryo`, `src/main.ts`), `g` (the game), `p` (`src/dev/playtest.ts`), `V` (`Vector3`), `await shot(name)` (without `await` you get `{}`). Use distinct option names. The element id `skip` made `globalThis.skip` truthy and cut three Foundry scenes to 1 s each. Use `globalThis.skipFoundry`. For one line per case return `{ caseLines: strings }`. A bare expression is printed; with statements, `return` what you need. Over 1,500 characters, the whole result goes to `result.json` under `--out`.

```sh
-e 'c.state()'
-e 'p.pose([24,14.8,-92], [26.8,16.2,-92.4]); return await shot("lever")'
-e 'p.step(1, {keys: ["KeyW"], fire: true}); return [g.enemies.length, g.player.health]'
```

`p.camera(from, at)` watches from anywhere (the hands disappear) until `p.camera()`. `--sheet` puts every `shot` of the script into one labelled picture: use it to read motion.

`p.step(seconds, {keys, fire})` advances the game (nothing moves otherwise) but draws nothing: call `p.render()` before you read `c.render()`, which gives the last frame's costs. `fire` holds the trigger (`c.give()` first, or there is no gun); a fresh click, which a punch needs, is `{buttons: ['r2']}`. `p.work(signal)` holds E on a lever, wheel or crank until it gives. `p.unlock()` opens story locks (and stops the Foundry refit's script), `p.clearRobots()` empties the room.

For simulated controller input use `p.step(seconds, {buttons: ["r2"], axes: [0, -1, 0, 0]})` (names in `src/game/controller.ts`, left then right stick). Read charge as a number before release. In Wake Cycle, `c.give(); p.step(.5,{buttons:["r3"]}); p.step(1.7,{buttons:["r2"]})` gave `g.weapons.wind.charge` 1, then `p.step()` gave 0 and swing 0.05. Menus need a normal boot: `node scripts/controller-menus.ts` checks title, pause, settings and unplugging in 15 s (add a line there for any new menu).

Options: `--intro` (keep the level's opening), `--hud`, `--size WxH`, `--quality medium|low`, `--sheet`, `--headed`, `--fight`, `--timeout s`.

**Time a moving scene, don't only check where it ends.** Log the position every 0.1 s and compare it with the end of the last line (`ffprobe` gives a clip's length). The freight lift passed as "finished, rose 18.1 m" for days while it hung still in mid-shaft for the last 3 s of HALCYON's line.

## What it can't tell you

Sound, how mouse look and hits feel, and real frame rate. Routes that need a jump, dash or climb aren't walked: drive them with `p.step`. Say in your report what you couldn't check.

## Keep this cheap

This skill and `scripts/playtest.ts` should get leaner with use. Improve them in the same change whenever:

- you wrote a long `-e`, or the same one twice: make it a command or a `p` helper;
- the output had lines you didn't need, or left out one you then ran again to get: change what it prints;
- you had to read the script or source to use it: put the missing fact here;
- you needed two boots where one would do: let one call do both.

This file is read every time it triggers, so every line has to earn its place. Cut what goes stale.

## Before you say it works: `npm run check`

`npm run check -- foundry-refit` waits for typecheck, tests, build, every walk and the level's full runs, two browsers at a time, and prints a line for each with its log. It exits 1 if anything fails. `--walk=a,b` limits the routes, `--cull=a,b` compares the culling along routes, `--run 'file.js::setup js'` adds a script, `--only types,tests` picks steps.

- Run it once in the foreground with a long wait, and read what it prints. Don't start it in the background and reread its logs: three sessions spent 294 calls on that.
- A pass is kept for the commit, for every worktree, and reused only for the same commit with nothing uncommitted (Chris's `TODO.md` aside). So commit, check, report the commit; the lead's own `check` then answers at once. `--fresh` runs everything again.

## Running several at once

- Give each run its own `--out`. Three at a time is safe. Two of them beside the test suite and a build made 30 tests time out.
- The Foundry full run can end in a death at the Titan (1 run in 8, 2026-12-31). One seed does not replay exactly: 463 s, 478 s and a death from the same trial. Run three trials before you blame a change.
- To learn whether a failure is yours, run the same script on the last commit: `git worktree add --detach playtest-out/base HEAD`, run it from there, then `git worktree remove --force playtest-out/base`. Remove it before `npm test`, which would pick up its tests too.
- Set a scene up for every reference camera that needs it. FL1 and FL2 showed a shut gate on their own because only TN2 had opened it. Both now open it in reference.js.
- Check the unstepped opening with `--intro -e 'await shot("boot")'`. Foundry’s player had the correct yaw but the camera and SPARK were both at the world origin until the first tick. A pose hid it.
- A Foundry ladder stopped at y=1.69 under a hanging load. Test the climb with input at ±0.48 m, then turn and drop. Narrowing the overhead collider by 0.5 m cleared all nine climbs (`scripts/playtests/repair-ladders.js`).
- **A test player that steers by waypoints must turn before it runs and take small steps near one.** At 0.1 s a step it is a metre a tick, circled a doorway for 14 minutes and looked like a blocked door. Stop a run that reaches nothing new for two minutes.
- **One robot sent once proves nothing:** crawlers weave at random, and one fell down a ladder's opening in a script that had passed for days. Send one from every side, want half, and check each has room with `g.physics.embedded` (two had been spawned inside a cart and never moved).
- For the Foundry feed climb use `--intro --hud --sheet --run scripts/playtests/quench-arrival.js`. Without `--intro` the grate is already shut. A held skip needs 0.9 s after release. At 0.85 s the player was still climbing.

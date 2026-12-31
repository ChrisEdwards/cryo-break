# Level 2 robots

**The source of truth for the Harvester, the Eel and the Pollinators** (decision 144). All three are enemies you fight. The Eel and the Pollinators are prototypes: their sounds are unheard synth recipes, and nobody has played against them yet.

**Who appears:** new robots lead. Wasps and crawlers support them, with Level 2 skins in its palette. Bulwarks and striders, the slow humanoid-style walkers, appear rarely, if at all.

**Palette:** the farm's own machines, turned on you. Worn agricultural sage and olive, with ochre and safety-orange hazard parts, black rubber, and steel scuffed bright at contact points. Not HALCYON's white. Only her retrofitted optics stay blue, turning amber when engaged.

## Every robot gets the same treatment

Detailed and realistic, never simple. Chris: "more importantly, they need to MOVE realistically."

- **Research first:** the real machine or animal each one copies, and the animation techniques that sell it. A short motion brief, with references, before modelling.
- **A real model:** built for its job, every part with a purpose. Skinned with the `unique-skin` skill. A Showroom entry, judged up close, moving.
- **Procedural motion:**
  - physics-driven bodies with momentum and weight;
  - IK limbs that plant on real level geometry;
  - secondary motion: cables swinging, joints settling, sensors tracking;
  - no canned loops for the core movement.
- **Combat:** per-part damage, a readable telegraph, a freeze state, a Cryo-Break shatter that suits its body, an amber-when-engaged optic, positional SFX, and DESIGN.md's attack tokens and fairness rules.
- **Tests** for its movement and state machine, and visible-Chrome checks of it moving through the real level.

**Limits that keep the scope safe:** Harvesters move only on tagged structures, Eels only through a few fitted ports, and flocks fight only in authored flight volumes. The most custom motion goes into the tower fight, the pipe arrival and the swarm freeze.

## The Harvester

A long-limbed, four-armed tower-tending robot, built to reach every tray on grow towers up to 26 m tall. **Home:** the Tower Hall. **Built,** with its own skin and motion. Its pictures: [HV1](../../reference-images/hydroponics/HV1.jpeg), [HV2](../../reference-images/hydroponics/HV2.jpeg).

- **How it moves:** like an ape (Chris, 2026-12-30: "like a chimpanzee when hanging"). It swings hand over hand along tower frames and the Tower Hall's overhead harvest rails (decision 160), climbs their uprights, drops beside you and stalks the floor on its knuckles.
- **Attack:** a lunge with pruning blades, after a visible wind-up.
- **Weak point:** the central drive hub. The hit test follows the hub you see, whichever way the chest hangs.
- **Frozen mid-swing,** it falls and shatters on the deck.
- **Fairness:** a shadow and a sound for 0.55 s before it drops, both hands holding and legs drawn up.

### How it swings

The front arms are its arms and the rear ones its legs. Numbers are in `T.harvester` and `T.motion.harvester`.

| What an ape does | Here |
| --- | --- |
| Hangs from **one** hand, in line with that arm | The body swings on a true arc about the hand that holds. That hand never moves: a test checks it every frame |
| Goes fastest at the bottom, slowest as it changes hands | `strideAt`: about twice as fast under the hand as at the ends |
| Turns its shoulders round the holding arm to throw the other forward | the chest yaws 35° each way, and tips toward the hand that holds |
| Brings the free arm down past its hip and up from below | a curve through a point beside the body, elbow trailing, wrist limp until the catch |
| Holds with both hands for an instant | from 0.92 of one swing to 0.07 of the next |
| Trails its legs going down and tucks them going up | springs, a little late, and the two sides never together |
| Hangs at rest, turning slowly, limbs loose | the last swing dies away over about 2 s |
| Slows into a corner and turns on its arm | a turn over 0.4 rad starts and ends the swing nearly still |
| Climbs upright, belly to the post, opposite hand and foot | `climb` in the same file: each hand's place depends only on height, so none slides |

- **A swing spans two links** where they run straight, up to 3.1 m: past about 1.4 arm lengths an ape has to let go and fly, which it doesn't do yet. It plans one hold beyond the next, because the free hand is already on its way there.
- **The code:** `src/game/harvester-swing.ts` (the swing and climb), `harvester-body.ts` (chest and arms, no game attached), `harvester.ts` (the fight), `render/robots-harvester.ts` and `robots-harvester-skin.ts` (model and paint).
- **See it frame by frame:** `npm run showroom -- harvester 90,0,6.4 --pose swing@1.3,swing@1.4,hunt@2,climb@1,idle@3 --at 3.9 --settle 0.05 --cols 5 --size 400x440`. In play it's `tower-hall.js`.
- **Handholds are level data** (`tower-rails.ts`): bare rail between two pale collars, a block where beams meet.

**Studied for it:** footage of [gibbons and siamangs](https://commons.wikimedia.org/wiki/Category:Videos_of_Hylobatidae), frame by frame; [Lee's gibbon motion planner](https://www.jzblee.com/static/files/JasonLee_brachiation_paper_20220422.pdf) (both hands hold briefly, the free arm goes round the body); the [point-mass model](http://ruina.tam.cornell.edu/research/topics/locomotion_and_robotics/point_mass_model/point_mass_model.pdf) (when to swing and when to fly); [Learning to Brachiate](https://arxiv.org/pdf/2205.03943) (one hold of look-ahead is enough); [Fleagle](https://www.nature.com/articles/248259a0) and [Michilsens](https://pmc.ncbi.nlm.nih.gov/articles/PMC2750765) (legs and elbows); [Bertram](https://pubmed.ncbi.nlm.nih.gov/11471130/) and [Usherwood](https://pubmed.ncbi.nlm.nih.gov/12682095/) (energy).

## The Eel

A segmented pipe-inspection snake robot (real technology). **Home:** the Pump Hall, and two more in the water tank at the end.

- **How it moves:** it travels inside irrigation mains, ducts and water channels, and bursts out of flanges and vents to coil and strike.
- **Damage:** each segment can be hit on its own. Frozen, it locks rigid and shatters like a chain of icicles.
- **It is how heat squads arrive:** you hear it coming through the plumbing before a flange blows. **Still to decide** whether every heat squad is Eels, or which other robots can use the same ports. Squads can already come through doors and vents.
- **Built** (`src/game/eel.ts`, `eel-body.ts`; model in `src/render/robots-hydro.ts`; numbers in `T.eel`). Eleven links. The caged one in quarantine is the same robot at 0.68 scale, worked by a script (`inspection-eel.ts`).
  - **It hunts** in an S, running alongside you, and every link follows the line its head drew. Then it plants its tail, rears above you, opens three petals round a spinning cutter, and strikes.
  - **It learns.** Its first strike goes where you are. After that, as it commits, its head swings ahead of you along the curve you are running. Keep circling and it bites; turn back and it misses. If you are outrunning it, it spits.
  - **Shooting it:** the open maw takes 1.6×, and enough damage while it rears breaks the strike. Any link behind the neck can be shot through, and everything behind that comes off.
  - **Cold** creeps along it from where you hit it. A Cryo-Break runs outward from the blow, link by link.
  - **A pipe** is `buildPipePort` and `PipePort` (`pipe-port.ts`): the blank rattles and glows for `T.eelPort.warn`, blows off, and the Eel slides out braced on the bore. Give it a `chasePoint` for the room's ways round.
  - **A scripted entrance** sets `eel.cue` (rear and wait, then charge a point). `drop()` lets it fall limp and lie stunned, arcing, before it gathers itself.
- **Research:**
  - snake-robot locomotion: CMU Biorobotics Lab's modular snakes, Hirose's serpenoid curve;
  - the gaits: lateral undulation, sidewinding, rectilinear, concertina inside pipes;
  - real pipe-inspection crawlers.
- **Engineering:**
  - **A small network of dry inspection bypass pipes**, authored, with real bore, bend and flange clearance.
  - **Motion:** braced against the pipe wall inside it, and a traction-driven gait on the floor outside. The change between the two keeps the body supported and the segments evenly spaced.
  - **The outlet is held until the tail is clear.** It starts inside the pipe, with sound and the gate moving ahead of its head. Links can be hit as they emerge.
  - **When frozen or severed,** it recovers in a way that frees the port and lets the wave finish.
  - **Tests:** `tests/eel.test.ts` covers emerging, freezing halfway out, bends and spacing at 25 to 144 fps, severing, and who a strike catches. Still to come: retracting, a blocked mouth, and a committed squad while you cross the garden threshold.

## The Pollinators

Dozens of palm-sized pollination drones flocking as one cloud. **Home:** the Tower Hall's last fight, and one clump in the nursery.

- **Built** (`src/game/pollinators.ts`, `flock.ts`; numbers in `T.pollinators`). A clump is one enemy of 14 drones, or 10 asleep in the nursery.
  - **It mills** round you, parting round cover. Out of sight, it looks for a spot nearby that can see you, then follows your trail, then feels its way out from you. You can't hide from it for long: across the whole Tower Hall it takes 5 s on average, and under half a minute nearly always.
  - **It attacks** by gathering into a ring that burns brighter and tighter, then pouring through where you were heading. At most five drones sting per dive.
  - **Shooting it** takes a drone or two per bolt. The last two give up.
  - **Drawing them:** one set of batches for every drone in the level. Fine parts are drawn within 11 m, and clumps well behind you not at all. Call `pollenRenderer(g)` as a level loads if its first clump arrives later.
- **How it moves:** murmuration patterns, folding, splitting and diving at you.
- **Frozen:** one frost burst freezes a clump, which falls like hail.
- **Research:**
  - Reynolds' boids;
  - the starling studies (Ballerini et al., each bird following its ~7 nearest neighbours, scale-free correlation);
  - real robotic pollinator drones;
  - performance: GPU-instanced bodies with a CPU flock budget inside DESIGN.md §9.4.
- **Engineering:**
  - **The combat unit is the clump, not the drone.** A flock is a few clumps, each attacking on its own, sharing attack tokens, with readable dive cues.
  - **Hits:** real per-drone hit spheres in a bounded local query.
  - **Flight:** instanced bodies, bounded neighbour work, authored flight space plus local obstacle avoidance. Little airframes that bank, brake and hover with readable rotors at shotgun range.
  - **Shattering:** a clump shatters, drops loot, adds to the Chain and takes heat as one. Most frozen drones become pooled visual debris.
  - **Budget:** a cloud looks like dozens and still fits the active-enemy budget. Count clumps, drones, queries and debris separately. The ~7-neighbour result guides the steering; it is not a gameplay constant.

## Engine work for robots that aren't one body

Enemy movement, line-of-sight culling, aim assist, frost, drops and wave recovery mostly assume one body and one chest per enemy.

- [x] Authored movement proxies and separate damage volumes: `Enemy.parts`, `nearestPart()` and `looseParts` (parts with no colliders).
- [ ] **Test:** direct pellet and melee hits, the Volt-Lance piercing them (each target hit once), frost on an exposed tail or a single clump, and wall occlusion.
- [ ] **Shots, visuals and colliders stay in sync** in slow-mo and at 30, 60 and 120 fps.
- [ ] **Recovery logic respects their topology:** grips, pipes, flocks. The ordinary waves' watchdog and respawn warps need fixing too, not just the heat squads' arrivals.
- [ ] **First use:** prewarm the robots that only arrive with squads.
- [ ] **A Showroom fixture** with real grips, a pipe and flight space. `npm run showroom -- eel --pose rear` poses the Eel; the swarm only stands.

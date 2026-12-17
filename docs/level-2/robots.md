# Level 2 robots

**The source of truth for the Harvester, the Eel and the Pollinators** (decision 144). None of them exists as an enemy yet. The caged Eel in quarantine is a scripted appearance (`src/levels/hydroponics/inspection-eel.ts`).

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

A long-limbed, four-armed tower-tending robot, built to reach every tray on grow towers up to 26 m tall. **Home:** the Tower Hall.

- **How it moves:** like a gibbon, swinging hand over hand along tower frames, the Tower Hall's overhead harvest rails (decision 160) and the undersides of catwalks. It drops behind you, then scuttles low across the floor.
- **First version:** a rough one, built with the Tower Hall blockout. What's in and out is in the [blockout brief](rooms.md#blockout-brief).
- **Attack:** a lunge with pruning blades, after a visible wind-up.
- **Weak point:** the central drive hub.
- **Frozen mid-swing,** it falls and shatters on the deck.
- **Research:**
  - gibbon brachiation: pendulum swing and ricochet gait, the flight phase between holds, hand-hold choice;
  - real crop-handling robots and gantry harvesters, for the mechanics;
  - climbing procedural animation, e.g. how *Rain World* and *Overgrowth* do procedural creatures.
- **Engineering:**
  - **Handholds are level data:** a graph of grips on real tower frames and catwalk beams, with reach, swing clearance, safe landings and a route back up from the floor. Build one tower bay before fixing its geometry.
  - **Motion:** a pendulum that carries momentum, hands locked to the world, two arms carrying the weight while the other two reach or brace. Prove continuous-contact swings first; allow one ballistic leap, across one measured gap.
  - **Fairness:** a shadow and a sound before it drops on you, and a window to dodge.
  - **Freezing:** define when the fall shatters it, and award the Cryo-Break once.
  - **Tests:** blocked grips, severed arms, chasing you across tiers on the floor, freezing at the top of a swing, on release and on landing.


### Blockout motion references

[Bertram et al., *Mechanical energy oscillations of two brachiation gaits*](https://pubmed.ncbi.nlm.nih.gov/11471130/) describes the pendulum-like energy exchange in continuous-contact brachiation. [Usherwood and Bertram, *Understanding brachiation*](https://pubmed.ncbi.nlm.nih.gov/12682095/) describes the transfer between supports. Use that transfer as the readable beat: swing below a planted pair, then catch the next grip before letting the old pair go. Carry the body's velocity into a release or freeze; give the player a warning at the landing point while they still have time to move.

## The Eel

A segmented pipe-inspection snake robot (real technology). **Home:** the Pump Hall, and two more in the water tank at the end.

- **How it moves:** it travels inside irrigation mains, ducts and water channels, and bursts out of flanges and vents to coil and strike.
- **Damage:** each segment can be hit on its own. Frozen, it locks rigid and shatters like a chain of icicles.
- **It is how heat squads arrive:** you hear it coming through the plumbing before a flange blows. **Still to decide** whether every heat squad is Eels, or which other robots can use the same ports. Squads can already come through doors and vents.
- **Built: the caged appearance.** The drive links have rubber traction rollers, sprung bogies and bellows over their joints, drawing on articulated in-pipe robots. Each link follows the previous one at a fixed distance across the tray bed and into the flange. The sensor looks toward the player before the train accelerates. [CMU Modular Snake Robots](https://www.ri.cmu.edu/project/modular-snake-robots) · [Ritsumeikan AIRo inspection robots](https://iros2022.org/malab/www.malab.se.ritsumei.ac.jp/top/robot/inpipe_e.html)
- **Research:**
  - snake-robot locomotion: CMU Biorobotics Lab's modular snakes, Hirose's serpenoid curve;
  - the gaits: lateral undulation, sidewinding, rectilinear, concertina inside pipes;
  - real pipe-inspection crawlers.
- **Engineering:**
  - **A small network of dry inspection bypass pipes**, authored, with real bore, bend and flange clearance.
  - **Motion:** braced against the pipe wall inside it, and a traction-driven gait on the floor outside. The change between the two keeps the body supported and the segments evenly spaced.
  - **The outlet is held until the tail is clear.** It starts inside the pipe, with sound and the gate moving ahead of its head. Links can be hit as they emerge.
  - **When frozen or severed,** it recovers in a way that frees the port and lets the wave finish.
  - **Tests:** emerging, retracting, a blocked mouth, freezing halfway out, a committed squad while you cross the garden threshold.

## The Pollinators

Dozens of palm-sized pollination drones flocking as one cloud. **Home:** the Tower Hall's last fight, and one clump in the nursery.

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

- [ ] Authored movement proxies and separate damage volumes.
- [ ] **Test:** direct pellet and melee hits, the Volt-Lance piercing them (each target hit once), frost on an exposed tail or a single clump, and wall occlusion.
- [ ] **Shots, visuals and colliders stay in sync** in slow-mo and at 30, 60 and 120 fps.
- [ ] **Recovery logic respects their topology:** grips, pipes, flocks. The ordinary waves' watchdog and respawn warps need fixing too, not just the heat squads' arrivals.
- [ ] **First use:** prewarm the robots that only arrive with squads.
- [ ] **A Showroom fixture** with real grips, a pipe and flight space. Its motion toggle only drives the Titan today.

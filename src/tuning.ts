// Every number a designer might want to change lives here. Edit + save: Vite hot-reloads.
export const T = {
  porter: {
    hp: 260, walk: 6, range: 18, tell: 0.9, speed: 13, run: 23, reach: 1.6,
    carry: 3, hold: 1, backOff: 1.4, damage: 9, gap: 4, stun: 1.5, rear: 2.5, recover: 1.2,
  },
  attendant: {
    hp: 90, ride: 7, hang: 1.2, near: 1.35, tell: 0.8, interrupt: 20, gravity: 32,
    radius: 1.6, damage: 15, stun: 1.5, walk: 6, reach: 1.5, swipe: 0.32, cut: 5, pause: 1.1,
    floor: 8, quiet: 2, returnRange: 3, climb: 1,
  },
  pad: { dead: 0.15, outer: 0.95, curve: 1.85, yaw: 5, pitch: 3.5, precision: 0.38, trigger: 0.25, menuThreshold: 0.5, repeatDelay: 360, repeat: 110, scroll: 1100, reportGuard: 700, mouseWake: 24 },
  motion: {
    biped: {
      advance: 0.57, sideAdvance: 0.23, maxSwing: 0.32, lift: 0.175, shift: 0.052, rest: 0.105,
      crouch: 0.145, slamDrop: 0.26, stompLift: 0.36, chargeLean: 0.29, swing: 0.43, recoil: 0.15,
    },
    harvester: {
      stride: 2.45, drop: 0.16, response: 17, windPitch: 0.22, lungePitch: -0.31,
      carry: 0.13, mount: 0.24, // s for a hand to get from what it was doing to a new mode's pose, and on or off an upright
      // on a rail: how much of the arm's angle the chest takes, how far it tips to the arm that holds, how far the shoulders turn
      follow: 0.78, tilt: 0.36, twist: 0.62, settle: 13, give: 0.11, climbStep: 1.4, untwist: 9,
      behind: 0.5, stepMin: 0.13, stepMax: 0.24, // m the body leaves a standing hand behind before it steps; s a step takes
      gaze: 0.5, // rad its lens can turn in the hub
    },
    titan: { elevation: 0.37, gripDelay: 0.19 },
    wasp: {
      thrust: 0.035, drag: 0.034, bank: 0.46, response: 15, kick: 0.17,
      velocityResponse: 17, doorApproach: 6, doorExit: 1.8, doorSpeed: 5.8, doorSteer: 7,
    },
    wreck: { settleTime: 0.32, drift: 0.024, rock: 0.065 },
    strider: { reach: 1.4, lift: 0.4, transfer: 0.125, kick: 0.19, step: 0.205 },
    crawler: { lift: 0.145, stride: 0.93, lean: 0.09, settle: 19 },
    hauler: { pitch: 0.065, roll: 0.045, suspension: 10, sensor: 12 },
  },
  titan: {
    charge: {
      wind: 0.95, duration: 1.8, distance: 19.8, launch: 0.18, brake: 0.32,
      impactSpeed: 2, stride: 3.2, lean: 0.32, tuck: 0.17, pump: 0.24, compression: 1.16,
    },
    period: 0.49, swingFraction: 0.86, stepLength: 2.55, sideStep: 1.42, minGap: 1.55, restTolerance: 0.32,
    sweepCrouch: 1.52, maxStep: 0.65, clearance: 0.6, outward: 0.13, ankleHeight: 0.62, impact: 2.8,
    shift: 0.31, rise: 0.09, twist: 0.155, armSwing: 0.35,
    advance: 3.65, retreat: 2.4, circle: 2.9, turn: 1.65, response: 4,
  },
  player: {
    speed: 11, // m/s ground speed
    accel: 120,
    decel: 140,
    airControl: 0.45,
    gravity: 26,
    jumpHeight: 1.35, // meters
    coyote: 0.11, // seconds you can still jump after leaving a ledge
    jumpBuffer: 0.13,
    dashDist: 6,
    dashTime: 0.14,
    dashCharges: 2,
    dashRecharge: 1.1,
    radius: 0.4,
    halfHeight: 0.5, // capsule cylinder half height -> total height 1.8
    eye: 1.62,
    hangTime: 0.35, hangSlack: 0.05, // s in the air, pushing and within this many metres of one spot, before you count as caught in a slot
    vaultClear: 0.4, // m of ceiling kept above a full jump's head over any railed deck, so you can always jump the rail
    maxHealth: 100,
    maxShield: 100, // the Overcharge Shield. Only damage takes it: it never runs down, and goes with you into the next level
    overcharge: 50, // what one pickup adds
    shieldAbsorb: 2 / 3,
    regenDelay: 4, // seconds without taking damage before health starts regenerating
    regenRate: 5, // health per second once regenerating
    fov: 100, // HORIZONTAL degrees (converted to three.js vertical FOV per aspect ratio)
    sensitivity: 0.0009, // radians per mouse count at 1.0x (~25 cm/360° at 800 DPI, a typical shooter default)
    doorAssist: 5, // m/s of sideways nudge that funnels you through a doorway you're running at slightly off-centre
  },
  suit: {
    reachRate: 30,
    withdraw: 0.48, // seconds from releasing a grip to hands below frame
    drawStart: 0.39,
    drawDuration: 0.24,
    shoulder: [0.205, -0.25, 0.03], // from the eye, on the right; the sleeve's open end stays behind the camera
    upperLength: 0.36,
    foreLength: 0.31,
    elbowOut: 0.5, // radians the elbow hangs out from straight down
    wristBack: 0.34, // radians the wrist is bent back in a working grip
    slant: 0.42, // radians the hand may turn across a bar before the wrist has to bend sideways
    slantIn: 0.2, // the same, toward the thumb
    gloveScale: 1.1,
    sleeveScale: 1.2,
    viewScale: 0.84, // the arms and what they hold are drawn this much nearer than they are, so the hands fill more of the view
    nearest: 0.34, // metres from the eye that a held thing is drawn at the least
    contactRange: 0.80, // eye to control, separate from prompt distance
    stepSpeed: 4.6,
    stepEase: 26,
    leftReach: -0.28, // metres left of centre at the start of a lever pull
    wheelLift: 0.07, // clear the rim on the return stroke
    wheelRetreat: 0.05,
    rungClear: 0.12, // metres the reaching hand stands off the rungs it passes
    maxStepDown: 0.23,
  },
  button: { // one tap of E: the hand comes up and slaps it
    seconds: 0.47, // from the hand rising to the cap all the way down
    windup: 0.62, contact: 0.86, // fractions of that: the palm at its highest, and on the cap
    lift: 0.27, // m the palm rises off it
    cock: 0.62, // rad the wrist is bent back at the top of the swing
    kick: 0.16, // trauma as it lands
    dwell: 0.17, // s the palm stays down
    spring: 16, // per second: the cap coming back up
    reach: 1.18, // m from the eye: the corner of a wide desk can hold you 1.14 off
    reachFor: 0.9, // s a tap from a few steps off has to get you there
  },
  valve: {
    rimRadius: 0.365,
    tubeRadius: 0.026,
    seconds: 2.65,
    pulls: 3, // 60 degrees each after the shared 30-degree start
    plant: 0.075, // fraction of interaction spent setting both hands
    opening: 0.26, // first 30 degrees under load
  },
  climb: {
    speed: 5.6,
    rungSpacing: 0.38,
    rungStart: 0.24,
    rungRadius: 0.03, // thin enough for a glove to close round
    rungGrip: 0.036, // the rubber where the hands go
    standOff: 0.58, // feet in front of the rung plane, clear of the deck lip
    grabWidth: 0.58,
    grabDepth: 0.95,
    alignSpeed: 9,
    lookDown: -0.32, // radians
    releaseTime: 0.36,
    kickBack: 6.5,
    kickUp: 4.8,
    stepIn: 0.67,
    landingSkin: 0.024,
    mantleTime: 0.20,
    mantleReach: 0.83,
    mantleMin: 0.45,
    mantleMax: 2.0,
    rungsPerReach: 2, // alternate grips every two rungs at combat pace
    firstBreath: 0.46,
    breathEvery: 1.35,
    workRange: 2.25,
    workAimDot: 0.935,
    workReturn: 2.5, // fraction of full travel returned per second
  },
  /** Focusing a hand control (lever, valve, crank). The aim cone above (workRange/workAimDot or a control's own
   * `interaction`) is the long-range test; these keep it easy up close and steady at the edges. */
  hurt: { // being hit (Player.recoilFrom, Hud.damageFrom)
    full: 24, heavy: 11, // damage at which the feedback is at its strongest, and from which it is the heavy blow
    shielded: 0.6, // how much of a hit you still feel when the shield takes it
    volume: [0.55, 1], earshot: 1.4, // m to the side it came from
    duck: 8, duckFor: 0.14, // dB and s the music falls for a heavy hit
    roll: 0.05, nod: 3.2, // rad, and the head's spring
    edge: 0.85, // s the red stays at the side you were hit from
  },
  doorIntent: { // a shut door only says why when you try to walk through it (src/game/door-intent.ts)
    gap: 0.35, // m between you and the leaf
    push: 0.5, facing: 0.5, // how squarely you steer at it and look at it: 0.5 is within 60 degrees
  },
  focus: {
    zoom: 4, // times: the smallest note (7 mm letters, on the floor) comes up 14 px tall on a 1080p screen, from standing
    tap: 0.22, // s: let go sooner and it stays on
    timeIn: 0.16, timeOut: 0.12, // s
    vignette: 1.1, // the frame's edges darken by this much of a guided moment's
    hintRange: 3.2, hintAim: 0.95, hintFor: 6, // m to something written, dot of your view to it, and s of the prompt in all
  },
  interact: {
    nearRange: 1.45, // eye to grip: inside this, facing the control in plan is enough, however far down you look
    nearFacing: 0.45, // horizontal facing dot inside nearRange (about 63 degrees either side)
    stickyRange: 1.18, // a focused control keeps focus out to this multiple of its range...
    stickyDot: 0.12, // ...and this much below its aim and facing dots, so the prompt never flickers at an edge
    stickyBehind: 0.05, // ...and this far behind the control's face, where otherwise it can't be focused at all
    acquireGap: 0.4, // s without focus before acquiring the same control again plays the acquire blip
    glowIn: 12, glowOut: 6, // per second: the handle's rim light easing in and out
  },
  quarantine: {
    leverInteraction: { range: 3.4, aimDot: 0.70 }, // wide enough to catch the lever while facing the gate
    leverAccentAt: 0.64, // the pull is still ringing when the release catches
    gateOpenTime: 0.64,
    leverNudge: 4, // s at the shut gate, with nobody talking, before SPARK points out the lever
  },
  nursery: {
    navRefresh: 0.15, // s between route queries for each crawler
    wakeFirst: 4.6, // m: room to line up the first canister from the ramp
    wakePair: 6, // their canister can be shot from the mouth of their bay before they stir
    swarmDelay: 1.1, // s of quiet after the last crawler before the seed trays stir
    swarmSight: 17, swarmEdge: 0.72, // m, and how far out from the middle of the view (1 is its edge), at which you can make them out
    swarmOut: 1.5, // s outside the room before they are put back in it: the way on needs them dead
  },
  pumpHall: {
    supplyFlow: 0.53,
    supplyHissStart: 0.34, // fraction of wheel travel where the narrowing starts to hiss
    supplyHissPeak: 0.94,
    pipeWarning: 0.55,
    firstPipe: 1.1, // s after the wheel stops before the first blank starts to rattle
    pipeSpacing: 3, // s between one Eel and the next: each gets its own entrance
    afterIce: 1.7, // s from the ice going to the next blank's rattle, so the fall has the stage to itself
    longestWait: 11, // s after the first blank rattles, the others stop waiting for the ice
    recoveryRadius: 9,
  },
  // The one section of the lake that gives way (src/levels/hydroponics/ice-fall.ts)
  iceFall: {
    crackTime: 0.55, crackSpeed: 23, reach: 13, runs: 12, // s from the first crack to the drop; m/s and m the cracks run; how many
    ledge: 0.45, // m in from the edge before a player's weight counts
    eelOn: 2.9, // m in from the edge an Eel's nose gets first, so all of it goes down
    loomLeast: 0.6, watchFor: 0.22, // s it looms at the edge at the least; s of you looking at it before it comes
    watchAngle: 0.62, watchRange: 46, // rad off the middle of your view, m
    stunned: 4.2, // s the Eel lies at the bottom
    pour: 2.6, // s slush runs off the broken edge
  },
  brineGallery: {
    navRefresh: 0.15,
    sightRange: 16,
    fallTime: 0.24,
    spraySlow: 1.25,
    recoveryRadius: 9,
    countBeat: 1.1, // s of quiet between his number and the Engineer's answer
    countLinger: 0.9,
  },
  coilVault: {
    navRefresh: 0.15,
    entryWait: 7,
    entryGrace: 5,
    dropSpacing: 1.1,
    wakeDelay: 1, // s from the water's roar to the first of the crawlers it wakes
    hangWakeRange: 4.1,
    hangWakeTime: 5,
    drainCrack: 0.12, // fraction of wheel travel where the drain starts passing water
    drainSurge: 0.55, // seconds of full flow after the wheel hits its stop
    drainSettle: 3.4,
    drainFed: 0.42, // what the drain settles to while the pumps still feed the main
    drainRunoff: 0.095, // and once the supply is shut
    recoveryRadius: 9,
  },
  // The drain line, heard through its steel along the Jacket Lane and seen running into the Tower Hall.
  drainLine: {
    spacing: 6.6, // metres between the points the flow is heard from
    fedRush: 0.62, // pumps still on: a full pipe, steady
    gravityRush: 0.34, // supply shut: a part-empty pipe
    gravityAir: 0.6, // how much the water laps and splashes in the air above it
    gravitySway: 0.45, // how far the flow sags between slugs
    slugSwell: 0.5, // how much a slug of water lifts the flow as it passes
    ease: 1.4, // how fast one state turns into the next
    slugSpacing: 5.2, // metres between gurgles
    glassAt: 25, // metres down the line to the glass length in the Jacket Lane
    slugSpeed: 17, // m/s: faster than a run, so it always draws ahead
    slugRun: 6, // gurgles after the first
    slugBehind: 1, // gurgles upstream of the player where it starts
    slugRest: 3.1, // seconds before the next
    drips: 7, // the last of the water, once the main is empty
    dripGap: [1.1, 4.2], // seconds between them, first to last
    hallFlow: 0.62, // the stream in the hall's return channel while the main is still fed; 1 is the return fight's
    hallRush: 0.24,
  },
  foundry: {
    squadBudget: 5, squadCooldown: 44, crawlerWeight: 3, titanSquads: false,
    attackInterval: 6, galleryRecovery: 4.5, torchRecovery: 9, beamInterval: 9, beamFire: 1.25, floorGap: 0.65, floorRecovery: 2.6, floorClose: 1.5, crewGap: 1.05, closeGap: 2.15, hookRadius: 62, hookDrift: 7, pipeNear: 4.5, pipeGrace: 2, bridgeTell: 0.75, bridgeGap: 0.7, pipeFrozen: 7, quiet: 3.5, battleEnds: 2, crossing: 14, gateLine: 8, inspection: 140, ride: 9.2,
    doorNear: 6, doorBehind: 2.6, doorOpen: 0.7, gateOpen: 3.6, freightOpen: 2.6, // m at which a card door opens to you, and lets go of you in the last bay; s to open
    doorBeat: 0.4, doorLine: 1.5, doorCrane: 1.5, // the view of the freight door: s before it moves, s before SPARK speaks, how slowly the camera settles
    freezeHint: 5, freezeAgain: 32 }, // s into the Titan's fight before SPARK says how to stop it, and says it again
  combat: {
    beamWarning: 0.5, // s of visible paint before a deck gun commits
    hitstopKill: 0.035,
    hitstopCryo: 0.07,
    cryoSlowmo: 0.4,
    cryoSlowmoTime: 0.5,
    chainWindow: 3,
    overclockAt: 5,
    overclockTime: 6,
    attackTokens: 2,
    frostThreshold: 100,
    chilledLook: 0.35, // how white a robot gets short of frozen: only a frozen one turns white, so white means it has stopped
    frozenTime: 4,
    frozenTip: 2, // s a frozen robot is left standing before SPARK says to hit it
    shatterMinDamage: 10,
    magnetRadius: 4,
  },
  eel: {
    hp: 230, segmentHp: 42, // a body link past the neck gives way at this, and takes the tail behind it off
    speed: 7.6, orbitSpeed: 6.4, orbit: 4.6, turn: 5.4, // m/s, m/s, m, rad/s
    sway: 0.72, wave: 3.1, // rad of heading and m of travel per S on the floor
    mawWeak: 1.6, // damage multiplier into the open jaws
    strikeMin: 1.6, strikeMax: 7.4,
    rearTime: 0.72, commitAt: 0.56, // s of warning, and the moment in it the aim stops following you
    strikeTime: 0.3, strikeReach: 5.6, strikeDamage: 20, strikeRadius: 0.72, knock: 9,
    lead: [0.05, 0.34], // s ahead of you it aims, along the curve you are running: its first strike, and the ones after
    recover: 0.95, stunned: 1.7, // s open-jawed after a miss, and after hitting a wall
    cooldown: [1.5, 2.5],
    spitMin: 6, spitMax: 26, spitTime: 0.62, spitShots: 3, spitGap: 0.13, spitSpeed: 16, spitDamage: 8,
    breakStagger: 46, // this much damage while it rears knocks the strike out of it
    emergeSpeed: 5.4, frostFront: 9.5, // m/s
    shatterGap: 0.034, wreckGap: 0.05, // s between links as it goes
    chargeSpeed: 10.2, fallGravity: 22, // m/s flat out in a scene; m/s² when the floor goes from under it
  },
  eelPort: { warn: 1.7 }, // s of rattling before the blank goes
  pollinators: {
    size: 14, least: 2, droneHp: 4, // this few left and the clump gives up
    radius: 0.14, speed: 8.6, accel: 54, neighbours: 7,
    orbit: 4.8, height: 1.9, centreSpeed: 5.6,
    gather: 0.78, diveSpeed: 16.5, diveGap: 0.028, diveTime: 1.5, diveRange: 17, // s of ring, then one after another
    stingRadius: 0.5, sting: 3, stingMost: 5,
    cooldown: [2, 3.4], regroup: 0.9,
    splash: 0.34, swat: 1.3, // m: what else a bolt takes with it, and a wrench
    crunch: 0.55, // run over them frozen and they break
    lost: 2.5, crumb: 1.5, trail: 90, chaseSpeed: 7.6, // s without sight of you before it follows your trail; m between marks, how many; m/s
  },
  harvester: {
    hp: 65, radius: 0.53, center: 0.65, halfHeight: 0.12,
    gripSpacing: 1.48, hang: 2.23, climbSpeed: 3.6,
    span: 3.1, // m at most between two handholds: past about 1.4 arm lengths an ape would have to let go and fly
    swingSpeed: 5.4, strollSpeed: 3.7, reachTime: 0.36, // m/s hunting and on its round; s to lean back and reach from a standstill
    besideCorner: 0.24, aside: 0.86, // m from a cleat where beams meet to its hand; m its chest keeps off an upright it climbs
    groundSpeed: 7.2, groundTime: 3.4, gravity: 26, dropWarn: 0.55, dropMaxReach: 10.5,
    dropSpeed: 8.5, dropRecovery: 0.48, dropCooldown: 2.3, freezeImpact: 5.5,
    lungeReach: 6.3, lungeWarn: 0.46, lungeSpeed: 16, lungeTime: 0.34, lungeDamage: 18,
  },
  render: {
    mistPixels: 768 * 432, // maximum rays per frame, independent of display density
    fullResAoPixels: 2560 * 1440, // on a screen beyond this (render/output-size.ts), evaluate contact shadows at half width and height
  },
  // Water and ice that show the room through them (src/render/scene-snapshot.ts)
  surfaces: {
    fullCopyPixels: 2560 * 1440, // on a screen beyond this, the copy of the frame they refract is half as wide and high
    reflectionSteps: { high: 20, medium: 10, low: 0 }, // along each reflected ray
  },
  // Shadows from the pooled lamps (src/render/lampshadows.ts)
  shadows: {
    faceSize: 512, // texels across one face of a lamp's shadow cube
    near: 0.35, // m: nearer than this to a lamp nothing casts, so a fixture doesn't black out its own light
    bias: 0.02, slope: 0.006, normalBias: 0.03, // m, m per m from the lamp, m: against acne
    softness: 2, // texels of blur at the shadow's edge
    strength: 0.92, // 1 = a shadowed spot gets none of that lamp's light
    moving: {
      maxCasters: 16, maxShapes: 3,
      minHalfSize: 0.005, selfFade: 0.10, lightFade: 0.28,
      edgeInner: 0.78, edgeOuter: 1.25, fadeFrom: 5.5, fadeTo: 8,
    },
    spark: { // ellipsoids fitted to SPARK's shell and thruster pods, in model space
      body: [0.146, 0.145, 0.15] as const, pod: [0.047, 0.045, 0.075] as const, podX: 0.19, podZ: 0.015,
      bounds: 0.27, selfFade: 0.36, lightNear: 0.44, lightFade: 0.72,
    },
    canister: [
      { center: [0, 0.65, 0], halfSize: [0.34, 0.65, 0.34], box: true },
    ] as const,
  },
  towerHall: {
    frostCount: 268, frostRiseSeconds: 11,
    iceTickMin: 4.2, iceTickSpread: 5.6, railRest: 3.4,
    introCue: 61, introFrom: 65, // the player's x as it starts its swing, and as the deck overhead stops hiding it
    introTo: 82, // run this far in and the hall wakes, whatever SPARK is saying
    introEdge: 0.82, // how far out on the screen the Harvester can be when SPARK names it (1 is the edge)
    introWait: 0.9, // s in the open before he names it anyway
    introHold: 2.6, // s from his first word before the hall notices you walking in
  },
  // The fight after both valves (tower-return.ts). Distances are metres from the nearest deck door.
  towerKeycard: {
    settle: 1.4, // quiet after the last robot before SPARK speaks up
    pipeCrane: 6.5, pitCrane: 1.8, sparkClimb: 4.5, // how slowly each shot moves, and the work light up the pipe
    markerAfter: 45, // seconds of looking before the card gets a marker
    ambushAfter: 0.9, ambushers: 4, ambushGap: 9,
    idleLimit: 6, // a crawler stuck out of sight this long goes back to its post
    lineAfter: 1, // the ambush is over, then "That card opens both doors"
  },
  towerReturn: {
    doorway: 1.6, // clear of a falling bulkhead: shooting anything from here starts the fight
    lockGap: 6.5, // well onto the deck: the fight starts by itself
    lineDelay: 0.75, // the doors land first, then HALCYON speaks
    // each later group joins when this few are left, or after this long. The last one holds until the room has thinned out,
    // which also keeps the robots on screen inside the draw-call budget
    joins: [{ at: 2, after: 20 }, { at: 3, after: Infinity }],
    foundAt: 5, // or when the player walks in on it
    climbOut: 7.5, // m/s, up from under the north deck
    // a robot that neither moves nor has the player in sight and in range for this long is put back on open floor
    idleLimit: 5, flyingLimit: 14, engaged: 14, recoveryGap: 12,
    respawnGap: 16, respawnGrace: 1.8,
    settle: 1.1, // last robot down to the water stopping and the doors opening
    hatchDelay: 1.1, hatchLimit: 10, // the garden hatch opens on SPARK's "Door's open."
    doorCrane: 1.5, doorLinger: 0.9, // the cut to that door: the camera's pace, and how long it holds on the open hatch
    calmWithin: 40, rejoin: 9, // metres: no robot hunting you this near before it plays; how near the door before SPARK leaves it
  },
  // The heat meter's first appearance (src/ui/station-heat.ts): seconds unless marked
  meterArrival: {
    hold: 2.9, holdFree: 2.4, // big in the middle of the view: while SPARK explains it, or with you already in control after a skip
    boot: 0.85, // the bar and the number run up from nothing
    glide: 0.75, settle: 1.7, // to its place on the visor, and pulsing there
    size: 2.1, widest: 0.46, at: 0.3, // times its usual size, but no wider than this much of the view; how far down the view, 0..1
    pulses: [0, 1.15, 2.1], glow: 0.45, // when it flares while it is big, and how much it glows between, 0..1
  },
  // The stranded lift (Level 2's opening, src/levels/hydroponics/lift-script.ts): seconds unless marked
  strandedLift: {
    hull: 0.32, // station heat left by the fireball and the strike: ELEVATED when the meter boots, and still so in the nursery, where cold kills bring it down
    glide: 1.9, brakeAt: 1.15, biteFor: 0.2, // m/s the car is still climbing at, when the brake bites, and how fast it wins
    bob: 0.042, bobRate: 2.3, bobDecay: 1.5, // m the car sinks on its ropes, swings a second, 1/s
    darkAfter: 0.16, darkFor: 2.5, strikeFor: 1.1, // the lamp dies, the dark, and the battery lamp stuttering on
    firstLine: 5.6, // from the start to HALCYON
    // quiet before each line, from the end of the one before
    quiet: { spark: 3.4, seenBy: 0.7, what: 0.9, how: 0.9, justDo: 1.5, fireball: 1.9, both: 1.0, people: 1.4, again: 4.0, cold: 1.2 },
    linger: 1.5, // the readout is up and he has said all he can: a beat, then the hatch
    maxHold: 135, // the scene at RELAXED pace with no voices, silences and all
    toGlass: 3.4, toSpark: 3.0, toHatch: 2.2, // the drift from one thing to the next
    lean: 0.42, leanFor: 0.9, // m toward the glass, and the ease back out of a scene cut short
    frost: { from: 0.2, to: 0.84, over: 66, closeUp: 0.012, after: 0.9, afterFor: 9 }, // growth 0..1 across the scene; extra a second while you watch; where it ends up
    rime: 0.34, // how white the steel gets, 0..1
    breaths: [1.1, 4.6], breathFade: 3.6, // on the glass, from when the view reaches it
    emergency: 4, outside: 0.03, fill: 0.2, // the battery lamp; what is left of the shaft's lamps and of the ambient light
    inCar: 0.22, // how much of it is back once you're free, until you climb out
    lamp: { idle: 0, low: 0.22, on: 1, grief: 0.4, way: 1.35 }, lampEase: 1.6, // SPARK's lamp through the scene
    cues: { heat: 3.0, heatLength: 4.4, wayUp: 4.35 }, // seconds into the recording where the words fall, and its length; the end of the readout line, when SPARK goes up to the latch
    creakEvery: [3.4, 6.2], creakAfter: 1.0, // the cables, only while nobody speaks
    skipDip: 0.75, popAt: 0.75, swing: 0.8, // SPARK works the latch, then the lid goes over
    exitAt: 0.55, exitFor: 0.9, // from the latch letting go: he goes up through the hatch, ahead of you
    black: 0.78, jolt: 0.11, // how dark the stop is (his glow still shows), and m SPARK overshoots as the car stops under him
  },
  heart: {
    fog: 0.8, fogClears: 0.9, fogReturns: 20, // the visor on the way in: how thick, seconds to clear, seconds for the glass to chill again
    muffle: 0.3, // how far off the world sounds behind it, 0..1
    welcomeAfter: 1.5, // seconds on the terrace to take in the view before SPARK speaks
    inviteAfter: 0.5, // a breath after the joke, then SPARK says where he's going and goes
    // He leads the player down the walk: this far ahead (about 6 m of it left at a full run), no faster than this (m/s), and this high over the floor
    lead: 10, leadPace: 17, leadHeight: 1.9,
    joinWalk: 1.5, // seconds for him to swing out onto the walk, and off it onto his dock
    cutAcross: 12, // metres a player on the ground has to be ahead of him, or off the walk altogether, before he gives it up and flies straight home
    flight: 4.6, docking: 1.5, // seconds home across the pond, and down onto the cradle
    lookout: 3.4, near: 9, lower: 1.1, // he waits this high over the dock, in sight across the garden, and comes down (seconds) when the player is this near
    marker: 1.2, // metres over him that his marker floats
    lineGap: 1.5, // quiet between SPARK's invitation and HALCYON's line
    callAfter: 15, atMain: 3.2, atMainFor: 0.6, // seconds without getting nearer before he calls; metres from the main's guard, and how long there, before "Not yet"
    confessAfter: 1.7, // quiet between HALCYON's line and the confession
    hush: 0.3, // how far the garden's light sinks while he confesses
    glide: 2.6, // m/s, easing the player onto the mark
    turnAway: 1.7, wayOut: 2.4, // seconds for the view to swing from SPARK to the main on his last words, and how high up it to look
    linger: 1.6, // seconds held on the main after them
    maxHold: 125, // the scene at RELAXED pace with no voices, pauses and all
    opticDim: 0.12,
    // seconds into each recording where the words fall, and the recording's length
    cues: { broke: 4.99, brokeLength: 5.84, sorry: 3.51, sorryLength: 4.32, coffee: 2.76, coffeeLength: 5.68, onward: 1.95, onwardLength: 3.92 },
    hatchWaits: 1.5, // s the garden hatch gives SPARK to follow you in before it comes down
    memoryDuck: 26, memoryFor: 2.2, // dB off the room, and for how long, as the first memory surfaces
    mainBefore: 0.25, mainRise: 1.8, mainBeam: 0.85, // the light at the main's foot before the confession, and how slowly it comes up after
    followAfter: 5.5, // metres from the dock before SPARK follows
  },
  headerTank: {
    guardAfter: 1.7, guardTime: 1.1, // the main's guard drops once the view has landed on it (T.heart.turnAway), after SPARK's "The pipe's empty."
    doorGap: 3, doorClear: 5.2, linger: 2.4, doorTime: 0.5, // metres out of the main, or seconds in the tank, before the door shuts behind you
    shutterTurn: 1, // radians a shutter turns round the main to stand clear
    hush: 1.25, groan: 0.5, knocks: 9, knockGap: 0.17, // quiet after the door, then the rattle runs down round the wall
    // two Eels, each out of the pipe the rattle ran to: the one ahead, then the one behind while you are busy
    surges: [[0], [1]],
    nextAt: 0, nextAfter: 5, warnKnocks: 9, // robots left, or seconds, before the next one starts round the wall
    gush: 0.9, // seconds of water ahead of each one: any longer and it hides the Eel
    water: { arrive: 0.13, flood: 0.34, rise: 0.7, fall: 1.5 }, // metres deep at the drain, and seconds to come up and go down
    lampsLow: 0.42, lampGap: 0.32, // the inspection lamps in the fight, and how fast they wake along the way up, as SPARK flies there
    navRefresh: 0.15, idleLimit: 5, recoveryGap: 9,
    settle: 0.9, planAfter: 0.9, // the last robot down to the music easing, and to the plan
    // The plan is letterboxed as far as the reactor (three lines), then told on the walk up, which a runner makes in 7 s
    talkAt: 2.3, talkIn: 0.8, // metres ahead of the player that SPARK speaks from, and seconds to get there
    cues: { top: 4.15, topLength: 5.96 }, // "And that's at the top": seconds into the recording, and its length
    flySpeed: 5, flyLeast: 1, flyMost: 1.8, flyFar: 6, // m/s up toward the hatch on that cue with the view on him, seconds at least and most, and metres from the player at most
    letGo: 0.35, restAfter: 0.9, decidePause: 0.2, // seconds: last line to control, control to "And if we do nothing?"
    leadSpeed: 12.5, // m/s, SPARK along the way to the hatch if he couldn't be seen there
    boltThrow: 0.17, hatchAfter: 0.3, hatchTime: 0.75, hatchClear: 0.86, // metres the wheel draws the bolts; then seconds to the slide, for the slide, and how far over (0..1) you can pass
    fadeAbove: 13.4, fade: 1.15, black: 0.5, // metres over the tank's floor where the last climb goes to black
  },
  // the Arc-Wrench's held swing (src/game/wrench-charge.ts) and the ring that shows it (src/ui/charge-ring.ts)
  // where the Volt Lance lands (src/game/volt-hit.ts), all in seconds but `trauma`
  voltHit: { ring: 0.28, star: 0.16, arcs: 0.75, flicker: 0.035, mark: 1.8, stop: 0.045, trauma: 0.28 },
  // the Scatter-Blaster's cone: how far off the crosshair the outer pellets go, across and up, as tangents (0.15 = 15 cm a metre)
  scatter: { pellets: 9, damage: 10, across: 0.15, up: 0.1, jitter: 0.012 },
  // the Quench gun (the Foundry's): lobbed canisters that burst into ice. One freezes a robot it hits, three the Titan
  quench: {
    speed: 28, lift: 2, gravity: 14, // m/s, m/s up, m/s²
    recover: 0.4, // s after a shot before another gun may fire
    // One canister at a time. The moment of each beat, in s from the shot: the hand, the gun and the sounds all follow these
    reload: {
      seconds: 1.5, // until it fires again, whatever else you do meanwhile
      drop: 0.11, // the latch gives and the barrel falls open
      eject: 0.21, // the spent canister jumps out
      reach: 0.44, // the hand brings up the next. With none left it waits here, open
      shove: 0.84, // the heel of the hand goes in behind it
      seat: 0.94, // and it is home
      shut: 1.18, // the wrist flicks it closed, and the coils start to charge
      early: 0.2, // s a trigger pulled too soon is remembered
      spent: 6, spentLife: 14, // empty canisters lying about at once, and the s each lasts
    },
    fuse: 1, // m: passing this close to a robot sets one off, and a burst this close is a direct hit
    radius: 3.5, frost: 110, // m the cold reaches, and the frost of a direct hit: half that at the edge
    hold: 6, tread: 45, // s the ice lasts, and the frost a second it gives a robot standing on it
    loader: 35, // frost a canister puts on the Titan: three to freeze it (Chris: two was "too easy")
    extend: 2, // extra frozen seconds per canister on an iced loader
    cling: 4, // s before a chilled robot starts to shed its frost
  },
  wrench: {
    pullback: 0.12, // s from press to the raised striking pose
    tap: 0.25, // s before the freeze gauge begins filling
    chargeTime: 1, // s from there to full charge: let go at full and the strike freezes
    ringIn: 0.08, ringOut: 0.12, // s for the ring to appear and fade, so a swing held a hair too long doesn't flicker
    readyFlash: 0.36, // s the burst at full charge takes
    readyBeat: 0.75, // s between pulses, seen and heard, while it is held ready
  },
  bulwark: {
    shieldHp: 100, // front shield integrity: ~9 pulse bolts or one point-blank scatter blast
    chargedShieldDmg: 50, // a charged wrench strike also knocks the shield down for 4 s
  },
  prime: {
    hp: 1700, segmentHp: 160, // one charged wrench hit smashes a segment outright
    shielded: 0.15, // share of a hit that gets through while any segment is up
    bare: 1.3, // hits on the open reactor
    frozenTime: 4,
    heavy: 38, // a hit this hard explodes the ice at once (any wrench swing, lance, Nova)...
    iceHolds: 120, // ...and lighter fire cracks it open after this much
    canisterCold: 90, // frost from one bursting canister that freezes it, shields or not: about 4 m
    reel: 1.05, // s it flails, armour gone, before it comes for you
    surge: 6, // s at most its reactor then runs too hot for the wrench's cold: over once it has made its rush
    throwOut: 13.5, throwUp: 7.5, throwReach: 10, // m/s, m/s, m: how the bursting ice throws you
    walk: [3.6, 4.7, 5.8], charge: [18, 21, 24], windup: [0.75, 0.6, 0.5], // by armour lost
    // You can't shoot down at it from a walk for long: it jumps up to you, or punches the walk from below (src/game/prime-high-ground.ts)
    high: {
      over: 3, // m above its feet that counts as out of its reach
      grace: [3, 2.4, 1.8], // s up there before it does something about it, by armour lost
      again: 0.45, // share of that wait already served when it comes for you a second time
      standoff: 8, near: 4.5, far: 15, // m from where it would land: where it waits, and the shortest and longest leap
      hurry: 1.3, // how much faster than its walk it goes to get there
      patience: 1.6, // s past the wait before it stops walking round and leaps across the hall
      gather: [0.95, 0.85, 0.75], hopGather: 0.55, // s it coils: up to you, and back down
      commit: 0.2, // s before take-off the ring on the floor stops following you
      gravity: 24, lifts: [1.5, 2.1, 2.9], // m/s²; m over the higher end it may jump, lowest that clears
      lead: [0.96, 0.7, 0.4, 0], // shares of your speed it aims ahead by: the first that is still on the walk
      radius: 3.4, body: 1.9, damage: 26, // m the landing hurts to, m it lands on you, health
      hopRadius: 2.6, hopDamage: 14, // coming back down
      throwUp: 10.5, throwOut: 9, throwFor: 0.55, // m/s, m/s, s: over the rail
      settle: 0.7, daze: 1.6, // s down after a landing that hit you, and one that missed
      hush: 0.62, windup: 1.0, hushWithin: 16, // s before it lands that the music and the room fall away, and that you hear it coming; m
      under: 3.6, // m: it is over you, and the light goes
      ring: 7, // m within which a landing leaves your ears ringing
      coldReach: 1.6, // a canister's cold carries this much further to it in the air
      coolant: 0.5, // share of its way across at which a falling canister passes it, on every second leap
      punch: { near: 3.1, share: 0.5, hit: 0.72, time: 1.4, radius: 2.3, damage: 20, reach: [4.2, 6.6], turn: 9 }, // m; share of the wait; s; s; m; health; m its fist can meet a floor at; rad/s
    },
  },
  // hitPad (m): how far outside a robot's collider your shot may pass and still hit it (generous hit volumes, scaled
  // up x1.35 for the small ones: drones and crawlers). Bosses never get it: where you hit them matters.
  difficulty: {
    operator: { dmg: 0.6, projSpeed: 0.85, drops: 1.4, hitPad: 0.45 },
    veteran: { dmg: 1, projSpeed: 1, drops: 1, hitPad: 0.28 },
    ironclad: { dmg: 1.6, projSpeed: 1.2, drops: 0.75, hitPad: 0.12 },
  },
  visor: {
    breathBuild: 2.2, // fog gained per second at full voice loudness
    breathClearWarm: 0.45, // s: evaporation time constant in warm air (zone cold 0)
    breathClearCold: 2.2, // s: ...and in deep cold (zone cold 1): the fog hangs on the glass
    breathColdDefault: 0.3, // zones without a `cold` value: the station runs cold everywhere
  },
  // Station heat (src/game/heat.ts): how visible Aegis-9 is from orbit (STORY.md Part 6). Level units: 0 = cold and
  // dark, 1 = a full meter (Level 2: HALCYON sends more), up to `max` = off the scale (the Cold Storage fireball).
  // Calibrated on the atrium's opening fight (5 wasps, 3 bulwarks): it leaves the hull at ≈0.33 fought with the Pulse
  // Repeater, ≈0.6 with the scatter gun, ≈0.66 with the lance, ≈0.8 with the Nova; fought cold, it drains.
  heat: {
    max: 1.6, // ceiling: "off the scale"
    plumeTau: 4, // s: a burst's thermal plume fades on this time constant...
    soakFraction: 0.55, // ...leaving this fraction of it soaked into the hull (the baseline that climbs as you fight)
    quietTau: 600, // s: the soaked heat radiates away this slowly: waiting barely moves it, and even a wasp's Cryo-Break
    // sheds more than a minute of hiding (Part 6: never push the player into hiding; tests/heat.test.ts holds this)
    sensorTau: 0.4, // s: hull thermocouples lag the truth a touch, so readouts curve instead of stepping
    ambientK: 0.02, // K: what the HULL ΔT screens read at zero (sensor noise floor; the old static screen's +0.02 K)
    kelvinFull: 2.4, // K of hull ΔT at a full meter
    bands: { warm: 0.25, hot: 0.55, critical: 0.85, over: 1 }, // band floors
    hysteresis: 0.06, // a band is left only this far below its floor (no flicker at a threshold)
    // hot and cold weapons must feel different (Part 6): heat per shot. The wrench makes none.
    fire: { wrench: 0, punch: 0, pulse: 0.006, scatter: 0.055, lance: 0.075, nova: 0.035 },
    vent: 0.04, // the Pulse Repeater dumping its heat when it overheats
    blast: 0.085, // a player-made explosion (Nova shell), on top of firing it
    cookOff: 0.045, // a crawler's tank or a torch's fuel cooking off
    wreck: 0.022, // a robot destroyed the hot way (scaled by its mass)...
    cryo: 0.09, // ...and the cold way: a Cryo-Break takes this much heat OUT (scaled by mass)
    freeze: 0.03, // a robot frozen solid
    coolant: 0.05, // a coolant canister bursting
    strike: 0.4, // a satellite strike: the impact flash and the venting compartment
    furnace: 0.0015, // per second while a furnace burns (+0.09 a minute: the Foundry warms the hull as you fight)
    // hull ticks (src/game/hullticks.ts): the metal expanding and contracting with the heat, heard but never shown
    ticks: {
      quantum: 0.02, // heat change each tick relieves: a Nova shell ≈ 9 ticks, a wasp Cryo-Break ≈ 3, a pulse fight ≈ 35
      still: 0.004, // level/s of change too slow to stress the metal (the hull's own slow radiating, a furnace's warming)
      release: 2.2, // s: stress lets go on this time constant (a cluster that thins out)
      maxRate: 6, // ticks per second per pool, at most
      minGap: 0.09, // s between ticks of one pool (doubles and triples come on top)
      relax: 25, // s: stress too small to tick fades on this
      loud: 0.3, // stress at which ticks reach full strength
      cluster: 0.22, // chance a tick brings a neighbour or two ("tik… tik-tik")
      clusterGap: 0.045, // s
      groanAt: 0.15, // a jump this big in one frame (a strike, the fireball) makes the structure groan
      groanFull: 0.6, // ...at full strength from this size
      groanGap: 8, // s between groans
      reach: 16, // m: ticks come from structure within this distance of you
      near: 1.6, // m: ...but never from right beside your head
      volume: 0.34, // tick loudness at full strength
      groanVolume: 0.62,
    },
    // telemetry
    sampleEvery: 0.25, // s between history samples (the HULL ΔT plots)
    historySeconds: 240, // s of history kept
    markerMin: 0.03, // events at least this big are marked on the history (a spike labelled NOVA, a dip labelled CRYO)
  },
  // HALCYON sends more (src/game/reinforce.ts, heat-director.ts): squads earned by running hot, arriving through ports
  reinforce: {
    warn: 4.6, // s from HALCYON's promise to the doors opening: beacon, klaxon, the countdown bar, units spooling up
    cooldown: 24, // s after a dispatch before staying hot earns another squad
    respawnGrace: 14, // s after a checkpoint restart before a new squad may be promised
    liveCap: 12, // robots fighting at once, squads included (DESIGN.md §9.4: 16, leaving room for a wave mid-arrival)
    maxLiveSquads: 2,
    strandedFor: 25, // s a promised squad waits for a port that can reach you before it stands down (budget refunded)
    extra: { operator: -1, veteran: 0, ironclad: 1 }, // robots added to every squad, by difficulty
    // where a port may deliver from: within this range of you, never with you in its lane
    minDist: 6.5, maxDist: 36, idealDist: 15, clearance: 2.4,
    risingK: 0.25, // K/min: HALCYON's "rising" lines only while the hull is warming at least this fast
    unlockAt: 0.55, // s before the end of the warning: the locking bolts draw back and the seams vent
    open: 0.9, // s for the doors to open
    stagger: 0.55, // s between units leaving
    egress: { walk: 3.6, fly: 5.8, stall: 1.4 }, // m/s out of the port's lane; s with no progress before the AI takes over
    closeAfter: 1.8, // s after the last unit clears before the doors close
    recallAfter: 30, // s a squad robot can stay lost (out of sight, far) before it is recalled, unseen. Never warped.
    coldBonus: 8, // grade points for a level played without drawing a squad (pro rata by squads drawn / budget)
  },
  // An impact (src/game/impact.ts): something huge hits the station. Everything scales with its power (1 = a satellite
  // ramming the hull). `far`: it landed on another section and reaches you through the frame; else on this room.
  quake: {
    reach: 24, // m: past this a blow is only a tremor
    lamps: 26, swing: 0.13, // m its jolt carries to hanging lamps, and rad they swing beside it at full power
    hop: 11, // m within which wreckage jumps
    dust: 8, dustFor: 1.1, // sheets of dust let go by the ceiling at full power, over this many s
    knees: 2.1, nod: 1.5, roll: 0.045, // how your legs, your head and your balance take it
    rippleSpeed: 21, rippleReach: 17, lift: 5.6, // m/s and m along a walkway, and m/s it throws you up
    stepReach: 17, // m a boss's footfall is felt in the pad
  },
  impact: {
    heat: 0.4, // station heat it adds at power 1 (the impact flash, the struck compartment venting its warm air)
    // the jolt: the deck jumps away from the hit, so everything loose (you included) is thrown toward it
    shove: 5.5, // m/s at power 1, dying away in a fraction of a second (a dash still outruns it)
    knees: 0.9, // how hard your legs take the deck jumping (camera dip)
    lurchRoll: 0.075, // rad your head snaps toward a sideways throw (it springs back on its own)
    lurchNod: 1.6, // the same for a throw ahead or behind you (nod spring kick)
    floorDust: 150, // puffs of dust the deck throws up around you at the hit, at power 1
    trauma: 0.85, // camera shake at the hit (far; a hit on this room shakes at 1)...
    rumble: 0.3, // ...and the structure's rumble that holds under it...
    rumbleFor: 2.6, // ...for this long, s
    aberration: 0.9,
    // the wobble: a hit off the station's axis sets the spin precessing; the floor leans one way, then the other
    tilt: 0.06, // rad of lean at power 1 (≈3.5°)
    wobbleHz: [0.34, 0.41], // natural frequency of the two lean axes (unequal, so the lean wanders round in an ellipse)
    wobbleDamp: 0.42, // per second: settled in about 10 s
    // hanging fixtures: a damped pendulum each (their natural period comes from their own length)
    swing: 0.17, // rad: the peak swing a pendant takes from the jolt at power 1
    swingDamp: 0.055, // per second: still swaying, slower and slower, half a minute later
    creakAt: 0.05, // rad: swings wider than this creak at each turn
    // the brownout: breakers trip, the room goes dark, banks of fixtures come back one after another
    banks: 4, // the room's lamps come back in this many banks...
    darkFor: [0.55, 1.1], // s of darkness before the first bank...
    bankGap: [0.35, 0.7], // ...and between banks
    restrike: [0.25, 0.6], // s each lamp spends flickering back to life
    sputter: 0.15, // the share of lamps that come back unstable (flickering through the alarm, faulty afterwards)
    fail: 0.1, // the share that short out for good (sparks, then dark)
    alarm: 16, // s the impact klaxon sounds
    klaxonEvery: 2.1, // s between blasts
    // what falls: dust and rime off the ceiling, spark showers from shorted fixtures and cut conduits, a cracked line venting
    dustFor: 3.5, // s the ceiling sheds
    dust: 7, // sheddings a second at the start (each a sheet of grit, glints and a few chips)
    showers: 3, // conduit spark showers at power 1 (besides the fixtures that short)
    steam: 1, // cracked lines venting
    reach: 45, // m around the room's centre that the lights, pendants and debris respond
  },
  coldOpen: {
    firstLine: 2.4, // s after the fade starts before SPARK's first words
    thawFor: 26, // s for the unit's thaw bar to creep to 96% while the lines play (the last line finishes it)
    minHeld: 9, // s the thaw holds you at least, however fast the lines run
    riseDelay: 1.7, // s from THAW COMPLETE to the rams taking the weight, under SPARK's instructions
    riseFor: 5.2, // s for the capsule to swing upright as SPARK explains the thermal shock
    releaseAfter: 0.55, // s after it locks before the lap bar lets go
    skipDip: 0.75, // s to come up out of black after the cold open is skipped (hold Space)
  },
  podScreen: {
    fps: 12, // redraws a second while a pod screen is in view (the shader animates every frame regardless)
    cull: 18, // m: further than this, a pod screen holds its last frame
  },
  // HALCYON's first warning (Level 1, src/levels/wake-cycle/corearray.ts): her core array turns to look at you as she speaks
  coreGaze: {
    after: 1.8, // s after the atrium's first fight is won before she speaks (the room settles first)
    turnFor: 1.1, // s for one panel's turn on its servo (minimum jerk)
    ripple: 1.0, // s for the turn to sweep across the array, the panels nearest you first
    minHold: 3, // s it looks at you at least, however short the line
    hold: 1.4, // s it keeps looking after she stops speaking
    releaseFor: 2.2, // s for a panel to turn back (slower than it turned: it lets you go reluctantly)
    warm: 0.72, // how far the array's colour shifts toward thermal amber while it looks (0..1)
    volume: 0.7, // the panels' servos turning (synth: core_gaze)
  },
  // the core array braces for the strike: every panel snaps round to face what is coming (corearray.ts brace)
  coreBrace: {
    turnFor: 0.5, // s for one panel's turn: a flinch, not the slow look it gives you
    ripple: 0.35, // s for the turn to sweep the array
    volume: 0.95,
  },
  verdictPause: 2.75, // s HALCYON is silent between "They will not wake." and her verdict: she is deciding (Chris: 2.5 to 3)
  // Level 1's strike, before it lands (atrium-lockdown.ts): the collision alarm, HALCYON's "Brace", then the hit
  strikeWarning: {
    min: 2.4, // s from the alarm to the hit at the least (the array has turned, the doors are down)...
    max: 5.2, // ...and at the most, if her line is slow to start
    afterLine: 0.15, // s between the end of "Brace for impact, Engineer." and the hit
    lineFor: 2.0, // s the line takes (the recording); the hit doesn't wait for its subtitle to clear
    pipFrom: 0.42, // s between the alarm's pips at the start...
    pipTo: 0.11, // ...closing to this as the hit comes
    hush: 0.32, // s before the hit that the room's sound sucks out (the breath before it lands)
  },
  // the live HULL ΔT screens (src/render/hullscreen.ts)
  hullScreen: {
    fps: 12, // redraws a second while any screen on that deck is in view (the shader animates every frame regardless)
    cull: 32, // m: further than this, a screen holds its last frame
    span: 120, // s of history across the plot
    ranges: [0.25, 0.5, 1, 2, 4], // K full-scale steps: the plot auto-ranges up at once...
    rangeDownAfter: 4, // ...and back down one step after this long with room to spare
    rangeHeadroom: 1.12, // the trace's peak sits at most this far below the top of the range
    noiseK: 0.004, // K of sensor noise on every sample (a cold hull still reads as a live instrument)
    glitchAt: 0.08, // heat events this big make the screens tear...
    glitchGain: 2.2, // ...this hard per unit of heat (a strike ≈ 0.9, the fireball 1)
    glitchDecay: 2.2, // per second
    fade: 2.2, // per second: the colour theme crossfades to a new band
    fogK: 0.5, // how much the room's fog veils the panel (1 = like a painted surface): a backlit screen reads through haze
    bootFps: 24, // redraws a second while it dies or boots (the self-test card, the history redrawing)
    // power: on the room's mains like the sleeper board, but a smaller panel boots quicker
    power: { offBelow: 0.42, onAbove: 0.7, bootHold: 0.5, bootFor: 2.2, card: 0.42, bootVolume: 0.28 },
    // its voice: a soft instrument caution from the nearest panel in sight as the hull steps up a band, once per band
    caution: {
      volume: [0.32, 0.42, 0.55, 0.6] as readonly number[], // warm, hot, critical, over
      pitchStep: 0.12, // each band up plays it this much higher
      rearm: 25, // s the hull must sit below a band before stepping into it sounds again
      range: 26, // m: a panel further than this from you stays quiet
    },
  },
  // The count (src/game/sleepers.ts): everyone aboard, pod by pod, and how a loss lands on the vault
  sleepers: {
    epicentre: [58, 19] as readonly [number, number], // vault-matrix cell (col, row) the damage spreads from: bay 11, far from yours
    seed: 7, // which pods; fixed, so every play loses the same 712
    bulkhead: 2.4, // cells of extra distance per bay wall crossed: the damage pools in bays before it jumps
    ragged: 7, // cells of clumpy noise on the edge of the damage
    dropFor: 6.5, // s for a loss's telemetry to drop out (the count falls in step)
    curve: [1.5, 3.4] as readonly [number, number], // Kumaraswamy (a, b): a slow first few, an avalanche, a long tail
  },
  // The sleeper board and the vault's other live screens (src/render/sleeperboard.ts)
  sleeperBoard: {
    fps: 10, // redraws a second while one is in view and nothing is moving (the shader animates every frame regardless)
    animFps: 30, // ...while the count rolls, a pod flashes or the panel boots
    cull: 70, // m: further than this, a screen holds its last frame (the atrium board is read from across the hall)
    follow: 13, // per second: the rolling digits chase the count (a lag of a few pods at full drop)
    flash: 0.9, // s: a lost pod's white-hot flash cooling to red
    ember: 5, // s: ...then the red cooling into the dim outline of a dead pod
    cool: 2.8, // s: a waking or sleeping pod's colour crossfade
    // power: the panel follows the room's mains (an impact's brownout): it drops out, then boots and resyncs bay by bay
    offBelow: 0.42, // mains below this: the panel dies
    onAbove: 0.7, // ...and boots once mains is back above this
    bootHold: 0.35, // s of steady mains before it boots
    bootFor: 2.6, // s: power-on, the boot card, then the twelve bays resyncing
    // sound, positional at the nearest board in sight (synth: board_alert, board_tick, board_settle, board_boot)
    alert: 0.55, // volume: the signal-loss chime as a loss begins
    tick: 0.32, // volume: soft telemetry ticks as pods drop out
    tickRate: 16, // most ticks a second at the peak of a loss
    settle: 0.5, // volume: the final count locking in
    boot: 0.45, // volume
  },
  // Guided moments (src/game/guided.ts): the game takes the camera for a line that only makes sense looking at something
  guided: {
    // the turn: a minimum-jerk head turn whose length scales with how far it has to go
    turnBase: 0.38, // s: fixed part of every turn
    turnPerRad: 0.42, // s per radian of turn on top (a 90° turn ≈ 1.0 s, 180° ≈ 1.7 s before the clamp)
    turnMin: 0.55, // s: even a tiny correction takes this long, so it reads as deliberate
    turnMax: 1.6, // s
    turnBias: 0.85, // < 1 moves peak speed earlier: a decisive start, then a long settle (a head, not a dolly)
    pitchLag: 0.12, // fraction of the turn the pitch trails the yaw: the eyes swing round, then drop onto the thing
    lean: 0.008, // rad of roll per rad/s of turn: the body banks a hair into a fast turn
    maxLean: 0.026, // rad
    track: 7, // rad/s: critically damped spring that keeps a moving target framed during the hold
    // the leash: during the moment the mouse still nudges the view a few degrees, then springs back (a hand on your
    // shoulder, not a camera grab)
    leashYaw: 0.14, // rad (~8°) soft limit
    leashPitch: 0.09, // rad (~5°)
    leashGain: 0.7, // fraction of the mouse's normal turn
    leashHold: 0.45, // s the nudge stays put after the mouse stops
    leashReturn: 0.35, // s time constant of the spring back
    // timing
    lineAt: 0.6, // fraction of the turn after which the moment's first line may start (talk lands as the view does)
    hold: 2.4, // s on target when the moment has no lines
    minHold: 1.0, // s on target at least, lines or not
    linger: 0.7, // s held after the last line ends, before control returns
    maxHold: 45, // s: safety valve if the lines never finish (dropped, or stuck behind other talk)
    handover: 0.35, // s: mouse look ramps back in from 0 after control returns (no jolt from a twitching hand)
    // a moment with its own camera cuts away instead of turning
    cutAfter: 0.6, // s: the bars close first
    cutOut: 0.16, cutIn: 0.28, // s into black, and back out of it
    shotFov: 44, // degrees, vertical: a longer lens than the player's eye
    // presentation
    barsAspect: 2.39, // the letterbox frames the view to this aspect (anamorphic widescreen)
    barsMin: 0.075, // fraction of screen height each bar takes at least (screens already wider than 2.39:1)
    barsIn: 0.6, // s bars slide in (ease out)
    barsOut: 0.55, // s bars slide out (ease in-out)
    barsOutFast: 0.32, // s after a skip, a death or a hit
    zoom: 0.07, // the field of view narrows by this fraction on the hold (focus)
    zoomIn: 1.4, // s
    focus: 0.3, // extra vignette darkness at full focus
    // skip: hold Space
    skipHold: 0.9, // s to fill
    skipDrain: 0.35, // s to drain from full once let go
    promptDelay: 0.5, // s before the prompt appears
    // interruptions
    breakDamage: 8, // damage taken during a moment that hands control straight back (unless the moment says otherwise)
  },
  /** where sounds seem to come from (src/audio/space.ts finds the way, stage.ts places them) */
  sound: {
    binaural: 28, // voices through the ear model at once; the rest are panned by level. Halves by itself on a machine that falls behind
    routes: 3, // lasting sounds re-routed per frame
    // the listener's fan of rays
    reach: 26, refresh: 0.12, // m, and s for a whole turn of it
    // what a wall takes: at once, per metre between its faces, at most (dB); and what is left of the treble (Hz)
    wall: 13, perMetre: 5, most: 32, wallHz: 700, glass: 6, glassHz: 2600,
    // round a corner or by a doorway: dB at once, dB for a full turn back, and how fast the treble goes with the turn
    bend: 1.5, turn: 13, dull: 4,
    edge: 0.82, edgeHz: 7000, // a head's width from being in plain view
    behindShade: 0.45, // of the treble left when it is right behind you: generic ears confuse front and back
    height: 7, // dB at 8 kHz, up for above and down for below: the ear's own cue for height
    size: 0.8, // m: how big a thing is unless it says so. Closer than that it is all round you, not a point
    glide: [0.05, 0.28], // s: a sound moves to its new place this fast, slower when a way opens or shuts
    // what walls may take from sounds that must be heard, dB
    shakes: 5, warns: 8,
    dip: 0.6, // the room tone, while a warning sounds
    speed: 343, lateFrom: 12, // m/s; blasts further off than this (m) are seen before they are heard
    spark: { far: 26, lost: 3.5, wall: 3, wallHz: 6500, wet: [0.1, 0.16], wetClose: 0.04 }, // SPARK stays clear: dB lost at `far` m and behind a wall, how much room is on his voice beside you and at `far` m, and in a guided moment
    movers: 6, // robots and shots heard in motion at once
  },
};
export type Difficulty = keyof typeof T.difficulty;

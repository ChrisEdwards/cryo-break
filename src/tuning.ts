// Every number a designer might want to change lives here. Edit + save: Vite hot-reloads.
export const T = {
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
    maxHealth: 100,
    maxOvercharge: 200,
    shieldAbsorb: 2 / 3,
    regenDelay: 4, // seconds without taking damage before health starts regenerating
    regenRate: 5, // health per second once regenerating
    fov: 100, // HORIZONTAL degrees (converted to three.js vertical FOV per aspect ratio)
    sensitivity: 0.0009, // radians per mouse count at 1.0x (~25 cm/360° at 800 DPI, a typical shooter default)
    doorAssist: 5, // m/s of sideways nudge that funnels you through a doorway you're running at slightly off-centre
  },
  combat: {
    hitstopKill: 0.035,
    hitstopCryo: 0.07,
    cryoSlowmo: 0.4,
    cryoSlowmoTime: 0.5,
    chainWindow: 3,
    overclockAt: 5,
    overclockTime: 6,
    attackTokens: 2,
    frostThreshold: 100,
    frozenTime: 4,
    shatterMinDamage: 10,
    magnetRadius: 4,
  },
  bulwark: {
    shieldHp: 100, // front shield integrity: ~9 pulse bolts or one point-blank scatter blast
    chargedShieldDmg: 50, // a charged wrench strike also knocks the shield down for 4 s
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
};
export type Difficulty = keyof typeof T.difficulty;

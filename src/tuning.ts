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
};
export type Difficulty = keyof typeof T.difficulty;

// Where everything is on the way out: up round the outside of the main, through the tank, and up the inside of it.
import type { V3 } from '../../game/level';
import { GROUND, MAIN, MAIN_DECK } from './heart-layout';

export const RISER = 'riser', TANK = 'water-tank', LAST_CLIMB = 'last-climb';
/** Story events, each emitted once. The level keeps them through every checkpoint. */
export const TANK_FIGHT_CLEAR = 'hydroponics:tank-fight-clear';
export const PLAN_TOLD = 'hydroponics:plan-told';
export const TOP_HATCH_OPEN = 'hydroponics:top-hatch-open';

/** Round the main: 0° is east, 90° south, 180° west, 270° north. The way up always turns the same way, N, W, S, E. */
export const around = (r: number, degrees: number, y: number): V3 => {
  const t = degrees * Math.PI / 180;
  return [MAIN.x + r * Math.cos(t), y, MAIN.z + r * Math.sin(t)];
};
/** The yaw whose +Z points away from the main at this angle. */
export const outward = (degrees: number) => Math.atan2(Math.cos(degrees * Math.PI / 180), Math.sin(degrees * Math.PI / 180));
/** The view of a player facing this angle from the main. */
export const facing = (degrees: number) => outward(degrees) + Math.PI;

/** The main's skin: 28 flat facets, so an opening four facets wide can sit on any facet edge. */
export const FACETS = 28, FACET = 360 / FACETS;
export const SKIN = { outer: MAIN.r, inner: 1.78 };

// ---- Out of the garden. Each ladder stands edge-on to the main, so the climber has the pipe on one side and the garden on the other.
export const DECKS = [GROUND + 6.2, GROUND + 11.9, GROUND + 17.6] as const;
export const RUNGS_AT = 3.05, DECK_EDGE = 4.45;
/** The lane's angle, and the decks it joins. */
export const LADDERS = [
  { angle: 270, from: MAIN_DECK, to: DECKS[0] },
  { angle: 180, from: DECKS[0], to: DECKS[1] },
  { angle: 90, from: DECKS[1], to: DECKS[2] },
] as const;
/** The climber's back faces the way they came, round the main. */
export const ladderYaw = (degrees: number) => -degrees * Math.PI / 180;
/** Where a climber stands to take hold, `back` metres off the rungs. */
export const ladderFoot = ({ angle, from }: (typeof LADDERS)[number], back = 0.75): V3 => {
  const [x, y, z] = around(RUNGS_AT, angle, from), t = angle * Math.PI / 180;
  return [x - Math.sin(t) * back, y, z + Math.cos(t) * back];
};
/** Each deck runs from the top of its ladder to just past the foot of the next. */
export const DECK_ARCS = [{ from: 270, to: 172 }, { from: 180, to: 82 }, { from: 90, to: -42 }] as const;
/** Into the main, on its east side: the dock's lamp is straight below. */
export const SIDE_HATCH = { angle: 0, floor: DECKS[2], height: 2.25 };

// ---- Inside the main, up to the tank.
export const TANK_FLOOR = GROUND + 26;
/** The inside ladder stands off the west wall, and its top steps straight out through the main's side. */
export const RISER_RUNGS = 1.15;
export const TANK_DOOR = { angle: 180, floor: TANK_FLOOR, height: 2.35 };
/** Above the door the main is packed with filter screens, so nobody climbs on through it. */
export const FILTERS = { from: TANK_FLOOR + 2.7, to: TANK_FLOOR + 5.75 };

// ---- The tank.
export const TANK_R = 13;
/** The dish: flat round the drain, then rising to the wall's foot. */
export const DISH = { drain: 3.2, rim: 9.6, rise: 0.4 };
export const dishHeight = (r: number) => TANK_FLOOR + DISH.rise * Math.max(0, Math.min(1, (r - DISH.drain) / (DISH.rim - DISH.drain)));
export const WALL_FOOT = TANK_FLOOR + DISH.rise;
export const LOW_SHELF = TANK_FLOOR + 3, HIGH_SHELF = TANK_FLOOR + 6;
export const SHELF = { inner: 10.3, outer: 12.97 }, SHELF_LINE = 11.65;
/** Where the dome drips: the angle, and metres out. */
export const TANK_DRIPS = [[30, 6.6], [75, 4.4], [140, 7], [205, 5], [250, 7.4], [320, 4.8]] as const;
/** The way up, as one helix round the wall. Angles fall as it climbs. */
export const HELIX = [
  { kind: 'ramp', from: 150, to: 100, low: WALL_FOOT, high: LOW_SHELF },
  { kind: 'shelf', from: 100, to: -15, low: LOW_SHELF, high: LOW_SHELF },
  { kind: 'ramp', from: -15, to: -72, low: LOW_SHELF, high: HIGH_SHELF },
  { kind: 'shelf', from: -72, to: -165, low: HIGH_SHELF, high: HIGH_SHELF },
] as const;
/** From the top shelf back to the main, over the player's head as they step out of the door. */
export const GANGWAY = { angle: 16 * FACET, width: 2.1, landing: 4.3, landingWidth: 3.5 };
export const TOP_HATCH = { angle: GANGWAY.angle, floor: HIGH_SHELF, height: 2.2 };
const g = GANGWAY.angle * Math.PI / 180;
/** A point on the gangway: metres out from the main, and to the right of a player walking in. */
export const onGangway = (out: number, right: number, y: number): V3 =>
  [MAIN.x + Math.cos(g) * out + Math.sin(g) * right, y, MAIN.z + Math.sin(g) * out - Math.cos(g) * right];
/** The mount of the wheel on the top hatch. The wheel itself turns 14 cm in front of it. */
export const HATCH_WHEEL: V3 = onGangway(2.16, 0, HIGH_SHELF + 1.19);
/** Where SPARK waits for the player: beside the hatch, on the side its leaf doesn't slide to. */
export const HATCH_POST: V3 = onGangway(2.8, 1.25, HIGH_SHELF + 1.95);

/** Fins that stopped the water slopping. Each stands out from the wall and sweeps round with the climb. */
export const FINS = [
  { wall: 62, tip: 82, top: [2.6, 2.1] }, { wall: 338, tip: 358, top: [2.9, 2.1] }, { wall: 262, tip: 282, top: [5.6, 2.1] },
] as const;
export const FIN_TIP = 7.5;
/** The two side pipes. The first is ahead of a player stepping out of the main, the second straight behind it. */
export const MOUTHS = [190, 20] as const;
export const mouthEnds = (degrees: number): { tail: V3; lip: V3 } => ({ tail: around(17.5, degrees, WALL_FOOT), lip: around(12.65, degrees, WALL_FOOT) });

/** Inspection lamps round the wall, in the order the way up passes them: angle and height. */
export const INSPECTION = [[158, WALL_FOOT + 3.4], [112, LOW_SHELF + 2.3], [62, LOW_SHELF + 2.3], [12, LOW_SHELF + 2.4], [-42, HIGH_SHELF + 1.2], [-92, HIGH_SHELF + 1.75]] as const;

/** Wall packs round the foot of the wall. Amber by the way up. */
export const LOW_LAMPS = [
  ...[154, 163.5].map((deg) => ({ deg, color: 0xffa648, strength: 3.4 })), ...[217, 256, 293, 338, 37, 67].map((deg) => ({ deg, color: 0xd6efe6, strength: 2.6 })),
];

/** The stepped dome: each ring's outer and inner edge, with its height at each. */
export const DOME = [
  { r0: TANK_R + 0.05, r1: 9.4, y0: 8, y1: 8.7 }, { r0: 9.4, r1: 5.6, y0: 9.4, y1: 10 }, { r0: 5.6, r1: MAIN.r - 0.05, y0: 10.7, y1: 11.1 },
] as const;
export const domeHeight = (r: number) => {
  const { r0, r1, y0, y1 } = DOME.find((ring) => r >= ring.r1) ?? DOME[2];
  return TANK_FLOOR + y0 + (y1 - y0) * (r0 - r) / (r0 - r1);
};
export const COLUMN_TOP = TANK_FLOOR + 11.2;

// ---- The last climb, inside the main again.
export const LAST_RUNGS_TOP = TANK_FLOOR + 18.6, LAST_TOP = TANK_FLOOR + 20;
/** Closer in than the lower ladder: it goes up through the throat. */
export const LAST_REACH = 0.95;
export const LAST_RUNGS: V3 = around(-LAST_REACH, TOP_HATCH.angle, HIGH_SHELF);

// ---- Checkpoints and the walk.
export const RISER_CHECKPOINT: V3 = around(0.45, 0, SIDE_HATCH.floor);
export const TANK_CHECKPOINT: V3 = around(4.3, TANK_DOOR.angle, dishHeight(4.3));
export const LAST_CHECKPOINT: V3 = around(0.5, TOP_HATCH.angle, HIGH_SHELF);

const heightOn = (degrees: number) => {
  const part = HELIX.find(({ from, to }) => degrees <= from && degrees >= to)!;
  return part.low + (part.high - part.low) * (part.from - degrees) / (part.from - part.to);
};
const floorAt = (r: number, degrees: number): V3 => around(r, degrees, dishHeight(r));
const on = (degrees: number): V3 => around(SHELF_LINE, degrees, heightOn(degrees));
const steps = (from: number, to: number, by: number) => {
  const n = Math.round(Math.abs(to - from) / by);
  return Array.from({ length: n + 1 }, (_, i) => from + (to - from) * i / n);
};
/** Up the helix from the floor to the gangway's outer end. */
export const HELIX_LINE: V3[] = [
  floorAt(SHELF_LINE, 158), ...steps(150, 100, 10).map(on), ...steps(100, -15, 11.5).slice(1).map(on), ...steps(-15, -72, 9.5).slice(1).map(on),
  ...steps(-72, GANGWAY.angle - 360, 11).slice(1).map(on),
];
export const GANGWAY_LINE: V3[] = [9.4, 6.8, 4.2, 3].map((r) => onGangway(r, 0, HIGH_SHELF));
export const WAY_UP: V3[] = [...HELIX_LINE, ...GANGWAY_LINE];

const ring = (r: number, by: number): V3[] => steps(0, 360, by).map((deg) => floorAt(r, deg % 360));
/** A way off the middle ring to a place by the wall. Angles are the middle ring's, in steps of 15°. */
const spur = (degrees: number, ...out: [r: number, degrees: number][]): V3[] => [floorAt(6.2, degrees), ...out.map(([r, deg]) => floorAt(r, deg))];
export const TANK_ROUTES: V3[][] = [
  ring(4.2, 30), ring(6.2, 15),
  ...steps(0, 330, 30).map((deg) => [floorAt(4.2, deg), floorAt(6.2, deg)]),
  WAY_UP,
  spur(165, [9, 162], [SHELF_LINE, 158]),
  spur(195, [9, 195], [11.4, 190]), spur(180, [9, 178], [11.8, 172]), spur(225, [9, 225], [11.8, 225]), spur(240, [9, 242], [11.8, 250]),
  [floorAt(9, 225), floorAt(9, 242)], [floorAt(9, 195), floorAt(9, 225)],
  spur(300, [9, 300], [11.8, 300]), spur(315, [9, 315], [11.8, 325]), [floorAt(9, 300), floorAt(9, 315)], spur(285, [9.2, 291], [11.9, 278]),
  spur(15, [9, 18], [11.4, 20]), spur(45, [9, 42], [11.9, 50]), [floorAt(9, 18), floorAt(9, 42)], spur(0, [9.2, 7], [11.9, 354]),
  spur(90, [9.2, 91], [11.9, 78]), spur(120, [9, 118]), spur(135, [9, 138]), [floorAt(9.2, 91), floorAt(9, 118), floorAt(9, 138), floorAt(9, 162)],
];
/** Open floor a lost robot can be put back on. */
export const RECOVERY: V3[] = [225, 310, 35, 120].map((deg) => floorAt(8.6, deg));

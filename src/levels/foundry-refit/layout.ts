import type { V3 } from '../../game/level';
import type { Outline } from '../shared/blockout';

export type Point = Outline[number];
export const feet = ([x, z]: Point, y = 0): V3 => [x, y, z];
export const span = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
const rad = (t: number) => (t * Math.PI) / 180;
export const polar = (x: number, z: number, r: number, t: number): Point => [x + r * Math.cos(rad(t)), z + r * Math.sin(rad(t))];
export const hall = (t: number, d = 0): Point => [-52 + (37 - d) * Math.cos(rad(t)), -30 + (33 - d) * Math.sin(rad(t))];
export const wheel = (t: number, r: number) => polar(-52, -30, r, t);
export const angles = (a: number, b: number) => span(a, b, Math.ceil(Math.abs(b - a) / 4));
export const apertures = [
  [14, 56],
  [114, 122],
  [176, 184],
  [229, 237],
  [252, 272],
  [289, 301],
] as const;
export const [glass, issue, blue, returning, loader, gate] = apertures.map(([a, b]) => [hall(a), hall(b)]);
export const windowEdge = angles(14, 56).map((t) => hall(t));
export const shell = [
  ...windowEdge.slice(1, -1),
  ...apertures.flatMap(([, b], i) => {
    const end = apertures[i + 1]?.[0] ?? 374;
    return [
      hall(b),
      ...angles(b, end)
        .slice(1, -1)
        .map((t) => hall(t)),
      hall(end % 360),
    ];
  }),
];
/** The passive loader passes the glass before turning away towards its bay. */
export const loaderRoute: V3[] = [
  [-40, 0, -22], [-29, 0, -18], [-25, 0, -25], [-31, 0, -39], [-41, 0, -51], [-54, 0, -55], [-57, 0, -68],
];
export const walks = [
  [64, 104],
  [314, 325],
];
export const decks = [
  [146, 166],
  [196, 220],
  [340, 360],
];
export const pads: [V3, V3][] = [
  [[-72, 0, -48], feet(hall(208, 2.6), 6)],
  [[-28, 0, -38], feet(hall(350, 2.6), 6)],
  [[-67, 0, -20], feet(hall(156, 2.6), 6)],
  [feet(hall(199, 2.6), 6), [-72, 16, -37]],
];
/** the Tool Crib's issue arch: the quench gun hangs in it, and you can't get to the casting floor without going under */
export const arch: V3 = [-69, 3.1, 8.45];
/** what you try it on: one crawler past the exit ramp, then a pair from behind the moulds */
export const firstFreeze: V3[] = [
  [-70, 0, -10],
  [-62, 0, -14],
  [-74, 0, -17],
];
/** coolant, beside the first jump pad */
export const refill: V3 = [-69.4, 0.8, -19];
/** from the north-west deck up to the crane cab: shut while the Titan is up */
export const cabPad = pads[3];
export const views: [V3, V3][] = [
  [
    [-19, 2, -9.5],
    [-36, 4.4, -59],
  ],
  [
    [-9.5, 2, 8.8],
    [-63.2, 4.55, 13.4],
  ],
  [
    [-102, -3, -54],
    [-71, 0, -112],
  ],
];
/** The pipe up from Hydroponics: the middle of its mouth, flush with the floor at the channel's lowest point. */
export const MOUTH = { x: 4, y: -3, z: -71.25 } as const;
/** Clear of the grate over it, facing the way on. */
export const start: V3 = [4.5, -3, -68.9];
export const intake: Outline = [
  [-1, -9.6],
  [3, -9.6],
];
export const stock: Outline = [
  [-12, 8],
  [-7, 8],
];
export const booth: Outline = [
  [-71, 10.6],
  [-67, 10.6],
];
export const control: Outline = [
  ...windowEdge,
  [-29, 2],
  [-22, 7],
  ...stock,
  [4, 5],
  [6, -3],
  ...intake.slice().reverse(),
  [-7, -14],
  [-13, -20],
];
export const ingot = (a: number, r: number) => polar(-43, -50.6, r, 90 - a);
export const gallery: Outline = [
  ...angles(-27, 24).map((a) => ingot(a, 78.6)),
  [-3, 16],
  [-3, 8],
  ...stock.slice().reverse(),
  [-24, 8],
  [-56, 8],
  [-62.6, 10.6],
  ...booth.slice().reverse(),
  [-76, 10.6],
  [-79, 13],
];
export const cribRim: Outline = [
  [-76.6, 7],
  ...angles(131, 107).map((t) => polar(-69, -0.7, 10.6, t)),
  ...booth,
  ...angles(73, 58).map((t) => polar(-69, -0.7, 10.6, t)),
  [-64, 7],
];
export const cribSlope: Rib[] = [
  { left: cribRim[0], right: cribRim.at(-1)!, y: 2 },
  { left: [-79, 1.6], right: [-66, 1], y: 0 },
  { left: issue[1], right: issue[0], y: 0 },
];
export const crib: Outline = [...issue, cribSlope[1].left, ...cribRim, cribSlope[1].right];
export const bay: Outline = [...loader, [-50, -77], [-64, -77]];
/** The Titan's dock on its bay's back wall. Towers stand `half` off the middle and `depth` out; `pins` are the charging jaws. */
export const DOCK = { at: [-57, 0, -77], half: 4.3, depth: 1.5, clamp: 5.6, open: 0.75, head: 4.55, pins: [[-0.48, 0.24], [0.48, 0.24], [0, -0.36]] } as const;
/** the freight deck's start button: its pedestal's place, on the side away from the gate and facing it */
export const FREIGHT = { signal: 'freight_go', centre: [-31.5, -70.5], pedestal: [-29.9, 0.09, -73.9] } as const;
export const lift: Outline = [...gate, ...angles(94, -217).map((t) => polar(-31.5, -70.5, 10, t))];
export const bench = (a: number) => polar(-65, -115, 10.5, a);
export const bayEntry = [bench(135), bench(165)],
  exit = [bench(38), bench(62)];
export const last: Outline = [...angles(62, 135).map(bench), ...angles(165, 398).map(bench)];
export const repair = (a: number, r: number) => polar(-50, -58, r, a);
export const widthAt = (a: number) => 7 + 5 * Math.max(0, Math.sin(rad(((a - 152) * 180) / 82)));

export type Rib = { left: Point; right: Point; y: number };
export const plan = (r: Rib[]): Outline => [...r.map((p) => p.left), ...r.map((p) => p.right).reverse()];
// Interpolate the bends independently of the vertical profile. Every sill reuses both jambs.
function bend(path: V3[], width: (t: number) => number, alongZ = false): Rib[] {
  const points = path
    .slice(0, -1)
    .flatMap((b, i) => {
      const a = path[i - 1] ?? b,
        c = path[i + 1],
        d = path[i + 2] ?? c;
      return span(0, 1, 6)
        .slice(0, -1)
        .map((t) =>
          b.map((v, j) =>
            j === 1
              ? v + (c[j] - v) * t
              : v + 0.5 * t * (c[j] - a[j] + t * (2 * a[j] - 5 * v + 4 * c[j] - d[j] + t * (3 * v - a[j] - 3 * c[j] + d[j]))),
          ),
        );
    })
    .concat([path.at(-1)!]);
  return points.map(([x, y, z], i) => {
    const a = points[Math.max(0, i - 1)],
      b = points[Math.min(i + 1, points.length - 1)];
    const dx = alongZ ? 0 : b[0] - a[0],
      dz = b[2] - a[2],
      k = width(i / (points.length - 1)) / 2 / Math.hypot(dx, dz);
    return { left: [x - dz * k, z + dx * k], right: [x + dz * k, z - dx * k], y };
  });
}
export const channel = bend(
  [
    [3, MOUTH.y, -74],
    [6.6, MOUTH.y, -63],
    [6, -2, -57],
    [1, -2, -46],
    [6, -2, -30],
    [4.7, -2, -24],
    [1.6, 2, -12],
    [1, 2, -9.6],
  ],
  (t) => Math.min(11 + 3 * Math.sin(t * 9), 4 + Math.max(0, 0.9 - t) * 54),
  true,
);
/** Where the water stood before you drained it: one level, the whole way along. */
export const WATERLINE = 1.5;
/** What the roof, the rail and the lamps are hung from. It dips over the trench, and over the deep start it stays up. */
export const datum = ({ y }: { y: number }) => (y < -2 ? -2 * y - 6 : y);
/** The coolant pipe's shootable collar, over the first robots. */
export const pipeCollar: V3 = [3.1, 2.5, -52];
channel.splice(-6, 6, { left: intake[0], right: intake[1], y: 2 });
export const tunnel = bend(
  [
    [-58.4, -3, -107.1],
    [-51, -6, -101],
    [-45, -6, -88],
    [-48, -6, -76],
    [-57, -6, -70],
    [-66, -6, -69],
    [-75, -3, -65],
    [-74.2, 0, -56.3],
  ],
  (t) => 4.6 + Math.max(0, t - 0.85) * 6,
);
tunnel.splice(-2, 1);
tunnel.splice(1, 1);
tunnel[0] = { left: exit[1], right: exit[0], y: -3 };
tunnel[tunnel.length - 1] = { left: returning[0], right: returning[1], y: 0 };

// Keep the rib indices downstream stable: the loader's footfalls and blackout use them.
export const loading = { x: -47.5, y: -6, z: -87.5, halfWidth: 8.5, halfLength: 7.5, first: 8, last: 15 };
for (let i = loading.first - 1; i <= loading.last + 1; i++) {
  const throat = i === loading.first - 1 || i === loading.last + 1;
  const w = throat ? 2.3 : loading.halfWidth;
  const z = throat ? (i < loading.first ? -96.5 : -78.9)
    : loading.z + loading.halfLength * (2 * (i - loading.first) / (loading.last - loading.first) - 1);
  tunnel[i] = { left: [loading.x - w, z], right: [loading.x + w, z], y: loading.y };
}

const onDeck = (dx: number, dz: number): V3 => [loading.x + dx, loading.y, loading.z + dz];
export const ambush = {
  clear: { min: onDeck(-4.5, -4.5), max: onDeck(4.5, 4.5) },
  hides: [onDeck(7.55, -2.4), onDeck(-7.55, 0), onDeck(7.55, 2.4)],
};
export const cradles = [
  ...[-4.8, 0, 4.8].map(z => onDeck(6.58, z)),
  ...[-2.4, 2.4].map(z => onDeck(-6.58, z)),
];
export const cradleHalf: V3 = [1.92, 1.3, 1.38];
/** Transit cases on pallets, in a corner the cradles leave free. */
export const cases = [{ at: onDeck(-7.15, -5.5), yaw: 1.42 }];
/** The battery tug on charge, nose to the way out. */
export const tugAt = onDeck(-7.0, 5.62);
export const tugHalf: V3 = [0.72, 0.62, 1.62];
export const casesHalf: V3 = [0.72, 0.65, 1.12];
/** How crawlers cross the bay: out of each gap to the middle, then along the road both ways. */
export const bayPaths: V3[][] = [
  [onDeck(0, -9), onDeck(0, -5.4), ...ambush.hides.map(h => h[2]).sort((a, b) => a - b).map((z): V3 => [loading.x, loading.y, z]), onDeck(0, 5.4), onDeck(0, 8.4)],
  ...ambush.hides.map((h): V3[] => [h, [loading.x + Math.sign(h[0] - loading.x) * 3.7, h[1], h[2]], [loading.x, h[1], h[2]]]),
];

export const pit = [...angles(-26, 20), ...angles(20, 160).slice(1), ...angles(160, 206).slice(1)].map((t) => ({
  left: wheel(t, 9.3),
  right: wheel(t, 13.5),
  y: -3 * Math.min(1, (t + 26) / 46, (206 - t) / 46),
}));
export const trench = span(-17.3, 17.3, 34).map((t) => ({
  left: ingot(t, 66),
  right: ingot(t, 72),
  y: 2 - 5 * Math.min(1, (17.3 - Math.abs(t)) / 12.35),
}));
export const lineAngles = [
  ...angles(150, 161),
  ...angles(161, 170).slice(1),
  ...angles(170, 214).slice(1),
  ...angles(214, 230).slice(1),
  ...angles(230, 241).slice(1),
];
export const line = lineAngles.map((t) => ({
  left: repair(t, 58 - widthAt(t)),
  right: repair(t, 58 + widthAt(t)),
  y: -3 * Math.min(1, Math.max(0, (t - 161) / 9)),
}));
export const store = lineAngles
  .filter((t) => t >= 161 && t <= 230)
  .map((t) => ({
    left: repair(t, 59),
    right: repair(t, 58 + widthAt(t)),
    y: t <= 170 ? (t - 161) / 3 : 3 - 6 * Math.max(0, (t - 214) / 16),
  }));

// A recessed observation slot across the inside of the bend, high enough to see the inspection light.
export const slot = line.filter((_, i) => lineAngles[i] >= 178).map((p) => p.left);
export const recess = [...slot, repair(241, 39), repair(178, 39)];
/** The pattern loft: a dog-leg behind the biggest pattern on the high lane. The amber card is round the corner, so neither lane shows it. */
const outside = (a: number, d: number) => repair(a, 58 + widthAt(a) + d);
export const loft: Outline = [outside(202, 0), outside(202, 1.2), outside(206, 1.2), outside(210, 1.2), outside(210, 5.4), outside(206, 5.4), outside(202, 5.4), outside(198, 5.4), outside(198, 0)];
export const amberCard = feet(outside(208, 3.3), 3.8);
export const repairOutline = [
  ...blue,
  ...line.map((p) => p.left),
  ...bayEntry,
  ...lineAngles.map((a, i) => (a === 202 ? loft : a === 198 ? [] : [line[i].right])).reverse().flat(),
];

/** What the fight gives you, once each: cells and canisters round the ring, health where you have to go and get it. */
export const stores: { kind: 'cells' | 'coolant' | 'health'; amount: number; at: V3 }[] = [
  ...span(0, 360 * 6 / 7, 6).map((t, i) => ({ ...(i % 2 ? { kind: 'coolant' as const, amount: 10 } : { kind: 'cells' as const, amount: 70 }), at: feet(wheel(t, 21)) })),
  ...[[-73, 0.8, -38], [-67, 0.8, -12], [-52, 0.8, -9], [-31, 0.8, -28], [-47, 0.8, -51]].map(at => ({ kind: 'coolant' as const, amount: 10, at: at as V3 })),
  { kind: 'health', amount: 25, at: feet(wheel(90, 11.5), -3) },
  { kind: 'health', amount: 25, at: feet(hall(350, 2), 6) },
];

const eastAisle: V3 = [-20, 2, 16], westAisle: V3 = [-66, 2, 14];
export const galleryPaths: V3[][] = [
  [eastAisle, ...trench.map(({ left, right, y }): V3 => [(left[0]+right[0])/2, y, (left[1]+right[1])/2]), westAisle],
  [eastAisle, ...span(16,-16,10).map(a => feet(ingot(a,74),2)), westAisle],
];

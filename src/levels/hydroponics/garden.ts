// What grows in the Heart (docs/level-2/rooms.md, 09). heart.ts builds what it stands in; heart-layout.ts places both.
import { insidePoly, type LevelBuilder, type V3 } from '../../game/level';
import { GardenPlanter, type Outline } from '../shared/garden-planter';
import {
  arcBed, ARRIVAL, ARRIVAL_SOLID, BALCONY, BANKS, beside, BLOCK_TOP, CAUSEWAY, DOCK_DECK, DOCK_TRAYS, dockAt, drumAt, GROUND, HEART_CENTER, inDrum, ISLANDS, KERB, NOOK, NORTHWEST_RAMP, POND, pondOutline, RAILS, rampEnd, GALLERY, WAKE_TERRACE, WALL_STEPS,
  SHELVES, SOUTH_RAMP, SOUTHWEST_RAMP, strip, THROAT, TREES, TROUGHS, WAKE_PLAN, WALL, WALL_BEDS, WEST_PLAN, WEST_TERRACE, WIRES,
} from './heart-layout';
import { heartBounce } from './heart-bounce';
import { GALLERY_LINE, GALLERY_SOIL, galleryBack } from './heart-gallery';
import { GROUND_WALKS, HEART_WAYS, SHORE_DECK, UNDER_BALCONY, UNDERCROFT_END, WALKS, WEST_WALKS } from './heart-ground';
import { around, DECK_ARCS, DECK_EDGE, DECKS } from './riser-layout';

const at = (y: number) => ([x, z]: [number, number]): V3 => [x, y, z];
const toLine = (x: number, z: number, line: Outline) => {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1]!, dx = line[i]![0] - ax, dz = line[i]![1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
};

/** Whether a point is on one of these outlines, or within `gap` of it. Asked for every leaf of the carpets, so each keeps its bounds. */
function nearAny(outlines: Outline[], gap: number) {
  const list = outlines.map((plan) => {
    const xs = plan.map(([x]) => x), zs = plan.map(([, z]) => z);
    return { plan, line: [...plan, plan[0]!] as Outline, x0: Math.min(...xs) - gap, x1: Math.max(...xs) + gap, z0: Math.min(...zs) - gap, z1: Math.max(...zs) + gap };
  });
  return (x: number, z: number) => list.some((o) => x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1 && (insidePoly(o.plan, x, z) || toLine(x, z, o.line) < gap));
}

/** Ripe wheat in the flat wall beds, by angle. The big fields stand on WALL_STEPS, and there are two on the gallery. */
const WHEAT = [[61, 72], [244, 252], [345, 355]] as const;

export function plantHeart(b: LevelBuilder) {
  const garden = new GardenPlanter(9, [1.4, 1.06, 0.44]);
  // Cascades from the terraces to the pond: crops in blocks, and vines over every edge.
  for (const { plan, line, near, far, top, foot } of SHELVES) {
    const edge = beside(line, far);
    garden.bed(plan, top, 'step', { scale: 1.12, back: (x, z) => toLine(x, z, edge) / (far - near), inset: 0.18 });
    garden.drape(edge.map(at(top - 0.01)), [(top - foot) * 0.4, (top - foot) * 1.02], { bare: 0.22, every: 0.3 });
  }
  // The terraces' own lips, down to the first shelf.
  for (const { line, near, top } of SHELVES) if (!near) garden.drape(beside(line, 0.05).map(([x, z]): V3 => [x, top + 1.1, z]), [0.4, 1.05], { bare: 0.6 });

  for (const { plan, top } of BANKS) garden.bed(plan, top, 'wall', { scale: 1.2, back: (x, z) => Math.min(1, toLine(x, z, plan.slice(0, 2)) / 5) });
  const ripe = (x: number, z: number) => { const { degrees } = inDrum(x, z); return WHEAT.some(([from, to]) => degrees > from && degrees < to); };
  for (const { r, from, to, floor } of WALL_BEDS) {
    const step = WALL_STEPS.find((s) => s.from === from && s.foot === floor + KERB);
    if (step) { garden.bed(arcBed(r, step.r, from, to), floor + KERB, 'border', { back: (x, z) => (inDrum(x, z).r - r) / (step.r - r) }); continue; }
    const back = (x: number, z: number) => (inDrum(x, z).r - r) / (WALL - r);
    garden.bed(arcBed(r, WALL, from, to), floor + KERB, 'wall', { scale: 1.2, back, clear: ripe });
    for (const [a, c] of WHEAT) if (a < to && c > from) garden.bed(arcBed(r, WALL, Math.max(a, from), Math.min(c, to)), floor + KERB, [
      { from: 0, to: 0.3, crops: [['basil', 2], ['lettuce', 2], ['lavender', 1]], spacing: 0.42, scale: [1.05, 1.4], block: 1.6 },
      { from: 0.2, to: 1, crops: [['wheat', 1]], spacing: 0.32, scale: [1.6, 2.1], tint: FIELD[0]!.tint },
    ], { back });
  }
  // Fields of wheat, stepped up the wall, so that from the door they stand as tall as a man and as wide as the terrace.
  for (const { r, out, from, to, top } of WALL_STEPS) garden.bed(arcBed(r, out, from, to), top, FIELD, { inset: 0.1 });
  gallery(garden);
  // Flowers either side of the walk, where the ground is open.
  for (const { y, left, right } of WALKS) for (const [line, by] of [[left, 1], [right, -1]] as const) {
    if (y === ARRIVAL || y === WAKE_TERRACE) continue;
    const blocked = y === GROUND ? besideWalk : westPaved;
    garden.bed(strip(line, by * 0.3, by * 1.25), y, 'border', { back: (x, z) => Math.min(1, (toLine(x, z, line) - 0.3) / 0.95), clear: blocked });
  }
  for (const { plan, floor, mix } of ISLANDS) garden.bed(plan, floor + KERB, mix, mix === 'shade' ? { back: (_, z) => (-75.1 - z) / 1.1 } : {});
  for (const { plan, floor, mix } of ISLANDS) if (mix === 'understorey') garden.drape([...plan, plan[0]!].map(at(floor + KERB)), [0.35, 0.62], { bare: 0.45 });
  for (const { line, far } of TROUGHS) {
    garden.bed(strip(line, far, -0.12), ARRIVAL + 0.42, 'lip');
    garden.drape(beside(line, 0.16).map(at(ARRIVAL + 0.4)), [0.6, 2.6], { bare: 0.25 });
    // Roots have found their way out under the troughs.
    garden.drape(beside(line, 0.1).map(at(ARRIVAL - 0.28)), [0.35, 0.85], { crops: [['roots', 1]], every: 0.45, bare: 0.3 });
  }
  // Ripe tomatoes at the door, in the corner of the first view.
  for (const [x, z, scale] of [[112.25, -69.05, 0.8], [112, -68.75, 0.66], [111.7, -69.15, 0.56]] as const) garden.add('tomato', [x, ARRIVAL + 0.42, z], { scale });
  for (const { kind, at: pos, height } of TREES) garden.tree(kind, pos, height);

  // Up the walls, off the rails, and over the way in.
  for (const { from, to, y, drop, r = 0.97 } of WIRES) {
    const n = Math.ceil((to - from) / 4), line = Array.from({ length: n + 1 }, (_, i) => at(y)(drumAt(r, to + (from - to) * i / n)));
    garden.drape(line, drop, { every: 0.62, bare: 0.5, block: 1.8, strands: true });
  }
  for (const { line: [a, c], drop } of RAILS) garden.rail(a, c, drop, { every: 0.52, bare: 0.16, block: 0.7, strands: true });
  garden.bed([[97.6, -81], [113.8, -81], [113.8, THROAT.z - 0.2], [109, THROAT.z - 0.2], [108.8, -76], [97.6, -76]], BLOCK_TOP, 'understorey', { spacing: 1.15 });
  garden.drape([[114.2, BLOCK_TOP, THROAT.z + 0.14], [109, BLOCK_TOP, THROAT.z + 0.14]], [0.7, 1.9], { every: 0.36, strands: true });
  garden.drape([[108.6, BLOCK_TOP, -75.65], [97.4, BLOCK_TOP, -75.65]], [0.8, 3.6], { every: 0.4, strands: true });
  // The rest of the balcony's edge.
  for (const [from, to] of [[93, 100], [104.5, 110], [115, 122]] as const) {
    garden.drape(beside(BALCONY, 0.1).filter(([x]) => x >= from && x <= to).map(at(ARRIVAL - 0.03)), [0.5, 2.4], { bare: 0.3 });
  }
  // The curtain over the store. It has to hide the light behind it, down to its hem.
  const { front, door: [d0, d1] } = NOOK;
  for (const [z, every] of [[0.46, 0.09], [0.34, 0.14]] as const) garden.drape([[d1 + 0.3, GROUND + 3.15, front + z], [d0 - 0.3, GROUND + 3.15, front + z]], [2.3, 2.8], { every, block: 9, crops: [['heart-vine', 2], ['bean-vine', 1]] });
  // Off the decks up the main, between one ladder and the next, and never over the rungs.
  DECK_ARCS.forEach(({ from, to }, i) => {
    const line = Array.from({ length: 9 }, (_, k) => around(DECK_EDGE + 0.04, to + 24 + (from - to - 48) * k / 8, DECKS[i]! - 0.06));
    garden.drape(line, [0.7, [3, 3.6, 2.2][i]!], { every: 0.34, bare: 0.15, strands: true });
  });

  pond(garden);
  // Creepers over the ground nobody paved.
  for (const [from, to] of [[-56, 14], [14, 82]] as const) garden.bed(ring(from, to), GROUND, 'carpet', { spacing: 1.05, scale: 1.15, inset: 0.05, clear: paved });
  for (const [from, to] of [[84, 176], [176, 262]] as const) garden.bed(ring(from, to), GROUND, 'carpet', { spacing: 0.95, scale: 1.2, inset: 0.05, clear: paved });
  garden.bed(WEST_PLAN, WEST_TERRACE, 'carpet', { spacing: 0.9, scale: 1.1, inset: 0.3, clear: westPaved });
  // His seedlings, and a tray further on.
  for (const [i, right] of DOCK_TRAYS.entries()) for (let n = 0; n < (i ? 5 : 6); n++) {
    const [x, z] = dockAt(right + (i ? n % 3 - 1 + Math.floor(n / 3) * 0.5 : n % 3 - 1) * 0.25, -0.1 + (n < 3 ? -0.12 : 0.12));
    garden.add(i ? 'chard' : 'basil', [x, GROUND + 0.62, z], { scale: i ? garden.between(0.7, 0.9) : garden.between(0.66, 0.8) });
  }
  garden.keepClear([...HEART_WAYS, UNDERCROFT_END]);
  garden.build(b, [HEART_CENTER[0], GROUND + 6, HEART_CENTER[1]], { bounce: heartBounce });
}

const FIELD = [{ from: 0, to: 1, crops: [['wheat', 1] as ['wheat', number]], spacing: 0.33, scale: [1.35, 1.75] as [number, number], tint: [1.75, 1.5, 0.7] as [number, number, number] }];
/** The trough under the dome: low crops spilling over its lip, tall ones behind the rail, two stretches of wheat and small trees. */
function gallery(garden: GardenPlanter) {
  const { from, to } = GALLERY, wheat = (x: number, z: number) => { const { degrees } = inDrum(x, z); return (degrees > 78 && degrees < 98) || (degrees > 150 && degrees < 172); };
  // A stretch at a time, or the search for a free spot covers the whole room.
  for (let a = from; a < to - 1; a += 21.5) {
    const span = [Math.round((to - a - 21.5) / 3), Math.round((to - a) / 3) + 1] as const, plan = strip(GALLERY_LINE.slice(Math.max(0, span[0]), span[1]), -0.1, 0.1 - GALLERY.wide);
    garden.bed(plan, GALLERY_SOIL, 'gallery', { back: galleryBack, clear: wheat });
    garden.bed(plan, GALLERY_SOIL, [{ ...FIELD[0]!, scale: [1.25, 1.6] }], { back: galleryBack, clear: (x, z) => !wheat(x, z) || galleryBack(x, z) < 0.12 });
  }
  garden.drape(GALLERY_LINE.map(at(GALLERY.y + 0.36)), [0.9, 5], { every: 0.3, bare: 0.3, block: 1.4, strands: true, crops: [['bean-vine', 3], ['heart-vine', 2.4], ['cucumber-vine', 2], ['tomato-vine', 1.6]] });
  for (const [degrees, height] of [[352, 3.3], [8, 3], [24, 2.6], [64, 2.1], [112, 2], [128, 2.2], [142, 2.4], [186, 3], [214, 3.4]] as const) { const [x, z] = drumAt(GALLERY.r * 1.035, degrees); garden.tree('citrus', [x, GALLERY_SOIL, z], height); }
}

/** The ground level from the pond's coping to the wall. */
const ring = (from: number, to: number): Outline => {
  const n = Math.ceil((to - from) / 6), shoreAt = pondOutline(-0.03).map(([x, z]) => inDrum(x, z).r), line = (r: (d: number) => number) => Array.from({ length: n + 1 }, (_, i) => { const d = from + (to - from) * i / n; return drumAt(r(d), d); });
  return [...line((d) => shoreAt[((Math.round(d / 7.5) % 48) + 48) % 48]!), ...line(() => 0.97).reverse()];
};
const COVERED: Outline[] = [
  ...GROUND_WALKS, SHORE_DECK, DOCK_DECK, UNDER_BALCONY, ARRIVAL_SOLID, WEST_PLAN, WAKE_PLAN, ...SHELVES.map((s) => s.plan), ...BANKS.map((k) => k.plan), CAUSEWAY,
  ...ISLANDS.filter((i) => i.floor === GROUND).map((i) => i.plan), ...WALL_BEDS.filter((w) => w.floor === GROUND).map((w) => arcBed(w.r, 1, w.from, w.to)),
  ...[NORTHWEST_RAMP, SOUTHWEST_RAMP, SOUTH_RAMP].map((r): Outline => [...rampEnd(r, 'high'), ...[...rampEnd(r, 'low')].reverse()]),
];
const paved = nearAny(COVERED, 0.16), besideWalk = nearAny([...COVERED, pondOutline(-0.02)], 0.1);

const WEST_COVERED = [...WEST_WALKS, ...ISLANDS.filter((i) => i.floor === WEST_TERRACE).map((i) => i.plan), ...WALL_BEDS.filter((w) => w.floor === WEST_TERRACE).map((w) => arcBed(w.r, 1, w.from, w.to))];
const westPaved = nearAny(WEST_COVERED, 0.3);

/** Clear of the dock, the landing and the causeway. */
const open = (degrees: number) => !((degrees > 5 && degrees < 62) || (degrees > 268 && degrees < 350));
function pond(garden: GardenPlanter) {
  const water = GROUND - POND.water, reach = pondOutline().map(([x, z]) => inDrum(x, z).r);
  const shore = (degrees: number) => reach[Math.round(degrees / 7.5) % 48]!;
  for (let degrees = 0; degrees < 360; degrees += garden.between(0.55, 1.05)) {
    if (!open(degrees)) continue;
    const clump = Math.sin(degrees * 0.21) + Math.sin(degrees * 0.083 + 1), r = shore(degrees), along = (off: number) => drumAt(r + off, degrees);
    // Creepers over the bank, taller plants in stands, then what floats.
    const [bx, bz] = along(garden.between(0.012, 0.045));
    garden.add(garden.between(0, 1) < 0.5 ? 'clover' : 'moss', [bx, GROUND, bz], { scale: garden.between(1, 1.6) });
    const [sx, sz] = along(garden.between(-0.014, 0.022)), stand = garden.between(0, 1);
    if (clump > 0.35) garden.add(stand < 0.55 ? 'reed' : stand < 0.78 ? 'papyrus' : 'rice', [sx, GROUND - 0.1, sz], { scale: garden.between(0.55, 0.95) });
    else if (stand < 0.72) garden.add(stand < 0.3 ? 'mint' : stand < 0.5 ? 'fern' : 'taro', [sx, GROUND - 0.04, sz], { scale: garden.between(0.65, 1.1) });
    if (clump < 0.7 && garden.between(0, 1) < 0.42) { const [x, z] = along(-garden.between(0.03, 0.05)); garden.add('cress', [x, water, z], { scale: garden.between(0.9, 1.5), tilt: 0 }); }
  }
  // Rafts of pads: lotus standing in the still corners, lilies strewn about them.
  for (const [degrees, off, lotuses, lilies] of [[84, 0.11, 5, 9], [150, 0.09, 4, 7], [205, 0.1, 3, 6], [252, 0.08, 3, 6], [112, 0.17, 0, 5], [355, 0.1, 2, 5]] as const) {
    const [cx, cz] = drumAt(shore(degrees) - off, degrees);
    for (let i = 0; i < lotuses + lilies; i++) {
      const turn = i * 2.4, d = i < lotuses ? 0.8 * Math.sqrt(i) : 0.62 * Math.sqrt(i + 2), x = cx + Math.cos(turn) * d * 1.3, z = cz + Math.sin(turn) * d;
      const { r, degrees: here } = inDrum(x, z);
      if (r > shore(here) - 0.03 || Math.hypot(x - HEART_CENTER[0], z - HEART_CENTER[1]) < 8.4) continue;
      garden.add(i < lotuses ? 'lotus' : 'lily', [x, water, z], { scale: garden.between(0.8, 1.25), tilt: 0 });
    }
  }
}

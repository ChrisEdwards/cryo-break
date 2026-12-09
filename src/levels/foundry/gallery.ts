// B. INGOT GALLERY: the foundry's finished stock, stored along an 80 m curve under a barrel vault. Cantilever racks of
// banded ingots on both walls, a bridge crane parked on its curved runway with a bundle still in the slings, lane paint
// worn by eleven years of nothing, and a burst coolant line that has frozen into a sheet across the floor. The crane
// operator's booth at the far end still has the cyan card on its desk.
import * as THREE from 'three';
import { at, cbox, cyl, rod } from '../../render/models';
import { LIGHT } from '../../render/lighting';
import * as F from '../../game/furniture';
import { Prop } from '../../game/furniture';
import type { LevelBuilder, V3 } from '../../game/level';
import { GALLERY as GL, arcPt } from './layout';
import { door, snd, slab, arc } from './kit';
import { ingotRack, bundle, bridgeCrane, hookBlock, chain, stair, railing, drum, main, valve, along, zcyl } from './props';

const RI = GL.R - GL.W / 2, RO = GL.R + GL.W / 2;
/** yaw that turns a prop's local z along the arc's tangent at angle deg (pointing east) */
const tanYaw = (deg: number) => (deg * Math.PI) / 180 + Math.PI / 2;
const P = (r: number, deg: number, y = 0): V3 => { const [x, z] = arcPt(r, deg); return [x, y, z]; };

export function buildGallery(b: LevelBuilder) {
  const D = b.data;
  const floorY = (deg: number) => (deg > 0 ? 1.5 : 0);
  D.zones.push({ id: 'B', sees: ['A', 'C'], name: 'INGOT GALLERY', min: [-84, -1, 8.6], max: [5, 16, 30], reverb: 'hall', fog: 0x101a26, fogDensity: 0.024, checkpoint: [-6.5, 1.5, 18], yaw: Math.PI / 2, exposure: 1.2, sky: 0x9ab8d8, ground: 0x161a20, amb: 0.48 });

  // outline: outer arc west to east, the tall stair-hall at the east end under the hoist house, inner arc back
  const east: [number, number][] = [[2, 21.5], [4.5, 19], [4.5, 9]];
  const poly: [number, number][] = [...arc(RO, GL.A0, GL.A1, 28), ...east, ...arc(RI, GL.A1, GL.A0, 28)];
  const vault = (x: number, z: number) => {
    if (x > -14 && z < 22) return 15.5; // the stair hall: open up to the hoist house's eaves
    const d = Math.hypot(x - GL.cx, z - GL.cz) - GL.R;
    return 10.5 + 2.2 * Math.sqrt(Math.max(0, 1 - (d / 6.4) ** 2));
  };
  b.shell(poly, 0, {
    wall: 'concrete', floor: 'concreteScorch', ceil: 'hullDark', ceilAt: vault, noFloor: true, concave: true, res: 0.6, ribs: 4.2,
    panels: ['brick2', 'castIron2', 'vent', 'brick'], wainscot: 'brick3', stains: 26, conduit: true,
    open: [{ at: [-6, 9], w: 3, h: 3.5, y0: 8 }, { at: arcPt(RI, -23.9), w: 3.2, h: 3.6 }, { at: arcPt(RO, 12), w: 2.4, h: 2.6, y0: 1.5 }],
  });
  // floors: the upper (east) half, the step down, the lower (west) half. Stencilled lane lines down the middle
  slab(b, [...arc(RO, 2, GL.A1, 14), ...east, ...arc(RI, GL.A1, 2, 14)], 1.5, 'concreteScorch');
  slab(b, [...arc(RO, GL.A0, -2, 16), ...arc(RI, -2, GL.A0, 16)], 0, 'concreteScorch2');
  stair(b, P(GL.R, -2.4, 0), P(GL.R, 2.3, 1.5), GL.W - 0.2, { rails: '' });
  for (const r of [GL.R - 2.4, GL.R + 2.4]) for (let a = GL.A0 + 1.5; a < GL.A1 - 1; a += 1.6) {
    if (a > -2.8 && a < 2.6) continue;
    const y = floorY(a) + 0.006, A = P(r, a, y), C = P(r, a + 1.4, y);
    b.geo(r < GL.R ? 'paintYellow' : 'paintYellow2', along(cbox(0.14, 0.012, 1.4), A, C));
  }
  for (let a = GL.A0 + 3; a < GL.A1 - 2; a += 7) if (Math.abs(a) > 3) { const c = P(GL.R, a, floorY(a) + 0.008); b.decal('decalScuff', c, 'y', 3.2, 2.4, (a * Math.PI) / 180); }
  // vault ribs across the gallery and a spine beam
  for (let a = GL.A0 + 2; a < GL.A1; a += 4) b.ceilingRib(vault, arcPt(RI - 0.2, a), arcPt(RO + 0.2, a), 0.34, 0.55, 'hullDark', 0.5);
  for (let a = GL.A0; a < GL.A1 - 2; a += 2) b.ceilingRib(vault, arcPt(GL.R, a), arcPt(GL.R, a + 2), 0.4, 0.3, 'hullDark', 0.6);

  // crane runway: rails on brackets along both walls at +7.6, a bridge crane parked mid-gallery with a bundle in its slings
  for (const r of [RI + 0.5, RO - 0.5]) for (let a = GL.A0 + 0.5; a < 24; a += 2) {
    b.geo('paintYellow2', along(cbox(0.3, 0.5, 1), P(r, a, 7.35), P(r, a + 2.05, 7.35)));
    b.geo('heatSteel', along(cbox(0.08, 0.1, 1), P(r, a, 7.65), P(r, a + 2.05, 7.65)));
    if (Math.round(a) % 6 === 0) { const s = r < GL.R ? -1 : 1, w = P(r + s * 0.55, a, 6.4); b.geo('hullDark', at(cbox(0.3, 1.5, 0.3, 0.02), w[0], 6.6, w[2])); }
  }
  {
    const a = -9, c = P(GL.R, a, 7.7), yaw = (a * Math.PI) / 180 - Math.PI / 2;
    bridgeCrane(RO - RI - 1.2, { trolley: -1.2, mat: 'paintYellow2' }).tint('~c').place(b, c[0], c[1], c[2], yaw);
    const hk = P(GL.R - 1.2, a, 0); const hy = 5.6;
    for (const dz of [-0.15, 0.15]) { const o = new THREE.Vector3(0, 0, dz).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw); b.geo('chain', rod([hk[0] + o.x, 9.9, hk[2] + o.z], [hk[0] + o.x, hy, hk[2] + o.z], 0.022, 6)); }
    hookBlock().tint('~c').place(b, hk[0], hy, hk[2], yaw);
    const p = new Prop(); for (const s of [-1, 1]) chain(p, [0, hy - 2.05, 0], [s * 0.55, hy - 3.3, 0], 0.12); p.place(b, hk[0], 0, hk[2], yaw);
    bundle(6, 'castIron').tint('~c').place(b, hk[0], hy - 4.15, hk[2], yaw + 0.3);
  }

  // racks: cantilever racks along the outer and inner walls, gaps between them to flank through
  let seed = 3;
  for (const [r, a] of [[RO - 1.8, -23], [RO - 1.8, -13], [RO - 1.8, 6], [RO - 1.8, 18], [RI + 1.8, -16], [RI + 1.8, -6], [RI + 1.8, 9], [RI + 1.8, 19]] as const) {
    const c = P(r, a, floorY(a)); ingotRack(b, c[0], c[1], c[2], tanYaw(a), 7.4, a > -14 && a < -4 ? '~c' : '', seed++);
  }
  // loose stock on the lane: bundles, drums, a stacked block someone half-loaded onto a pallet truck
  for (const [r, a, n] of [[GL.R + 1.4, -19, 7], [GL.R - 0.6, -18.2, 5], [GL.R + 0.8, 13.5, 6], [GL.R - 1.2, 22, 7], [GL.R + 2.2, -27, 5]] as const) {
    const c = P(r, a, floorY(a)); bundle(n, n % 2 ? 'castIron3' : 'castIron').place(b, c[0], c[1], c[2], tanYaw(a) + n * 0.4);
  }
  for (const [r, a, m, l] of [[RI + 3.6, -10.5, 'castIron2', false], [RI + 3.2, 4.5, 'paintYellow2', true], [RO - 3.6, 15, 'deckPaint', false], [RO - 3.4, 15.8, 'deckPaint', false]] as const) {
    const c = P(r, a, floorY(a)); drum(m, l).place(b, c[0], c[1], c[2], a);
  }
  // the burst coolant line on the inner wall and the sheet of ice it left across the lane
  {
    main(b, [P(RI + 0.7, GL.A0 + 1, 5.6), P(RI + 0.7, -14, 5.6)], 0.32, { brackets: true });
    main(b, [P(RI + 0.7, -9.6, 5.6), P(RI + 0.7, GL.A1 - 1, 5.6)], 0.32, { brackets: true });
    b.geo('cladding~c', along(zcyl(0.32, 1.6, 20, 0.4), P(RI + 0.7, -14, 5.6), P(RI + 0.7, -12.6, 5.6)));
    b.geo('ice', along(zcyl(0.5, 2.2, 16, 0.38), P(RI + 0.7, -12.6, 5.6), P(RI + 0.7, -9.6, 5.6))); // the rupture, sheathed in ice
    for (let k = 0; k < 14; k++) { const a = -12.6 + k * 0.22, len = 0.4 + ((k * 37) % 11) * 0.12, t = P(RI + 0.7 + (k % 3) * 0.12, a, 5.2); b.geo('ice', at(cyl(0.04, len, 6, 0.001), t[0], 5.2 - len / 2, t[2], Math.PI)); }
    for (let k = 0; k < 5; k++) { const t = P(RI + 0.8, -12.4 + k * 0.6, 0); b.geo('ice', at(cyl(0.18 - k * 0.02, 5.6 - k * 0.3, 8, 0.32), t[0], 2.8 - k * 0.15, t[2])); } // a frozen cascade down the wall
    const icePoly = [...arc(RI + 0.4, -14.5, -7.5, 8), ...arc(RO - 2.4, -7.5, -14.5, 8)];
    slab(b, icePoly, 0.06, 'ice', { thick: 0.06 });
    const [x0, z0] = arcPt(RI + 0.4, -14.5), [x1, z1] = arcPt(RO - 2.4, -7.5);
    D.iceFloors.push({ min: [Math.min(x0, x1), -0.1, Math.min(z0, z1)], max: [Math.max(x0, x1), 0.4, Math.max(z0, z1)] });
    snd(b, 'ice', P(GL.R, -11, 1), P(RI + 1, -11.8, 5)); snd(b, 'steam', P(RI + 1, -12.2, 5.4));
    valve(0.32).place(b, ...P(RI + 0.25, -16.5, 1.4), tanYaw(-16.5) + Math.PI / 2);
  }

  // west end: the crane operator's booth on its legs, glazed toward the gallery. The cyan card is on the desk
  {
    const a = -27.2, c = P(RO - 3.4, a, 0), yaw = tanYaw(a), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    const L = (x: number, y: number, z: number): V3 => { const v = new THREE.Vector3(x, y, z).applyQuaternion(q); return [c[0] + v.x, y, c[2] + v.z]; };
    const p = new Prop(), FY = 1.6, W = 4.2, Dd = 3.6, H = 2.7;
    p.add('checker', at(cbox(W, 0.2, Dd, 0.02), 0, FY - 0.1, 0));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.add('paintYellow2', at(cbox(0.2, FY, 0.2, 0.02), sx * (W / 2 - 0.15), FY / 2, sz * (Dd / 2 - 0.15)));
    p.add('hullDark', at(cbox(W, H, 0.12, 0.02), 0, FY + H / 2, -Dd / 2), at(cbox(0.12, 1.0, Dd, 0.02), -W / 2, FY + 0.5, 0), at(cbox(W, 0.2, Dd + 0.2, 0.03), 0, FY + H + 0.1, 0));
    p.add('hullDark', at(cbox(0.12, H, Dd * 0.45, 0.02), W / 2, FY + H / 2, -Dd * 0.27)); // east wall: door gap toward the stair
    p.add('glass', at(cbox(0.03, H - 1.1, Dd - 0.2, 0.005), -W / 2, FY + 1.0 + (H - 1.1) / 2, 0), at(cbox(W - 0.2, H - 1.1, 0.03, 0.005), 0, FY + 1.0 + (H - 1.1) / 2, Dd / 2));
    p.add('hullDark', at(cbox(W, 1.0, 0.1, 0.02), 0, FY + 0.5, Dd / 2));
    for (const z of [-0.6, 0.6]) p.add('hullDark', at(cbox(0.08, H - 1.1, 0.08, 0.01), -W / 2, FY + 1.0 + (H - 1.1) / 2, z));
    p.add('hullDark', at(cbox(1.8, 0.85, 0.7, 0.03), -0.6, FY + 0.42, Dd / 2 - 0.5)); // control desk under the glass
    p.add('emi_5fe3f0_1.4', at(cbox(0.5, 0.02, 0.3, 0.005), -0.6, FY + 0.86, Dd / 2 - 0.5)); // card reader glowing cyan
    p.add('steel', rod([-1.3, FY + 0.85, Dd / 2 - 0.4], [-1.3, FY + 1.15, Dd / 2 - 0.5], 0.015, 6), rod([0.1, FY + 0.85, Dd / 2 - 0.4], [0.1, FY + 1.15, Dd / 2 - 0.5], 0.015, 6)); // master controllers
    p.solid([0, FY - 0.1, 0], [W / 2, 0.1, Dd / 2]);
    p.solid([0, FY + H / 2, -Dd / 2], [W / 2, H / 2, 0.06]); p.solid([-W / 2, FY + 0.5, 0], [0.06, 0.5, Dd / 2]); p.solid([0, FY + 0.5, Dd / 2], [W / 2, 0.5, 0.06]);
    p.solid([W / 2, FY + H / 2, -Dd * 0.27], [0.06, H / 2, Dd * 0.22]); p.solid([-0.6, FY + 0.42, Dd / 2 - 0.5], [0.9, 0.42, 0.35]);
    p.place(b, c[0], 0, c[2], yaw);
    F.chair(b, ...L(-0.6, FY, Dd / 2 - 1.3), yaw + Math.PI + 0.3);
    F.wallScreen(b, ...L(0.9, FY + 1.6, -Dd / 2 + 0.07), yaw + Math.PI, 'craneCab', 0.7);
    // the stair lands on a proper steel landing at the booth's side door: a grating deck in a channel frame, on two posts
    // with an X-brace and bolted base plates, toe kicks and rails on its open sides. The flight meets the landing's edge.
    {
      const x0 = W / 2, x1 = W / 2 + 1.75, z0 = -0.2, z1 = 1.25, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, lw = x1 - x0, ld = z1 - z0;
      const sw = 1.35, sx = x1 - sw / 2; // stair flush with the landing's outer edge
      const ld2 = new Prop();
      ld2.add('grate', at(cbox(lw, 0.05, ld, 0.005), cx, FY - 0.025, cz));
      // channel frame round the deck, cross-members under it
      ld2.add('paintYellow2', at(cbox(0.1, 0.16, ld, 0.01), x1 - 0.05, FY - 0.08, cz), at(cbox(lw, 0.16, 0.1, 0.01), cx, FY - 0.08, z0 + 0.05), at(cbox(lw, 0.16, 0.1, 0.01), cx, FY - 0.08, z1 - 0.05));
      ld2.add('hullDark', at(cbox(lw - 0.1, 0.08, 0.08, 0.01), cx, FY - 0.12, cz), at(cbox(0.08, 0.08, ld - 0.1, 0.01), x0 + 0.06, FY - 0.12, cz));
      // posts with base plates and bolts, an X-brace between them
      for (const pz of [z0 + 0.08, z1 - 0.08]) {
        ld2.add('paintYellow2', at(cbox(0.12, FY - 0.16, 0.12, 0.012), x1 - 0.08, (FY - 0.16) / 2, pz));
        ld2.add('steel', at(cbox(0.3, 0.025, 0.3, 0.004), x1 - 0.08, 0.0125, pz));
        for (const bx of [-0.1, 0.1]) for (const bz of [-0.1, 0.1]) ld2.add('steel', at(cyl(0.018, 0.035, 6), x1 - 0.08 + bx, 0.04, pz + bz));
      }
      ld2.add('hullDark', rod([x1 - 0.08, 0.15, z0 + 0.1], [x1 - 0.08, FY - 0.2, z1 - 0.1], 0.02, 6), rod([x1 - 0.08, 0.15, z1 - 0.1], [x1 - 0.08, FY - 0.2, z0 + 0.1], 0.02, 6));
      // toe kicks on the open sides, and a yellow nosing where the flight arrives
      ld2.add('paintYellow', at(cbox(0.02, 0.12, ld, 0.003), x1 - 0.01, FY + 0.06, cz), at(cbox(lw, 0.12, 0.02, 0.003), cx, FY + 0.06, z0 + 0.01));
      ld2.add('paintYellow', at(cbox(sw - 0.1, 0.012, 0.06, 0.003), sx, FY + 0.006, z1 - 0.03));
      ld2.solid([cx, FY - 0.05, cz], [lw / 2, 0.05, ld / 2]);
      ld2.place(b, c[0], 0, c[2], yaw);
      const wc = [L(x0, 0, z0), L(x1, 0, z0), L(x0, 0, z1), L(x1, 0, z1)];
      b.surface([Math.min(...wc.map((v) => v[0])), FY - 0.05, Math.min(...wc.map((v) => v[2]))], [Math.max(...wc.map((v) => v[0])), FY, Math.max(...wc.map((v) => v[2]))], 'grate', FY - 0.05);
      // rails: the outer side and the back end; the stair's own rails carry on down the flight
      railing(b, L(x1, FY, z1), L(x1, FY, z0)); railing(b, L(x1, FY, z0), L(x0 + 0.06, FY, z0));
      railing(b, L(x0 + 0.06, FY, z1), L(x1 - sw, FY, z1)); // the short stub between the booth wall and the flight
      stair(b, L(sx, 0, z1 + 2.45), L(sx, FY, z1), sw, { rails: 'lr', mat: 'paintYellow2' });
    }
    D.pickups.push({ kind: 'card_cyan', pos: L(-0.6, FY + 1.25, Dd / 2 - 0.5) });
    b.bulb(...L(0, FY + H - 0.2, -Dd / 2 + 0.08), yaw + Math.PI, { color: LIGHT.halogen, intensity: 6, dist: 6, flicker: 'hum' });
    b.lamp(L(-0.6, FY + 1.4, Dd / 2 - 0.5), 0x5fe3f0, 5, 4, { flicker: 'breathe', seed: 8 });
    snd(b, 'terminal', L(-0.6, FY + 1, Dd / 2 - 0.5));
  }

  // the vestibule north to the casting floor (opened once the gallery is clear)
  {
    const [vx] = arcPt(RI, -23.9);
    b.shell([[vx - 3.2, 4.5], [vx + 3.2, 4.5], [vx + 3.2, 9.6], [vx - 3.2, 9.6]], 0, { wall: 'concrete', floor: 'checker', ceil: 'hullDark', ceilAt: () => 4.6, wainscot: 'brick3', open: [{ at: [vx, 4.5], w: 3, h: 3.5 }, { at: [vx, 9.6], w: 3.2, h: 3.6 }], stains: 4 });
    b.box([vx - 3.2, -0.5, 9.6], [vx + 3.2, 0, 11.6], 'concreteScorch2'); // floor plug where the wall meets the arc
    door(b, 'dBC', [vx, 0, 4.25], 'x', { lockedUntil: 'gallery_clear', window: true });
    F.sign(b, vx + 2.2, 2.6, 9.55, Math.PI, 'castFloor', 1.1);
    b.wallpack(vx - 3.18, 3.6, 7, -Math.PI / 2, { intensity: 6, dist: 7, flicker: 'faulty' });
  }
  // secret S1: an ingot stack bricking up a recess in the outer wall: shoot it down
  {
    // the wall: banded ingot bundles four across and three high, packed into the doorway. Each bundle sits a little off
    // true; the top corner one is short, leaving a dark gap (with a glint of the lamp behind) for the curious
    {
      const [sx, sz] = arcPt(RO + 0.32, 12), H = 2.6, Wd = 2.48, Dp = 0.66;
      let seed = 12; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5;
      const chunks: { mat: string; g: THREE.BufferGeometry }[][] = [];
      for (let col = 0; col < 4; col++) for (let row = 0; row < 3; row++) {
        const layers = col === 3 && row === 2 ? 3 : 6, bx = -Wd / 2 + 0.31 + col * 0.62, by = -H / 2 + row * 0.845;
        const tw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 0.06);
        chunks.push(bundle(layers).parts.map((pt) => ({ mat: pt.mat, g: b.prep(pt.g.clone().applyQuaternion(tw).translate(bx + r() * 0.03, by, r() * 0.05)) })));
      }
      // the stack's own yaw: its x along the wall (the arc's tangent at 12 degrees)
      D.fracts.push({ id: 'S1stack', min: [sx - Wd / 2, 1.5, sz - Dp / 2], max: [sx + Wd / 2, 1.5 + H, sz + Dp / 2], yaw: (12 * Math.PI) / 180, kind: 'stack', hp: 60, secret: 'S1', chunks });
    }
    const room: [number, number][] = [arcPt(RO + 0.5, 10.4), arcPt(RO + 4, 10.4), arcPt(RO + 4, 13.6), arcPt(RO + 0.5, 13.6)];
    // concave: the ceiling is clipped to the room's (rotated) outline instead of its bounding box, which poked into the gallery
    b.shell(room, 1.5, { wall: 'brick3', floor: 'checker2', ceil: 'hullDark', ceilAt: () => 4.3, open: [{ at: arcPt(RO + 0.5, 12), w: 2.4, h: 2.6 }], stains: 4, concave: true, res: 0.25 });
    const pc = P(RO + 2.4, 12, 1.5);
    D.pickups.push({ kind: 'overcharge', pos: [pc[0], 2.3, pc[2]], flag: 'S1' }, { kind: 'cells', pos: P(RO + 3, 11, 2.0), amount: 40 });
    const [tx0, tz0] = room[0]!, [tx1, tz1] = room[2]!;
    D.triggers.push({ id: 'secret_S1', min: [Math.min(tx0, tx1), 1.5, Math.min(tz0, tz1)], max: [Math.max(tx0, tx1), 4, Math.max(tz0, tz1)], once: true });
    b.bulb(...P(RO + 3.95, 12, 3.6), tanYaw(12) - Math.PI / 2, { intensity: 5, dist: 5, flicker: 'dying' });
    F.bedroll(b, ...P(RO + 2.6, 11.2, 1.5), tanYaw(12));
  }
  // ceiling vents the crawlers come down through (their grilles blow out when the second stage drops)
  for (const a of [-17, -4, 9]) { const c = P(GL.R - 1, a, vault(...arcPt(GL.R - 1, a)) - 0.05); b.geo('hullDark', at(cbox(1.6, 0.25, 1.6, 0.03), c[0], c[1] - 0.12, c[2], 0, -(a * Math.PI) / 180)); b.geo('vent', at(cbox(1.3, 0.05, 1.3, 0.01), c[0], c[1] - 0.26, c[2], 0, -(a * Math.PI) / 180)); }

  // lighting: sodium wall-packs on the inner wall every few bays, mercury high-bays under the vault (two dead),
  // a red beacon over the vestibule door, the cyan glow of the booth's card reader at the far end
  for (const a of [-24, -15, -6, 4, 13, 22]) b.wallpack(...P(RI + 0.02, a, 6.2), tanYaw(a) - Math.PI / 2, { intensity: 9, dist: 11, flicker: a === -6 ? 'faulty' : 'hum' });
  for (const [a, fl] of [[-20, 'hum'], [-11, 'dying'], [0, 'hum'], [11, 'hum'], [20, 'faulty']] as const) { const [x, z] = arcPt(GL.R, a); b.highbay(x, vault(x, z), z, 2.6, { intensity: 200, angle: 0.5, beam: 0.12, flicker: fl, color: LIGHT.mercury }); }
  b.beacon(...P(RI + 0.3, -21.6, 4.2), { intensity: 6, dist: 7, under: true });
  b.wallpack(4.4, 12.5, 14, Math.PI / 2, { intensity: 8, dist: 10 });
  snd(b, 'fan', P(GL.R, -20, 11), P(GL.R, 0, 11), P(GL.R, 18, 11)); snd(b, 'drip', P(RI + 1, -6, 4), P(RO - 1, 16, 5));
  snd(b, 'buzz', P(RI + 0.1, 13, 6));

  // first fight: crawlers clinging to the racks and two drones by the crane; the second stage drops out of the vents
  D.triggers.push({ id: 'gallery', min: [-40, 0, 12], max: [-4, 6, 30], once: true });
  const rackTop = (r: number, a: number): V3 => P(r, a, floorY(a) + 5.4);
  D.waves.push({ id: 'galleryW', trigger: 'gallery', onDone: 'gallery_clear', waves: [
    [{ type: 'crawler', pos: rackTop(RO - 1.8, 6) }, { type: 'crawler', pos: rackTop(RI + 1.8, 9) }, { type: 'crawler', pos: P(GL.R + 1, 7, 1.5) }, { type: 'crawler', pos: P(GL.R - 2, 4, 1.5) }, { type: 'wasp', pos: P(GL.R, -2, 5) }, { type: 'wasp', pos: P(GL.R - 2, -9, 4) }],
    [{ type: 'crawler', pos: P(GL.R - 1, -4, 11.75), hang: true }, { type: 'crawler', pos: P(GL.R - 1.4, -4.4, 11.75), hang: true }, { type: 'crawler', pos: P(GL.R - 0.6, -3.6, 11.75), hang: true },
      { type: 'crawler', pos: P(GL.R - 1, -17, 11.75), hang: true }, { type: 'crawler', pos: P(GL.R - 0.6, -17.5, 11.75), hang: true }, { type: 'crawler', pos: rackTop(RO - 1.8, -13) }, { type: 'crawler', pos: rackTop(RI + 1.8, -16) }, { type: 'wasp', pos: P(GL.R, -20, 6) }],
  ] });
  D.pickups.push({ kind: 'health', pos: P(RI + 2.5, -1, 0.5), amount: 25 }, { kind: 'cells', pos: P(RI + 2.5, -27, 0.5), amount: 40 }, { kind: 'cells', pos: P(GL.R, 16, 2), amount: 20 });
  D.canisters.push(P(RO - 3.6, -4, 0), P(RI + 3.2, -21, 0));
}

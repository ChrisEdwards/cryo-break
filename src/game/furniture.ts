// Set dressing: the furniture of a working station, built from the shape kit and merged into the level. Every prop is
// modelled in a local frame (origin on the floor, front = -z) and placed with (x, y, z, yaw). Props with a footprint
// get a collider. Screens and signs are atlas-mapped so they carry readable story text.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ensureMaterials } from '../render/materials';
import type { LevelBuilder, V3 } from './level';
import { at, cbox, cyl, lathe, rod, sphere, torus, taper } from '../render/models';
import { SCREENS, SIGNS, SCREEN_COLS, SCREEN_ROWS, SIGN_COLS, SIGN_ROWS, cellUV, type ScreenId, type SignId } from '../render/materials/atlas';

type G = THREE.BufferGeometry;
type Piece = { mat: string; g: G; raw?: boolean };

/** planar UVs per triangle along its face normal, in the object's own space (1 uv = 2 m) */
function localUV(g: G) {
  const p = g.getAttribute('position'), uv = g.getAttribute('uv') as THREE.BufferAttribute;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i + 2 < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    n.copy(c).sub(b).cross(a.clone().sub(b));
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    for (let k = 0; k < 3; k++) {
      const x = p.getX(i + k), y = p.getY(i + k), z = p.getZ(i + k);
      if (ay >= ax && ay >= az) uv.setXY(i + k, x * 0.5, z * 0.5); else if (ax >= az) uv.setXY(i + k, z * 0.5, y * 0.5); else uv.setXY(i + k, x * 0.5, y * 0.5);
    }
  }
}

/** a screen id for desk monitors and wall screens: an atlas screen, or a live one: 'hullDT' the HULL ΔT panel,
 *  'status' the vault's status terminal (the count: src/render/sleeperboard.ts), 'pod' / 'podVitals' a cryo pod's
 *  display (src/render/podscreen.ts) */
export type MonitorId = ScreenId | LiveId;
type LiveId = 'hullDT' | 'status' | 'pod' | 'podVitals';
const isLive = (id: MonitorId): id is LiveId => id === 'hullDT' || id === 'status' || id === 'pod' || id === 'podVitals';
/** what live screens default to reading when a level doesn't say (pass `deck` to name it) */
const DEFAULT_DECK = 'DECK';

/** a prop under construction in its local frame */
export class Prop {
  parts: Piece[] = [];
  boxes: { c: V3; h: V3 }[] = [];
  /** live screens: placed with the prop, built by the Game (src/render/screens.ts) */
  lives: { kind: LiveId; c: V3; w: number; h: number; tilt: number; yaw: number; deck: string }[] = [];
  /** a live screen where an atlas quad would go (same frame and facing as quad()) */
  live(kind: LiveId, c: V3, w: number, h: number, deck: string, tilt = 0, yaw = 0) { this.lives.push({ kind, c, w, h, tilt, yaw, deck }); return this; }
  add(mat: string, ...gs: G[]) { for (const g of gs) this.parts.push({ mat, g }); return this; }
  /** collider box in local space: centre + half extents */
  solid(c: V3, h: V3) { this.boxes.push({ c, h }); return this; }
  /** an atlas quad facing -z (towards the front) centred at c, size w x h, tilted back by `tilt` radians */
  quad(mat: 'screenAtlas' | 'signAtlas', uv: [number, number, number, number], c: V3, w: number, h: number, tilt = 0, yaw = 0) {
    const g = new THREE.PlaneGeometry(w, h);
    const a = g.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < a.count; i++) a.setXY(i, uv[0] + a.getX(i) * (uv[2] - uv[0]), uv[1] + a.getY(i) * (uv[3] - uv[1]));
    g.rotateY(Math.PI); // face -z
    if (tilt) g.rotateX(tilt); // positive tilt leans the top away from the viewer
    if (yaw) g.rotateY(yaw);
    g.translate(c[0], c[1], c[2]);
    this.parts.push({ mat, g, raw: true });
    return this;
  }
  /** every part's material renamed (a frosted '~f' / '~c' copy of the whole prop); emissive and atlas parts keep theirs */
  tint(suffix: string) { if (suffix) for (const p of this.parts) if (!p.raw && !p.mat.startsWith('emi_') && !p.mat.includes('~')) p.mat += suffix; return this; }
  /** turn the prop's local frame (applied to everything added so far) */
  turn(rx: number, ry: number, rz: number, x = 0, y = 0, z = 0) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz));
    for (const p of this.parts) { p.g.applyQuaternion(q); p.g.translate(x, y, z); }
    return this;
  }
  /**
   * The prop as a live object for moving set pieces (cranes, welding arms, electrodes): merged per material, UVs projected
   * in the prop's own space at the level's 1 uv = 2 m. Missing recipe materials are generated on the spot.
   */
  object(mats: Record<string, THREE.Material>): THREE.Group {
    const group = new THREE.Group(), by = new Map<string, G[]>();
    ensureMaterials(mats, this.parts.map((p) => p.mat).filter((m) => !m.startsWith('emi_')));
    for (const p of this.parts) {
      const g = p.g.index ? p.g.toNonIndexed() : p.g.clone();
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
      if (!g.getAttribute('normal')) g.computeVertexNormals();
      if (!g.getAttribute('uv')) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.getAttribute('position').count * 2), 2));
      if (!p.raw) localUV(g);
      if (!by.has(p.mat)) by.set(p.mat, []);
      by.get(p.mat)!.push(g);
    }
    for (const [name, gs] of by) {
      let m = mats[name];
      if (!m && name.startsWith('emi_')) { const [, c, k] = name.split('_'); m = mats[name] = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: parseInt(c!, 16), emissiveIntensity: Number(k), roughness: 0.4 }); }
      if (!m) throw new Error('missing material ' + name);
      const mesh = new THREE.Mesh(gs.length === 1 ? gs[0] : mergeGeometries(gs, false)!, m);
      mesh.castShadow = true; mesh.receiveShadow = true; mesh.name = name;
      group.add(mesh);
    }
    return group;
  }
  place(b: LevelBuilder, x: number, y: number, z: number, yaw = 0) {
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    for (const p of this.parts) {
      if (p.mat.startsWith('emi_') && !b.emissive.has(p.mat)) { const [, c, k] = p.mat.split('_'); b.emissive.set(p.mat, new THREE.MeshStandardMaterial({ color: 0x111111, emissive: parseInt(c!, 16), emissiveIntensity: Number(k), roughness: 0.4 })); }
      const g = p.g.clone(); g.applyQuaternion(q); g.translate(x, y, z);
      if (p.raw) b.raw(p.mat, g); else b.geo(p.mat, g);
    }
    // live screens: the same transform a quad gets (face -z, tilt, turn, centre, then the prop's yaw and position)
    for (const L of this.lives) {
      const m = new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(yaw))
        .multiply(new THREE.Matrix4().makeTranslation(...L.c)).multiply(new THREE.Matrix4().makeRotationY(L.yaw))
        .multiply(new THREE.Matrix4().makeRotationX(L.tilt)).multiply(new THREE.Matrix4().makeRotationY(Math.PI));
      const pos = new THREE.Vector3(), quat = new THREE.Quaternion(); m.decompose(pos, quat, new THREE.Vector3());
      b.data.screens.push({ kind: L.kind, pos: [pos.x, pos.y, pos.z], quat: [quat.x, quat.y, quat.z, quat.w], w: L.w, h: L.h, yaw: 0, deck: L.deck });
    }
    // colliders turn with the prop (exact oriented boxes, not a loose axis-aligned bound)
    const c = Math.cos(yaw), s = Math.sin(yaw), square = Math.abs(s) < 1e-6 || Math.abs(c) < 1e-6;
    for (const bx of this.boxes) {
      const cx = bx.c[0] * c + bx.c[2] * s, cz = -bx.c[0] * s + bx.c[2] * c;
      if (square) { const hx = Math.abs(bx.h[0] * c) + Math.abs(bx.h[2] * s), hz = Math.abs(bx.h[0] * s) + Math.abs(bx.h[2] * c); b.physics_box([x + cx, y + bx.c[1], z + cz], [hx, bx.h[1], hz]); }
      else b.physics.addStaticBox(new THREE.Vector3(x + cx, y + bx.c[1], z + cz), new THREE.Vector3(...bx.h), q);
    }
  }
}

const sUV = (id: ScreenId) => cellUV(SCREENS.indexOf(id), SCREEN_COLS, SCREEN_ROWS);
const gUV = (id: SignId) => cellUV(SIGNS.indexOf(id), SIGN_COLS, SIGN_ROWS);

/** flat-panel monitor on a stand. local origin = bottom of stand */
function monitor(p: Prop, x: number, y: number, z: number, screen: MonitorId, w = 0.62, tilt = 0.12, yaw = 0, deck = DEFAULT_DECK) {
  const h = w * 0.62;
  p.add('hullDark', at(cbox(0.22, 0.02, 0.16, 0.006), x, y + 0.01, z), at(cbox(0.04, 0.24, 0.03, 0.006), x, y + 0.13, z + 0.03));
  const body = cbox(w + 0.04, h + 0.04, 0.035, 0.008); body.rotateX(tilt); body.rotateY(yaw); body.translate(x, y + 0.26 + h / 2, z);
  p.add('robotDark', body);
  const off = new THREE.Vector3(0, 0, -0.019).applyAxisAngle(new THREE.Vector3(1, 0, 0), tilt).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
  const c: V3 = [x + off.x, y + 0.26 + h / 2 + off.y, z + off.z];
  if (isLive(screen)) p.live(screen, c, w, h, deck, tilt, yaw); else p.quad('screenAtlas', sUV(screen), c, w, h, tilt, yaw);
}

/** operator console: sloped desk with keyboard, two monitors. ~1.6 m wide, faces -z */
export function terminal(b: LevelBuilder, x: number, y: number, z: number, yaw: number, screens: [MonitorId, MonitorId?], o: { chair?: 'ok' | 'pushed' | 'tipped' | false; deck?: string } = {}) {
  const p = new Prop();
  p.add('hullDark', at(cbox(1.6, 0.06, 0.75, 0.01), 0, 0.76, 0)); // desktop
  p.add('steel', at(cbox(0.06, 0.73, 0.6, 0.01), -0.74, 0.37, 0.02), at(cbox(0.06, 0.73, 0.6, 0.01), 0.74, 0.37, 0.02));
  p.add('robotDark', at(cbox(0.45, 0.6, 0.6, 0.01), 0.5, 0.4, 0.04)); // drawer pedestal
  for (const yy of [0.3, 0.5]) p.add('steel', at(cbox(0.3, 0.015, 0.01, 0.003), 0.5, yy, -0.265));
  p.add('robotDark', at(cbox(0.46, 0.02, 0.16, 0.005), 0, 0.8, -0.18)); // keyboard
  for (let i = 0; i < 4; i++) p.add('steel', at(cbox(0.42, 0.008, 0.025, 0.002), 0, 0.813, -0.24 + i * 0.035));
  p.add('robotDark', at(cbox(0.08, 0.015, 0.11, 0.005), 0.36, 0.797, -0.16)); // mouse pad
  monitor(p, -0.36, 0.79, 0.12, screens[0], 0.62, 0.1, 0.18, o.deck);
  if (screens[1]) monitor(p, 0.36, 0.79, 0.12, screens[1], 0.62, 0.1, -0.18, o.deck);
  p.solid([0, 0.45, 0.02], [0.8, 0.45, 0.38]);
  p.place(b, x, y, z, yaw);
  b.data.sounds.push({ kind: 'terminal', pos: [x, y + 0.9, z] });
  if (o.chair !== false) {
    const c = new THREE.Vector3(o.chair === 'pushed' ? 0.4 : 0, 0, o.chair === 'pushed' ? -1.05 : -0.75).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    chair(b, x + c.x, y, z + c.z, yaw + (o.chair === 'pushed' ? 0.7 : 0), o.chair === 'tipped');
  }
}

/** swivel office chair: five-star base on casters, gas lift, padded seat and back. tipped = lying on its side */
export function chair(b: LevelBuilder, x: number, y: number, z: number, yaw: number, tipped = false) {
  const p = new Prop();
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; p.add('robotDark', rod([0, 0.08, 0], [Math.cos(a) * 0.3, 0.06, Math.sin(a) * 0.3], 0.02, 6)); p.add('rubber', at(sphere(0.035, 8, 6), Math.cos(a) * 0.3, 0.035, Math.sin(a) * 0.3)); }
  p.add('steel', at(cyl(0.025, 0.36, 10), 0, 0.26, 0));
  p.add('rubber', at(cbox(0.48, 0.08, 0.46, 0.03), 0, 0.47, 0));
  p.add('robotDark', rod([0, 0.47, 0.2], [0, 0.62, 0.25], 0.02, 6));
  p.add('rubber', at(cbox(0.44, 0.5, 0.07, 0.03), 0, 0.88, 0.26, -0.12));
  for (const s of [-1, 1]) p.add('robotDark', at(cbox(0.04, 0.03, 0.3, 0.008), s * 0.26, 0.66, 0.02), rod([s * 0.26, 0.51, 0.05], [s * 0.26, 0.65, 0.05], 0.012, 5));
  if (tipped) {
    const r = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2 - 0.12);
    for (const part of p.parts) { part.g.applyQuaternion(r); part.g.translate(0.3, 0.26, 0); }
    p.solid([0, 0.25, 0], [0.45, 0.25, 0.35]);
  } else p.solid([0, 0.5, 0.05], [0.26, 0.5, 0.26]);
  p.place(b, x, y, z, yaw);
}

/** bank of personnel lockers. n doors, faces -z. `open` = index of a door left hanging open */
export function lockers(b: LevelBuilder, x: number, y: number, z: number, yaw: number, n = 4, open = -1) {
  const p = new Prop(), w = 0.42, H = 1.9, W = n * w;
  p.add('hullDark', at(cbox(W + 0.04, 0.06, 0.5, 0.01), 0, H, 0.0), at(cbox(W + 0.04, 0.1, 0.46, 0.01), 0, 0.05, 0.02));
  for (let i = 0; i < n; i++) {
    const cx = -W / 2 + w / 2 + i * w;
    p.add('steel', at(cbox(0.015, H - 0.1, 0.48, 0.004), cx - w / 2 + 0.01, H / 2 + 0.02, 0));
    if (i === open) {
      p.add('robotDark', at(cbox(w - 0.03, H - 0.16, 0.02, 0.004), cx, H / 2 + 0.03, 0.2)); // dark interior back
      const d = cbox(w - 0.03, H - 0.16, 0.02, 0.006); d.translate(w / 2, 0, 0); d.rotateY(-1.9); d.translate(cx - w / 2, H / 2 + 0.03, -0.24);
      p.add('paintTeal', d);
      p.add('rubber', at(cbox(0.3, 0.5, 0.14, 0.04), cx, 1.2, 0.08, 0.1)); // a jacket left hanging
      p.add('steel', at(cbox(w - 0.06, 0.015, 0.4, 0.004), cx, 1.55, 0.02));
    } else {
      p.add('paintTeal', at(cbox(w - 0.03, H - 0.16, 0.025, 0.006), cx, H / 2 + 0.03, -0.24));
      for (let k = 0; k < 5; k++) p.add('robotDark', at(cbox(w * 0.6, 0.012, 0.01, 0.002), cx, H - 0.25 - k * 0.04, -0.255)); // vents
      p.add('steel', at(cbox(0.03, 0.12, 0.03, 0.006), cx + w / 2 - 0.07, 1.0, -0.26));
    }
  }
  p.add('steel', at(cbox(0.015, H - 0.1, 0.48, 0.004), W / 2 - 0.01, H / 2 + 0.02, 0));
  p.solid([0, H / 2, 0], [W / 2, H / 2, 0.25]);
  p.place(b, x, y, z, yaw);
}

/** steel shelving rack loaded with crates, cassettes and drums. faces -z */
export function shelving(b: LevelBuilder, x: number, y: number, z: number, yaw: number, len = 2.4, seed = 1) {
  const p = new Prop(), D = 0.7, levels = [0.15, 0.85, 1.55, 2.25];
  let r = seed * 99.7; const rnd = () => (r = (r * 16807 + 11) % 2147483647) / 2147483647;
  for (const sx of [-len / 2, len / 2]) for (const sz of [-D / 2, D / 2]) p.add('hazard', at(cbox(0.06, 2.4, 0.06, 0.01), sx, 1.2, sz));
  for (const ly of levels) {
    p.add('grate', at(cbox(len, 0.04, D, 0.006), 0, ly, 0));
    p.add('hazard', at(cbox(len, 0.08, 0.04, 0.006), 0, ly - 0.02, -D / 2));
    if (ly > 2) continue;
    for (let t = -len / 2 + 0.25; t < len / 2 - 0.2;) {
      const k = rnd(), w = 0.25 + rnd() * 0.35;
      if (k < 0.15) { t += w; continue; } // a gap: something was taken
      const h = Math.min(0.62, 0.2 + rnd() * 0.45);
      if (k < 0.5) p.add(rnd() < 0.5 ? 'hullDark' : 'deckPaint', at(cbox(w, h, D * 0.8, 0.02), t + w / 2, ly + 0.02 + h / 2, 0));
      else if (k < 0.75) p.add('pipe', at(cyl(0.13, Math.min(h, 0.42), 14), t + 0.14, ly + 0.02 + Math.min(h, 0.42) / 2, -0.1), at(cyl(0.13, Math.min(h, 0.42), 14), t + 0.14, ly + 0.02 + Math.min(h, 0.42) / 2, 0.18));
      else { for (let c = 0; c < 3; c++) p.add('robotArmor', at(cbox(0.08, 0.28, 0.5, 0.015), t + 0.06 + c * 0.1, ly + 0.16, 0)); } // cryo cassettes
      t += w + 0.04;
    }
  }
  p.solid([0, 1.2, 0], [len / 2 + 0.03, 1.2, D / 2]);
  p.place(b, x, y, z, yaw);
}

/** wheeled gurney with mattress and an IV stand beside it. faces -z (head at +z) */
export function gurney(b: LevelBuilder, x: number, y: number, z: number, yaw: number, iv = true) {
  const p = new Prop();
  for (const sx of [-0.35, 0.35]) for (const sz of [-0.85, 0.85]) { p.add('steel', at(cyl(0.02, 0.6, 8), sx, 0.38, sz)); p.add('rubber', at(cyl(0.05, 0.03, 10), sx, 0.05, sz, Math.PI / 2)); }
  p.add('steel', at(cbox(0.78, 0.05, 1.9, 0.01), 0, 0.7, 0), at(cbox(0.74, 0.03, 1.7, 0.01), 0, 0.25, 0));
  p.add('lino', at(cbox(0.7, 0.1, 1.8, 0.04), 0, 0.78, 0));
  p.add('padded', at(cbox(0.5, 0.08, 0.3, 0.04), 0, 0.86, 0.7, -0.1)); // pillow
  for (const sx of [-0.4, 0.4]) p.add('steel', rod([sx, 0.72, -0.6], [sx, 0.98, -0.6], 0.012, 6), rod([sx, 0.72, 0.6], [sx, 0.98, 0.6], 0.012, 6), rod([sx, 0.98, -0.6], [sx, 0.98, 0.6], 0.012, 6));
  p.add('rubber', at(cbox(0.12, 0.03, 0.4, 0.01), 0.3, 0.86, -0.2, 0, 0.3)); // loose restraint strap
  if (iv) {
    const ix = 0.6, iz = 0.6;
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; p.add('steel', rod([ix, 0.06, iz], [ix + Math.cos(a) * 0.22, 0.03, iz + Math.sin(a) * 0.22], 0.012, 5)); }
    p.add('steel', rod([ix, 0.05, iz], [ix, 1.9, iz], 0.012, 6), rod([ix - 0.15, 1.88, iz], [ix + 0.15, 1.88, iz], 0.008, 5));
    p.add('glass', at(cbox(0.1, 0.18, 0.04, 0.02), ix - 0.12, 1.72, iz));
    p.add('rubber', rod([ix - 0.12, 1.62, iz], [0.2, 0.9, 0.3], 0.004, 4));
  }
  p.solid([0, 0.45, 0], [0.4, 0.45, 0.95]);
  p.place(b, x, y, z, yaw);
}

/** a printed sign plate on a wall. (x,y,z) = wall face, yaw = facing direction (0 = faces -z) */
export function sign(b: LevelBuilder, x: number, y: number, z: number, yaw: number, id: SignId, w = 1.2) {
  const p = new Prop();
  p.add('steel', at(cbox(w + 0.06, w / 2 + 0.06, 0.02, 0.005), 0, 0, -0.01));
  p.quad('signAtlas', gUV(id), [0, 0, -0.022], w, w / 2);
  p.place(b, x, y, z, yaw);
}

/** a wall-mounted screen (no desk): info panel. faces yaw. 'hullDT' is the live HULL ΔT panel reading `deck`, 'status' the vault's */
export function wallScreen(b: LevelBuilder, x: number, y: number, z: number, yaw: number, id: MonitorId, w = 0.9, deck = DEFAULT_DECK) {
  const p = new Prop(), h = w * 0.94;
  p.add('robotDark', at(cbox(w + 0.08, h + 0.08, 0.06, 0.01), 0, 0, -0.03));
  if (isLive(id)) p.live(id, [0, 0, -0.062], w, h, deck); else p.quad('screenAtlas', sUV(id), [0, 0, -0.062], w, h);
  p.place(b, x, y, z, yaw);
  b.data.sounds.push({ kind: 'terminal', pos: [x, y, z] });
}

/**
 * The HULL ΔT panel as station hardware: the live screen (src/render/hullscreen.ts) set back in a deep instrument case,
 * not a flat info screen. A recessed bezel, a glare hood, side brackets bolted to the wall, a conduit up out of the
 * case to the hull's thermocouple trunk, a stencilled maker's strip and three indicator LEDs (power, sensor bus,
 * fault). Wall face at (x, y, z), the screen's centre at height y, facing yaw; w = the screen's width (h ≈ 0.94 w).
 * `conduit`: how far the conduit climbs before it turns into the wall (0: none). `hang`: slung from the ceiling this
 * far above the case on two drop rods instead (a corridor monitor: (x, y, z) is then the case's back, in mid-air).
 */
export function hullMonitor(b: LevelBuilder, x: number, y: number, z: number, yaw: number, w = 1.1, deck = DEFAULT_DECK, o: { conduit?: number; hang?: number } = {}) {
  const conduit = o.hang ? 0 : o.conduit ?? 0.5;
  const p = new Prop(), h = w * 0.94, cw = w + 0.2, chh = h + 0.3, d = 0.15, rim = 0.055;
  p.add('hullDark', at(cbox(cw, chh, d, 0.025), 0, -0.03, -d / 2)); // the case
  p.add('robotDark', at(cbox(w + 0.02, h + 0.02, 0.01, 0.003), 0, 0, -d - 0.004)); // the panel's black surround
  // the bezel: four bars proud of the glass, so the picture sits back in the case
  p.add('robotDark',
    at(cbox(w + rim * 2, rim, 0.04, 0.008), 0, h / 2 + rim / 2, -d - 0.02), at(cbox(w + rim * 2, rim, 0.04, 0.008), 0, -h / 2 - rim / 2, -d - 0.02),
    at(cbox(rim, h, 0.04, 0.008), -w / 2 - rim / 2, 0, -d - 0.02), at(cbox(rim, h, 0.04, 0.008), w / 2 + rim / 2, 0, -d - 0.02));
  p.live('hullDT', [0, 0, -d - 0.012], w, h, deck);
  // a glare hood over the top, angled down
  const hood = cbox(cw + 0.04, 0.018, 0.2, 0.005); hood.rotateX(-0.18); hood.translate(0, h / 2 + 0.13, -d - 0.06); p.add('steel', hood);
  for (const s of [-1, 1]) { const g = cbox(0.016, 0.1, 0.2, 0.004); g.translate(s * (cw / 2 + 0.01), h / 2 + 0.09, -d - 0.06); p.add('steel', g); }
  // the bottom ledge: a maker's strip, three indicator LEDs, a cable gland
  p.add('steel', at(cbox(cw * 0.46, 0.05, 0.006, 0.002), -cw * 0.18, -h / 2 - 0.1, -d - 0.003));
  for (const [i, c] of ['5cf0a0', '5fe3f0', '402018'].entries()) p.add(`emi_${c}_${i === 2 ? 0.3 : 2.4}`, at(cbox(0.018, 0.018, 0.008, 0.003), cw * 0.2 + i * 0.045, -h / 2 - 0.1, -d - 0.004));
  p.add('robotDark', at(cyl(0.03, 0.04, 10), cw * 0.38, -h / 2 - 0.11, -d - 0.02, Math.PI / 2));
  // side brackets, bolted to the wall (or, slung from the ceiling, drop rods to a plate, and the feed cable looping up)
  if (o.hang) {
    const top = chh / 2 - 0.03, up = top + o.hang;
    for (const s of [-1, 1]) {
      p.add('steel', rod([s * (cw / 2 - 0.12), top, -d / 2], [s * (cw / 2 - 0.12), up, -d / 2], 0.016, 8));
      p.add('hullDark', at(cbox(0.14, 0.03, 0.14, 0.006), s * (cw / 2 - 0.12), up - 0.015, -d / 2), at(cbox(0.06, 0.05, d + 0.02, 0.008), s * (cw / 2 - 0.12), top + 0.02, -d / 2));
    }
    p.add('pipe', rod([cw / 2 - 0.3, top, -d * 0.4], [cw / 2 - 0.34, top + o.hang * 0.45, -d * 0.2], 0.014, 6), rod([cw / 2 - 0.34, top + o.hang * 0.45, -d * 0.2], [cw / 2 - 0.28, up, -d * 0.35], 0.014, 6));
  } else for (const s of [-1, 1]) {
    p.add('steel', at(cbox(0.03, chh * 0.6, d * 0.8, 0.006), s * (cw / 2 + 0.015), -0.03, -d * 0.4));
    for (const yy of [-chh * 0.22, chh * 0.22]) p.add('steel', at(cyl(0.012, 0.014, 8), s * (cw / 2 + 0.015), yy - 0.03, -0.004, Math.PI / 2));
  }
  // case corner screws
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) p.add('steel', at(cyl(0.011, 0.01, 8), sx * (cw / 2 - 0.04), sy * (chh / 2 - 0.04) - 0.03, -d - 0.004, Math.PI / 2));
  // the conduit: out of the top of the case, up the wall, and into it
  if (conduit > 0) {
    const cx = cw / 2 - 0.09, y0 = chh / 2 - 0.03, y1 = y0 + conduit;
    p.add('pipe', rod([cx, y0, -d * 0.5], [cx, y1 - 0.06, -d * 0.5], 0.022, 8), rod([cx, y1 - 0.06, -d * 0.5], [cx, y1, -0.01], 0.022, 8));
    p.add('steel', at(cyl(0.032, 0.04, 10), cx, y0 + 0.02, -d * 0.5), at(cyl(0.034, 0.02, 10), cx, y1, -0.01, Math.PI / 2));
  }
  p.solid([0, -0.03, -d / 2], [cw / 2 + 0.03, chh / 2, d / 2]);
  p.place(b, x, y, z, yaw);
  b.data.sounds.push({ kind: 'terminal', pos: [x, y, z] });
}

/** red fire-extinguisher cabinet + sign. wall face at (x,y,z) facing yaw */
export function extinguisher(b: LevelBuilder, x: number, y: number, z: number, yaw: number) {
  const p = new Prop();
  p.add('hullDark', at(cbox(0.4, 0.8, 0.22, 0.01), 0, 0.9, -0.11));
  p.add('emi_a01010_0.4', at(lathe([[0, 0], [0.08, 0], [0.085, 0.05], [0.085, 0.48], [0.05, 0.55], [0.02, 0.58]], 14), 0, 0.58, -0.12));
  p.add('robotDark', rod([0.02, 1.16, -0.12], [0.1, 1.1, -0.16], 0.012, 5));
  p.quad('signAtlas', gUV('fireExt'), [0, 1.52, -0.005], 0.4, 0.2);
  p.solid([0, 0.9, -0.11], [0.2, 0.4, 0.11]);
  p.place(b, x, y, z, yaw);
}

/** tool cart with a toolbox and loose tools */
export function toolCart(b: LevelBuilder, x: number, y: number, z: number, yaw: number) {
  const p = new Prop();
  for (const yy of [0.25, 0.8]) p.add('hazard', at(cbox(0.9, 0.04, 0.5, 0.01), 0, yy, 0));
  for (const sx of [-0.42, 0.42]) for (const sz of [-0.22, 0.22]) { p.add('steel', at(cyl(0.015, 0.8, 6), sx, 0.45, sz)); p.add('rubber', at(cyl(0.045, 0.03, 10), sx, 0.045, sz, Math.PI / 2)); }
  p.add('steel', rod([-0.48, 0.8, -0.2], [-0.48, 0.95, -0.2], 0.012, 5), rod([-0.48, 0.95, -0.2], [-0.48, 0.95, 0.2], 0.012, 5), rod([-0.48, 0.8, 0.2], [-0.48, 0.95, 0.2], 0.012, 5));
  p.add('paintTeal', at(taper(0.5, 0.22, 0.26, 0.48, 0.2, 0.01), 0.1, 0.93, 0));
  p.add('steel', at(torus(0.07, 0.01, 4, 10, Math.PI), 0.1, 1.04, 0, 0, Math.PI / 2));
  p.add('steel', at(cbox(0.25, 0.02, 0.04, 0.005), -0.25, 0.83, 0.1, 0, 0.4), at(cbox(0.2, 0.03, 0.03, 0.005), -0.2, 0.28, -0.1, 0, -0.3));
  p.add('robotDark', at(cyl(0.04, 0.1, 10), 0.35, 0.32, 0.1)); // coffee mug on the lower shelf
  p.solid([0, 0.5, 0], [0.48, 0.5, 0.27]);
  p.place(b, x, y, z, yaw);
}

/** a cable run snaking across the floor between two points (sagging spline), no collider */
export function cable(b: LevelBuilder, pts: V3[], r = 0.03) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curve, Math.max(8, pts.length * 10), r, 6, false);
  b.geo('rubber', g);
}

/** someone's hideout: bedroll, ration tins, a lamp, a hand-written log on a dead tablet */
export function bedroll(b: LevelBuilder, x: number, y: number, z: number, yaw: number) {
  const p = new Prop();
  p.add('padded', at(cbox(0.75, 0.08, 1.9, 0.04), 0, 0.04, 0));
  p.add('rubber', at(cbox(0.7, 0.12, 0.6, 0.05), 0, 0.12, -0.55, 0.15)); // rumpled blanket
  p.add('padded', at(cbox(0.45, 0.12, 0.28, 0.05), 0, 0.14, 0.75));
  for (let i = 0; i < 5; i++) p.add('steel', at(cyl(0.04, 0.09, 10), 0.6 + (i % 2) * 0.1, i === 4 ? 0.04 : 0.045, -0.4 + i * 0.14, i === 4 ? Math.PI / 2 : 0));
  p.add('robotDark', at(cbox(0.2, 0.012, 0.28, 0.005), 0.55, 0.006, 0.5, 0, 0.2));
  p.quad('screenAtlas', sUV('note'), [0.55, 0.0135, 0.5], 0.17, 0.16, Math.PI / 2, 0.2);
  p.place(b, x, y, z, yaw);
}

/** low steel bench */
export function bench(b: LevelBuilder, x: number, y: number, z: number, yaw: number, len = 1.8) {
  const p = new Prop();
  p.add('rubber', at(cbox(len, 0.06, 0.4, 0.02), 0, 0.45, 0));
  for (const s of [-1, 1]) p.add('steel', at(cbox(0.05, 0.42, 0.36, 0.01), s * (len / 2 - 0.15), 0.21, 0));
  p.solid([0, 0.24, 0], [len / 2, 0.24, 0.2]);
  p.place(b, x, y, z, yaw);
}

/** medical cabinet with glass doors and supplies */
export function medCabinet(b: LevelBuilder, x: number, y: number, z: number, yaw: number) {
  const p = new Prop();
  p.add('tileWhite', at(cbox(1.0, 1.8, 0.45, 0.01), 0, 0.9, 0));
  for (const yy of [0.5, 0.95, 1.4]) { p.add('steel', at(cbox(0.9, 0.02, 0.38, 0.004), 0, yy, -0.02)); for (let i = 0; i < 4; i++) p.add(i % 2 ? 'robotArmor' : 'rubber', at(cbox(0.12, 0.18, 0.12, 0.01), -0.3 + i * 0.2, yy + 0.1, -0.05)); }
  p.add('glass', at(cbox(0.92, 1.65, 0.02, 0.004), 0, 0.92, -0.235));
  p.add('emi_ff2b3a_0.9', at(cbox(0.06, 0.2, 0.01, 0.002), 0, 1.62, -0.25), at(cbox(0.2, 0.06, 0.01, 0.002), 0, 1.62, -0.25));
  p.solid([0, 0.9, 0], [0.5, 0.9, 0.23]);
  p.place(b, x, y, z, yaw);
}

/** a crate barricade somebody threw together across a corridor */
export function barricade(b: LevelBuilder, x: number, z: number, yaw: number) {
  const q = new THREE.Vector3();
  const put = (lx: number, lz: number, h: number, w: number) => { q.set(lx, 0, lz).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw); b.crate(x + q.x, z + q.z, h, w); };
  put(-1.4, 0, 1.0, 1.1); put(1.5, 0.3, 0.8, 0.9);
  chair(b, x + 0.2, 0, z + 0.6, yaw + 2.2, true);
  toolCart(b, x - 0.2, 0, z - 0.9, yaw + 0.4);
}

/** hydroponic trough: soil, rows of leafy crops and trailing vines, a magenta grow-light bar hung above. faces -z */
export function planter(b: LevelBuilder, x: number, y: number, z: number, yaw: number, len = 6, lightY = 3.2, seed = 1) {
  const p = new Prop(), D = 0.9;
  let r = seed * 7.13; const rnd = () => (r = (r * 16807 + 3) % 2147483647) / 2147483647;
  p.add('deckPaint', at(cbox(len, 0.75, D, 0.03), 0, 0.375, 0));
  p.add('brass', at(cbox(len + 0.06, 0.06, D + 0.06, 0.01), 0, 0.78, 0));
  p.add('soil', at(cbox(len - 0.1, 0.04, D - 0.12, 0.01), 0, 0.74, 0));
  for (let t = -len / 2 + 0.3; t < len / 2 - 0.2; t += 0.42) for (const row of [-0.2, 0.2]) {
    const n = 7 + Math.floor(rnd() * 6), mat = rnd() < 0.7 ? 'leaf' : 'leaf2', h = 0.25 + rnd() * 0.35;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + rnd(), tilt = 0.5 + rnd() * 0.7, L = h * (0.7 + rnd() * 0.5);
      const leaf = sphere(1, 6, 4); leaf.scale(0.07, L, 0.012); leaf.translate(0, L, 0);
      leaf.rotateZ(tilt); leaf.rotateY(a); leaf.translate(t + (rnd() - 0.5) * 0.08, 0.76, row + (rnd() - 0.5) * 0.08);
      p.add(mat, leaf);
    }
  }
  // vines trailing over the front lip
  for (let t = -len / 2 + 0.5; t < len / 2 - 0.3; t += 0.9 + rnd() * 0.6) for (let k = 0; k < 6; k++) { const leaf = sphere(1, 5, 3); leaf.scale(0.05, 0.06, 0.012); leaf.translate(t + (rnd() - 0.5) * 0.1, 0.72 - k * 0.09, -D / 2 - 0.02); p.add('leaf', leaf); }
  // grow light: rods, bar, magenta LEDs
  for (const s of [-len / 2 + 0.4, len / 2 - 0.4]) p.add('steel', rod([s, 1.9, 0], [s, lightY, 0], 0.012, 5));
  p.add('hullDark', at(cbox(len - 0.4, 0.06, 0.22, 0.01), 0, 1.9, 0));
  p.add('emi_ff3fd0_3', at(cbox(len - 0.6, 0.012, 0.12, 0.003), 0, 1.865, 0));
  p.solid([0, 0.4, 0], [len / 2, 0.4, D / 2]);
  p.place(b, x, y, z, yaw);
  const c = new THREE.Vector3(0, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
  b.lamp([x + c.x, y + 1.6, z + c.z], 0xff5ad8, 7, 5, { flicker: 'steady' });
}

/** privacy curtain around a hospital bed: ceiling rail on three sides, pleated fabric drawn along one side */
export function bedCurtain(b: LevelBuilder, x: number, z: number, yaw: number, w = 2.6, d = 1.8, open = 0.4, y = 2.35) {
  const p = new Prop();
  const rail = (a: V3, c: V3) => p.add('steel', rod(a, c, 0.015, 5));
  rail([-w / 2, y, -d / 2], [w / 2, y, -d / 2]); rail([-w / 2, y, -d / 2], [-w / 2, y, d / 2]); rail([w / 2, y, -d / 2], [w / 2, y, d / 2]);
  for (const sx of [-w / 2, w / 2]) p.add('steel', rod([sx, y, -d / 2], [sx, y + 0.6, -d / 2], 0.01, 4));
  // pleated panels: drawn along the long side for (1 - open) of its length, bunched near the head on the short sides
  const panel = (x0: number, x1: number, zz: number, along: 'x' | 'z') => {
    const L = Math.abs(x1 - x0), g = new THREE.PlaneGeometry(L, y - 0.35, Math.max(2, Math.ceil(L * 10)), 1);
    const pa = g.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < pa.count; i++) pa.setZ(i, Math.sin(pa.getX(i) * 26) * 0.045);
    g.computeVertexNormals();
    if (along === 'z') g.rotateY(Math.PI / 2);
    g.translate(along === 'x' ? (x0 + x1) / 2 : zz, (y - 0.35) / 2 + 0.3, along === 'x' ? zz : (x0 + x1) / 2);
    p.add('curtain', g);
  };
  panel(-w / 2, -w / 2 + w * (1 - open), -d / 2, 'x');
  panel(-d / 2, -d / 2 + 0.6, -w / 2, 'z');
  p.place(b, x, 0, z, yaw);
}

/** decontamination arch: hazard-striped posts, a header with spray nozzles, a drain grate */
export function deconArch(b: LevelBuilder, z: number, half: number, h = 3.2) {
  const p = new Prop();
  for (const s of [-1, 1]) { p.add('hazard', at(cbox(0.3, h, 0.4, 0.02), s * half, h / 2, 0)); for (let k = 0; k < 4; k++) p.add('steel', at(cyl(0.035, 0.08, 8), s * (half - 0.18), 0.9 + k * 0.55, 0, 0, 0, Math.PI / 2)); }
  p.add('hazard', at(cbox(half * 2 + 0.3, 0.3, 0.4, 0.02), 0, h, 0));
  for (let k = -3; k <= 3; k++) p.add('steel', at(cyl(0.03, 0.1, 8), k * half / 3.6, h - 0.2, 0));
  p.add('emi_ffb020_1.6', at(cbox(half * 2 - 0.3, 0.04, 0.05, 0.005), 0, h - 0.16, -0.21));
  p.add('grate', at(cbox(half * 2 - 0.4, 0.02, 1.2, 0.005), 0, 0.012, 0));
  for (const s of [-1, 1]) p.solid([s * half, h / 2, 0], [0.15, h / 2, 0.2]);
  p.place(b, 0, 0, z, 0);
}

/** a cryo cassette: frosted capsule in a steel cradle with banding and a status strip, hanging from a rack */
export function cassette(b: LevelBuilder, x: number, y: number, z: number, h = 2.4, status = 0x5fe3f0) {
  const p = new Prop(), r = 0.62;
  p.add('ice', lathe([[0, 0], [r * 0.6, 0.05], [r * 0.92, 0.22], [r, 0.5], [r, h - 0.5], [r * 0.92, h - 0.22], [r * 0.6, h - 0.05], [0, h]], 24));
  for (const yy of [0.35, h / 2, h - 0.35]) p.add('steel', at(torus(r + 0.02, 0.035, 6, 28), 0, yy, 0, Math.PI / 2));
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; p.add('hullDark', at(cbox(0.08, h + 0.2, 0.08, 0.01), Math.cos(a) * (r + 0.06), h / 2, Math.sin(a) * (r + 0.06))); }
  p.add('steel', at(cyl(0.2, 0.25, 12), 0, h + 0.12, 0), at(cyl(0.06, 2.2, 8), 0, h + 1.3, 0));
  p.add(`emi_${status.toString(16)}_1.4`, at(cbox(0.05, 0.5, 0.02, 0.005), 0, h / 2, -(r + 0.03)));
  p.place(b, x, y, z, 0);
}

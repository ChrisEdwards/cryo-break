// Unique skins (render/skin): projection, packing and weathering, and the Titan's atlas built with them.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { project, SkinAtlas, GUTTER, type MapSpec } from '../src/render/skin/atlas';
import { weather, type WeatherFace } from '../src/render/skin/weather';
import { cbox, cyl, skinify } from '../src/render/models';
import { titanAtlas, buildTitan } from '../src/render/titan';
import { ROBOT_SKINS } from '../src/render/robot-skins';

describe('projection', () => {
  it("maps a box's front face upright as seen from the front (its +x edge on the image's left)", () => {
    const g = cbox(2, 1, 0.5, 0); const p = project(g, {});
    const pos = g.getAttribute('position');
    let checked = 0;
    for (let v = 0; v < pos.count; v++) {
      if (p.tri[(v / 3) | 0] !== 5) continue; // '-z'
      expect(p.xm[v]).toBeCloseTo(1 - pos.getX(v), 5); expect(p.ym[v]).toBeCloseTo(pos.getY(v) + 0.5, 5); checked++;
    }
    expect(checked).toBeGreaterThan(0);
    expect(p.dims.get('-z')).toMatchObject({ w: 2, h: 1, edgeX: true, edgeY: true });
  });
  it('wraps a cylinder round its axis with the front (-z) in the middle of the strip', () => {
    const g = cyl(0.5, 1, 24); const p = project(g, { map: 'wrap' });
    const d = p.dims.get('wrap')!; expect(d.front).toBeCloseTo(Math.PI * 0.5, 2); expect(d.edgeX).toBe(false);
    const pos = g.getAttribute('position');
    for (let v = 0; v < pos.count; v++) if (p.tri[(v / 3) | 0] === 6 && Math.abs(pos.getX(v)) < 1e-6 && pos.getZ(v) < 0) expect(p.xm[v]).toBeCloseTo(d.front, 2);
  });
});

describe('the Titan atlas', () => {
  const A = titanAtlas();
  it('fits every face at a usable density (≥ 120 px/m)', () => { expect(A.density).toBeGreaterThan(120); });
  it('never overlaps two faces, gutters included, and stays inside the texture', () => {
    const rects = [...new Set(A.faces)].map((f) => [f.px - GUTTER, f.py - GUTTER, f.px + f.pw + GUTTER, f.py + f.ph + GUTTER]);
    for (const r of rects) { expect(r[0]).toBeGreaterThanOrEqual(0); expect(r[1]).toBeGreaterThanOrEqual(0); expect(r[2]).toBeLessThanOrEqual(A.size); expect(r[3]).toBeLessThanOrEqual(A.size); }
    for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i]!, b = rects[j]!;
      expect(a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3], `faces ${i} and ${j} overlap`).toBe(false);
    }
  });
  it('builds the same UVs every time (the cameo and the boss share one bake)', () => {
    const m = new THREE.MeshStandardMaterial(), mats = { armor: m, dark: m, steel: m, rubber: m, eye: new THREE.MeshStandardMaterial() };
    // every mesh wearing the skin (the visor, core and lamp lenses have their own materials)
    const uvs = () => { const r = new THREE.Group(); buildTitan(r, mats); const out: number[] = []; r.traverse((o) => { const mesh = o as THREE.Mesh; if (mesh.material === m) out.push(...(mesh.geometry.getAttribute('uv').array as Float32Array)); }); return out; };
    const a = uvs(), b = uvs();
    expect(a.length).toBeGreaterThan(100); expect(a).toEqual(b);
    for (const u of a) { expect(u).toBeGreaterThanOrEqual(0); expect(u).toBeLessThanOrEqual(1); }
  });
});

describe('packing', () => {
  it('refuses pieces that share a region but differ in shape', () => {
    const s = new SkinAtlas<MapSpec>(256);
    expect(() => s.measure(() => { s.piece(cbox(1, 1, 1), { share: 'k' }); s.piece(cbox(2, 1, 1), { share: 'k' }); })).toThrow(/differ/);
  });
  it('gives a shared piece the region of the first', () => {
    const s = new SkinAtlas<MapSpec>(256);
    s.measure(() => { s.piece(cbox(1, 1, 1), { share: 'k' }); s.piece(cbox(1, 1, 1), { share: 'k' }); });
    expect(s.faces.length).toBe(6);
    const uv = (g: THREE.BufferGeometry) => [...(g.getAttribute('uv').array as Float32Array)];
    let a: number[] = [], b: number[] = [];
    s.build(() => { a = uv(s.piece(cbox(1, 1, 1), { share: 'k' })); b = uv(s.piece(cbox(1, 1, 1), { share: 'k' })); });
    expect(a).toEqual(b);
  });
});

describe('weathering', () => {
  // one 64 px face of white paint, 1 m square, an oil leak near its top
  const S = 64, N = S * S;
  const layers = () => {
    const col = new Uint8ClampedArray(N * 4).fill(220), hgt = new Uint8ClampedArray(N * 4).fill(128), mat = new Uint8ClampedArray(N * 4), fx = new Uint8ClampedArray(N * 4);
    for (let i = 0; i < N; i++) { mat[i * 4] = 0.4 * 255; mat[i * 4 + 1] = 0; mat[i * 4 + 2] = 255; }
    for (let y = 8; y < 11; y++) for (let x = 30; x < 34; x++) fx[(y * S + x) * 4 + 2] = 255;
    return { col, hgt, mat, fx };
  };
  const face = (o: Partial<WeatherFace> = {}): WeatherFace => ({ px: 0, py: 0, pw: S, ph: S, w: 1, h: 1, kind: 'side', edgeX: true, edgeY: true, wear: 1, dirt: 0.5, rust: 0, grain: 0, roughVar: 0, primer: [0.5, 0.5, 0.5], bare: [0.6, 0.6, 0.6], ...o });
  const at = (px: { orm: Uint8ClampedArray }, x: number, y: number, c: number) => px.orm[((S - 1 - y) * S + x) * 4 + c]!; // texture rows run bottom-up
  it('wears paint to bare metal at the edges first', () => {
    const px = weather(S, layers(), [face()], S);
    let edge = 0, mid = 0;
    for (let x = 2; x < S - 2; x++) { edge += at(px, x, 0, 2) + at(px, x, S - 1, 2); mid += at(px, x, S / 2, 2) * 2; }
    expect(edge).toBeGreaterThan(mid * 2);
  });
  it('runs oil down from a leak: glossy below it, dry above', () => {
    const px = weather(S, layers(), [face({ wear: 0 })], S);
    let below = 0, above = 0;
    for (let x = 30; x < 34; x++) { below += at(px, x, 20, 1); above += at(px, x, 4, 1); }
    expect(below).toBeLessThan(above * 0.8);
  });
});

describe('the robots\' unique skins', () => {
  for (const [name, skin] of Object.entries(ROBOT_SKINS)) describe(name, () => {
    const A = skin.layout();
    it('fits every face at a close-up density (≥ 200 px/m: these are seen from a metre away)', () => { expect(A.density).toBeGreaterThan(200); });
    it('never overlaps two faces, gutters included', () => {
      const rects = [...new Set(A.faces)].map((f) => [f.px - GUTTER, f.py - GUTTER, f.px + f.pw + GUTTER, f.py + f.ph + GUTTER]);
      for (const r of rects) { expect(r[0]).toBeGreaterThanOrEqual(0); expect(r[1]).toBeGreaterThanOrEqual(0); expect(r[2]).toBeLessThanOrEqual(A.size); expect(r[3]).toBeLessThanOrEqual(A.size); }
      for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i]!, b = rects[j]!;
        expect(a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3], `faces ${i} and ${j} overlap`).toBe(false);
      }
    });
    it('builds the same UVs for every instance, all inside the atlas', () => {
      const paint = new THREE.MeshStandardMaterial(), frame = new THREE.MeshStandardMaterial();
      const mats = { armor: paint, dark: frame, steel: frame, rubber: frame, eye: new THREE.MeshStandardMaterial() };
      const uvs = () => { const r = new THREE.Group(); skin.build(r, mats); const out: number[] = []; r.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && (m.material === paint || m.material === frame)) out.push(...(m.geometry.getAttribute('uv').array as Float32Array)); }); return out; };
      const a = uvs(), b = uvs();
      expect(a.length).toBeGreaterThan(100); expect(a).toEqual(b);
      for (const u of a) { expect(u).toBeGreaterThanOrEqual(0); expect(u).toBeLessThanOrEqual(1); }
      // no piece was left unmapped (a zero UV block would sample the atlas corner)
      let zeros = 0; for (let i = 0; i < a.length; i += 2) if (a[i] === 0 && a[i + 1] === 0) zeros++;
      expect(zeros / (a.length / 2)).toBeLessThan(0.01);
    });
  });
});

describe('skinify', () => {
  it("keeps a scaled root's size (Bulwark Prime drew at a plain B-7's size behind its 1.75× body)", () => {
    const mat = new THREE.MeshBasicMaterial(), root = new THREE.Group(), limb = new THREE.Group();
    root.scale.setScalar(2.3); limb.position.set(0, 1, 0); root.add(limb);
    const a = new THREE.Mesh(cbox(0.2, 0.2, 0.2, 0), mat), b = new THREE.Mesh(cbox(0.2, 0.2, 0.2, 0), mat);
    a.position.set(0.5, 0, 0); limb.add(a); root.add(b);
    root.updateMatrixWorld(true);
    const want = new THREE.Vector3().fromBufferAttribute(a.geometry.getAttribute('position'), 0).applyMatrix4(a.matrixWorld);
    const [skin] = skinify(root, new Set([mat]));
    root.position.set(5, 0, -3); root.updateMatrixWorld(true); skin!.skeleton.update();
    const got = skin!.applyBoneTransform(0, new THREE.Vector3().fromBufferAttribute(skin!.geometry.getAttribute('position'), 0)).applyMatrix4(skin!.matrixWorld);
    expect(got.distanceTo(want.add(new THREE.Vector3(5, 0, -3)))).toBeLessThan(1e-4);
  });
});

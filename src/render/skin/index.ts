// UNIQUE SKINS: bake an atlas (layout from atlas.ts, art from paint.ts, ageing from weather.ts) into a PBR set, and the
// materials that wear it. See .claude/skills/unique-skin for how to give a model one.
import * as THREE from 'three';
import { SkinAtlas, GUTTER } from './atlas';
import { FacePaint, type Layers, type SkinSpec } from './paint';
import type { WeatherFace } from './weather';
import { commission, fill } from '../painters';

export { SkinAtlas } from './atlas';
export { FacePaint, FONT, surf, type Finish, type SkinSpec } from './paint';

export interface SkinTextures { map: THREE.DataTexture; normalMap: THREE.DataTexture; orm: THREE.DataTexture; ms: number }

function tex(S: number, srgb: boolean): THREE.DataTexture {
  const t = new THREE.DataTexture(null, S, S, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.LinearSRGBColorSpace;
  return t;
}

/** paint every face of a packed atlas, age it, and upload the result */
/** edge: the edge-wear band's width relative to the Titan's (small machines want less than 1) */
export function bakeSkin(atlas: SkinAtlas<SkinSpec>, o: { edge?: number } = {}): SkinTextures {
  const t0 = performance.now(), S = atlas.size;
  const ctx = () => { const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true })!; x.fillStyle = '#000'; x.fillRect(0, 0, S, S); return x; };
  const L: Layers = { col: ctx(), hgt: ctx(), mat: ctx(), fx: ctx() };
  L.hgt.fillStyle = '#808080'; L.hgt.fillRect(0, 0, S, S);
  const wf: WeatherFace[] = [];
  for (const f of atlas.faces) {
    const p = new FacePaint(L, f, GUTTER);
    f.spec.decal?.(p);
    p.done();
    const fin = f.spec.finish;
    wf.push({
      px: f.px, py: f.py, pw: f.pw, ph: f.ph, w: f.w, h: f.h, edgeX: f.edgeX, edgeY: f.edgeY,
      kind: f.axis === '+y' ? 'top' : f.axis === '-y' ? 'under' : 'side',
      wear: f.spec.wear ?? fin.wear, dirt: f.spec.dirt ?? fin.dirt, rust: f.spec.rust ?? fin.rust,
      grain: fin.grain, roughVar: fin.roughVar, primer: fin.primer, bare: fin.bare, edge: o.edge,
    });
  }
  const read = (c: CanvasRenderingContext2D) => c.getImageData(0, 0, S, S).data;
  const map = tex(S, true), normalMap = tex(S, false), orm = tex(S, false);
  commission({ kind: 'weather', args: [S, { col: read(L.col), hgt: read(L.hgt), mat: read(L.mat), fx: read(L.fx) }, wf, atlas.density] }, [map, normalMap, orm],
    (px) => { fill(map, px.albedo!); fill(normalMap, px.normal!); fill(orm, px.orm!); });
  return { map, normalMap, orm, ms: performance.now() - t0 };
}

/** a material wearing a baked skin (textures shared: clone it, frostify it, it stays one upload) */
export function skinMaterial(t: SkinTextures, name: string): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    map: t.map, normalMap: t.normalMap, normalScale: new THREE.Vector2(1, 1),
    roughnessMap: t.orm, metalnessMap: t.orm, aoMap: t.orm, aoMapIntensity: 1, roughness: 1, metalness: 1, envMapIntensity: 0.6,
  });
  m.name = name;
  return m;
}

// UNIQUE SKINS: bake an atlas (layout from atlas.ts, art from paint.ts, ageing from weather.ts) into a PBR set, and the
// materials that wear it. See .claude/skills/unique-skin for how to give a model one.
import * as THREE from 'three';
import { SkinAtlas, GUTTER } from './atlas';
import { FacePaint, type Layers, type SkinSpec } from './paint';
import type { WeatherFace } from './weather';
import { commission, fill, studioOpen } from '../painters';
import type { Painted, PaintJob } from '../paint-jobs';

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
  const t0 = performance.now(), S = atlas.size, map = tex(S, true), normalMap = tex(S, false), orm = tex(S, false);
  const done = (px: Painted) => { fill(map, px.albedo!); fill(normalMap, px.normal!); fill(orm, px.orm!); };
  const page = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; }, apart = () => new OffscreenCanvas(S, S);
  const read = (): PaintJob => { const { L, faces } = paintLayers(atlas, o, page), of = (c: CanvasRenderingContext2D) => c.getImageData(0, 0, S, S).data; return { kind: 'weather', args: [S, { col: of(L.col), hgt: of(L.hgt), mat: of(L.mat), fx: of(L.fx) }, faces, atlas.density] }; };
  if (studioOpen() && typeof OffscreenCanvas !== 'undefined') {
    // Colour is copied across, not drawn there in the first place: an OffscreenCanvas doesn't smooth the edge of a clip, and stripes have one.
    const { L, faces } = paintLayers(atlas, o, apart, page), col = apart().getContext('2d', { willReadFrequently: true })!; col.globalCompositeOperation = 'copy'; col.drawImage(L.col.canvas, 0, 0);
    const of = (c: { canvas: unknown }) => (c.canvas as OffscreenCanvas).transferToImageBitmap(), layers = { col: of(col), hgt: of(L.hgt), mat: of(L.mat), fx: of(L.fx) };
    commission({ kind: 'skin', size: S, layers, faces, density: atlas.density }, [map, normalMap, orm], done, { away: Object.values(layers), again: read });
  } else commission(read(), [map, normalMap, orm], done);
  return { map, normalMap, orm, ms: performance.now() - t0 };
}
/** Every face of the atlas, drawn; and what its ageing needs to know of it. */
function paintLayers(atlas: SkinAtlas<SkinSpec>, o: { edge?: number }, canvas: () => HTMLCanvasElement | OffscreenCanvas, colour = canvas): { L: Layers; faces: WeatherFace[] } {
  const S = atlas.size;
  const ctx = (make = canvas) => { const x = make().getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D; x.fillStyle = '#000'; x.fillRect(0, 0, S, S); return x; };
  const L: Layers = { col: ctx(colour), hgt: ctx(), mat: ctx(), fx: ctx() };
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
  return { L, faces: wf };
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

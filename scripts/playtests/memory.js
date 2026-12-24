// What a level's textures and geometry hold on the GPU, uncompressed and with mipmaps:
//   npm run -s playtest -- hydroponics --run scripts/playtests/memory.js
const r = c.renderer, seen = new Map();
const add = (t, who) => {
  if (!t?.isTexture || seen.has(t.uuid)) return;
  const im = t.isRenderTargetTexture ? t.image : t.source?.data ?? t.image; if (!im) return;
  const first = Array.isArray(im) ? im[0] : im, w = first?.width ?? 0, h = first?.height ?? 0, layers = first?.depth || (Array.isArray(im) ? im.length : 1);
  const bytes = t.isCompressedTexture ? 1 : t.type === 1016 ? 8 : t.type === 1015 ? 16 : t.format === 1028 ? 1 : t.format === 1030 ? 2 : 4;
  seen.set(t.uuid, { who, mb: w * h * layers * bytes * (t.generateMipmaps || t.mipmaps?.length > 1 ? 4 / 3 : 1) / 1048576, size: `${w}x${h}${layers > 1 ? `x${layers}` : ''}` });
};
const mats = new Set(); let geo = 0, page = 0; const geos = new Set();
g.scene.traverse((o) => { for (const m of [o.material].flat()) if (m) mats.add(m);
  if (o.geometry && !geos.has(o.geometry)) { geos.add(o.geometry); for (const a of [...Object.values(o.geometry.attributes), o.geometry.index]) { const q = a?.array ?? a?.data?.array; if (!q) continue; geo += (a.data ? a.data.count * a.data.stride : a.count * a.itemSize) * q.BYTES_PER_ELEMENT; page += q.byteLength; } } });
// a lit material is drawn as its two versions (src/render/moving-shadow-draws.ts), and they hold its textures
const { twinOf, PLAIN, PATCH } = await import('/src/render/moving-shadow-draws.ts'), twins = [PLAIN, PATCH];
for (const m of mats) {
  for (const v of Object.values(m)) add(v, m.name || m.type);
  for (const as of [m, ...twins.map((kind) => twinOf(m, kind))]) for (const u of Object.values(r.properties.get(as).uniforms ?? {})) for (const v of [u?.value].flat()) add(v, m.name || m.type);
}
const by = {}; for (const { who, mb, size } of seen.values()) { const k = by[who] ??= { mb: 0, n: 0, sizes: new Set() }; k.mb += mb; k.n++; k.sizes.add(size); }
const list = Object.entries(by).sort((a, b) => b[1].mb - a[1].mb);
return { texturesMB: Math.round(list.reduce((s, [, k]) => s + k.mb, 0)), geometryMB: Math.round(geo / 1048576), stillInPageMB: Math.round(page / 1048576), materials: mats.size, info: r.info.memory,
  top: list.slice(0, globalThis.TOP ?? 22).map(([w, k]) => `${w} ${k.mb.toFixed(0)}MB ${k.n} ${[...k.sizes].join(' ')}`) };

// Does a view look the same with the moving shadows' own draws (src/render/moving-shadow-draws.ts) as with the whole
// shader on every surface? Every spot, two moments each, film grain off. Robots are in, with one more put
// in front of the camera; run it again with CLEARED for the empty rooms (once cleared, they don't come back).
//   npm run playtest -- hydroponics --size 1920x1080 -e "globalThis.PART=[0,4]" --run scripts/playtests/same-picture.js
// PART: [which, of how many], to keep a run near a minute. ONLY: names. SHOTS: keep both pictures of what differs.
// A line per spot that differs: moment, largest step in any channel (of 255), pixels off by more than 2, pixels off at all.
const { spots } = await (await fetch(`/src/levels/${g.def.id}/playtest.json`)).json();
const { now } = await import('/src/render/moving-shadow-draws.ts');
const { renderer } = c, gl = renderer.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
const [part, parts] = globalThis.PART ?? [0, 1], names = globalThis.ONLY ?? Object.keys(spots).filter((_, i) => i % parts === part);
const update = g.movingShadows.update.bind(g.movingShadows); let whole = false;
g.movingShadows.update = (...a) => { update(...a); if (whole) now.scene = null; };
const buffers = [0, 1].map(() => new Uint8Array(W * H * 4));
const grab = (k, all) => { whole = all; p.render(); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, buffers[k]); whole = false; };
const compare = () => {
  const a = new Uint32Array(buffers[0].buffer), b = new Uint32Array(buffers[1].buffer), [x, y] = buffers; let top = 0, over = 0, any = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) { any++; const j = i * 4, d = Math.max(Math.abs(x[j] - y[j]), Math.abs(x[j + 1] - y[j + 1]), Math.abs(x[j + 2] - y[j + 2])); if (d > top) top = d; if (d > 2) over++; }
  return { top, over, any };
};
g.player.god = true; const out = []; let looks = 0, shadowed = 0, near = 0; const restless = [];
for (const name of names) {
  const s = spots[name]; p.pose(s.from, s.at, s.yaw); g.post.noise.blendMode.opacity.value = 0;
  const { x, y, z } = g.player.pos, way = g.player.yaw; let extra = null;
  if (globalThis.CLEARED) p.clearRobots(); else extra = c.spawn('wasp', x - Math.sin(way) * 4, y + 1, z - Math.cos(way) * 4);
  for (const moment of globalThis.CLEARED ? ['cleared', 'cleared+'] : ['robots', 'robots+']) {
    p.step(moment.endsWith('+') ? 0.35 : 1); p.render(); // (the first picture of a moment also redraws a lamp's shadow map)
    let still = 0; for (grab(1, true); still < 12; still++) { grab(0, true); if (!compare().any) break; grab(1, true); if (!compare().any) break; } // a held frame can go on changing by itself: lamps redraw their shadow maps in turn
    if (still === 12) restless.push(`${name} ${moment}`); grab(0, true); grab(1, false); looks++; if (now.movers.length) shadowed++; if (g.enemies.some((e) => !e.dead && e.pos.distanceTo(g.player.pos) < 12)) near++;
    const d = compare(); if (!d.any) continue;
    out.push(`${name} ${moment}: ${d.top} · ${d.over} · ${d.any}`);
    if (globalThis.SHOTS && d.top > 2) { whole = true; await shot(`${name}-${moment}-before`); whole = false; await shot(`${name}-${moment}-after`); }
  }
  if (extra && g.enemies.includes(extra)) g.removeEnemy(extra);
}
return `${names.length} spots, ${looks} pictures, ${shadowed} with something that casts, ${near} with a robot within 12 m · ${out.length} differ\n${out.join('\n')}${restless.length ? `\nnever held still: ${restless.join(', ')}` : ''}`;

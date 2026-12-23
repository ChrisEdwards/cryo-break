// What each view draws, room by room: triangles and draws per zone, then the dearest materials. Every pass counts, not only
// the picture itself, and `*` marks kit geometry that thins out with distance (src/render/tiers.ts).
//   npm run -s playtest -- hydroponics [-e 'globalThis.ONLY=["ph1","hs1"]'] --run scripts/playtests/cost.js --size 1600x900 --out playtest-out/cost
// Without ONLY, all of a level's two-letter spots; the whole answer is in result.json there.
const level = new URLSearchParams(location.search).get('level') ?? 'hydroponics', out = {};
const { spots } = await (await fetch(`/src/levels/${level}/playtest.json`)).json();
g.player.god = true;
for (const name of globalThis.ONLY ?? Object.keys(spots).filter((n) => /^[a-z]{2}\d$/.test(n))) {
  const s = spots[name], zones = {}, mats = {}, hooks = [];
  if (!s) { out[name] = 'no such spot'; continue; }
  p.pose(s.from, s.at); p.clearRobots(); p.step(1.4); /* rooms linger in sight for 1.2 s */ p.clearRobots(); p.camera([s.from[0], s.from[1] + 1.62, s.from[2]], s.at); p.render();
  g.scene.traverseVisible((o) => {
    if (!o.isMesh || !o.geometry) return;
    const was = o.onAfterRender; hooks.push([o, was]);
    o.onAfterRender = (r, scene, camera, geometry) => {
      const all = geometry.index?.count ?? geometry.attributes.position.count;
      let n = Math.min(all, geometry.drawRange.count) * (o.isInstancedMesh ? o.count : 1);
      if (o.isBatchedMesh) { n = 0; for (let i = 0; i < o._multiDrawCount; i++) n += o._multiDrawCounts[i]; }
      let at = o; while (at && !at.userData.zone) at = at.parent;
      const zone = at?.userData.zone ?? '-', mat = `${zone} ${[].concat(o.material).map((m) => m.name || m.type).join('/')}${o.isBatchedMesh ? ' *' : ''}`;
      for (const [to, key] of [[zones, zone], [mats, mat]]) { const e = (to[key] ??= [0, 0]); e[0] += n / 3; e[1]++; }
    };
  });
  p.render(); for (const [o, was] of hooks) o.onAfterRender = was;
  const list = (from, n) => Object.entries(from).sort((a, b) => b[1][0] - a[1][0]).slice(0, n).map(([k, [t, c]]) => `${k} ${Math.round(t / 1000)}k in ${c}`).join(', ');
  out[name] = { zones: list(zones, 6), dearest: list(mats, 5) };
}
return out;

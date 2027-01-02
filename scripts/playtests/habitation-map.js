// Draws Level 4's map from the built level: every floor you can get to, found by rays, and the main route laid over them.
//   npm run -s playtest -- habitation --run scripts/playtests/habitation-map.js --out /tmp/l4-map && node scripts/level-4-map.ts /tmp/l4-map/result.json
// Fails if the route leaves the floor or climbs a step you can't walk up.
const { Q_WORLD } = await import('/src/game/physics.ts'), { insidePoly } = await import('/src/game/level.ts');
const routes = (await (await fetch('/src/levels/habitation/playtest.json')).json()).routes, L = await import('/src/levels/habitation/layout.ts'), { at, along } = L;
const STEP = 0.25, N = 480, HALF = 60, down = new V(0, -1, 0), zones = g.level.zones;
for (const d of [...Object.values(g.script.doors ?? {}), ...Object.values(g.script.rollers), g.script.sittings.leaf, ...Object.values(g.script.high.doors)]) d.set?.(false, true); // no shutter in the way
g.script.high.filter.unlock(); g.script.update = () => {}; p.step(0.05);
const cols = Array.from({ length: N * N }, () => []);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const x = (i + 0.5) * STEP - HALF, z = (j + 0.5) * STEP - HALF; if (Math.hypot(x, z) > 56) continue;
  let y = 45, roof = 45;
  while (y > -6) {
    const h = g.physics.ray(new V(x, y, z), down, y + 6, Q_WORLD); if (!h) break;
    const top = h.point.y; if (h.normal.y > 0.6 && roof - top > 1.75) cols[j * N + i].push({ y: top, ok: false });
    roof = top; y = top - 0.05;
  }
}
// What you can get to: up by a step or a jump, down by any drop.
const start = g.player.pos.clone(), cell = (x, z) => [Math.floor((x + HALF) / STEP), Math.floor((z + HALF) / STEP)], [si, sj] = cell(start.x, start.z), todo = [];
const visit = (i, j, from) => { if (i < 0 || j < 0 || i >= N || j >= N) return; const c = cols[j * N + i]; let best; for (const f of c) if (f.y <= from + 1.3 && (!best || f.y > best.y)) best = f; for (const f of [best, ...c.filter((q) => Math.abs(q.y - from) < 0.5)]) if (f && !f.ok) { f.ok = true; todo.push([i, j, f.y]); } };
visit(si, sj, start.y);
while (todo.length) { const [i, j, y] = todo.pop(); visit(i + 1, j, y); visit(i - 1, j, y); visit(i, j + 1, y); visit(i, j - 1, y); }
// A floor counts inside its room, or on a doorstep: the fill also finds roofs, through the cracks over walls.
const DOORS = [[9.2, 0, 43], at(41, 44, 0), at(34, 77, -4), ...[[L.toCommons, 31], [L.arch, 32], [L.serviceDoor, 30], [L.toTerminal, 24], [L.homeDoor, 42]].map(([d, q]) => at(q, (d.a + d.b) / 2, d.y))], rooms = zones.map((q) => q.plan ? q : { ...q, plan: [[q.min[0], q.min[2]], [q.max[0], q.min[2]], [q.max[0], q.max[2]], [q.min[0], q.max[2]]] });
const room = (x, y, z) => rooms.find((q) => y + 1 > q.min[1] && y + 1.7 < q.max[1] + 0.1 && insidePoly(q.plan, x, z))?.id;
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + 0.5) * STEP - HALF, z = (j + 0.5) * STEP - HALF; for (const f of cols[j * N + i]) if (f.ok) { f.room = room(x, f.y, z); f.ok = !!f.room || DOORS.some(([a, y, b]) => Math.abs(y - f.y) < 0.6 && Math.hypot(a - x, b - z) < 4) && Math.hypot(x, z) < 45; } }
const BANDS = [[-6, 4.6], [2.5, 11.9], [11.9, 17.8], [17.8, 27.9], [27.9, 45]], LOW = [-4, 2.8, 12, 18, 28], TALL = [8, 9, 1, 10, 9];
const areas = {}, images = BANDS.map(([lo, hi], k) => {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = N; const ctx = canvas.getContext('2d'), img = ctx.createImageData(N, N);
  const on = (i, j) => { const c = cols[j * N + i]?.filter((f) => f.ok && f.y >= lo && f.y < hi); if (!c?.length) return; const f = c[0]; if (k < 2 && (f.room === 'commons') === (k === 0)) return; return f.y; };
  for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
    const y = on(i, j), q = (j * N + i) * 4; if (y === undefined) continue;
    const t = Math.min(1, Math.max(0, (y - LOW[k]) / TALL[k])), edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const n = on(i + a, j + b); return n === undefined || y - n > 0.45; });
    const rgb = edge ? [140, 184, 178] : [30 + t * 62, 58 + t * 66, 60 + t * 50]; img.data.set([...rgb, 255], q);
  }
  ctx.putImageData(img, 0, 0); return canvas.toDataURL('image/png');
});
for (const c of cols) for (const f of c) if (f.ok && f.room) areas[f.room] = (areas[f.room] ?? 0) + STEP * STEP;
const r = (name, from = 0, to) => routes[name].slice(from, to), back = (name) => [...routes[name]].reverse();
const go = [['lift', r('arrival', 0, 2)], ['receiving', r('arrival', 2)], ['cold', r('cold-store')], ['galley', r('galley-outer')], ['dining', [...r('hall-near'), ...r('hall-far')]], ['sports', r('sports-up')],
  ['commons', [...along(23.5, 318, 160, 4), at(21, 150, 4), at(19.5, 145, 4), ...r('ramp-a')]], ['street', r('street', 1, 19)], ['home', r('street', 19)]];
const on = [['home', back('street').slice(0, 3)], ['street', back('street').slice(2, 21)], ['commons', [...r('ramp-b'), ...along(25.5, 352, 388, 20)]], ['doors', [...r('bridge'), ...back('bridge')]], ['commons', [at(25.5, 392, 20), at(25.5, 405, 20), at(27, 408.65, 20)]],
  ...([['walls', 'service-intake'], ['fans', 'fan-floor'], ['filters', ['filter-rise', 'filter-cross']], ['laundry', 'laundry-rise'], ['muster', 'muster-terminal'], ['terminal', ['terminal-rise', 'terminal-inward']], ['tram', []]]).map(([id, name]) => [id, [name].flat().flatMap((n) => routes[n] ?? [])])];
const faults = []; let run = 0, last;
for (const [id, pts] of [...go, ...on]) for (const p of pts) {
  if (last) { const a = new V(...last), b = new V(...p), d = a.distanceTo(b); run += d; let y = a.y; for (let s = 0.2; s < d; s += 0.2) { const q = a.clone().lerp(b, s / d), [i, j] = cell(q.x, q.z), f = cols[j * N + i].filter((k) => k.ok).sort((m, n) => Math.abs(m.y - y) - Math.abs(n.y - y))[0]; if (!f || f.y - y > 0.5 || y - f.y > 1.4) { faults.push(`${id}: at ${q.toArray().map((n) => n.toFixed(1))} floor ${f?.y.toFixed(1)} from ${y.toFixed(1)}`); break; } y = f.y; } }
  last = p;
}
const ways = [L.toGalley, L.pass, L.divider, L.toSports].map((w) => [...L.wayEnds(w), w.y]), swung = [[30, L.toCommons], [L.COMMONS.r, L.arch], [42, L.homeDoor], [L.COMMONS.r, L.serviceDoor], [L.TERMINAL.r, L.toTerminal]].map(([q, d]) => [...L.jambs(q, d), d.y]);
const doors = [...ways, ...swung, [...L.TO_COLD[0], 0], [...L.fanGate, 18], [...L.cleanGate, 24], [...L.musterGate, 28]];
const plans = Object.fromEntries(zones.map((z) => [z.id, z.plan]));
const flat = (legs) => legs.map(([id, pts]) => [id, pts.map(([x, y, z]) => [x, z, y].map((n) => Math.round(n * 100) / 100))]);
return { faults, run: Math.round(run), areas: Object.fromEntries(Object.entries(areas).map(([k, v]) => [k, Math.round(v)])), go: flat(go), back: flat(on), doors, pads: [...L.PADS, ...L.TERMINAL_PADS], plans: { ...plans, doors: L.bridge }, images };

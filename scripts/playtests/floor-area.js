// How much floor a level has, room by room, and how many robots: to compare one level's size with another's. 10 s.
//   npm run -s playtest -- <level> --fight --run scripts/playtests/floor-area.js
// Counts, on a half-metre grid, every level-enough spot inside a room with headroom for a body. Tops of tall props count too, in every level alike.
const { Q_WORLD } = await import('/src/game/physics.ts'), { insidePoly } = await import('/src/game/level.ts');
const STEP = 0.5, down = new V(0, -1, 0), areas = {}, seen = new Set();
for (const z of g.level.zones) for (let x = z.min[0] + STEP / 2; x < z.max[0]; x += STEP) for (let k = z.min[2] + STEP / 2; k < z.max[2]; k += STEP) {
  if (z.plan && !insidePoly(z.plan, x, k)) continue;
  let y = z.max[1] - 0.05, roof = z.max[1];
  while (y > z.min[1] - 0.6) {
    const h = g.physics.ray(new V(x, y, k), down, y - z.min[1] + 0.6, Q_WORLD); if (!h) break;
    if (h.normal.y > 0.6 && h.point.y < roof - 1.75) { const spot = `${Math.floor(x / STEP)},${Math.floor(k / STEP)},${Math.round(h.point.y * 2)}`; if (!seen.has(spot)) { seen.add(spot); areas[z.id] = (areas[z.id] ?? 0) + STEP * STEP; } }
    roof = h.point.y; y = roof - 0.05;
  }
}
const list = Object.entries(areas).map(([k, v]) => [k, Math.round(v)]).sort((a, b) => b[1] - a[1]);
return { total: list.reduce((n, [, v]) => n + v, 0), rooms: list.length, robots: g.enemies.length + g.waves.reduce((n, w) => n + w.stages.flat().filter((e) => !g.enemies.includes(e)).length, 0), list: list.map((q) => q.join(' ')).join(', ') };

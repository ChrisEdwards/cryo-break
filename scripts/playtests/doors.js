// Goes through every door of a level every way a player might: both directions, at a run, a dash, a jump, a creep, strafing, along
// each jamb, slantwise, straight at a leaf still opening, stopping on the sill, and with the leaf coming down on you. Fails on a
// body that sinks below the sill or doesn't come out the far side. DOORS: ids to try (default all).
//   npm run playtest -- wake-cycle --timeout 300 --run scripts/playtests/doors.js
const pl = g.player, FRAME = 1 / 60, bad = [], tried = {}; p.unlock();
const down = new V(0, -1, 0), { Q_WORLD } = await import('/src/game/physics.ts');
for (const door of g.doors.filter((d) => !globalThis.DOORS || DOORS.includes(d.def.id))) {
  const { id, axis, size, pos } = door.def, x = axis === 'x', half = (x ? size[0] : size[2]) / 2, sill = pos[1] - size[1] / 2, edge = half - 0.46;
  // the door's own frame: u along the leaf, n through the wall
  const at = (u, n) => new V(pos[0] + (x ? u : n), sill, pos[2] + (x ? n : u));
  const n = () => (x ? pl.pos.z - pos[2] : pl.pos.x - pos[0]), u = () => (x ? pl.pos.x - pos[0] : pl.pos.z - pos[2]);
  const floorAt = (q) => g.physics.ray(q.clone().setY(sill + 1.2), down, 1.6, Q_WORLD)?.point.y ?? -Infinity;
  let holdShut = false; g.doorAllowed = () => !holdShut;
  let low = 0;
  const frame = (opts) => { for (const e of [...g.enemies]) g.removeEnemy(e); g.unseal(); g.guide.cancelAll(); p.step(FRAME, opts); low = Math.min(low, pl.pos.y - sill); };
  const head = (tu, tn, key = 'KeyW') => { const q = at(tu, tn), dx = q.x - pl.pos.x, dz = q.z - pl.pos.z; pl.yaw = Math.atan2(-dx, -dz) + (key === 'KeyD' ? Math.PI / 2 : key === 'KeyA' ? -Math.PI / 2 : 0); };
  const run = (s, name, { from = 2.4, u0 = 0, u1 = u0, key = 'KeyW', keys = {}, axes, stops = [], shutAt } = {}) => {
    pl.god = true; low = 0; holdShut = false;
    while (from > 0.7 && Math.abs(floorAt(at(u0, -s * from)) - sill) > 0.4) from -= 0.1; // some doors open onto a narrow landing
    const start = at(u0, -s * from);
    pl.teleport(start.setY(floorAt(start) + 0.03), 0);
    // begin with the leaf shut, as it is when you come to it
    door.open = 0; frame(); let stopped = 0, i = 0;
    for (; i < 420 && low > -1 && s * n() < 1.35; i++) {
      const wait = stops.length && s * n() >= stops[0];
      if (wait && stopped++ > 36) { stops.shift(); stopped = 0; }
      if (shutAt !== undefined && s * n() > shutAt && !holdShut && i < 300) holdShut = true;
      if (holdShut && door.open <= 0 && stopped++ > 30) { holdShut = false; shutAt = undefined; }
      head(u1, s * 3, key);
      frame(wait ? {} : axes ? { axes } : { keys: [key, ...(keys[i] ?? [])] });
    }
    tried[id] = (tried[id] ?? 0) + 1;
    if (low < -0.45 || s * n() < 1.35) bad.push(`${id} ${s > 0 ? '+' : '-'} ${name}: ${low < -0.45 ? `sank ${(-low).toFixed(2)} m` : 'did not get through'}, at u ${u().toFixed(2)} n ${n().toFixed(2)} y ${(pl.pos.y - sill).toFixed(2)}, leaf ${door.open.toFixed(2)}`);
  };
  for (const s of [1, -1]) {
    run(s, 'run'); run(s, 'run at a leaf still opening', { from: 0.75 });
    run(s, 'left jamb', { u0: -edge }); run(s, 'right jamb', { u0: edge });
    run(s, 'slant', { u0: -edge, u1: edge }); run(s, 'slant back', { u0: edge, u1: -edge });
    run(s, 'strafe right', { key: 'KeyD' }); run(s, 'strafe left', { key: 'KeyA' });
    run(s, 'dash', { keys: { 14: ['ShiftLeft'] } }); run(s, 'dash along the jamb', { u0: edge, keys: { 14: ['ShiftLeft'] } });
    run(s, 'jump', { keys: { 4: ['Space'] } }); run(s, 'jump on the sill', { keys: { 11: ['Space'] } });
    run(s, 'creep', { axes: [0, -0.35, 0, 0] }); run(s, 'creep along the jamb', { u0: -edge, axes: [0, -0.35, 0, 0] });
    run(s, 'stop on the sill', { stops: [-0.5, -0.25, 0, 0.25, 0.5] }); run(s, 'stop by the jamb', { u0: edge, stops: [-0.4, 0, 0.4] });
    for (const shutAt of [-0.5, -0.2, 0.1, 0.4]) run(s, `leaf comes down at ${shutAt}`, { shutAt, axes: [0, -0.5, 0, 0] });
  }
}
return `${Object.entries(tried).map(([k, v]) => `${k} ${v}`).join(', ')} ways · ${bad.length} bad${bad.map((b) => `\n${b}`).join('')}`;

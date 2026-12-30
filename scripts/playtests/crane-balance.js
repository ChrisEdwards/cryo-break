// foundry-refit --run scripts/playtests/crane-balance.js
// Start each crossing at the reveal. Hold W between decisions, including through the two turns past the drum.
const { routes: r } = await (await fetch('/src/levels/foundry-refit/playtest.json')).json();
const pl = g.player,
  at = pl.pos,
  track = r['crane-track'],
  beam = r['crane-beam'];
const loose = g.scene.getObjectByName('Crane breakaway grate');
const need = (ok, msg) => {
  if (!ok) throw Error(msg + ' at ' + at.toArray());
};
const step = (frames = 1, keys = ['KeyW']) => p.step(frames / 60, { keys });
const aim = ([x, , z]) => Math.atan2(at.x - x, at.z - z);
const dist = ([x, , z]) => Math.hypot(x - at.x, z - at.z);
const polar = (a, r, y = 18.4) => [-52 + r * Math.cos((a * Math.PI) / 180), y, -30 + r * Math.sin((a * Math.PI) / 180)];
const start = (point) => {
  pl.teleport(new V(...point), 0);
  step(6, []);
};
function run(points) {
  for (const q of points) {
    for (let i = 0; dist(q) > 0.42; i++) {
      need(i < 150, 'snag approaching ' + q);
      pl.yaw = aim(q);
      step();
    }
  }
}
p.clearRobots();
g.flags.add('casting_clear');
pl.god = true;
step(60, []);
start(polar(17, 30.725));
run([polar(14, 30.725)]);
need(loose.visible && Math.abs(loose.rotation.z) < 0.03, 'failed underfoot');
run([polar(10, 30.725)]);
need(loose.visible && loose.rotation.z > 0, 'never swung');
const released = g.time.now;
for (let i = 0; i < 125 && loose.visible; i++) step(1, []);
const impact = g.time.now - released;
need(impact > 1 && impact < 1.9, 'panel impact timing');
need(!loose.visible, 'never fell');
for (const death of [false, true]) {
  if (death) {
    g.playerDied();
    step(156, []);
  } else g.restartCheckpoint();
  need(!pl.dead && !loose.visible, 'panel reset');
  start(polar(13.5, 30.725));
  step(30, []);
  need(at.y < 16, 'invisible floor');
  start(track[0]);
  run(track.slice(1));
  run(beam.slice(1));
  need(at.y > 23, 'second climb');
}
start(polar(17, 30.725));
pl.yaw = aim(polar(7, 30.725));
step(1, ['Space', 'KeyW']);
step(29);
step(20, []);
need(at.y > 18 && pl.grounded && at.z < polar(12, 30.725)[2], 'hop');

// Deterministic aim scatter, a new correction every 167–250 ms, mouse turn capped at 360°/s.
// Compare reading the turns ahead with noticing the break only as it comes underfoot.
function trials(preview) {
  let seed = 20261229;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const path = [...track.slice(2), ...beam.slice(1)];
  const misses = [];
  for (let trial = 1; trial <= 20; trial++) {
    // Sweep the distance at which each runner commits to the next turn, then test both extremes separately.
    const lookAhead = preview ?? 1.25 + (trial - 1) / 19;
    start(track[1]);
    let i = 0,
      next = 0,
      target = aim(path[0]);
    pl.yaw = target;
    for (let f = 0; f < 900 && at.y > 17; f++) {
      if (f === next) {
        next = f + 10 + Math.floor(rand() * 6);
        while (i < path.length - 1 && dist(path[i]) < lookAhead) i++;
        target = aim(path[i]) + (rand() - 0.5) * 0.24;
      }
      const d = target - pl.yaw;
      pl.yaw += Math.max(-Math.PI / 30, Math.min(Math.PI / 30, Math.atan2(Math.sin(d), Math.cos(d))));
      step();
      if (at.x < -68 && at.y > 23) break;
    }
    if (at.x >= -68 || at.y < 23) misses.push([trial, ...at.toArray().map((x) => +x.toFixed(1))]);
  }
  return misses;
}
const misses = trials(),
  early = trials(2.25),
  late = trials(1.25);
// Drop into the actual slots, avoiding the visible transverse ties. Exercise both flanks and the bay.
const drops = [];
for (const a of [6, 10, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60]) {
  drops.push({ from: polar(a, a === 40 || a === 44 ? 31.55 : 30.725), jump: polar(a, 27) });
}
for (const x of [-33, -36, -38, -41, -43, -46, -48, -51, -66, -65.2]) {
  for (const z of [-30.89, -29.11]) drops.push({ from: [x, 23.18, z], slot: true });
}
for (const x of [-59, -57, -56]) drops.push({ from: [x, 23.18, -26.35], ladle: true });
for (const x of [-61, -58, -55]) drops.push({ from: [x, 26.04, -30], winch: true });
const stuck = [],
  landings = [];
for (const { from, jump, slot, ladle, winch } of drops) {
  start(from);
  if (jump) {
    pl.yaw = aim(jump);
    step(1, ['Space']);
    step(8, []);
    step(17);
  }
  step(105, []);
  if (jump) need(at.y < 17, 'missed jump ' + from);
  if (slot) need(at.y < 21, 'blocked slot ' + from);
  if (ladle) need(at.y > 10 && at.y < 18, 'missed ladle ' + from);
  if (winch) need(at.y > 25, 'missed winch ' + from);
  const landed = at.clone();
  landings.push(+at.y.toFixed(1));
  // Walk or jump away from the ledge where we landed, with no teleport or unsticking command.
  for (const yaw of [Math.PI, 0, Math.PI / 2, -Math.PI / 2]) {
    pl.yaw = yaw;
    step(1, ['KeyW', 'Space']);
    step(35);
    step(90, []);
    if (pl.grounded && at.distanceTo(landed) > 2 && at.y < 7) break;
  }
  if (!pl.grounded || at.y >= 7 || at.distanceTo(landed) < 2) stuck.push([from, ...at.toArray()]);
}
start(polar(42, 31.5));
const clock = g.time.now;
pl.yaw = aim(polar(42, 27));
step(9);
for (let i = 0; i < 150 && (!pl.grounded || at.y > 7); i++) step(1, []);
need(at.y < 7 && pl.grounded, 'land after gap');
const down = g.time.now - clock;
run([[-33, 0, -10], ...r['walk-0'].slice(0, 3), ...r['crane-stairs'], ...track.slice(2, 9)]);
need(at.y > 18, 'return after gap fall');
const result = {
  impactAfterExit: +impact.toFixed(2),
  first: 20 - misses.length,
  early: 20 - early.length,
  late: 20 - late.length,

  misses,
  drops: drops.length,
  landings,
  stuck,
  fall: +down.toFixed(2),
  back: +(g.time.now - clock).toFixed(2),
};
need(!stuck.length, JSON.stringify(result));
return result;

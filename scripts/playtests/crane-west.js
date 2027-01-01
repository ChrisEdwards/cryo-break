// foundry-refit --run scripts/playtests/crane-west.js
// The way to the cab round the west side: the whole crossing with real input to the freight door, twenty shaky runners
// from the stair head, then jumps off both sides of the track and off the crane's end. The rim over the doors must catch
// or miss you cleanly, and never keep you.
const { cross, westTrack } = await import('/scripts/playtests/crane-route.js');
const { routes: r } = await (await fetch('/src/levels/foundry-refit/playtest.json')).json();
const pl = g.player, at = pl.pos;
const need = (ok, msg) => { if (!ok) throw Error(msg + ' at ' + at.toArray()); };
const step = (frames = 1, keys = ['KeyW']) => p.step(frames / 60, { keys });
const aim = ([x, , z]) => Math.atan2(at.x - x, at.z - z);
const dist = ([x, , z]) => Math.hypot(x - at.x, z - at.z);
const polar = (a, rad, y = 18.44) => [-52 + rad * Math.cos((a * Math.PI) / 180), y, -30 + rad * Math.sin((a * Math.PI) / 180)];
const start = (q) => { pl.teleport(new V(...q), 0); step(6, []); };
p.clearRobots();
g.flags.add('casting_clear');
pl.god = true;
step(60, []);
start(r['crane-stairs'][0]);
const time = cross(g, p, V, r, true);

let seed = 20261231;
const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const stretches = westTrack(r), path = [...stretches.flat().slice(1), ...r['crane-beam-west']], misses = [];
// Where each stretch of floor ends, on the centre line: a runner jumps within a stride of it, some early, some late.
const edges = stretches.slice(0, 3).map((q) => q.at(-1));
for (let trial = 1; trial <= 20; trial++) {
  const ahead = 1.25 + (trial - 1) / 19;
  start(stretches[0][0]);
  let i = 0, next = 0, jumps = 0, reach = 0.35 + rand() * 1.1, target = aim(path[0]);
  pl.yaw = target;
  for (let f = 0; f < 900 && at.y > 17 && !(at.x > -77.6 && at.x < -75 && at.y > 23); f++) {
    if (f === next) {
      next = f + 10 + Math.floor(rand() * 6);
      while (i < path.length - 1 && dist(path[i]) < ahead) i++;
      target = aim(path[i]) + (rand() - 0.5) * 0.24;
    }
    const d = target - pl.yaw;
    pl.yaw += Math.max(-Math.PI / 30, Math.min(Math.PI / 30, Math.atan2(Math.sin(d), Math.cos(d))));
    const jump = jumps < 3 && pl.grounded && dist(edges[jumps]) < reach;
    if (jump) { jumps++; reach = 0.35 + rand() * 1.1; }
    step(1, jump ? ['KeyW', 'Space'] : ['KeyW']);
  }
  if (at.y < 23) misses.push([trial, ...at.toArray().map((x) => +x.toFixed(1))]);
}

const landings = { rim: 0, floor: 0, other: [] }, held = [];
const leap = (from, to) => {
  start(from);
  pl.yaw = aim(to);
  step(1, ['KeyW', 'Space']);
  step(22);
  for (let i = 0; i < 150 && !pl.grounded; i++) step(1, []);
  const y = at.y;
  if (y > 9.8 && y < 10.2) landings.rim++;
  else if (y < 2.2) landings.floor++;
  else landings.other.push([...from.map((v) => +v.toFixed(1)), +y.toFixed(1)]);
  for (const turn of [0, 0.7, -0.7, 1.5, -1.5]) {
    pl.yaw = aim([-52, 0, -30]) + turn;
    step(1, ['KeyW', 'Space']);
    step(45);
    step(70, []);
    if (at.y < 7) return;
  }
  held.push([...from, ...at.toArray()]);
};
for (let a = 0; a < 360; a += 12) {
  leap(polar(a, 31.5), polar(a, 40)); // over the rail, to the wall
  if (a % 24 === 0) leap(polar(a, 30.725), polar(a, 20));
}
for (const x of [-79, -78, -25, -26]) for (const side of [-1, 1]) leap([x, 23.15, -30], [x, 0, -30 + 9 * side]);
const result = { time, reached: 20 - misses.length, misses, landings, held };
need(!held.length, JSON.stringify(result));
return result;

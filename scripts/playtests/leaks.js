// Gaps in a room's walls: hides every other room, puts magenta behind everything, plugs the ways out, and looks all
// round from each route through the room. Whatever is magenta sees out of it.
//   npm run -s playtest -- hydroponics -e 'globalThis.ZONE="brine-gallery"' --run scripts/playtests/leaks.js --out playtest-out/leaks
// Answers how many pixels leak in all, and the worst places: how many, where on the wall, and an eye and direction to look
// along. Without ZONE it lists the zones. HOLES=1 draws every room and counts only what has nothing at all behind it: the holes a player can see. SHOT=[[name, eye, at], ...] takes pictures with the magenta in place.
const level = new URLSearchParams(location.search).get('level') ?? 'hydroponics', SIZE = 384;
const three = await import('/node_modules/.vite-playtest/deps/three.js'), { zoneFor } = await import('/src/game/level.ts'), { Q_WORLD } = await import('/src/game/physics.ts');
const holes = globalThis.HOLES, zone = globalThis.ZONE, zones = g.level.zones.map((z) => z.id);
if (!zones.includes(zone)) return { zones };
const { routes } = await (await fetch(`/src/levels/${level}/playtest.json`)).json(), eyes = new Map();
for (const line of Object.values(routes)) for (let i = 1; i < line.length; i++) {
  const a = new V(...line[i - 1]), b = new V(...line[i]), n = Math.ceil(a.distanceTo(b) / 3);
  for (let k = 0; k <= n; k++) { const at = a.clone().lerp(b, k / n); if (zoneFor(g.level.zones, at.x, at.y + 1, at.z) === zone) eyes.set(at.toArray().map((v) => Math.round(v / 2)).join(), at.setY(at.y + 1.62)); }
}
// Standing in a doorway you are inside its plug.
const ways = [...g.level.openings, ...g.doors.map((q) => q.def)].map((d) => ({ d, box: new three.Box3().setFromCenterAndSize(new V(...d.pos), new V(...d.size)).expandByScalar(1.2) }));
for (const [k, eye] of eyes) if (ways.some(({ box }) => box.containsPoint(eye))) eyes.delete(k);
const first = [...eyes.values()][0]; if (!first) return { problem: 'no route goes through it' };
g.player.god = true; p.pose([first.x, first.y - 1.62, first.z], [first.x + 1, first.y, first.z]); p.clearRobots(); p.step(1); p.clearRobots();
let renderer; g.scene.traverseVisible((o) => { if (o.isMesh) o.onAfterRender = ((was) => (r, ...rest) => { renderer = r; was.call(o, r, ...rest); })(o.onAfterRender); }); p.render();
const camera = new three.PerspectiveCamera(90, 1, 0.05, 200), target = new three.WebGLRenderTarget(SIZE, SIZE), px = new Uint8Array(SIZE * SIZE * 4), restore = [];
const set = (o, key, value) => { const was = o[key]; restore.push(() => { o[key] = was; }); o[key] = value; };
if (!holes) for (const { d } of ways) { const m = new three.Mesh(new three.BoxGeometry(...d.size.map((v) => v + 0.5)), new three.MeshBasicMaterial({ color: 0, fog: false })); m.position.set(...d.pos); g.scene.add(m); restore.push(() => g.scene.remove(m)); }
for (const m of g.zoneMeshes) { set(m, 'visible', holes || m.userData.zone.split(',').includes(zone)); if (m.within) set(m, 'within', null); }
for (const o of g.scene.children) if (o.isPoints || o.isLine || o === g.spark) set(o, 'visible', false);
set(g.scene, 'background', new three.Color(1, 0, 1)); set(g.scene, 'fog', null); set(renderer.shadowMap, 'autoUpdate', false);
for (const [name, eye, at] of globalThis.SHOT ?? []) { p.camera(eye, at); await shot(name); p.camera(); }
const spots = new Map(); let leaks = 0;
for (const eye of eyes.values()) for (const d of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]]) {
  camera.position.copy(eye); camera.up.set(0, d[1] ? 0 : 1, d[1] ? 1 : 0); camera.lookAt(eye.x + d[0], eye.y + d[1], eye.z + d[2]); camera.updateMatrixWorld();
  renderer.setRenderTarget(target); renderer.clear(); renderer.render(g.scene, camera); renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, px); renderer.setRenderTarget(null);
  for (let i = 0; i < SIZE * SIZE; i++) {
    if (px[i * 4] < 250 || px[i * 4 + 1] > 3 || px[i * 4 + 2] < 250) continue;
    leaks++;
    const way = new V((i % SIZE + 0.5) / SIZE * 2 - 1, (Math.floor(i / SIZE) + 0.5) / SIZE * 2 - 1, 0.5).unproject(camera).sub(eye).normalize(), wall = g.physics.ray(eye, way, 60, Q_WORLD);
    const key = wall ? wall.point.toArray().map((v) => v.toFixed(0)).join() : 'beyond', s = spots.get(key) ?? { n: 0, from: eye.toArray().map((v) => +v.toFixed(1)), way: way.toArray().map((v) => +v.toFixed(3)) };
    s.n++; spots.set(key, s);
  }
}
restore.reverse().forEach((undo) => undo());
return { leaks, eyes: eyes.size, worst: [...spots].sort((a, b) => b[1].n - a[1].n).slice(0, 25).map(([at, s]) => `${s.n} at ${at} from ${s.from} along ${s.way}`) };

// Does leaving out the rooms you can't see change the picture? From every spot and along every route, in eight directions,
// it draws the view as the game would and again with every room on, and compares them.
//   npm run -s playtest -- wake-cycle --run scripts/playtests/culling.js --out playtest-out/culling
// Answers how many views differ and the worst from each place: pixels changed, eye, target. SHOTS=3 saves pictures of the worst three.
// MOVE=1 runs along the routes instead of standing on them.
// PATHS={name:[[x,y,z],…]} looks along those instead; STATE='js' runs first (g=game, p=playtest), to test a scene.
const level = g.def.id, W = 480, H = 270, { spots, routes } = await (await fetch(`/src/levels/${level}/playtest.json`)).json();
c.post.noise.blendMode.opacity.value = 0; g.player.god = true;
if (globalThis.STATE) await new (Object.getPrototypeOf(async () => {}).constructor)('g', 'p', 'c', 'V', globalThis.STATE)(g, p, c, V);
for (let i = 0; i < 40; i++) p.render(); // an effect left from a blow fades with each frame drawn, not with the clock
const eyes = new Map(), put = (x, y, z) => eyes.set([x, y, z].map((v) => Math.round(v)).join(), [x, y, z]);
if (!globalThis.PATHS) for (const s of Object.values(spots)) put(...s.from);
for (const line of Object.values(globalThis.PATHS ?? routes)) for (let i = 1; i < line.length; i++) {
  const a = new V(...line[i - 1]), b = new V(...line[i]), n = Math.max(1, Math.ceil(a.distanceTo(b) / 1.5));
  for (let k = 0; k <= n; k++) put(...a.clone().lerp(b, k / n).toArray());
}
const canvas = c.renderer.domElement, small = new OffscreenCanvas(W, H), ctx = small.getContext('2d', { willReadFrequently: true });
const grab = () => { p.render(); ctx.drawImage(canvas, 0, 0, W, H); return ctx.getImageData(0, 0, W, H).data; };
const compare = (eye, at) => {
  p.camera(eye, at); grab(); const some = grab(), again = grab(); // the second look says how much changes by itself
  const zone = g.zone; g.showZones(null); g.shownKey = ''; grab(); const all = grab(); g.showZones(zone); g.shownKey = '';
  if (!all.some((v, i) => i % 4 < 3 && v > 20)) black++;
  let changed = 0; for (let i = 0; i < all.length; i += 4) for (let k = 0; k < 3; k++) if (Math.abs(all[i + k] - some[i + k]) > 14 + Math.abs(again[i + k] - some[i + k]) * 2) { changed++; break; }
  return changed;
};
const drawn = () => { let list = ''; g.scene.traverseVisible((o) => { if (o.isMesh && o.layers.test(g.camera.layers)) list += o.id + ' '; }); return list; };
/** A difference that is gone at the second look, with the same meshes drawn, was something settling and not a missing room. */
const look = (eye, at) => {
  const before = drawn(), first = compare(eye, at); if (first <= 10) return first;
  g.showZones(g.zone); return drawn() === before ? compare(eye, at) : first;
};
const views = []; let black = 0;
// MOVE=1: instead, run every line both ways at 10 m/s and compare every tenth of a second, while doors open and rooms come
// into view. This is what would show a room arriving late.
if (globalThis.MOVE) {
  let late = 0;
  for (const line of Object.values(globalThis.PATHS ?? routes)) for (const way of [line, [...line].reverse()]) {
    p.pose(way[0], way[1]); p.clearRobots(); p.step(1.4);
    for (let i = 1; i < way.length; i++) {
      const a = new V(...way[i - 1]), b = new V(...way[i]), n = Math.max(1, Math.round(a.distanceTo(b) * 6));
      for (let k = 1; k <= n; k++) {
        const to = a.clone().lerp(b, k / n), ahead = b.clone().sub(a).setY(0).normalize().multiplyScalar(8).add(to); if (ahead.distanceTo(to) < 1) ahead.z -= 8;
        g.player.teleport(to, Math.atan2(-(ahead.x - to.x), -(ahead.z - to.z))); p.step(1 / 60); p.clearRobots(); // not pose: it waits for the room to settle
        if (k % 6) continue;
        const eye = [g.player.pos.x, g.player.pos.y + 1.62, g.player.pos.z], at = [ahead.x, to.y + 1.8, ahead.z];
        const before = drawn(); let changed = compare(eye, at); // no second look when the drawn rooms differ: that would be the late room
        if (changed > 10) { g.showZones(g.zone); if (drawn() === before) changed = compare(eye, at); }
        views.push({ changed, eye, at, zone: g.zone?.id });
        if (changed > 40 && late++ < (globalThis.SHOTS ?? 0)) {
          p.camera(eye, at); await shot(`late${late}-culled`); const zone = g.zone; g.showZones(null); g.shownKey = ''; p.camera(eye, at); await shot(`late${late}-whole`); g.showZones(zone); g.shownKey = '';
        }
      }
    }
  }
  eyes.clear();
}
for (const [x, y, z] of eyes.values()) {
  p.pose([x, y, z], [x, y + 1.6, z - 5]); p.clearRobots(); p.step(1.4); p.clearRobots();
  const eye = [g.player.pos.x, g.player.pos.y + 1.62, g.player.pos.z]; if (Math.hypot(eye[0] - x, eye[2] - z) > 1) continue; // pushed out of something
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4 + 0.2, at = [eye[0] + Math.sin(a) * 10, eye[1] + (k % 2 ? 2.5 : 0), eye[2] + Math.cos(a) * 10];
    views.push({ changed: look(eye, at), eye, at, zone: g.zone?.id, shown: g.shownKey });
  }
}
views.sort((a, b) => b.changed - a.changed);
for (const [i, v] of views.slice(0, globalThis.SHOTS ?? 0).entries()) {
  p.pose([v.eye[0], v.eye[1] - 1.62, v.eye[2]], v.at); p.clearRobots(); p.step(1.4); p.clearRobots();
  p.camera(v.eye, v.at); await shot(`${i}-culled`); const zone = g.zone; g.showZones(null); await shot(`${i}-whole`); g.showZones(zone);
}
p.camera();
const n = (l) => l.map((v) => +v.toFixed(1)).join(' ');
if (black > views.length / 4) throw new Error(`${black} of ${views.length} views are black: nothing was compared`);
return { views: views.length, differ: views.filter((v) => v.changed > 40).length, worst: views.filter((v, i) => v.changed > 10 && views.findIndex((w) => w.eye === v.eye) === i).slice(0, 14).map((v) => `${v.changed} px in ${v.zone} from ${n(v.eye)} to ${n(v.at)}`) };

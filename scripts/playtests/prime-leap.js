// Bulwark Prime against a player up on the atrium's walk: every beat of the leap, the way down and the punch from below, from
// outside and from the player's eye; then who it catches. Reports FAILED if it can't get at you from somewhere, or can't get down.
//   npm run -s playtest -- wake-cycle --hud --sheet --run scripts/playtests/prime-leap.js --out playtest-out/prime-leap
// -e 'globalThis.only="leap"' | "close" | "crash" | "dust" | "eye" | "punch" | "trials"; -e 'globalThis.FPS=30' for a denser strip
const pl = g.player, F = 1 / 60, only = globalThis.only, every = Math.round(60 / (globalThis.FPS ?? 12)), bad = [], out = {};
const LOOK = (at) => { const e = pl.eye(), d = at.clone().sub(e); pl.yaw = Math.atan2(-d.x, -d.z); pl.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z)); };
p.clearRobots(); c.give(); for (const k of g.canisters) if (!k.dead) { k.dead = true; k.mesh.removeFromParent(); }
g.script.hostilitiesHeld = () => false; g.flags.add('awake'); for (const w of g.waves) w.done = true; g.dropCanister = () => {};
function fight(at, from) {
  for (const e of g.enemies) if (!e.dead) e.destroy(); g.enemies.length = 0;
  pl.health = 100; pl.vel.set(0, 0, 0); p.pose(at, [from[0], 2.6, from[2]]); c.spawn('prime', ...from); const e = g.enemies.find((q) => q.type === 'prime'); e.alert(); g.hud.boss('BULWARK PRIME', 'B-7 SECURITY FRAME');
  return e;
}
const stage = (e) => e.high.act ? `${e.high.act.move} ${e.high.act.stage}` : e.high.perched ? 'perched' : 'walk';
async function film(e, tag, view, until, max = 9) {
  for (let i = 0; i < max * 60 && !until(); i++) {
    if (view) p.camera(...view(e)); else LOOK(e.chest);
    p.step(F); if (!e.high.act && !e.high.perched && !(tag === 'crash' && out.froze)) continue;
    if (i % every === 0) { p.render(); await shot(`${tag} ${stage(e)} ${(e.high.act?.t ?? 0).toFixed(2)}`); }
  }
  p.camera();
}
if (!only || only === 'leap') { const e = fight([18.4, 6, -81], [6, 0, -72]); pl.god = true; await film(e, 'side', (q) => [[4, 6.2, -94], [13.5, Math.max(3.4, q.pos.y * 0.6 + 3), -80]], () => e.high.act?.move === 'hop' && e.high.act.stage === 'land' && e.high.act.t > 0.8, 14); }
// the poses, close: beside it all the way, no shields in the way
if (only === 'close') {
  const e = fight([18.4, 6, -81], [6, 0, -72]); pl.god = true; for (const i of e.segs.keys()) e.segmentHit(i, { kind: 'bolt', amount: 999, dir: new V(0, 0, 1), point: e.chest });
  await film(e, '', (q) => { const r = new V(Math.cos(q.yaw), 0, -Math.sin(q.yaw)).multiplyScalar(-6.5).add(new V(0, 2.9, 0)).add(q.pos); if (globalThis.fixed ??= q.high.act?.move === 'hop' ? r : null) return [[9, 5.5, -88], [q.pos.x, q.pos.y + 2.5, q.pos.z]]; return [[...r], [q.pos.x, q.pos.y + 2.5, q.pos.z]]; }, () => e.high.act?.move === 'hop' && e.high.act.stage === 'land' && e.high.act.t > 0.9, 14);
}
// frozen as it goes over, from the hall floor's side
if (only === 'crash') {
  const e = fight([18.4, 6, -81], [6, 0, -72]); pl.god = true; let done = false;
  await film(e, 'crash', (q) => [[1.5, 3.2, -88], [12, Math.max(3, q.pos.y * 0.7 + 2.4), -78]], () => { const a = e.high.act; if (!done && a?.stage === 'air' && a.t > 0.5) { done = true; const k = g.addCanister(e.chest.clone().add(new V(-3, -1, 1)), false); k.drop = { v: 0, floorY: 0, age: 0, marker: new (Object.getPrototypeOf(Object.getPrototypeOf(g.scene)).constructor)() }; g.burstCanister(k); out.froze = e.frozen > 0; } if (done && !e.high.act) out.after = (out.after ?? 0) + 1; return (out.after ?? 0) > 70; }, 9);
  out.lost = e.lost; out.y = +e.pos.y.toFixed(1);
}
// the dust of his landing keeps to its own side of the rail and the wall (Chris saw it go straight through)
if (!only || only === 'dust') {
  const S = g.fx.smoke; p.pose([18.4, 6, -92], [18.2, 6, -85.5]); p.step(0.3); S.count = 0; g.fx.groundBlast(new V(18.15, 6.2, -85.5), 400, 11); let through = 0, seen = 0;
  for (let t = 0; t < 1.2; t += F) { S.update(F); for (let i = 0; i < S.count; i++) { if (S.alpha[i] < 0.02) continue; seen++; const x = S.pos[i * 3], r = S.size[i] / 2; if ((S.pos[i * 3 + 1] < 7 && x - r < 16.8) || x + r > 20.4) through++; } }
  S.count = 0; out.dustThrough = +(through / seen).toFixed(3); if (through / seen > 0.05) bad.push(`dust through the walls: ${through} of ${seen}`);
}
if (!only || only === 'eye') { const e = fight([18.4, 6, -81], [6, 0, -72]); pl.god = false; await film(e, 'eye', null, () => e.high.act?.move === 'hop' && e.high.act.stage === 'land', 14); }
if (!only || only === 'punch') { const e = fight([18.4, 6, -90.5], [17.6, 0, -90]); pl.god = true; globalThis.struck = false; await film(e, 'punch', (q) => globalThis.front ? [[19.4, 3.4, -84.5], [18, 3.6, -90.3]] : [[11.2, 2.4, -95.5], [17.6, 3.6, -90.3]], () => stage(e) === 'walk' && e.high.wait > 0 && e.high.act === null && e.cooldown > 0.1 && globalThis.struck, 4); }
if (!only || only === 'trials') {
  // the walk all the way round, standing still, running one way, and turning back when the ring locks
  const spots = globalThis.SPOTS ?? [[18.4, 6, -81], [18.4, 6, -68], [18.4, 6, -94], [-18.4, 6, -81], [-18.4, 6, -92], [0, 6, -62.5], [8, 6, -62.5], [0, 6, -99.5], [-9, 6, -99.5]];
  for (const way of globalThis.WAYS ?? ['stand', 'run', 'dodge']) {
    const r = { hits: 0, leaps: 0, punches: 0, hurt: 0, slowest: 0, each: [] };
    for (const at of spots) {
      const e = fight(at, [0, 0, -66]); let acted = 0, seen = null, t = 0; const had = r.hits; const dmg = pl.damage; pl.damage = (n) => { r.hits++; r.hurt += n; };
      const side = Math.abs(at[0]) > 15, dir = new V(side ? 0 : 1, 0, side ? 1 : 0); let sign = 1;
      for (; t < 14; t += F) {
        const a = e.high.act; if (a && a !== seen && a.move !== 'hop') { seen = a; acted ||= t; r[a.move === 'leap' ? 'leaps' : 'punches']++; }
        const up = pl.pos.y > 5; if (acted && t > acted + 3.5) break;
        if (way !== 'stand' && up) {
          const reach = side ? pl.pos.z + 81 : pl.pos.x; if (Math.abs(reach) > 11) sign = -Math.sign(reach); else if (way === 'dodge' && a?.locked && !a.turned) { a.turned = true; sign = -sign; }
          pl.yaw = Math.atan2(-dir.x * sign, -dir.z * sign); pl.pitch = 0; p.step(F, { keys: ['KeyW'] });
        } else { LOOK(e.chest); p.step(F); }
      }
      pl.damage = dmg; r.each.push(`${at[0]},${at[2]}: ${acted.toFixed(1)} s${r.hits > had ? ' hit' : ''}`); if (!acted) { bad.push(`${way}: never came for a player at ${at}`); continue; }
      r.slowest = Math.max(r.slowest, +acted.toFixed(1));
      for (t = 0; t < 8 && (e.high.act || e.high.perched); t += F) p.step(F);
      if (e.pos.y > 3 || !Number.isFinite(e.pos.y)) bad.push(`${way}: stuck up there at ${e.pos.toArray().map((q) => q.toFixed(1))}`);
      const was = e.pos.clone(); pl.god = true; p.pose([was.x > 0 ? -4 : 4, 0, -70], [was.x, 2, was.z]); p.step(3); if (e.pos.distanceTo(was) < 0.6) bad.push(`${way}: can't walk after coming down at ${was.toArray().map((q) => q.toFixed(1))}`); pl.god = false;
    }
    out[way] = r;
  }
}
return bad.length ? { FAILED: bad, ...out } : out;

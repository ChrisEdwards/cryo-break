// Bulwark Prime, layer by layer: pictures of every beat from the player's eye, then the fight timed three ways (wrench,
// guns alone, coolant). Reports FAILED if a phase is skipped, a freeze comes unearned, or the throw hurts or leaves you out of reach.
//   npm run -s playtest -- wake-cycle --hud --sheet --run scripts/playtests/prime.js --out playtest-out/prime
// -e 'globalThis.only="pictures"' (or "trials")
const pl = g.player, W = g.weapons, FRAME = 1 / 60, only = globalThis.only, bad = [], out = {};
const check = (ok, what) => { if (!ok) bad.push(what); };
const LOOK = (at) => { const e = pl.eye(), d = at.clone().sub(e); pl.yaw = Math.atan2(-d.x, -d.z); pl.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z)); };
p.clearRobots(); c.give(); for (const k of g.canisters) if (!k.dead) { k.dead = true; k.mesh.removeFromParent(); }
g.script.hostilitiesHeld = () => false; g.flags.add('awake'); for (const w of g.waves) w.done = true;
const phases = []; const told = g.onBossPhase.bind(g); g.onBossPhase = (e, n) => { phases.push(n); told(e, n); };
const drop = g.dropCanister.bind(g);
function arena(at = [0, 0, -66], from = [0, 0, -73.5]) {
  for (const e of g.enemies) if (!e.dead) e.destroy(); g.enemies.length = 0; phases.length = 0;
  pl.health = 100; pl.god = false; p.pose(from, [at[0], 2.6, at[2]]);
  c.spawn('prime', ...at); const e = g.enemies.find((q) => q.type === 'prime'); e.alert(); g.hud.boss('BULWARK PRIME', 'B-7 SECURITY FRAME'); p.step(0.3); return e;
}
const hit = (e, kind, amount) => { const dir = e.chest.clone().sub(pl.eye()).normalize(), cold = kind === 'charged' && e.takesCold; e.damage({ kind, amount, dir, point: e.chest.clone().addScaledVector(dir, -1.3) }); if (cold && !e.dead) e.freeze(); };
const shoot = async (name, e) => { if (e) LOOK(e.chest.clone().setY(e.pos.y + 2.9)); p.step(FRAME); p.render(); await shot(name); };

if (only !== 'trials') {
  g.dropCanister = () => {};
  let e = arena(); pl.god = true;
  await shoot('plated', e);
  hit(e, 'charged', 80); check(e.segs.filter((s) => s.hp > 0).length === 2 && e.frozen <= 0, 'a charged hit should cost one segment and not freeze'); p.step(0.05); await shoot('segment smashed', e);
  hit(e, 'charged', 80); hit(e, 'charged', 80); check(!e.shieldsUp && e.frozen <= 0, 'the last segment must not freeze it too');
  for (const [layer, name] of [[1, 'first'], [2, 'second']]) {
    e.warp(new V(0, 0, -66)); p.pose([0, 0, -70.2], [0, 2.6, -66]); p.step(0.1);
    hit(e, 'charged', 80); check(e.frozen > 0, `${name} freeze`); p.step(0.45); await shoot(`${name} freeze`, e);
    const hp = e.hp / e.maxHp, health = pl.health, at = pl.pos.clone(); hit(e, 'melee', 40);
    check(e.lost === layer, `${name} shatter`); check(phases.at(-1) === layer + 1, `phase ${layer + 1}`);
    hit(e, 'charged', 80); check(e.frozen <= 0, 'refrozen while it reels');
    for (const t of [0.05, 0.12, 0.2]) { p.step(t); await shoot(`${name} +${t}`, e); }
    const path = []; for (let i = 0; i < 90 && !(i > 5 && pl.grounded); i++) { p.step(FRAME); path.push(pl.pos.y); }
    out[name] = { took: +(hp - e.hp / e.maxHp).toFixed(3), thrown: +pl.pos.distanceTo(at).toFixed(1), high: +(Math.max(0, ...path) - at.y).toFixed(1), hurt: health - pl.health };
    check(out[name].thrown > 4 && out[name].thrown < 11, `thrown ${out[name].thrown} m`); check(out[name].hurt === 0, 'the throw hurt');
    await shoot(`${name}: gets its feet`, e);
    let rushed = 0, t = 0; for (; t < 4 && !rushed; t += FRAME) { p.step(FRAME); if (e.mode === 'charge') rushed = t; } out[name].rushAfter = +rushed.toFixed(2); check(rushed > 0, `${name}: no rush`);
    p.step(0.12); await shoot(`${name}: the rush`, e);
    for (t = 0; t < 8 && !e.takesCold; t += FRAME) p.step(FRAME); out[name].coldAgainAfter = +t.toFixed(2);
    e.warp(new V(0, 0, -66)); e.mode = 'walk'; p.pose([2.4, 0, -71.5], [0, 2.6, -66]); p.step(0.2); await shoot(layer === 1 ? 'stripped' : 'bare', e);
    p.camera([2.6, 3.4, -69.8], [0, 3.3, -66]); p.render(); await shot(layer === 1 ? 'stripped, close' : 'bare, close'); p.camera();
  }
  hit(e, 'charged', 80); p.step(0.5); await shoot('last freeze', e); hit(e, 'melee', 40); check(e.dead, 'the third shatter kills'); p.step(0.1); p.render(); await shot('dead');
  // a canister, through the shields
  e = arena(); pl.god = true; const k = g.addCanister(new V(e.pos.x + 2.4, 0.6, e.pos.z - 1.5), false); g.burstCanister(k); check(e.frozen > 0 && e.shieldsUp, 'a canister freezes through the shields'); p.step(0.4); await shoot('canister, shields up', e);
  g.time.slowmo = 0;
}
if (only !== 'pictures') {
  // Each trial circles it at gun or wrench range and dodges as a fair player would.
  const RATE = { pulse: 0.12 };
  for (const way of ['wrench', 'guns', 'coolant']) {
    const e = arena(undefined, [0, 0, -72.5]); const from = g.time.now; let charge = 0, drops = 0, last = 0; g.dropCanister = drop;
    pl.maxed = true; let hurt = 0; const dmg = pl.damage.bind(pl); pl.damage = (n, f) => { hurt += n * g.diff.dmg; }; const marks = [];
    let lost = 0, t = 0;
    for (; t < 240 && !e.dead; t += FRAME) {
      for (const q of g.enemies) if (q !== e && !q.dead) q.destroy();
      const d = Math.hypot(pl.pos.x - e.pos.x, pl.pos.z - e.pos.z), want = way === 'wrench' ? 3.4 : 11;
      LOOK(e.chest); const keys = [d > want + 0.6 ? 'KeyW' : d < want - 0.8 ? 'KeyS' : null, Math.floor(t / 2.5) % 2 ? 'KeyA' : 'KeyD'].filter(Boolean);
      const threat = e.mode === 'charge' || e.slamWind > 0.5 || (e.ring && Math.abs(d - e.ringR) < 3); if (threat) keys.push('Space');
      if (way === 'wrench') { charge += FRAME; if (d < 4.2 && charge > (e.frozen > 0 ? 0.45 : 1.5) && t - last > 0.45) { hit(e, e.frozen > 0 ? 'melee' : 'charged', e.frozen > 0 ? 40 : 80); charge = 0; last = t; } }
      else if (t - last > RATE.pulse && Math.floor(t) % 5 < 4) { last = t; const s = e.segs.findIndex((q) => q.hp > 0); if (s >= 0 && Math.random() < 0.6) e.segmentHit(s, { kind: 'bolt', amount: 11, point: e.chest.clone(), dir: new V(0, 0, 1) }); else hit(e, 'bolt', 11); }
      if (way === 'coolant' && e.frozen <= 0 && e.reel <= 0 && t > 6 + drops * 14) { drops++; g.burstCanister(g.addCanister(new V(e.pos.x + 2, e.pos.y + 0.6, e.pos.z), false)); }
      if (e.lost !== lost) { lost = e.lost; marks.push(+t.toFixed(1)); }
      p.step(FRAME, { keys });
    }
    pl.damage = dmg; out[way] = { seconds: +t.toFixed(1), layersAt: marks, hurt: Math.round(hurt), phases: [...phases] }; check(e.dead, `${way}: not dead in 240 s`); check(phases.join() === '2,3', `${way}: phases ${phases}`);
  }
}
return bad.length ? { FAILED: bad, ...out } : out;

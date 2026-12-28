// npm run playtest -- <hydroponics|wake-cycle|foundry-refit|climb-course> --sheet --size 640x360 --run scripts/playtests/hands.js
// The player's hands on everything they hold in that level, at a few moments of each motion, from the player's eye.
// -e 'globalThis.USES=["shaft","drain"]' picks uses; -e 'globalThis.CLOSE=true' adds the same frame seen along the bar,
// from the thumb's side: the hands are put into the world where they really are, so gaps and overlaps show.
// Returns the range each joint went through in each use, in degrees.
const { ladders, handGear } = g.level, hands = g.weapons.hands, eye = 1.62, most = {};
let using = '';
const note = (j, v) => { const k = `${using} ${j}`; most[k] ??= [Infinity, -Infinity]; most[k] = [Math.min(most[k][0], Math.round(v * 57.3)), Math.max(most[k][1], Math.round(v * 57.3))]; };
const snap = async (name) => {
  await shot(name);
  for (const { joints, fingers } of (hands.posed ?? [])) {
    for (const k in joints) note(`wrist ${k}`, joints[k]);
    fingers.fingers.forEach((f) => f.bends.forEach((b, i) => note(['mcp', 'pip', 'dip'][i], b))); fingers.thumb.bends.forEach((b, i) => note(`thumb ${i}`, b));
  }
  if (!globalThis.CLOSE) return;
  const rig = g.camera.clone(false); rig.clear(); rig.matrixAutoUpdate = false; rig.matrix.copy(hands.toWorld(g.camera)); rig.matrixWorldNeedsUpdate = true;
  g.scene.add(rig);
  for (const h of (hands.posed ?? [])) {
    if (h.pose.close < 0.02 && globalThis.CLOSE !== 'all') continue;
    const back = h.root.parent; rig.add(h.root); rig.updateMatrixWorld(true);
    const at = h.pose.socket.clone().applyMatrix4(rig.matrix), along = h.pose.axis.clone().multiplyScalar(-h.side).transformDirection(rig.matrix);
    const back3 = new V(0, 0, 1).applyQuaternion(h.hand.quaternion).transformDirection(rig.matrix);
    p.camera(at.clone().addScaledVector(along, 0.36).addScaledVector(back3, 0.16).toArray(), at.toArray());
    await shot(`${name} · ${h.side > 0 ? 'right' : 'left'}, along the bar`);
    p.camera(); back.add(h.root);
  }
  rig.removeFromParent();
};
const climb = (i, name) => ({ name, run: async (snap) => {
  const l = ladders[i], stand = l.base.clone().addScaledVector(l.out, 0.75), up = l.base.clone().setY(l.base.y + eye + 0.5);
  p.pose(stand.toArray(), up.toArray());
  p.step(0.35, { keys: ['KeyW'] }); await snap('on');
  if (globalThis.BRIEF) return;
  p.step(0.12, { keys: ['KeyW'] }); await snap('up');
  p.step(0.07, { keys: ['KeyW'] }); await snap('reach');
  g.player.pitch = -0.7; p.step(0.2, { keys: ['KeyS'] }); await snap('down');
  g.player.pitch = 0.1; p.step(1 / 60, { keys: ['KeyW'] }); await snap('level');
  for (let n = 0; n < 900 && g.player.climb.active && g.player.pos.y < l.top.y - 0.6; n++) p.step(1 / 60, { keys: ['KeyW'] });
  g.player.pitch = -0.75; p.step(0.03, { keys: ['KeyW'] }); await snap('near the top');
  p.step(0.08, { keys: ['KeyW'] }); await snap('top');
  p.step(0.12, { keys: ['KeyW'] }); await snap('off');
} });
// drop onto the floor in front of it first, then look at it from there
const stand = ({ pos, yaw }, away = 0.78) => {
  p.pose([pos[0] + Math.sin(yaw) * away, pos[1] - 1.1, pos[2] + Math.cos(yaw) * away], pos); p.step(0.4);
  p.pose(g.player.pos.toArray(), [pos[0], pos[1] + 0.12, pos[2]]);
};
const work = (signal, name, at) => ({ name, run: async (snap) => {
  stand(handGear.find((h) => h.signal === signal));
  let t = 0;
  for (const s of at) { p.step(s - t, { keys: ['KeyE'] }); t = s; await snap(`${s}s`); }
  p.step(0.1); await snap('letting go');
} });
// one tap, then hands off the keys: the slap sees itself through
const press = (signal, name) => ({ name, run: async (snap) => {
  const gear = handGear.find((h) => h.signal === signal), { pos, yaw } = gear;
  const away = globalThis.AWAY ?? 0.75, x = pos[0] + Math.sin(yaw) * away, z = pos[2] + Math.cos(yaw) * away;
  for (const f of ['titan_dead', 'purge_done']) g.flags.add(f);
  p.pose([x, pos[1] - 1.05, z], pos); p.step(0.4); p.pose(g.player.pos.toArray(), [pos[0], pos[1] + 0.12, pos[2]]); p.step(0.2);
  await snap('before');
  p.step(1 / 60, { keys: ['KeyE'] });
  let t = 1 / 60, hit = 0;
  for (const s of globalThis.AT ?? [0.1, 0.2, 0.26, 0.31, 0.36, 0.42, 0.52, 0.62]) {
    for (; t < s - 1e-4; t += 1 / 60) { p.step(1 / 60); if (!hit && g.flags.has(signal)) hit = t; }
    await snap(`${s}s`);
  }
  most[`wrist ${name} pressed at`] = [hit.toFixed(2)];
} });
const mantle = (from, at, yaw) => ({ name: 'mantle', run: async (snap) => {
  p.pose(from, at, yaw); g.player.pitch = -0.35;
  p.step(0.02, { keys: ['KeyW', 'Space'] });
  for (let n = 0; n < 40 && !g.player.mantle; n++) p.step(1 / 60, { keys: ['KeyW'] });
  for (const s of [0.04, 0.06, 0.05]) { p.step(s, { keys: ['KeyW'] }); await snap(`${s}`); }
} });
const valve = [0.18, 0.5, 0.9, 1.2, 1.5, 1.8, 2.2, 2.5], lever = [0.08, 0.16, 0.3, 0.42];
const uses = {
  'wake-cycle': () => [work('crane_drive', 'crane-lever', lever), press('exit', 'lift-button')],
  'foundry-refit': () => [...ladders.map((_, i) => climb(i, 'repair-' + (i + 1))), press('freight_go', 'lift-button')],
  foundry: () => [press('exit', 'lift-button')],
  'climb-course': () => {
    // nothing in the game has a crank yet: hang one beside the lever
    const crank = { kind: 'crank', pos: [2.6, 11.05, -7.4], yaw: 0, label: 'CRANK', signal: 'crank' };
    g.handGear.add(crank, g.mats); handGear.push(crank);
    return [work('manual_bypass', 'lever', lever), work('crank', 'crank', [0.2, 0.4, 0.6, 0.8]), climb(1, 'iced'), mantle([3.7, 0, 3.3], [3.7, 1.6, 1.2])];
  },
  hydroponics: () => {
    const { handGear: gear } = g; gear.lock = () => {}; gear.locks.clear(); // the top hatch is locked until its fight is won
    return [climb(0, 'shaft'), climb(2, 'garden'), climb(4, 'bore'), climb(5, 'last'), work('quarantine-manual-release', 'gate-lever', lever),
      ...['supply', 'drain', 'top-hatch-open'].map((s) => work(handGear.find((h) => h.signal.includes(s)).signal, s, valve))];
  },
}[g.def.id]();
p.clearRobots(); g.emit('cold_clear');
for (const { name, run } of uses) if (!globalThis.USES || USES.includes(name)) { using = name; await run((moment) => snap(`${name} ${moment}`)); }
return Object.entries(most).filter(([k]) => /wrist/.test(k) || globalThis.JOINTS).map(([k, v]) => `${k} ${v.join('..')}`).join(' | ');

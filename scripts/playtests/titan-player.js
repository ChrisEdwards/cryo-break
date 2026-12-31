// Shared between the boss shortcut and a continuous run with the real carried loadout.
export async function fightTitan({ g, p, V, shot }) {
  const id = globalThis.trial ?? 1,
    pl = g.player,
    w = g.weapons;
  let seed = id * 271;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  const boss = g.script.titan;
  if (!boss || g.difficulty !== 'veteran') throw Error('Expected Veteran and a live Titan');
  const route = [
    [-72, -48, 'pad'],
    [-81, -42, 'jump'],
    [-75, -39],
    [-73, -30],
    [-71, -18],
    [-69, -12],
    [-67, -2],
    [-60, 0],
    [-52, 1, 'jump'],
    [-52, -8],
    [-52, -18, 'jump'],
    [-42, -23],
    [-32, -22],
    [-31, -30],
    [-28, -38, 'pad'],
    [-29, -40, 'jump'],
    [-36, -48],
    [-45, -51],
    [-54, -51],
    [-65, -46],
  ];
  const angle = (x) => Math.atan2(Math.sin(x), Math.cos(x));
  const round = (x) => Math.round(x * 10) / 10;
  let target = 0,
    elapsed = 0,
    hold = 0,
    attempt = 0,
    old = '',
    attack = '',
    delay = 0,
    ex = 0,
    ey = 0,
    dodge = false,
    half,
    lap = 0;
  const height = { pit: 0, ring: 0, walk: 0, deck: 0, air: 0 },
    attacks = {},
    reach = {}, // how far off the Titan was when each attack hurt: a hit from across the room reads as a bug
    history = [],
    trace = [];
  const orig = pl.damage.bind(pl);
  pl.damage = (a, from) => {
    orig(a, from);
    if (attack) attacks[attack][1]++;
    reach[attack] = Math.max(reach[attack] ?? 0, round(Math.hypot(boss.pos.x - pl.pos.x, boss.pos.z - pl.pos.z)));
  };
  const hot = globalThis.style === 'hot',
    cold = globalThis.cold ?? true,
    clumsy = globalThis.clumsy ?? false; // clumsy: twice the aim error, dodges 4 in 10, slower on the trigger
  const human = !!globalThis.human,
    wrenchOnly = !!globalThis.wrenchOnly; // freeze it with the charged wrench and nothing else: is that the quick way round the gun?
  let contacts = 0,
    sawIce = false,
    badAim = 0;
  const chill = boss.quenchHit.bind(boss);
  boss.quenchHit = (amount) => {
    contacts++;
    chill(amount);
  };
  const strikes = [];
  let shots = 0,
    held = w.coolant,
    heals = 0,
    health0 = pl.health;
  let peak = 0,
    high = null,
    cryo0 = g.stats.cryo,
    dry = 0;
  const dt = 0.1;
  for (let frame = 0; frame < (hot ? 3000 : 1900) && !boss.dead && !pl.dead; frame++) {
    elapsed += dt;
    if (globalThis.film && frame % 30 === 0) await shot('fight-' + String(frame / 10).padStart(3, '0'));
    peak = Math.max(peak, g.stationHeat.level);
    if (high === null && g.stationHeat.reinforcementBandReached) high = round(elapsed);
    if (cold && !w.coolant) dry += dt;
    if (boss.plateGone && !half) half = round(elapsed);
    const pos = pl.pos;
    const band = !pl.grounded ? 'air' : pos.y > 4 ? 'deck' : pos.y > 1 ? 'walk' : pos.y < -1 ? 'pit' : 'ring';
    height[band] += dt;
    if (frame % 100 === 0)
      trace.push([frame / 10, target, ...pos.toArray().map(Math.round), Math.round(boss.hp), pl.health, w.cells]);
    if (old !== boss.mode) {
      old = boss.mode;
      if (['charge', 'sweep', 'stomp'].includes(old)) strikes.push([g.stats.cryo - cryo0, old, round(elapsed)]);
      if (old.endsWith('Wind')) {
        attack =
          old === 'sweepWind'
            ? pos.y > 1
              ? 'high'
              : pos.y < -1
                ? 'low'
                : 'grab'
            : old === 'chargeWind' && boss.above
              ? 'ram'
              : old.slice(0, -4);
        (attacks[attack] ??= [0, 0])[0]++;
        delay = elapsed + (human ? 0.65 : 0.25) + random() * 0.16;
        dodge = random() < (human ? 0.25 : clumsy ? 0.4 : 0.72);
      }
    }
    const [x, z, action] = route[target],
      dx = x - pos.x,
      dz = z - pos.z,
      dist = Math.hypot(dx, dz);
    const keys = [];
    attempt += dt;
    if ((dist < (action === 'pad' ? 1 : 2) || attempt > 4) && !hold)
      hold = elapsed + (action === 'pad' ? 0.1 : 1.2 + random() * 1.7);
    if (hold && elapsed >= hold) {
      if (action === 'jump') {
        keys.push('Space');
      }
      target = (target + 1) % route.length;
      if (!target) lap++;
      hold = attempt = 0;
    }
    // With no freeze, shoot below the plate until it breaks, then follow the exposed core.
    history.push(hot ? (boss.plateGone ? boss.rig.core.getWorldPosition(new V()) : boss.chest)
      : boss.chest.add(new V(0, 1.35, 0)));
    const aim = history[Math.max(0, frame - (human && !hot ? 6 : 3))].clone().sub(pl.eye());
    if (frame % 5 === 0) {
      if (human) sawIce = boss.frozen > 0;
      ex = (random() - 0.5) * (clumsy ? 0.36 : 0.16);
      ey = (random() - 0.5) * (clumsy ? 0.24 : 0.11);
    }
    const turn = (a) => Math.max(-0.36, Math.min(0.36, a * 0.66));
    const miss = angle(Math.atan2(-aim.x, -aim.z) - pl.yaw);
    pl.yaw += turn(miss + ex + badAim);
    pl.pitch += turn(Math.atan2(aim.y, Math.hypot(aim.x, aim.z)) - pl.pitch + ey);
    const f = (-Math.sin(pl.yaw) * dx - Math.cos(pl.yaw) * dz) / dist,
      r = (Math.cos(pl.yaw) * dx - Math.sin(pl.yaw) * dz) / dist;
    if (!hold && !pl.launched) {
      if (Math.abs(f) > 0.39) keys.push(f > 0 ? 'KeyW' : 'KeyS');
      if (Math.abs(r) > 0.39) keys.push(r > 0 ? 'KeyD' : 'KeyA');
    }
    if (attempt > 1.9 && !hold && frame % 10 === 0) keys.push('Space');
    if (human && dodge && elapsed > delay) {
      keys.push(random() < 0.5 ? 'Space' : 'KeyD');
      dodge = false;
    }
    if (!human && dodge && elapsed > delay) {
      if (boss.mode === 'sweepWind' || boss.mode === 'chargeWind') {
        keys.splice(0, keys.length, 'KeyD');
      }
      if (
        ((boss.mode === 'stomp' || boss.mode === 'stompWind') &&
          boss.mt - (boss.mode === 'stompWind' ? 0.9 : 0) > Math.hypot(aim.x, aim.z) / 14 - 0.4) ||
        (attack === 'ram' && boss.mode === 'charge' && boss.runTime - boss.mt < 0.3)
      ) {
        keys.push('Space');
        dodge = false;
      }
    }
    // Freeze it whenever it is in reach, then hit it with something hard. Otherwise plink.
    const near = Math.hypot(boss.pos.x - pos.x, boss.pos.z - pos.z);
    const ice = cold && (human ? sawIce : boss.frozen > 0),
      spray = cold && !ice && !wrenchOnly && w.coolant > 0 && near < 17;
    const melee = hot ? false : wrenchOnly ? near < 9 : human && (near < 5 || (w.current === 'wrench' && near < 6) || (!w.coolant && !ice && near < 8));
    const gun = melee
      ? 'wrench'
      : ice
        ? w.lanceAmmo && globalThis.style !== 'cold'
          ? 'lance'
          : near < 3.6
            ? 'wrench'
            : 'pulse'
        : spray && w.reload.ready // while it loads, another gun
          ? 'quench'
          : !cold && (hot || elapsed < 8) && w.lanceAmmo
            ? 'lance'
            : !cold && aim.length() < (hot ? 16 : 13) && w.cells >= 4
              ? 'scatter'
              : 'pulse';
    if (w.current !== gun) w.select(gun);
    const close =
      cold &&
      !boss.mode.startsWith('charge') &&
      !boss.mode.startsWith('stomp') &&
      (ice ? !w.lanceAmmo : spray && near > 13);
    if (melee) {
      keys.length = 0;
      if (near > 2.8) keys.push('KeyW');
    } else if (close) {
      keys.length = 0;
      keys.push('KeyW');
    }
    // Break off the lap for ammunition in sight. Don't run into the wheel for a distant pickup.
    const seekCells = hot && w.cells < 55;
    const flask =
      seekCells || (!melee && cold && w.coolant < 3 && !ice)
        ? g.pickups
            .filter((q) => q.kind === (seekCells ? 'cells' : 'coolant') && !q.taken && q.pos.y < 2 && q.pos.y > 0 &&
              (!seekCells || g.physics.los(pl.eye(), q.pos)))
            .sort((a, b) => a.pos.distanceTo(pos) - b.pos.distanceTo(pos))[0]
        : null;
    if (flask && !keys.includes('Space')) {
      const fx = flask.pos.x - pos.x,
        fz = flask.pos.z - pos.z,
        fd = Math.hypot(fx, fz);
      const ff = (-Math.sin(pl.yaw) * fx - Math.cos(pl.yaw) * fz) / fd,
        fr = (Math.cos(pl.yaw) * fx - Math.sin(pl.yaw) * fz) / fd;
      keys.length = 0;
      if (Math.abs(ff) > 0.39) keys.push(ff > 0 ? 'KeyW' : 'KeyS');
      if (Math.abs(fr) > 0.39) keys.push(fr > 0 ? 'KeyD' : 'KeyA');
    }
    const fire =
      melee
        ? !w.wind.ready || near > 3.8
        : human && spray
          ? elapsed > 1.8 && frame % 13 < 4
          : elapsed > 0.65 &&
            (gun === 'quench'
              ? Math.abs(miss) < (clumsy ? 0.35 : 0.2) && (!clumsy || frame % 20 < 8)
              : gun === 'wrench'
                ? frame % 6 < 2
                : Math.abs(miss) < (hot ? 0.13 : 0.23) && (hot || frame % 20 < 12) && w.heat < 0.9) &&
            g.physics.los(pl.eye(), boss.chest);
    health0 = pl.health;
    held = w.coolant;
    p.step(dt, { keys, fire });
    if (w.coolant < held) {
      shots++;
      if (human) badAim = (shots + id) % 3 === 0 ? 0.85 : 0;
    }
    if (gun !== 'quench') badAim = 0;
    if (pl.health > health0 + 2) heals++;
  }
  for (const k in height) height[k] = round(height[k]);
  return {
    human,
    strikes,
    contacts,
    remaining: w.coolant,
    cold,
    shots,
    heals,
    health: Math.round(pl.health),
    heat: round(g.stationHeat.level * 10) / 10,
    peak: Math.round(peak * 100) / 100,
    high,
    shattered: g.stats.cryo - cryo0,
    dry: round(dry),
    lance: w.lanceAmmo,
    dead: pl.dead,
    left: Math.round(boss.hp),
    id,
    win: boss.dead,
    time: round(elapsed),
    half,
    damage: g.stats.damageTaken,
    height,
    attacks,
    reach,
    lap,
    trace,
  };
}

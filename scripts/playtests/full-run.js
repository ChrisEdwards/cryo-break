// The whole level in one go, from the stranded lift to the report: no teleports, no refills, no story events sent by hand.
// The player has a reaction time, a turn speed and some aim error, spends real cells, takes real damage, and dies.
// npm run playtest -- hydroponics --intro --hud --timeout 1500 --out /tmp/pumps -e '(await import("/scripts/playtests/full-run.js")).play({ c, p, V, shot }, { order: "pumps" })'
//   order: "pumps" | "coils"   the way round the ring
//   restarts: true             dies and restarts the checkpoint at every stage, and checks what comes back
//   poor: true                 no cells to start with, and no Scatter-Blaster
//   seed: 2                    another roll of the dice
//   join: true                 follow Continue and photograph both sides of the main (omit --hud, use --size 1280x720)
//   quick: true                a player who knows the level: never stops, and aims well. Otherwise one seeing it for the first time
//   to: "In the hall"          stop at this stage (the names passed to stage() below)
const L = '/src/levels/hydroponics/';
const [Y, N, NL, W, J, A, C, G, P, R, H, Z, NAV, TN, TR, PS, { HATCH_X, HATCH_Z }] = await Promise.all([
  'layout', 'nursery', 'nursery-layout', 'tower-layout', 'jacket-layout', 'archive-layout', 'coil-layout', 'gallery-layout', 'pump-layout', 'ring-valves',
  'heart-layout', 'riser-layout', 'ground-navigation', 'tower-navigation', 'tower-return', 'pump-script'].map((f) => import(`${L}${f}.ts`))
  .concat(import('/src/levels/shared/liftcar.ts')));
const { SERVICE_SILL } = await import('/src/levels/shared/spire-shaft.ts');
const { T } = await import('/src/tuning.ts');
const { routes: WALKS } = await (await fetch(`${L}playtest.json`)).json();

const FRAME = 1 / 60, round = (n, d = 1) => +n.toFixed(d);
const check = (ok, message) => { if (!ok) throw new Error(message); };
const deck = (x, z) => [x, W.TENDING_DECK, z], floor = (x, z) => [x, W.HALL_FLOOR, z];

/** Seconds each recorded line runs, so the replay waits for a voice as a player does. */
async function clipLengths() {
  const { lines } = await (await fetch('/voice/manifest.json')).json(), audio = new OfflineAudioContext(1, 1, 44100), out = new Map();
  await Promise.all(Object.values(lines).map(async ({ who, text, file }) => {
    const bytes = await (await fetch(`/voice/${file}`)).arrayBuffer();
    out.set(`${who}|${text}`, (await audio.decodeAudioData(bytes)).duration);
  }));
  return out;
}

/** The ways through the opening rooms, which have no robots' routes of their own. */
const OPENING = [
  [[6.4, SERVICE_SILL, -103.4], [10.6, SERVICE_SILL, -103.55], [12.1, SERVICE_SILL, -102], [12.1, SERVICE_SILL, -97], [10.1, SERVICE_SILL, -97.02],
    [0.2, Y.LOBBY_FLOOR, -97.02], [-0.9, Y.LOBBY_FLOOR, -94.2], [3, Y.LOBBY_FLOOR, -92.7], [12, Y.LOBBY_FLOOR, -92], [12.35, Y.LOBBY_FLOOR, -91], [15.5, Y.LOBBY_FLOOR, Y.TRANSFER_Z]],
  [[12, Y.LOBBY_FLOOR, -92], [15.5, Y.LOBBY_FLOOR, Y.TRANSFER_Z], [18.6, Y.LOBBY_FLOOR, -92.8], [24, Y.LOBBY_FLOOR, -91.6], [25.6, Y.LOBBY_FLOOR, -91.6], [29, Y.LOBBY_FLOOR, Y.GATE_Z], [31.1, Y.NURSERY_SILL, Y.NURSERY_Z]],
  [[31.1, Y.NURSERY_SILL, Y.NURSERY_Z], NL.NURSERY_ROUTES[0][0]],
  ...NL.NURSERY_ROUTES,
  [NL.nurseryPoint(17.25, NL.LANE, 2.98), NL.nurseryPoint(18.3, NL.LANE, 2.98), [57.45, W.HALL_FLOOR, -87.22], [57.45, W.HALL_FLOOR, -99.4], [72.6, W.HALL_FLOOR, -99.4]],
];

const STOP = new Error('Reached the stage asked for');

export async function play({ c, p, V, shot }, { order = 'pumps', seed = 1, restarts = false, poor = false, shots = false, join = false, quick = false, to = null } = {}) {
  const clips = await clipLengths(), game = c.game, { player } = game, w = game.weapons, flags = game.flags;
  let dice = seed * 7919;
  Math.random = () => { dice = (dice + 0x6d2b79f5) | 0; let t = Math.imul(dice ^ (dice >>> 15), 1 | dice); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  // Eyes and hands: seconds to notice, radians a second, how far off the aim drifts, and how far round the player sees.
  const SKILL = quick ? { react: 0.22, turn: 7, pull: 0.22, off: 0.085, view: Math.PI } : { react: 0.38, turn: 4.4, pull: 0.13, off: 0.15, view: 0.95 };
  const now = () => game.time.now, zone = () => game.zone?.id;
  const here = () => `${player.pos.toArray().map((n) => round(n))} in ${zone()}`;

  // ---- What the run writes down.
  const lines = [], queued = new Map(), rooms = [], stages = [], lulls = [], fights = [], problems = [];
  let began = 0, finished = 0, speakingUntil = 0, lull = 0, dry = 0, spent = 0, lastCells = 0, lowest = 100, frames = 0;
  const { sink } = game.dialogue, { start, end } = sink, say = game.dialogue.say.bind(game.dialogue);
  let current;
  game.dialogue.say = (who, text, opts) => { const ok = say(who, text, opts); if (ok) queued.set(text, { at: now() + (opts?.after ?? 0), zone: zone() }); return ok; };
  sink.start = (line) => {
    start(line);
    const asked = queued.get(line.text); queued.delete(line.text);
    const length = clips.get(`${line.who}|${line.text}`);
    if (!length) problems.push(`No recording: ${line.text}`);
    current = { text: line.text, who: line.who, at: now(), wait: round(now() - (asked?.at ?? now())), from: asked?.zone, in: zone() };
    lines.push(current);
    speakingUntil = now() + (length ?? 0);
    return Boolean(length);
  };
  sink.voiceBusy = () => now() < speakingUntil;
  sink.end = (line, cut) => { end(line, cut); current.seconds = round(now() - current.at); current.cut = cut; current.out = zone(); };
  const finish = game.onFinish;
  game.onFinish = () => { finished++; finish?.(); };
  const said = (text) => lines.filter((l) => l.text === text).length;
  const threatened = () => game.enemies.some((e) => !e.dead && !e.hold && !e.suspended && !e.stowed && e.alerted && e.pos.distanceTo(player.pos) < 45);
  function note() {
    const id = zone() ?? 'none', room = rooms.at(-1)?.id === id ? rooms.at(-1) : (rooms.push({ id, seconds: 0, fight: 0, talk: 0, held: 0 }), rooms.at(-1));
    const fight = threatened(), talk = Boolean(game.dialogue.current), held = Boolean(game.guide.frame.owns);
    room.seconds += FRAME; if (fight) room.fight += FRAME; if (talk) room.talk += FRAME; if (held) room.held += FRAME;
    if (fight || talk || held || player.dead) { if (lull > 8) lulls.push({ seconds: round(lull), in: id }); lull = 0; } else lull += FRAME;
    spent += Math.max(0, lastCells - w.cells); lastCells = w.cells;
    if (w.cells < 1) dry += FRAME;
    lowest = Math.min(lowest, player.health);
  }
  function step(opts) { p.step(FRAME, opts); frames++; note(); }
  const wait = (seconds, opts) => { for (let t = 0; t < seconds; t += FRAME) step(opts); };
  const until = (what, test, seconds, opts) => { for (let t = 0; t < seconds && !test(); t += FRAME) step(opts); check(test(), `${what} (${here()}, "${game.objectiveText()}")`); };
  /** A first-time player stops to take a place in, and hears a line out before moving on. */
  function takeIn(seconds) {
    if (quick || restarts) return;
    const yaw = player.yaw;
    for (let t = 0; t < seconds && !threatened(); t += FRAME) { player.yaw = yaw + Math.sin(t * 1.3) * 0.9; step(); }
    for (let t = 0; t < 12 && game.dialogue.current && !threatened(); t += FRAME) step();
  }
  function stage(name) {
    stages.push({ name, at: round(now() - began), health: Math.round(player.health), shield: Math.round(player.shield), cells: w.cells, lowest: Math.round(lowest), spent, dry: round(dry), deaths: game.stats.deaths });
    lowest = player.health; spent = 0; dry = 0;
    if (name === to) throw STOP;
  }

  // ---- Finding the way. Robots' routes and the walk routes, joined wherever two of them pass close by in the open.
  let navigate, graphed;
  function graph() {
    const iced = game.level.iceFloors.length > 0;
    if (navigate && graphed === iced) return;
    graphed = iced;
    const skip = new Set(['pump-ice-crossing', 'basin-west-ramp', 'basin-east-ramp', 'basin-channel-ramp', 'basin-under-channel-ramp', 'tower-hall-loop']);
    const walks = Object.entries(WALKS).filter(([name]) => !skip.has(name) && !name.startsWith('main-deck')).map(([, points]) => points);
    const paths = [...OPENING, ...walks, ...TN.towerPaths(iced), ...PS.PUMP_ROUTES, ...C.COIL_ROUTES, ...G.GALLERY_ROUTES, J.LANE_ROUTE, H.WAY_IN, H.WALK_DOWN, H.DOCK_TO_MAIN, ...Z.TANK_ROUTES];
    const at = paths.flatMap((path, i) => path.map((point) => ({ i, point, v: new V(...point) }))), joins = [];
    for (const [i, a] of at.entries()) for (const b of at.slice(i + 1)) {
      if (a.i === b.i || Math.abs(a.v.y - b.v.y) > 0.5 || a.v.distanceTo(b.v) > 3 || a.point.join() === b.point.join()) continue;
      if (a.v.distanceTo(b.v) < 0.15 || NAV.clearFooting(game.physics, a.v, b.v)) joins.push([a.point, b.point]);
    }
    navigate = NAV.groundNavigation(game.physics, [...paths, ...joins]);
    nodes = at.map(({ v }) => v);
  }
  let nodes = [];

  // ---- Hands and eyes.
  const aim = { yaw: 0, pitch: 0 };
  const angle = (a) => ((a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  function bearing([x, y, z]) { const e = player.eye(); return { yaw: Math.atan2(e.x - x, e.z - z), pitch: Math.atan2(y - e.y, Math.hypot(e.x - x, e.z - z)) }; }
  function face(point) { const b = bearing(point); player.yaw = b.yaw; player.pitch = b.pitch; }
  let target = null, noticed = 0, cooling = false, swing = 0;
  const visible = (e) => game.physics.los(player.eye(), e.chest);
  /** In view, or close enough to hear. Whatever just hit the player gives itself away too. */
  const aware = (e) => e === target || e.pos.distanceTo(player.pos) < 5 || (now() - hitAt < 0.6 && e.pos.distanceTo(player.pos) < 16)
    || Math.abs(angle(bearing(e.chest.toArray()).yaw - player.yaw)) < SKILL.view;
  let hitAt = -9, hurtBefore = 0;
  function choose(reach) {
    const foes = game.enemies.filter((e) => !e.dead && (e.alerted || e.pos.distanceTo(player.pos) < 24) && e.chest.distanceTo(player.eye()) < reach && (e.mode === 'latched' || (aware(e) && visible(e))));
    const pick = foes.find((e) => e.mode === 'latched') ?? foes.sort((a, b) => (a.chest.distanceTo(player.pos) - (a === target ? 2 : 0)) - (b.chest.distanceTo(player.pos) - (b === target ? 2 : 0)))[0] ?? null;
    if (pick !== target) { target = pick; noticed = now(); }
  }
  /** One frame with the feet going to `to` and the gun on whatever is in view. */
  function act(to, reach = 30) {
    if (player.dead || game.guide.frame.owns) { step(); return; }
    if (game.stats.damageTaken > hurtBefore) { hurtBefore = game.stats.damageTaken; hitAt = now(); }
    if (frames % 8 === 0 || target?.dead) choose(reach);
    if (frames % 20 === 0) { aim.yaw = (Math.random() - 0.5) * SKILL.off; aim.pitch = (Math.random() - 0.5) * SKILL.off * 0.6; }
    let fire = false;
    if (target && now() - noticed > SKILL.react) {
      const distance = target.chest.distanceTo(player.eye()), empty = w.cells < 1;
      if (empty) to = target.pos.distanceTo(player.pos) > 1.3 ? target.pos.toArray() : null;
      const scatter = w.owned.has('scatter') && w.cells >= 4 && distance < 8 && (w.overheated > 0 || distance < 5);
      const weapon = empty ? 'wrench' : scatter ? 'scatter' : 'pulse';
      if (w.current !== weapon) w.select(weapon);
      const lead = target.vel && !empty && !scatter ? target.chest.clone().addScaledVector(target.vel, distance / 90) : target.chest;
      const b = bearing(lead.toArray()), dy = angle(b.yaw + aim.yaw - player.yaw), dp = b.pitch + aim.pitch - player.pitch, turn = SKILL.turn * FRAME;
      player.yaw += Math.max(-turn, Math.min(turn, dy * SKILL.pull)); player.pitch += Math.max(-turn, Math.min(turn, dp * SKILL.pull));
      if (w.heat > 0.86) cooling = true; else if (w.heat < 0.3) cooling = false;
      const on = Math.abs(dy) < Math.max(0.1, 0.6 / distance) && Math.abs(dp) < 0.2;
      if (weapon === 'wrench') { swing = (swing + 1) % 32; fire = distance < 2.6 && swing < 7; }
      else fire = on && (weapon === 'scatter' || !cooling);
    }
    const keys = [];
    if (to) {
      const dx = to[0] - player.pos.x, dz = to[2] - player.pos.z, d = Math.hypot(dx, dz) || 1;
      // With nothing to shoot, a first-time player looks about as they run.
      if (!target) { player.yaw = Math.atan2(-dx, -dz) + (quick ? 0 : Math.sin(now() * 1.7) * 0.75); player.pitch *= 0.9; }
      const f = (-Math.sin(player.yaw) * dx - Math.cos(player.yaw) * dz) / d, r = (Math.cos(player.yaw) * dx - Math.sin(player.yaw) * dz) / d;
      if (f > 0.38) keys.push('KeyW'); if (f < -0.38) keys.push('KeyS'); if (r > 0.38) keys.push('KeyD'); if (r < -0.38) keys.push('KeyA');
    }
    step({ keys, fire });
  }
  /** A pickup worth a few steps off the line, if it can simply be walked to. */
  function treat() {
    return game.pickups.find((k) => !k.taken && !k.racked && !k.lockedUntil && game.canCollect(k) && !(k.kind === 'cells' && w.cells > 170)
      && k.pos.distanceTo(player.pos) < (k.drop ? 5 : 8) && Math.abs(k.pos.y - player.pos.y) < 1.3
      && NAV.clearFooting(game.physics, player.pos.clone(), k.pos.clone().setY(player.pos.y)));
  }
  const near = ([x, y, z], flat = 0.7) => Math.hypot(player.pos.x - x, player.pos.z - z) < flat && Math.abs(player.pos.y - y) < 0.9;
  /** Run to a point by whatever way leads there, fighting on the move. */
  function go(point, { stop = () => false, limit = 60, flat, detours = true } = {}) {
    graph();
    const goal = new V(...point), from = now();
    let way = goal, best = Infinity, better = now(), treatAt = null, treated = 0;
    while (!near(point, flat) && !stop()) {
      check(now() - from < limit, `Could not run to ${point.map((n) => round(n))} from ${here()}, heading for ${way.toArray().map((n) => round(n))}; near: ${nearby()}`);
      if (frames % 9 === 0) {
        way = navigate(player.pos.clone(), goal, true) ?? goal;
        treatAt = detours && now() - treated < 2.5 ? treatAt : null;
        if (detours && !treatAt) { const k = treat(); if (k && k !== treatAt) { treatAt = k; treated = now(); } }
        if (treatAt?.taken) treatAt = null;
      }
      const d = player.pos.distanceTo(way);
      if (d < best - 0.3 || player.dead || game.guide.frame.owns) { best = d; better = now(); } else if (frames % 60 === 0) best = d;
      // Wedged on something: a hop and a sidestep, as anyone would.
      if (now() - better > 1.2) { problems.push(`Stuck at ${here()} on the way to ${way.toArray().map((n) => round(n))}`); for (let i = 0; i < 14; i++) step({ keys: ['KeyW', i < 3 ? 'Space' : 'KeyD'] }); better = now(); }
      act((treatAt ? treatAt.pos : way).toArray());
    }
  }
  const tour = (points, opts) => { for (const point of points) { if (opts?.stop?.()) return; go(point, opts); } };
  const nearby = () => game.enemies.filter((e) => !e.dead && e.pos.distanceTo(player.pos) < 8).map((e) => `${e.type} ${e.mode ?? ''} ${e.pos.toArray().map((n) => round(n))}`).join('; ') || 'nothing';
  /** Keep moving round the room and shoot, until the flag is set. With nobody in sight, go and look for them. */
  function fight(name, done, mine, { limit = 240, middle } = {}) {
    graph();
    const from = now(), hurt = game.stats.damageTaken, deaths = game.stats.deaths, cells = w.cells, used = spent;
    let goal = null, until2 = 0, seen = now(), low = player.health, most = 0;
    const left = () => game.enemies.filter((e) => !e.dead && mine(e));
    while (!done()) {
      check(now() - from < limit, `${name}: the fight did not end. ${JSON.stringify(left().map((e) => [e.type, e.mode ?? '', e.alerted, Boolean(e.hold), Math.round(e.hp), ...e.pos.toArray().map((n) => round(n))]))} player ${here()}, ${w.cells} cells`);
      if (game.guide.frame.owns || player.dead) { step(); goal = null; continue; }
      if (target) seen = now();
      low = Math.min(low, player.health);
      if (frames % 30 === 0) most = Math.max(most, left().filter((e) => !e.hold && e.alerted).length);
      if (!goal || now() > until2 || near(goal.toArray(), 1)) {
        const food = game.pickups.filter((k) => !k.taken && !k.racked && game.canCollect(k) && (player.health < 45 ? k.kind === 'health' : w.cells < 30 && k.kind === 'cells') && k.pos.distanceTo(player.pos) < 40 && Math.abs(k.pos.y - player.pos.y) < 6)
          .sort((a, b) => a.pos.distanceTo(player.pos) - b.pos.distanceTo(player.pos))[0];
        const hunted = now() - seen > 1.4 ? left().sort((a, b) => a.pos.distanceTo(player.pos) - b.pos.distanceTo(player.pos))[0] : null;
        if (food) { goal = food.pos.clone(); until2 = now() + 3; }
        else if (hunted) { goal = hunted.pos.clone(); until2 = now() + 1.2; }
        else {
          const foes = left().filter((e) => e.pos.distanceTo(player.pos) < 25);
          const open = (n) => Math.min(20, ...foes.map((e) => e.pos.distanceTo(n))) - (middle ? n.distanceTo(new V(...middle)) * 0.25 : 0) + Math.random() * 4;
          const around = nodes.filter((n) => Math.abs(n.y - player.pos.y) < 2.5 && n.distanceTo(player.pos) > 4 && n.distanceTo(player.pos) < 14 && (!middle || n.distanceTo(new V(...middle)) < 45));
          const sample = Array.from({ length: Math.min(8, around.length) }, () => around[Math.floor(Math.random() * around.length)]);
          goal = sample.sort((a, b) => open(b) - open(a))[0]?.clone() ?? player.pos.clone();
          until2 = now() + 1.6;
        }
        way = null;
      }
      if (!way || frames % 9 === 0) way = navigate(player.pos.clone(), goal, true) ?? goal;
      act(way.toArray(), 34);
    }
    fights.push({ name, seconds: round(now() - from), damage: Math.round(game.stats.damageTaken - hurt), low: Math.round(low), most, cells: [cells, w.cells], used: spent - used, deaths: game.stats.deaths - deaths });
  }
  let way = null;
  /** Up a ladder with W held, from wherever its foot is to solid ground at its head. */
  function climb({ base, top, out }, stop = () => false) {
    const foot = base.clone().addScaledVector(out, 0.8);
    for (let i = 0; i < 240 && Math.hypot(player.pos.x - foot.x, player.pos.z - foot.z) > 0.35; i++) { face([foot.x, player.eye().y, foot.z]); step({ keys: ['KeyW'] }); }
    const to = top.y;
    for (let i = 0; i < 60 * 16 && !(player.grounded && !player.climb.active && Math.abs(player.pos.y - to) < 0.35); i++) {
      if (stop()) return;
      player.yaw = Math.atan2(out.x, out.z); player.pitch = 0.5;
      step({ keys: ['KeyW'] });
    }
    check(Math.abs(player.pos.y - to) < 0.4, `A ladder stopped at ${here()}, short of ${round(to)}`);
  }
  function straight(points, stop = () => false) {
    for (const point of points) {
      for (let i = 0; i < 480 && !near(point, 0.45); i++) { if (stop()) return; face([point[0], player.eye().y, point[2]]); step({ keys: game.guide.frame.owns ? [] : ['KeyW'] }); }
      check(near(point, 0.6), `Could not run straight to ${point.map((n) => round(n))} from ${here()}`);
    }
  }
  function work(gear, flag, seconds = 8) {
    for (let t = 0; t < seconds && !flags.has(flag); t += FRAME) { face(gear); step({ keys: ['KeyE'] }); }
    check(flags.has(flag), `${flag} did not work from ${here()}`);
  }

  // ---- Dying. Everything that happened stays happened, and the player stands somewhere they can go on from.
  const FACTS = () => ({ flags: [...flags], kills: game.stats.kills, sealed: [...game.sealed].sort().join(), secrets: game.stats.secrets.size, gates: game.doors.filter((d) => d.def.openOn && d.open > 0.9).map((d) => d.def.id), owned: [...w.owned], objective: game.objectiveText() });
  let lost = 0;
  const trials = [];
  function trial(name) {
    if (!restarts) return;
    for (const way of ['died', 'restarted']) {
      const before = FACTS(), told = lines.length, cells = w.cells;
      if (way === 'died') {
        const { deaths } = game.stats;
        player.shield = 0; game.playerDied(); lost++;
        until(`${name}: never came back`, () => !player.dead, 6);
        check(game.stats.deaths === deaths + 1, `${name}: one death counted ${game.stats.deaths - deaths}`);
      } else { game.restartCheckpoint(); step(); }
      const spot = game.checkpoint.pos;
      check(player.pos.distanceTo(spot) < 1.2, `${name}: ${way} and came back at ${here()}, not ${spot.toArray().map((n) => round(n))}`);
      // The garden hatch shuts behind you, so back outside it has to lift again.
      const shut = () => before.gates.filter((id) => !game.sealed.has(id) && !(game.doors.find((d) => d.def.id === id).open > 0.9));
      until(`${name}: ${way} and a door stayed shut: ${shut()}`, () => !shut().length, 4);
      const after = FACTS(), gone = before.flags.filter((f) => !flags.has(f));
      check(!gone.length, `${name}: ${way} and lost ${gone}`);
      check(after.kills >= before.kills && after.secrets === before.secrets && before.owned.every((o) => after.owned.includes(o)), `${name}: ${way} and lost kills, a secret or a weapon`);
      check(after.sealed === before.sealed || name.includes('won'), `${name}: ${way} and the sealed doors went from "${before.sealed}" to "${after.sealed}"`);
      check(before.gates.every((id) => after.gates.includes(id) || after.sealed.includes(id)), `${name}: ${way} and a door shut: ${before.gates.filter((id) => !after.gates.includes(id))}`);
      check(after.objective, `${name}: ${way} and had no objective`);
      check(w.cells >= Math.min(60, cells), `${name}: ${way} and came back with ${w.cells} cells`);
      const close = game.enemies.filter((e) => !e.dead && e.alerted && !e.hold && !e.suspended && e.pos.distanceTo(player.pos) < 4);
      if (close.length) problems.push(`${name}: ${way} and woke beside ${close.map((e) => `${e.type} ${round(e.pos.distanceTo(player.pos))} m`)}`);
      check(player.grounded || player.pos.y > spot.y - 0.5, `${name}: ${way} and fell`);
      trials.push({ name, way, at: spot.toArray().map((n) => round(n)), zone: zone(), objective: after.objective, said: lines.slice(told).map((l) => l.text) });
    }
    const body = player.pos.clone();
    wait(0.4);
    check(player.dead || game.guide.frame.owns || player.pos.distanceTo(body) < 1.5, `${name}: slid from the checkpoint to ${here()}`);
  }
  const visit = async (name) => { if (shots) await shot(`${order}-${name}`); };

  // ================================================================ The level.
  const inHall = (e) => e.home.z < -86 && e.home.x > 60 && e.home.x < 144;
  const inPumps = (e) => e.home.x > 149 && e.home.z > -100;
  const inGallery = (e) => e.home.x > 98 && e.home.x < 118 && e.home.z > -22;
  const inVault = (e) => e.home.x < 82 && e.home.z > -35;
  const inTank = (e) => e.pos.y > Z.TANK_FLOOR - 1;
  const result = () => {
    const total = round(now() - began);
    const merged = [];
    for (const r of rooms) { const last = merged.at(-1); if (last?.id === r.id) for (const k of ['seconds', 'fight', 'talk', 'held']) last[k] += r[k]; else if (r.seconds > 0.4) merged.push({ ...r }); }
    const missed = [...queued].map(([text, q]) => `${text} (${q.zone})`);
    return { order, seed, restarts, poor, quick, total, finished, deaths: game.stats.deaths - lost, kills: game.stats.kills, secrets: [...game.stats.secrets],
      rooms: merged.map((r) => ({ id: r.id, seconds: round(r.seconds), fight: round(r.fight), talk: round(r.talk), held: round(r.held) })), fights, stages, lulls, missed, problems, trials,
      lines: lines.map((l) => ({ ...l, at: round(l.at - began) })) };
  };

  try {
    graph();
    if (poor) w.cells = 0;
    lastCells = w.cells; began = now();
    stage('In the car');
    // 01 Up out of the car.
    if (restarts) { wait(3); trial('In the car, before the scene is over'); }
    until('The hatch never opened', () => game.level.ladders.length > 5 && game.level.ladders.some((l) => Math.abs(l.base.y - Y.STRANDED_Y) < 0.1), 140);
    const car = game.level.ladders.find((l) => Math.abs(l.base.y - Y.STRANDED_Y) < 0.1), shaft = game.level.ladders.find((l) => Math.abs(l.top.y - SERVICE_SILL) < 0.1);
    check(car && shaft, 'No way out of the car');
    trial('In the car');
    climb(car);
    trial('On the car roof');
    if (player.pos.y < Y.CAR_ROOF - 0.5) climb(car);
    straight([[0.12, Y.CAR_ROOF, car.base.z - 0.67], [Y.SHAFT_RUNG_X - 0.83, Y.CAR_ROOF, Y.SHAFT_RUNG_Z + 0.19]]);
    climb(shaft);
    stage('Out of the shaft');
    go(OPENING[0][1]); go([11.4, SERVICE_SILL, -103]);
    wait(0.4);
    takeIn(1.5);
    trial('On the landing, mid-line');
    // 02 Quarantine.
    if (!poor) {
      go([12.35, Y.LOBBY_FLOOR, -91.1], { flat: 0.4 });
      face([12.35, Y.LOBBY_FLOOR + 1.27, -89.42]);
      until('The Scatter-Blaster would not come off its rack', () => w.owned.has('scatter'), 3, { keys: ['KeyW'] });
    }
    go([15.5, Y.LOBBY_FLOOR, Y.TRANSFER_Z]);
    trial('In the lobby');
    go([18.6, Y.LOBBY_FLOOR, -92.8]); go([25.6, Y.LOBBY_FLOOR, -91.6]);
    await visit('gate');
    takeIn(2.5);
    trial('At the trolley gate');
    go([25.6, Y.LOBBY_FLOOR, -91.6]);
    work(Y.LEVER_POS, Y.BYPASS);
    trial('Lever pulled');
    go([31.1, Y.NURSERY_SILL, Y.NURSERY_Z]);
    stage('At the nursery');
    trial('In the intake');
    // 03 Nursery.
    go([35.2, Y.NURSERY_SILL, Y.NURSERY_Z]);
    trial('On the nursery landing');
    takeIn(1.5);
    go(NL.nurseryPoint(4.1, NL.GALLERY, 0));
    const berths = game.enemies.filter((e) => !e.dead && e.home.x > 34 && e.home.x < 58 && e.home.z < -88 && e.home.z > -116);
    fight('Nursery', () => berths.some((e) => e.dead), (e) => berths.includes(e));
    trial('One nursery crawler down');
    go(NL.nurseryPoint(12.7, 0, -16.6));
    go(NL.nurseryPoint(17.25, 0, -14.1), { stop: () => flags.has(N.NURSERY_CLEAR) });
    fight('Nursery, second', () => flags.has(N.NURSERY_CLEAR), (e) => berths.includes(e));
    stage('Nursery clear');
    trial('Nursery clear');
    // 04 The Tower Hall, first visit.
    go(NL.nurseryPoint(18.2, NL.LANE, 2.98));
    go([72.6, W.HALL_FLOOR, -99.4]);
    stage('In the hall');
    takeIn(3);
    trial('In the hall, before the fight');
    go(floor(82, -104));
    until('The hall never woke', threatened, 8);
    const hall = game.enemies.filter((e) => !e.dead && inHall(e));
    fight('Tower Hall, first', () => flags.has(P.TOWER_FIRST_CLEAR) || hall.filter((e) => e.dead).length >= 1, inHall, { middle: floor(82, -112) });
    trial('In the first hall fight');
    fight('Tower Hall, first, rest', () => flags.has(P.TOWER_FIRST_CLEAR), inHall, { middle: floor(82, -112) });
    stage('Hall clear');
    trial('Hall clear');
    // A restart can put the player back in the passage. The scene waits for the hall.
    const inside = () => go([72.6, W.HALL_FLOOR, -99.4], { stop: () => zone() === W.TOWER_HALL || flags.has(W.PIPE_BRIEFED) });
    if (restarts) { inside(); until('The pipe scene never began', () => game.guide.frame.shot, 8); wait(4); trial('During the pipe scene'); }
    inside();
    until('The pipe scene never ended', () => flags.has(W.PIPE_BRIEFED) && !game.guide.busy, 45);
    trial('After the pipe scene');
    go([89.6, W.BASIN_FLOOR, -108.8], { stop: () => game.cards.has(W.HALL_CARD) });
    until('The card was not picked up', () => game.cards.has(W.HALL_CARD), 2);
    until('No ambush', () => game.enemies.some((e) => !e.dead && inHall(e)), 4);
    trial('As the ambush comes');
    fight('Tower Hall, ambush', () => flags.has(W.TOWER_EXITS_OPEN), inHall, { middle: [100, W.BASIN_FLOOR, -106] });
    stage('Keycard');
    trial('Both doors open');
    const briefed = () => lines.some((l) => l.text === "…You'll see.") && !game.guide.busy;
    const eastDoor = () => tour([deck(140, -114), deck(140.9, -110), deck(146, -110)]);

    // 05 to 08, the ring.
    const pumpHall = (from) => {
      takeIn(2.5);
      trial(`Pump Hall, from ${from}`);
      go(P.SUPPLY_APPROACH);
      if (inPumpFight()) fight('Pump Hall, rim', () => !inPumpFight(), inPumps, { middle: [171, P.PUMP_FLOOR, -62] });
      go(P.SUPPLY_APPROACH, { flat: 0.5 });
      work(P.VALVE, R.SUPPLY_SHUT);
      trial('Supply just shut');
      const out = () => game.enemies.filter((e) => !e.dead && inPumps(e)).length;
      until('No Eels', () => game.enemies.some((e) => e.type === 'eel' && !e.dead && inPumps(e) && !e.inPipe), 10);
      fight('Pump Hall, pipes', () => out() <= 1 || flags.has(R.PUMP_FIGHT_CLEAR), inPumps, { middle: [171, P.PUMP_FLOOR, -62] });
      trial('In the pipe fight');
      fight('Pump Hall, pipes, rest', () => flags.has(R.PUMP_FIGHT_CLEAR), inPumps, { middle: [171, P.PUMP_FLOOR, -62] });
      stage('Pump Hall clear');
      trial('Pump Hall clear');
    };
    const inPumpFight = () => game.enemies.some((e) => !e.dead && inPumps(e) && !e.hold && e.alerted);
    const gallery = (points) => {
      takeIn(1);
      trial('Gallery, at the door');
      go(points[0], { stop: () => game.enemies.some((e) => inGallery(e) && !e.dead && e.alerted) });
      fight('Brine Gallery', () => flags.has(G.GALLERY_FIGHT_CLEAR) || game.enemies.filter((e) => inGallery(e) && !e.dead).length < 2, inGallery, { middle: G.galleryFeet(108, -22) });
      trial('In the gallery fight');
      fight('Brine Gallery, rest', () => flags.has(G.GALLERY_FIGHT_CLEAR), inGallery, { middle: G.galleryFeet(108, -22) });
      stage('Gallery clear');
      go(points[1], { stop: () => game.guide.frame.owns });
      if (restarts && game.guide.frame.owns) { wait(2.5); trial('During the count'); go(points[1], { stop: () => game.guide.frame.owns }); }
      until('The count never finished', () => flags.has(G.GALLERY_COUNT_SEEN), 25);
      trial('After the count');
    };
    const coilVault = (from) => {
      takeIn(2.5);
      trial(`Coil Vault, from ${from}`);
      go(C.DRAIN_APPROACH, { flat: 0.5 });
      work(C.DRAIN_WHEEL, R.DRAIN_OPEN);
      trial('Drain just opened');
      fight('Coil Vault', () => flags.has(C.COIL_FIGHT_CLEAR), inVault, { middle: [62, C.VALVE_LANDING, -20] });
      stage('Coil Vault clear');
      trial('Coil Vault clear');
    };
    // To the bay, then on past the far screen to the door: the count has to stop the player on the way.
    const galleryPoints = { eastFirst: [G.galleryFeet(120.8, -22.6), G.COIL_GALLERY_CHECKPOINT], westFirst: [G.galleryFeet(96, -19.9), G.PUMP_GALLERY_CHECKPOINT] };

    if (order === 'pumps') {
      // By way of the garden door.
      go(deck(100, -100)); go(deck(100, -88.4), { stop: () => game.guide.frame.owns });
      if (restarts) { wait(4); trial('During the garden door talk'); go(deck(100, -88.4), { stop: () => game.guide.frame.owns }); }
      until('The garden door talk never ended', briefed, 45);
      trial('After the garden door talk');
      eastDoor();
      stage('In the header'); trial('In the header');
      go(P.UPPER_CHECKPOINT);
      pumpHall('the stair');
      go(P.LOWER_CHECKPOINT);
      go(G.PUMP_GALLERY_CHECKPOINT);
      gallery(galleryPoints.eastFirst);
      go(C.COIL_LOW_CHECKPOINT);
      coilVault('below');
      go(C.JACKET_ENTRY); go(J.LANE_COIL_CHECKPOINT);
      stage('In the Jacket Lane'); trial('Lane, from the vault');
      if (restarts || seed % 2 === 0) { go(A.ARCHIVE_CHECKPOINT); trial('Seed Archive'); tour([...A.ARCHIVE_LOOP.slice(3, -2)]); go(J.LANE_ARCHIVE_CHECKPOINT); }
      go(J.LANE_HALL_CHECKPOINT); go(J.DECK_WEST_CHECKPOINT);
    } else {
      go(deck(64, -99)); go(J.DECK_WEST_CHECKPOINT);
      trial('At the south-west door');
      go(J.LANE_HALL_CHECKPOINT);
      stage('In the Jacket Lane'); trial('Lane, from the hall');
      if (restarts || seed % 2 === 0) { go(J.LANE_ARCHIVE_CHECKPOINT); go(A.ARCHIVE_CHECKPOINT); tour([...A.ARCHIVE_LOOP.slice(3, -2)]); go(J.LANE_ARCHIVE_CHECKPOINT); }
      go(C.JACKET_ENTRY); go(C.COIL_HIGH_CHECKPOINT);
      coilVault('above');
      go(C.COIL_LOW_CHECKPOINT); go(G.COIL_GALLERY_CHECKPOINT);
      gallery(galleryPoints.westFirst);
      go(P.LOWER_CHECKPOINT);
      pumpHall('the shelf');
      go(P.UPPER_CHECKPOINT); go(deck(170, -108.4));
      stage('In the header'); trial('In the header, going back');
      go(deck(146, -110)); go(J.DECK_EAST_CHECKPOINT);
    }

    // 04 again, the hardest fight.
    stage('Back in the hall');
    trial('Back in the hall, before the doors shut');
    const fighting = () => game.sealed.size >= 3;
    go(order === 'pumps' ? deck(64, -112) : deck(134, -126), { stop: fighting });
    check(fighting(), 'The hall did not lock');
    wait(1.5);
    await visit('return');
    trial('Return, as the doors shut');
    const returned = game.enemies.filter((e) => inHall(e) && !e.dead).length, gone = () => game.enemies.filter((e) => inHall(e) && !e.dead).length;
    fight('Tower Hall, return', () => gone() <= returned / 2, inHall, { limit: 420, middle: deck(100, -118) });
    trial('Return, half won');
    fight('Tower Hall, return, rest', () => flags.has(W.TOWER_RETURN_CLEAR), inHall, { limit: 420, middle: deck(100, -118) });
    stage('Return won');
    trial('Return won, doors still shut');
    const won = now();
    until('The garden never opened', () => flags.has(W.GARDEN_OPEN), 14);
    const hatch = round(now() - won);
    trial('Garden open');
    go(deck(100, -96)); go(H.WAY_IN[0]);

    // 09 The Heart.
    tour(H.WAY_IN.slice(1, 4));
    trial('In the airlock');
    tour(H.WAY_IN.slice(3)); tour(H.WALK_DOWN.slice(1, 2));
    await visit('heart');
    takeIn(5);
    trial('On the arrival terrace');
    const confessing = () => game.guide.active?.id === 'spark-confession';
    tour(H.WALK_DOWN.slice(2, 10), { stop: confessing });
    trial('Down the terraces');
    tour(H.WALK_DOWN.slice(-4), { stop: confessing });
    const docked = now();
    until('The confession never began', confessing, 40);
    const dockWait = round(now() - docked);
    if (restarts) { wait(12); trial('During the confession'); tour([H.DOCK_MARK], { stop: confessing }); until('The confession never began again', confessing, 40); }
    until('The confession never ended', () => flags.has(H.CONFESSION_DONE) && !confessing(), 100);
    stage('Confession over');
    trial('Confession over');
    wait(0.5);
    // 11 Up the main.
    until('The main stayed shut', () => game.objectiveText().toLowerCase().includes('main'), 8);
    tour(H.DOCK_TO_MAIN.slice(1));
    const ladders = Z.LADDERS.map((l) => game.level.ladders.find((k) => Math.abs(k.top.y - l.to) < 0.1 && Math.abs(k.base.y - l.from) < 0.1));
    function outside(from = 0) {
      Z.LADDERS.forEach((ladder, i) => {
        if (i < from) return;
        straight([Z.ladderFoot(ladder, 1.1)]);
        climb(ladders[i]);
        const end = i < 2 ? Z.LADDERS[i + 1].angle + 28 : 4;
        straight(Array.from({ length: 4 }, (_, k) => Z.around(3.15, ladder.angle - 18 + (end - ladder.angle + 18) * (k + 1) / 4, ladder.to)));
      });
    }
    if (restarts) { straight([Z.ladderFoot(Z.LADDERS[0], 1.1)]); climb(ladders[0], () => player.pos.y > Z.LADDERS[0].from + 3); trial('Part way up the first ladder'); tour(H.DOCK_TO_MAIN.slice(1)); }
    outside();
    straight([Z.around(0.3, 0, Z.SIDE_HATCH.floor)]);
    stage('In the riser'); trial('In the riser');
    const riser = game.level.ladders.find((l) => Math.abs(l.top.y - Z.TANK_FLOOR) < 0.1);
    climb(riser);
    // 12 The tank.
    straight([Z.around(4.3, 180, Z.dishHeight(4.3))]);
    stage('In the tank'); trial('Tank, before the fight');
    straight([Z.around(5.6, 180, Z.dishHeight(5.6))]);
    const alive = () => game.enemies.filter((e) => !e.dead && inTank(e));
    until('The tank stayed quiet', () => alive().some((e) => !e.hold), 14);
    if (restarts) { fight('Tank, first', () => alive().length < 10 && alive().length > 0 && game.stats.kills > 0 && now() > 0 && alive().some((e) => !e.hold), inTank, { middle: Z.around(0, 0, Z.TANK_FLOOR) }); trial('In the tank fight'); }
    fight('Water tank', () => flags.has(Z.TANK_FIGHT_CLEAR), inTank, { middle: Z.around(0, 0, Z.TANK_FLOOR) });
    stage('Tank clear');
    trial('Tank clear');
    const clear = now();
    if (restarts) { wait(5); trial('During the plan'); }
    tour(Z.WAY_UP);
    const atWheel = now();
    if (restarts) { for (let i = 0; i < 90; i++) { face(Z.HATCH_WHEEL); step({ keys: ['KeyE'] }); } trial('Wheel half turned'); tour(Z.WAY_UP); }
    for (let i = 0; i < 60 * 60 && !flags.has(Z.TOP_HATCH_OPEN); i++) { face(Z.HATCH_WHEEL); step({ keys: ['KeyE'] }); }
    check(flags.has(Z.TOP_HATCH_OPEN), `The top hatch never opened: ${game.handGear.turned(Z.TOP_HATCH_OPEN)}`);
    stage('Top hatch open');
    const wheel = { fromClear: round(now() - clear), turning: round(now() - atWheel) };
    if (restarts) { trial('Top hatch open'); tour(Z.HELIX_LINE); go(Z.onGangway(4.1, 0, Z.HIGH_SHELF), { flat: 0.5 }); }
    straight([Z.onGangway(3.4, 0, Z.HIGH_SHELF), Z.around(0.2, Z.GANGWAY.angle, Z.HIGH_SHELF)]);
    const last = game.level.ladders.find((l) => Math.abs(l.top.y - Z.LAST_RUNGS_TOP) < 0.1);
    const up = () => { player.yaw = Math.atan2(last.out.x, last.out.z); player.pitch = 0.9; step({ keys: ['KeyW'] }); };
    if (restarts) { for (let i = 0; i < 70; i++) up(); trial('On the last climb'); }
    let seen = false;
    for (let i = 0; i < 60 * 25 && !finished; i++) {
      up();
      if (join && !seen && player.pos.y >= Z.TANK_FLOOR + T.headerTank.fadeAbove - 0.1) {
        seen = true;
        for (let j = 0; j < 12; j++) p.render();
        await shot('main-last');
      }
    }
    check(finished === 1, `The level did not end: ${here()}`);
    stage('The report');
    const next = document.getElementById('nextBtn').textContent;
    check(next.includes('FOUNDRY'), `The report leads to "${next}"`);
    for (const { text } of lines) if (said(text) > 1 && text !== 'There. Rest.' && !restarts) problems.push(`Said twice: ${text}`);
    const report = { ...result(), hatch, wheel, dockWait };
    if (join) {
      check(seen, 'missed the last climb');
      const gear = game.loadout();
      document.getElementById('nextBtn').click();
      for (let i = 0; i < 1800 && (c.game === game || !c.game.started); i++) await new Promise(r => setTimeout(r, 100));
      check(c.game.def.id === 'foundry-refit' && c.game.started, 'Foundry did not start');
      check(JSON.stringify(gear) === JSON.stringify(c.game.loadout()), 'loadout changed in transit');
      // The loading card fades on the browser clock while the simulation waits.
      await new Promise(r => setTimeout(r, 900));
      p.step(0.44);
      for (let j = 0; j < 12; j++) p.render();
      await shot('main-first');
      p.step(3.6);
      const { MOUTH } = await import('/src/levels/foundry-refit/layout.ts');
      const { x, y, z } = MOUTH;
      p.camera([x, y + 1.62, z + 1.6], [x, y, z]);
      await shot('main-back');
      report.carried = gear;
    }
    return report;
  } catch (error) {
    if (error === STOP) return result();
    return { error: error.message, at: here(), ...result() };
  }
}

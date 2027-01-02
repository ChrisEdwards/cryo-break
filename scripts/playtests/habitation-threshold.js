// Can a fight of Habitation's lower deck be won by standing where you come in? Aims perfectly, never moves.
// One stage a run: globalThis.STAGE = cold, galley, dining, sports, commons, walls, fans, filters, laundry or terminal.
//   npm run -s playtest -- habitation --intro --hud --fight -e 'globalThis.STAGE="dining"; return 0' --run scripts/playtests/habitation-threshold.js
const [stage, clear, walk] = [['cold', 'cold_clear', 0.75], ['galley', 'galley_clear', 0.45], ['dining', 'dining_clear', 0.6], ['sports', 'sports_clear', 0.7], ['commons', 'commons_clear', 0.5], ['walls', 'walls_a_clear', 0.9], ['fans', 'walls_b_clear', 0.1], ['filters', 'filter_clear', 0.2], ['laundry', 'walls_c_clear', 0.2], ['terminal', 'term_board_clear', 0.8]].find(([id]) => id === (globalThis.STAGE ?? 'dining'));
const P = g.player, W = g.weapons;
g.script.skipTo(stage); p.step(1.2); p.step(walk, { keys: ['KeyW'] });
const t0 = g.time.now, from = P.pos.clone(); let pushed = 0;
while (g.time.now - t0 < 60 && !g.flags.has(clear) && !P.dead) {
  const foe = g.enemies.filter((e) => !e.dead && !e.hold && !e.stowed && g.physics.los(P.eye(), e.chest)).sort((a, b) => a.pos.distanceTo(P.pos) - b.pos.distanceTo(P.pos))[0];
  if (foe) { const d = foe.chest.clone().sub(P.eye()); P.yaw = Math.atan2(-d.x, -d.z); P.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z)); }
  pushed = Math.max(pushed, P.pos.distanceTo(from));
  p.step(0.1, { fire: !!foe && W.heat < 0.85 });
}
const left = g.waves.filter((x) => x.idx >= 0 && !x.done).flatMap((x) => x.stages.flat()).filter((e) => !e.dead).length;
return `${stage}: ${g.flags.has(clear) ? 'WON' : P.dead ? 'died' : 'stalled'} after ${Math.round(g.time.now - t0)} s, hp ${Math.round(P.health)}, cells ${W.cells}, ${left} left, moved ${pushed.toFixed(1)} m`;

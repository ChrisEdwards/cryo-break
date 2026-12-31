// The visor's focus: npm run -s playtest -- wake-cycle --hud --sheet --size 1920x1080 --run scripts/playtests/focus.js
// The offer, a tap, the picture of the smallest note in the game, and everything that has to drop it.
const out = {}, F = g.focus, need = (what, ok) => { out[what] = !!ok; };
const settle = (keys = [], s = 0.4) => p.step(s, { keys });
const tap = () => { p.step(1 / 60, { keys: ['KeyF'] }); settle(); };
p.clearRobots(); g.flags.delete('did_focus');
// out of the pod: until then the prompt under the crosshair is the glass's
g.flags.add('awake'); g.hud.prompt('');
const offered = () => { const el = document.querySelector('#prompt'); return el.classList.contains('on') && el.textContent.includes('FOCUS'); };
const log = [3.99, 1.85, -12.6], tablet = [-15.15, 0.36, -2.95];
p.pose([2.2, 0.35, -12.6], log); settle();
need('offered at the log', offered());
await shot('log-offer');
tap(); need('a tap leaves it on', F.amount === 1 && g.camera.zoom === 4);
p.render(); await shot('log-focus');
need('the offer has gone', !offered()); tap();
p.pose([0, 0.35, -9], [0, 2, -24]); tap(); settle(['KeyW'], 0.4);
need('still on at a full run', F.on && Math.hypot(g.player.vel.x, g.player.vel.z) > 10.5);
p.step(0.05, { fire: true }); need('a shot drops it', !F.on); settle([], 1);
tap(); g.player.god = false; g.player.damage(1); g.player.god = true; settle(); need('a hit drops it', F.amount === 0 && g.camera.zoom === 1);
p.step(0.6, { keys: ['KeyF'] }); need('holding', F.amount === 1); settle(); need('letting go', F.amount === 0);
p.step(0.6, { buttons: ['l2'] }); need('L2 holds', F.amount === 1); p.step(0.4, { buttons: [] }); need('L2 lets go', F.amount === 0);
c.give(); p.pose([-15.1, 0.35, -3.75], tablet); settle(); await shot('tablet');
tap(); p.render(); await shot('tablet-focus'); tap();
p.pose([0, 0.35, -9], [3.45, 1.95, -24]); await shot('hull'); tap(); p.render(); await shot('hull-focus'); tap();
const bad = Object.entries(out).filter(([, v]) => v === false).map(([k]) => k);
if (bad.length) throw new Error('focus: ' + bad.join(', ') + ' ' + JSON.stringify(out));
return out;

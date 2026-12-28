// Bulwark Prime's armour, layer by layer and in the ice, held still with no effects over it: front, three-quarter and back.
//   npm run -s playtest -- wake-cycle --sheet --run scripts/playtests/prime-looks.js --out playtest-out/prime-looks
g.script.hostilitiesHeld = () => true; p.clearRobots(); g.player.god = true; p.pose([0, 0, -73.5], [0, 2.6, -66]);
c.spawn('prime', 0, 0, -66); const e = g.enemies.find((q) => q.type === 'prime'); e.alert();
const views = [['front', [0.6, 2.2, -73]], ['quarter', [2.7, 3, -70.4]], ['back', [-3.4, 4.2, -60.6]]];
const look = async (name) => { for (const [n, at] of views) { p.camera(at, [0, 2.7, -66]); p.render(); await shot(`${name}: ${n}`); } p.camera(); };
const blow = (kind) => e.damage({ kind, amount: 80, dir: new V(0, 0, 1), point: e.chest.clone() });
const settle = () => { p.pose([0, 0, -73.5], [0, 2.6, -66]); e.reel = e.surge = 0; e.yaw = 0; e.animLegs(1 / 60); p.step(4); e.reel = 0; };
p.step(0.5); e.yaw = 0; await look('plated');
for (let i = 0; i < 3; i++) blow('charged');
e.freeze(); p.step(1.5); await look('frozen'); blow('melee'); settle(); await look('stripped');
e.freeze(); p.step(1.5); blow('melee'); settle(); await look('bare');
e.freeze(); p.step(1.5); await look('bare, frozen');

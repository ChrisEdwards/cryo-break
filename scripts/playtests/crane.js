// npm run playtest -- wake-cycle --hud --run scripts/playtests/crane.js
// Cold Storage's crane end to end: the drive master offers nothing until the room is clear, the first pull stalls the crane
// on its ice (camera turn, surges, sparks), a second pull while iced stalls it again, the vent and the fireball thaw
// it (glaze, icicles, frost), and the last pull docks the cab with the view following it in.
const { CRANE, CRANE_DRIVE, VALVE, consolePoint } = await import('/src/levels/wake-cycle/coldstorage-props.ts');
const check = (ok, message) => { if (!ok) throw new Error(message); };
const game = c.game, player = game.player, cs = game.script.coldStorage;
const shots = (globalThis.__craneShots ??= []);
const snap = async (name) => { shots.push(await shot(name)); };
const at = (x, y, z) => [x, y, z];
const stand = consolePoint(0.98, 0, -1.4), grip = consolePoint(0.98, 1.16, -0.725);
const state = () => cs.state;
const pull = (seconds = 0.9) => p.step(seconds, { keys: ['KeyE'] });
const log = [];

p.ready(() => c.thaw());
player.god = true;
p.clearRobots();
game.waves.forEach((w) => { w.done = true; });

// 1. Before the room is clear the lever is there, but there is no prompt and E does nothing.
p.pose(stand, grip);
p.step(0.3);
await snap('crane-in-the-fight');
check(!game.handGear.focused, 'the lever was offered before the room was clear');
pull(1.2);
check(!game.handGear.focused && !game.handGear.engaged && game.handGear.turned(CRANE_DRIVE) === 0, 'E moved the lever before the room was clear');
check(state() === 'standby' && !game.flags.has(CRANE_DRIVE), `the drive master worked before the room was clear: ${state()}`);
p.step(0.6);

// 2. Room clear: the prompt, then the first pull stalls the crane on its ice.
game.emit('cold_clear');
p.pose(stand, grip);
p.step(0.1);
check(game.handGear.focused?.def.signal === CRANE_DRIVE, 'the lever was not offered once the room was clear');
await snap('crane-prompt');
let t = 0;
while (state() === 'standby' && t < 2) { pull(0.1); t += 0.1; }
check(state() === 'stalling', `first pull did not stall the crane: ${state()}`);
log.push({ pulledIn: +t.toFixed(1), guide: game.guide.frame.id });
p.step(0.62 + 0.62 + 0.12); await snap('stall-surge');
p.step(0.5); await snap('stall-judder');
let n = 0;
while (state() !== 'locked' && n++ < 80) p.step(0.1);
check(state() === 'locked', `stall did not end ice-locked: ${state()}`);
p.step(0.5);
check(!game.flags.has(CRANE_DRIVE), 'the lever did not re-arm after the stall');

// 3. Pull again while iced: it surges and stalls again, and stays locked.
p.pose(stand, grip);
t = 0;
while (cs.strain === null && t < 2) { pull(0.1); t += 0.1; }
check(cs.strain !== null && state() === 'locked', `a second pull did not try the drive again: ${state()}`);
log.push({ retry: game.guide.frame.id });
n = 0;
while ((cs.strain !== null || game.flags.has(CRANE_DRIVE)) && n++ < 80) p.step(0.1);
check(!game.flags.has(CRANE_DRIVE), 'the lever did not re-arm after the retry');

// 4. Vent, back off, light the cloud. Watch the thaw from the floor.
cs.hitVent({ point: new V(...VALVE), kind: 'bullet', amount: 20 }, new V(-1, 0, 0));
check(state() === 'vented', `vent did not open: ${state()}`);
p.pose(at(40.2, 0, -78.4), at(CRANE.home, 8.2, CRANE.z));
await snap('frozen');
const eye = player.eye();
cs.shot(eye, new V(31.3, 0.5, -81.2));
check(state() === 'thawing', `the shot did not light the cloud: ${state()}`);
const times = [0.55, 0.9, 1.6, 3.2, 6];
let clock = 0;
for (const s of times) { p.step(s - clock); clock = s; await snap(`thaw-${s}`); }
check(state() === 'ready', `the thaw did not leave the crane ready: ${state()}`);
check(!game.flags.has(CRANE_DRIVE), 'the lever was not re-armed for the dock');
p.step(4);
log.push({ iceClear: cs.frozen.clear });

// 5. Dock: the view follows the cab in.
p.pose(stand, grip);
t = 0;
while (state() === 'ready' && t < 2) { pull(0.1); t += 0.1; }
check(state() === 'running', `the last pull did not run the crane: ${state()}`);
log.push({ dockGuide: game.guide.frame.id });
p.step(1.6); await snap('dock-1');
p.step(1.6); await snap('dock-2');
p.step(2.4); await snap('dock-3');
n = 0;
while (state() !== 'docked' && n++ < 60) p.step(0.1);
check(state() === 'docked', `the crane did not dock: ${state()}`);
return { log, shots };

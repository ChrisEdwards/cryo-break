// The level-select card: one spot, the Pulse Repeater in hand, no prompt or subtitle.
//   npm run playtest -- wake-cycle --hud --size 1560x900 -e "globalThis.SPOT='at1'" --run scripts/playtests/level-card.js
//   npm run playtest -- hydroponics --hud --size 1560x900 -e "globalThis.SPOT='tower-hall-entry'" --run scripts/playtests/level-card.js
// Then: magick <shot> -resize 520x300 -quality 86 public/levels/<level>.jpg
const { spots } = await (await fetch(`/src/levels/${g.def.id}/playtest.json`)).json();
const s = spots[globalThis.SPOT], still = () => p.pose(s.from, s.at, s.yaw);
g.player.god = true;
if (g.def.id === 'wake-cycle') { g.weapons.give('wrench'); g.weapons.give('pulse'); } // c.give() opens the way to the lockdown
else { c.give(); p.unlock(); } // or the Tower Hall's opening scene takes the camera
g.weapons.select('pulse'); g.weapons.cells = 96;
still(); p.step(3); p.clearRobots(); still(); p.step(0.2);
const quiet = document.createElement('style');
quiet.textContent = '#prompt,#subtitle,#caption{display:none!important}';
document.head.append(quiet);
await shot('card');
return 'ok';

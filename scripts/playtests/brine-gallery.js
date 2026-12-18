// npm run playtest -- hydroponics --hud --run scripts/playtests/brine-gallery.js
const {
  BAY_CRAWLERS, BRINE_JOINT, COIL_ENTRY, COIL_GALLERY_CHECKPOINT, COIL_SILL, GALLERY_COUNT_SEEN,
  GALLERY_FIGHT_CLEAR, GALLERY_SCREENS, JOINT, PUMP_GALLERY_CHECKPOINT, galleryFeet,
} = await import('/src/levels/hydroponics/gallery-layout.ts');
const { GALLERY_DOOR, GALLERY_OPEN, LOWER_CHECKPOINT } = await import('/src/levels/hydroponics/pump-layout.ts');
const { COIL_LOW_CHECKPOINT } = await import('/src/levels/hydroponics/coil-layout.ts');

function check(value, message) {
  if (!value) throw new Error(message);
}

const pumpPassage = [[140, -46], [136, -43.2], [133.1, -36.1], [127.4, -30.1]];
const coilPassage = [[84.1, -17.8], [90, -20.5], [96, -19.9]];
const bypass = [[115, -23], [108, -24], [101, -23]].map(([x, z]) => galleryFeet(x, z));
const eastBay = galleryFeet(121.4, -22.15), westBay = galleryFeet(96.2, -17.5);

const played = [];
for (const [fromCoil, doubleBack] of [[false, false], [true, false], [false, true], [true, true]]) {
  if (played.length) check(await c.load('hydroponics'), 'Could not reload the level preview');
  const game = c.game, player = game.player;
  const residentLines = [];
  const tutorialLines = [];
  const logLine = game.hud.logLine;
  game.hud.logLine = function (who, text) {
    if (['Fourteen seventy-two.', 'My last idea was fire.', "This one's water."].includes(text)) residentLines.push(who);
    if (text.startsWith("It's frozen") || text.startsWith('Frozen alloy shatters')) tutorialLines.push(text);
    logLine.call(this, who, text);
  };
  const bay = game.enemies.filter((unit) => BAY_CRAWLERS.some((pos) => unit.home.distanceTo(new V(...pos)) < 0.2));
  const joint = game.fracts.find(({ def }) => def.id === BRINE_JOINT);
  const coilDoor = game.doors.find(({ def }) => def.id === COIL_SILL);
  const pumpDoor = game.doors.find(({ def }) => def.id === GALLERY_DOOR);
  const entry = fromCoil ? coilPassage : pumpPassage;
  const approach = fromCoil ? westBay : eastBay;
  const start = fromCoil ? COIL_LOW_CHECKPOINT : LOWER_CHECKPOINT;
  const clear = () => game.flags.has(GALLERY_FIGHT_CLEAR);

  function aim([x, y, z]) {
    const eye = player.eye();
    player.yaw = Math.atan2(eye.x - x, eye.z - z);
    player.pitch = Math.atan2(y - eye.y, Math.hypot(eye.x - x, eye.z - z));
  }
  function walk(points, stop = () => false) {
    for (const point of points) {
      const [x, y, z] = point;
      const arrived = () => Math.hypot(x - player.pos.x, z - player.pos.z) < 0.49 && Math.abs(y - player.pos.y) < 0.55;
      for (let i = 0; i < 1250 && !arrived(); i++) {
        if (stop()) return;
        aim([x, player.eye().y, z]);
        p.step(1 / 60, { keys: ['KeyW'] });
      }
      check(arrived(), `Could not walk to ${point} from ${player.pos.toArray()}`);
    }
  }

  check(JSON.stringify(game.sleepers.snapshot()) === JSON.stringify({ residents: 1472, awake: 1, asleep: 1471, lost: 712, dropping: false }),
    'A fresh run has the wrong resident count');
  check(bay.length === 2 && bay.every((unit) => unit.hold), 'Expected two crawlers in place at level load');
  check(game.level.screens.filter(({ kind }) => kind === 'resident-count').length === 2, 'Expected two resident count screens');
  player.god = true;
  p.pose(start, approach);
  if (fromCoil) {
    check(coilDoor.open > 0.99, 'The Coil Vault door did not open onto the real vault');
    walk([COIL_ENTRY]);
  } else check(pumpDoor.open > 0.99 && game.flags.has(GALLERY_OPEN), 'The Pump Hall door did not open');
  walk([...entry.map(([x, z]) => galleryFeet(x, z)), approach]);
  const checkpoint = new V(...(fromCoil ? COIL_GALLERY_CHECKPOINT : PUMP_GALLERY_CHECKPOINT));
  check(game.checkpoint.pos.distanceTo(checkpoint) < 0.1, 'Wrong checkpoint for this direction of entry');
  check(residentLines.length === 0, 'The arrival screen played before the fight');

  // One normal pulse hit at the overhead joint should catch both crawlers while they are in the trench.
  p.step(0.05);
  aim(JOINT);
  p.step();
  if (!doubleBack) await shot(fromCoil ? 'gallery-live-coil-approach' : 'gallery-live-pump-approach');
  const cells = game.weapons.cells;
  for (let i = 0; i < 32 && !joint.broken; i++) p.step(1 / 60, { fire: game.weapons.cells === cells });
  check(joint.broken, `Pulse shot from ${player.pos.toArray()} missed (${cells - game.weapons.cells} cells used)`);
  check(cells - game.weapons.cells === 1, 'Expected one pulse hit to break the joint');
  p.step(0.28);
  check(bay.every((unit) => unit.frozen > 0), 'The frost curtain missed a crawler at the reveal');
  if (!played.length) await shot('gallery-frost-curtain');
  for (let i = 0; i < 350 && !clear(); i++) {
    const target = bay.find((unit) => !unit.dead && game.physics.los(player.eye(), unit.chest));
    if (target) aim(target.chest.toArray());
    p.step(1 / 60, { fire: Boolean(target) });
  }
  check(clear() && bay.every((unit) => unit.dead), 'The bay encounter did not clear');

  const side = Number(doubleBack === fromCoil);
  const exit = side ? coilPassage.slice().reverse() : pumpPassage.slice().reverse();
  const path = [...(doubleBack ? [] : fromCoil ? bypass.slice().reverse() : bypass), ...exit.map(([x, z]) => galleryFeet(x, z))];
  walk(path, () => game.guide.frame.owns);
  check(game.guide.frame.id === 'gallery-resident-count', 'No resident count scene started in the chosen passage');
  const activeLamp = game.lamps.find((lamp) => lamp.on && lamp.def.spot
    && GALLERY_SCREENS.some((screen) => lamp.pos.distanceTo(new V(...screen.spark)) < 0.01));
  check(activeLamp && activeLamp.pos.distanceTo(new V(...GALLERY_SCREENS[side].spark)) < 0.01, 'SPARK lit the wrong screen');
  if (fromCoil && doubleBack) {
    game.restartCheckpoint();
    p.step(0.25);
    check(clear() && joint.broken && !game.flags.has(GALLERY_COUNT_SEEN), 'Restart lost the fight or consumed the unread count');
    walk(entry.map(([x, z]) => galleryFeet(x, z)), () => game.guide.frame.owns);
    check(game.guide.frame.id === 'gallery-resident-count', 'A count interrupted by Restart Checkpoint did not retry');
  }
  if (!played.length) {
    p.step(1);
    await shot('gallery-resident-count');
  }
  p.step(13);
  check(game.flags.has(GALLERY_COUNT_SEEN) && residentLines.join(',') === 'spark,spark,player',
    'The whole count scene did not play, exactly once and in order');
  player.god = false;
  game.playerDied();
  p.step(3);
  check(!player.dead && player.pos.distanceTo(checkpoint) < 0.2, 'Death did not return to the gallery checkpoint');
  game.restartCheckpoint();
  p.step(0.25);
  check(clear() && joint.broken && game.flags.has(GALLERY_COUNT_SEEN), 'Death or Restart Checkpoint lost gallery progress');
  walk(entry.map(([x, z]) => galleryFeet(x, z)));
  check(!game.guide.frame.owns && residentLines.length === 3, 'The count played again on a later pass');
  check(tutorialLines.length === 0, 'Generic freeze tips broke the gallery dialogue timing');
  game.hud.logLine = logLine;
  played.push({ from: fromCoil ? 'Coil' : 'Pump', doubleBack, countedAt: side ? 'Coil' : 'Pump' });
}
return played;

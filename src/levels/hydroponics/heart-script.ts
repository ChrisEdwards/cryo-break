// The one warm room: the welcome, HALCYON's line, and what SPARK has to say (docs/level-2/script.md, sections 3 and 4).
//   through the hatch → fogged and muffled → the garden → SPARK's welcome → he invites you and leads you down → HALCYON → the dock → silence
// He keeps just ahead along the terraces and waits when you stop. Players jump off the balcony as often as they walk down, so nothing here
// depends on the way they take: he cuts across to his dock when they do, and a marker rides on him.
import { CatmullRomCurve3, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3 } from 'three';
import { audio } from '../../audio';
import type { Game, Lamp } from '../../game/game';
import { minJerk, type GuideHandle, type GuideLine } from '../../game/guided';
import { insidePoly, type V3 } from '../../game/level';
import { T } from '../../tuning';
import { plateTexture } from '../shared/liftcar';
import { lineCues } from '../shared/line-cues';
import {
  AIRLOCK_ZONE, ARRIVAL, CONFESSION_DONE, CRADLE, DOCK_APPROACH, DOCK_DECK, DOCK_MARK, dockAt, GARDEN_INVITED, GARDEN_LINE_HEARD, GARDEN_WELCOMED, GROUND, HEART,
  HEART_ARRIVAL, HEART_ARRIVAL_YAW, HEART_PASSAGE, HEART_PLAN, MAIN, MAIN_FOOT, toDock, WAKE_SIGN, WALK_DOWN, WALK_LENGTH, walked,
} from './heart-layout';
import { day as daylit } from './heart-bounce';
import { SPARK_GREEN } from './layout';
import { LAST_CLIMB, RISER, TANK } from './riser-layout';
import { GARDEN_AIRLOCK, GARDEN_DOOR, GARDEN_OPEN, GARDEN_PORTAL, GARDEN_STEP, TENDING_DECK } from './tower-layout';

/** Dev only: stands on the arrival terrace with the garden open. */
export const HEART_VISIT = 'heart';
/** Dev only: at the dock with the confession over, where the climb begins. */
export const HEART_CONFESSED = 'heart-confessed';

const K = T.heart;
const PERCH = new Vector3(...CRADLE), HOVER = PERCH.clone().add(new Vector3(0, 0.62, 0));
/** Where he waits for the player: over the plants, on their side of the lamp. He comes down past its shade, not through it. */
const LOOKOUT = new Vector3(dockAt(-0.9, -0.9)[0], GROUND + K.lookout, dockAt(-0.9, -0.9)[1]), LOWERED = LOOKOUT.clone().setY(HOVER.y);
/** His way down the walk, at head height, to the player's side of the cradle and in under the lamp's shade. */
const TRAIL = new CatmullRomCurve3([...WALK_DOWN.slice(0, -1).map(([x, y, z]) => new Vector3(x, y + K.leadHeight, z)), LOWERED], false, 'centripetal');
TRAIL.arcLengthDivisions = 600;
/** SPARK's own green, on the HUD only: the garden keeps its gold. */
const CALL = 'heart-call';
/** He swings out round the main on his way home, so the player sees where he goes. */
const FLIGHT_BEND = new Vector3(109.2, GROUND + 9.5, -59);
/** Past here is the garden's side of the sill. */
const HATCH_LINE = -83.1;
/** Past here nothing of the player is under the hatch, where it hangs or on its way down. */
const CLEAR_OF_HATCH = GARDEN_AIRLOCK.inner + 1.3;
const MARK = new Vector3(...DOCK_MARK);
/** Where he looks when he can't look at the player: out over the water. */
const AWAY = new Vector3(108, GROUND + 0.4, -41);
/** Where the scene leaves the view: the main's guard and the first ladder behind it, in the light. */
const WAY_OUT = new Vector3(MAIN.x + 0.3, GROUND + K.wayOut, MAIN.z - 3.2);

export function heartBeats(g: Game) {
  const landing: Lamp = g.addLamp({ pos: [MAIN.x, GROUND + 4.4, MAIN_FOOT[2] - 0.6], color: 0xffd79c, intensity: 150, dist: 17 });
  const pool: Lamp = g.addLamp({ pos: [MAIN.x + 3.4, GROUND + 18.6, MAIN.z - 8.4], color: 0xffd08a, intensity: 900, dist: 28,
    spot: { dir: [-0.12, -1, 0.15], angle: 0.2, len: 19, beam: K.mainBeam, motes: true } });
  landing.gain = pool.gain = K.mainBefore;
  const sign = new Mesh(new PlaneGeometry(1.5, 0.46), new MeshBasicMaterial({ map: plateTexture([['WAKE + 0', 92, '#e9e2c4']], 480, 148, '#3b4526', '#a9a274') }));
  sign.position.set(...WAKE_SIGN);
  sign.rotation.y = Math.PI;
  g.scene.add(sign);
  g.tagZone(sign, sign.position);
  // The grow panels' light. It sinks while he confesses, so what is left is his lamp.
  const daylight = g.lamps.filter(({ def, pos }) => !def.spot && def.intensity > 200 && insidePoly(HEART_PLAN, pos.x, pos.z));
  let day = daylit.value = 1;

  let home: 'away' | 'leading' | 'flying' | 'hover' | 'docked' | 'rising' = 'away';
  let flight = 0, flightTime: number = K.flight, settle = 0, lowered = 0;
  /** Down the walk: metres along it, his speed, how far he has swung onto it (or off it), and where the player last was on it. */
  let led = 0, pace = 0, joined = 1, followed = 0, beckoned = false;
  const from = new Vector3(), bend = new Vector3(), facing = new Vector3(), look = new Vector3(), eye = new Vector3();
  let optic = 1, opticTo = 1, turned = false;
  let glass = 1, muffled = 0, arrivedFor = 0, sheltering = false, straggling = 0;
  let welcomedAt = Infinity, invitedAt = Infinity, heardAt = Infinity;
  const marker = new Vector3();
  let marked = false, nearest = Infinity, strayed = 0, atMain = 0, called = false, turnedBack = false, flare = 0;
  let confession: GuideHandle | undefined;
  /** 0 on SPARK to 1 on the main, once he has sent the player on. */
  let onward = -1;
  const regard = new Vector3();
  const cues = lineCues(g);

  const inGarden = () => g.zone?.id === HEART || g.zone?.id === HEART_PASSAGE;
  /** HALCYON's robots don't follow the player in: from the airlock on, they hold still. Nothing bars the doorway itself,
   *  because a robot caught between a barrier and the player would plug it. */
  const sheltered = () => inGarden() || g.zone?.id === AIRLOCK_ZONE || g.zone?.id === RISER;
  const onDock = () => insidePoly(DOCK_DECK, g.player.pos.x, g.player.pos.z) && Math.abs(g.player.pos.y - GROUND) < 0.6;
  const over = (group: string) => g.dialogue.pending(group) === 0;

  /** Cold glass in warm wet air: the visor fogs on the way in and the world sounds far off, until the suit warms. */
  function thaw(dt: number) {
    const p = g.player.pos, zone = g.zone?.id;
    glass = zone === HEART ? glass * Math.exp(-dt / K.fogClears) : Math.min(1, glass + dt / (inGarden() ? Infinity : K.fogReturns));
    const humid = zone === HEART ? 1 : zone === HEART_PASSAGE ? Math.max(0, Math.min(1, (p.x - 104) / 7)) : 0;
    const fog = glass * humid;
    g.hud.visorFog(fog * K.fog);
    const want = fog < 0.02 ? 0 : fog * K.muffle;
    if (Math.abs(want - muffled) > 0.01 || (want === 0 && muffled !== 0)) audio.setVacuum(muffled = want, 0.2);
  }

  function shelter() {
    const now = sheltered();
    if (now === sheltering) return;
    sheltering = now;
    // The tank keeps the quiet until its own fight starts.
    if (!now) return g.zone?.id === TANK || g.zone?.id === LAST_CLIMB ? undefined : audio.startMusic();
    audio.stopMusic();
    g.projectiles.clearEnemy();
    let out = 0;
    for (const e of g.enemies) if (!e.dead) {
      e.standDown();
      e.alerted = false;
      // One that leapt through with the player, or rode in on the visor, goes back over the sill.
      const onSill = Math.abs(e.pos.x - GARDEN_PORTAL.x) < GARDEN_PORTAL.w / 2 + 0.5 && e.pos.y > TENDING_DECK - 0.5;
      if (e.pos.z < HATCH_LINE || !(onSill || insidePoly(HEART_PLAN, e.pos.x, e.pos.z))) continue;
      g.fx.sparkBurst(e.chest, new Vector3(0, 0.4, -1), 12, 0xffc080, 5);
      const [, y, z] = GARDEN_STEP;
      e.warp(new Vector3(GARDEN_PORTAL.x + (out % 3 - 1) * 1.6, y, z - 3 - Math.floor(out / 3) * 1.6));
      out++;
    }
  }

  /** The hatch comes down behind the player, as SPARK said it would: he opens it once. Run back under it before it lands and it
   *  lifts again. Once it is down it stays down, and it opens for anyone put back on the hall's side. */
  function closeBehind(dt: number) {
    const zone = g.zone?.id, door = g.doors.find(({ def }) => def.id === GARDEN_DOOR);
    if (!door) return;
    const past = inGarden() || zone === RISER || zone === TANK || zone === LAST_CLIMB;
    // The hall's zone starts a little inside the leaf, so once it is down the leaf itself says which side you are on.
    const { x, y, z } = g.player.pos, behindIt = z > door.base.z && z <= CLEAR_OF_HATCH && Math.abs(x - GARDEN_PORTAL.x) < GARDEN_PORTAL.w / 2 && Math.abs(y - TENDING_DECK) < 3;
    const clear = past || (zone === AIRLOCK_ZONE && z > CLEAR_OF_HATCH);
    const down = g.doorShuts.has(GARDEN_DOOR); // or on its way: SPARK drifting back over the line doesn't lift it again
    straggling = clear && !down && g.spark.position.z < CLEAR_OF_HATCH ? straggling + dt : 0;
    const shut = g.flags.has(GARDEN_OPEN) && ((clear && (down || straggling === 0 || straggling > K.hatchWaits)) || (behindIt && down && door.open === 0));
    if (shut === down) return;
    if (!shut) { g.doorShuts.delete(GARDEN_DOOR); return; }
    g.doorShuts.add(GARDEN_DOOR);
    // Nothing of HALCYON's is left standing under it.
    for (const e of g.enemies) if (!e.dead && e.pos.z > GARDEN_STEP[2] && e.pos.z < CLEAR_OF_HATCH && Math.abs(e.pos.x - GARDEN_PORTAL.x) < GARDEN_PORTAL.w / 2 + 0.5 && Math.abs(e.pos.y - TENDING_DECK) < 3)
      e.warp(new Vector3(e.pos.x, GARDEN_STEP[1], GARDEN_STEP[2] - 3));
  }

  /** Rides on SPARK from the moment he leaves until the player is standing with him. */
  function mark() {
    marker.copy(g.spark.position).y += K.marker;
    const on = (home === 'leading' || home === 'flying' || home === 'hover') && g.zone?.id === HEART && !confession && !g.flags.has(CONFESSION_DONE) && !onDock();
    if (on === marked) return;
    marked = on;
    g.hud.objective(on ? marker : null, SPARK_GREEN, 'SPARK');
  }

  /** For a player who is lost: at the main, which is still shut, or getting no nearer. Once each, then the marker has to do. */
  function guide(dt: number) {
    if (home === 'leading') {
      // He is in plain sight a few steps on: a chirp and a flash of his eye do it, once for every time the player stops.
      const left = toDock(g.player.pos.toArray());
      if (left < nearest - 1.5) { nearest = left; strayed = 0; beckoned = false; } else strayed += dt;
      if (beckoned || strayed < K.callAfter) return;
      beckoned = true;
      flare = 1;
      audio.play('spark_chirp', { pos: g.spark.position });
      return;
    }
    if (home !== 'hover' || confession || onDock() || g.flags.has(CONFESSION_DONE) || g.zone?.id !== HEART) { strayed = atMain = 0; return; }
    const { x, y, z } = g.player.pos, left = toDock([x, y, z]);
    if (left < nearest - 1.5) { nearest = left; strayed = 0; } else strayed += dt;
    atMain = y < GROUND + 2 && Math.hypot(x - MAIN_FOOT[0], z - MAIN_FOOT[2]) < K.atMain ? atMain + dt : 0;
    const shut = !turnedBack && atMain > K.atMainFor;
    if (!shut && (called || strayed < K.callAfter)) return;
    g.say('spark', shut ? 'Not yet. Come see me first.' : 'Over here, Engineer. Across the pond.', {
      group: CALL, maxWait: 3, finish: true, cue: false, valid: () => !onDock(), onStart: () => {
        if (shut) turnedBack = true;
        else called = true;
        strayed = 0;
        flare = 1;
        audio.play('spark_chirp', { pos: g.spark.position });
      },
    });
  }

  /** Off to his dock: ahead of a player who is on the walk, or straight there. */
  function leave() {
    if (g.zone?.id !== HEART) return; // still in the passage: he stays with them until they are out
    const at = walked(g.player.pos.toArray(), 14);
    if (at === undefined ? g.player.pos.y < GROUND + 0.6 : at > WALK_LENGTH - K.cutAcross) return flyHome();
    home = 'leading';
    followed = at ?? 0;
    led = Math.min(WALK_LENGTH, followed + 2);
    pace = joined = lowered = strayed = 0;
    nearest = Infinity;
    beckoned = false;
    from.copy(g.spark.position);
  }

  /** Ahead of the player along the walk. He waits when they stop, and never turns back. */
  function leadOn(dt: number) {
    const { position } = g.spark, { pos } = g.player, at = walked(pos.toArray());
    if (pos.y < GROUND + 0.6 && g.player.grounded && (at === undefined || at - led > K.cutAcross)) return flyHome();
    followed = at ?? followed;
    const want = Math.max(0, Math.min(K.leadPace, (Math.min(WALK_LENGTH, followed + K.lead) - led) * 3));
    pace += (want - pace) * (1 - Math.exp(-dt * 5));
    led = Math.min(WALK_LENGTH, led + pace * dt);
    joined = Math.min(1, joined + dt / K.joinWalk);
    TRAIL.getPointAt(led / WALK_LENGTH, position);
    // Over the head of anyone he passes.
    position.y += Math.sin(g.time.now * 2.4) * 0.05 + 0.7 * Math.exp(-(((position.x - pos.x) ** 2 + (position.z - pos.z) ** 2) / 4));
    position.lerpVectors(from, position, minJerk(joined));
    if (pace > 1.5) TRAIL.getPointAt(Math.min(1, (led + 4) / WALK_LENGTH), look);
    else look.copy(pos).y += T.player.eye;
    if (WALK_LENGTH - led > 0.05) return;
    // There: in under the shade, onto his spot over the cradle.
    home = 'hover';
    from.copy(position);
    joined = 0;
    lowered = 1;
  }

  function flyHome() {
    home = 'flying';
    flight = lowered = strayed = 0;
    joined = 1;
    nearest = Infinity;
    from.copy(g.spark.position);
    const run = from.distanceTo(LOOKOUT);
    flightTime = Math.max(1.2, Math.min(K.flight, run / 7));
    if (run > 18) bend.copy(FLIGHT_BEND);
    else bend.copy(from).lerp(LOOKOUT, 0.5).setY(Math.max(from.y, LOOKOUT.y) + 1.4);
  }

  function moveSpark(dt: number) {
    const { position } = g.spark, t = g.time.now;
    if (home === 'leading') leadOn(dt);
    else if (home === 'flying') {
      flight = Math.min(1, flight + dt / flightTime);
      const k = flight * flight * (3 - 2 * flight), l = 1 - k;
      look.copy(position);
      position.set(
        l * l * from.x + 2 * l * k * bend.x + k * k * LOOKOUT.x,
        l * l * from.y + 2 * l * k * bend.y + k * k * LOOKOUT.y + Math.sin(t * 2.6) * 0.05,
        l * l * from.z + 2 * l * k * bend.z + k * k * LOOKOUT.z,
      );
      look.subVectors(position, look);
      if (look.lengthSq() > 1e-6) look.setLength(4).add(position);
      else look.copy(PERCH);
      if (flight === 1) home = 'hover';
    } else {
      settle = Math.max(0, Math.min(1, settle + (home === 'docked' ? dt : -dt) / K.docking));
      const k = settle * settle * (3 - 2 * settle);
      const down = home !== 'hover' || (g.player.pos.y < GROUND + 1.5 && Math.hypot(g.player.pos.x - PERCH.x, g.player.pos.z - PERCH.z) < K.near);
      lowered = Math.max(0, Math.min(1, lowered + (down ? dt : -dt) / K.lower));
      const w = lowered * lowered * (3 - 2 * lowered), u = 1 - w;
      position.copy(LOOKOUT).multiplyScalar(u * u).addScaledVector(LOWERED, 2 * u * w).addScaledVector(HOVER, w * w);
      position.lerp(PERCH, k).y += Math.sin(t * 2.1) * 0.05 * (1 - k);
      if (joined < 1) position.lerpVectors(from, position, minJerk(joined = Math.min(1, joined + dt / K.joinWalk)));
      if (turned) look.copy(AWAY);
      else if (onward >= 0 && confession) look.copy(WAY_OUT);
      else look.copy(eye.copy(g.player.pos).setY(g.player.pos.y + T.player.eye));
    }
    facing.lerp(look, 1 - Math.exp(-dt * (turned ? 3.2 : 5)));
    g.spark.lookAt(facing);
    // The model's eye is on its -Z side.
    g.spark.rotateY(Math.PI);
  }

  const confessionLines = (): GuideLine[] => [
    { who: 'spark', text: "Engineer. I have to tell you something. Your pod didn't fail. I broke it.", onStart: () =>
      cues.during("Engineer. I have to tell you something. Your pod didn't fail. I broke it.", K.cues.broke, K.cues.brokeLength, () => { opticTo = K.opticDim; turned = true; }) },
    { who: 'player', text: '…You what?', pause: 1.1 },
    { who: 'spark', text: "All those people died because of my idea. I'm not lying to you on top of that.", pause: 0.8 },
    { who: 'spark', text: "Chief Briggs gave me one last order: 'Wake the Systems Engineer. Get them to the transmitter.' Then HALCYON put him under.", pause: 0.7 },
    { who: 'player', text: 'You could have killed me.', pause: 0.9 },
    { who: 'spark', text: "HALCYON keeps every pod locked. But if one breaks, it has to wake you. It won't let you die.", pause: 0.6 },
    { who: 'spark', text: "Eleven years I tried everything else. …I'm sorry.", pause: 0.8, onStart: () =>
      cues.during("Eleven years I tried everything else. …I'm sorry.", K.cues.sorry, K.cues.sorryLength, () => { opticTo = 1; turned = false; }) },
    { who: 'player', text: "Briggs. …Big man. Terrible coffee. …I remember that much.", pause: 1.8, onStart: () =>
      cues.during("Briggs. …Big man. Terrible coffee. …I remember that much.", K.cues.coffee, K.cues.coffeeLength, () => audio.duck(K.memoryDuck, K.memoryFor)) },
    { who: 'player', text: 'Why me?', pause: 1.2 },
    { who: 'spark', text: "He never said. Just that you'd know what to do.", pause: 0.6 },
    { who: 'player', text: "…I don't.", pause: 1.5 },
    // The one answer he has, and the way out: he looks to the main, and the view follows him round.
    { who: 'spark', text: "Maybe it'll come to you. …Come on. The pipe's empty.", onStart: () =>
      cues.during("Maybe it'll come to you. …Come on. The pipe's empty.", K.cues.onward, K.cues.onwardLength, () => { onward = 0; finish(); }) },
  ];

  function settleSpark() {
    cues.clear();
    onward = -1;
    opticTo = 1;
    turned = false;
  }

  function checkpoint([px, py, pz]: V3, yaw: number) {
    g.checkpoint.pos.set(px, py, pz);
    g.checkpoint.yaw = yaw;
  }

  function confess() {
    confession = g.guided(() => regard.lerpVectors(g.spark.position, WAY_OUT, minJerk(onward)), confessionLines(), {
      id: 'spark-confession', maxHold: K.maxHold, linger: K.linger, zoom: 0.12, turn: 1.35, breakOnDamage: false,
      valid: () => onDock() && !g.flags.has(CONFESSION_DONE),
      onStart: () => {
        g.projectiles.clearEnemy();
        checkpoint(DOCK_APPROACH, -2.05);
        home = 'docked';
        audio.play('gear_latch', { pos: PERCH, volume: 0.4, pitch: 1.35 });
      },
      onEnd: (reason) => {
        confession = undefined;
        settleSpark();
        if (reason === 'done' || reason === 'skipped') finish();
        else if (home === 'docked' && !g.flags.has(CONFESSION_DONE)) home = 'hover';
      },
    });
  }

  /** On his last words, or on a skip: it is said, it won't be said again, and the light moves to the main as its guard drops. */
  function finish() {
    if (g.flags.has(CONFESSION_DONE)) return;
    g.emit(CONFESSION_DONE);
    checkpoint(DOCK_MARK, Math.atan2(DOCK_MARK[0] - MAIN.x, DOCK_MARK[2] - MAIN.z));
    home = 'docked';
  }

  function speak() {
    if (g.player.dead || !inGarden()) return;
    if (!g.flags.has(GARDEN_WELCOMED)) {
      if (arrivedFor > K.welcomeAfter) g.say('spark', "Welcome to my place. I've watered these plants for years. Terrible listeners.", {
        priority: 'story', group: 'heart-welcome', valid: () => inGarden() || g.flags.has(GARDEN_WELCOMED), onStart: () => g.emit(GARDEN_WELCOMED),
      });
      return;
    }
    if (welcomedAt === Infinity) {
      if (!over('heart-welcome')) return;
      welcomedAt = g.time.now;
    }
    if (!g.flags.has(GARDEN_INVITED)) {
      if (g.time.now - welcomedAt > K.inviteAfter) g.say('spark', "My dock's across the pond. Come on over.", {
        priority: 'story', group: 'heart-invite', valid: () => inGarden() || g.flags.has(GARDEN_INVITED), onStart: () => { g.emit(GARDEN_INVITED); leave(); },
      });
      return;
    }
    // Again for a player who went out and came back before hearing him out.
    if (home === 'away' && !g.flags.has(CONFESSION_DONE)) leave();
    if (invitedAt === Infinity) {
      if (!over('heart-invite')) return;
      invitedAt = g.time.now;
    }
    if (!g.flags.has(GARDEN_LINE_HEARD)) {
      if (g.time.now - invitedAt > K.lineGap) g.say('halcyon', 'Please be careful in here, Engineer. It is for the day they wake.', {
        priority: 'story', group: 'heart-line', onStart: () => g.emit(GARDEN_LINE_HEARD),
      });
      return;
    }
    if (heardAt === Infinity) {
      if (over('heart-line')) heardAt = g.time.now;
      return;
    }
    // A player he has just called gets the same beat before he begins.
    if (!over(CALL)) heardAt = g.time.now;
    if (!confession && !g.flags.has(CONFESSION_DONE) && g.time.now - heardAt > K.confessAfter && home === 'hover' && onDock() && g.player.grounded
      && !g.guide.busy && !g.dialogue.current && !g.dialogue.queue.length) confess();
  }

  function visit(confessed: boolean) {
    g.emit(GARDEN_OPEN);
    if (confessed) {
      for (const flag of [GARDEN_WELCOMED, GARDEN_INVITED, GARDEN_LINE_HEARD]) g.emit(flag);
      welcomedAt = invitedAt = heardAt = g.time.now;
      finish();
      settle = lowered = 1;
    }
    g.player.teleport(new Vector3(...(confessed ? DOCK_MARK : HEART_ARRIVAL)), confessed ? g.checkpoint.yaw : HEART_ARRIVAL_YAW);
  }

  return {
    sheltered,
    update(dt: number) {
      shelter();
      closeBehind(dt);
      thaw(dt);
      arrivedFor = g.zone?.id === HEART ? arrivedFor + dt : 0;
      cues.update();
      if (onward >= 0) onward = Math.min(1, onward + dt / K.turnAway);
      speak();
      if (heardAt !== Infinity && !g.player.dead) guide(dt);
      mark();

      if (confession?.state === 'active') {
        // A player who stops anywhere on the dock is eased over to the mark.
        const dx = MARK.x - g.player.pos.x, dz = MARK.z - g.player.pos.z, gap = Math.hypot(dx, dz);
        const pace = Math.min(K.glide, gap * 2.4);
        if (gap > 0.02) g.player.shove.set(dx / gap * pace, 0, dz / gap * pace);
      }
      const done = g.flags.has(CONFESSION_DONE);
      const lit = done ? 1 : K.mainBefore;
      if (pool.beam) pool.beam.userData.base = K.mainBeam * pool.gain;
      for (const lamp of [landing, pool]) lamp.gain += (lit - lamp.gain) * (1 - Math.exp(-dt / K.mainRise));
      day += ((confession?.state === 'active' ? K.hush : 1) - day) * (1 - Math.exp(-dt / K.mainRise));
      for (const lamp of daylight) lamp.gain = day;
      daylit.value = day;
      optic += (opticTo - optic) * (1 - Math.exp(-dt * 4));
      flare = Math.max(0, flare - dt / 1.4);
      g.sparkEye.emissiveIntensity *= optic * (1 + 3 * flare);
      // Afterwards he stays on his cradle until the player moves off, then follows without a word.
      if (done && home === 'docked' && !confession && g.player.pos.distanceTo(MARK) > K.followAfter) home = 'rising';
    },
    /** Returns true while he is at home, so he stops following. */
    placeSpark(dt: number) {
      if (home === 'away') return false;
      if (!inGarden()) settle = 0;
      if (!inGarden() || (home === 'rising' && settle === 0)) {
        home = 'away';
        return false;
      }
      moveSpark(dt);
      return true;
    },
    onEmit(id: string) {
      if (id !== HEART_VISIT && id !== HEART_CONFESSED) return;
      visit(id === HEART_CONFESSED);
      return false;
    },
    onRespawn() {
      confession?.cancel();
      nearest = Infinity;
      strayed = 0;
      // Put back at the top, with him somewhere down the walk: he comes back and sets off with them again.
      if (home === 'leading') {
        home = 'away';
        g.spark.position.copy(g.player.pos).y += K.leadHeight;
      }
    },
    dispose() {
      if (muffled) audio.setVacuum(0);
      if (marked) g.hud.objective(null);
    },
    objective() {
      const { pos } = g.player;
      if (g.zone?.id === AIRLOCK_ZONE || g.zone?.id === HEART_PASSAGE) return 'Go through into the garden.';
      if (home === 'leading') return 'Follow SPARK down the terraces to his dock.';
      if (!g.flags.has(CONFESSION_DONE)) return pos.y > ARRIVAL - 0.5 ? 'Follow the terraces down to SPARK’s dock, across the pond.' : 'Meet SPARK at his dock, across the pond.';
      if (Math.hypot(pos.x - MAIN.x, pos.z - MAIN.z) < 8) return 'Climb the main.';
      return 'Go to the irrigation main, in the middle of the pond.';
    },
  };
}

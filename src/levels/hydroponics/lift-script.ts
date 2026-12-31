// The revelation, in the stranded lift car (docs/level-2/script.md, section 1): one skippable guided moment.
//   climbing → the brake bites → dark, the ropes ringing → a battery lamp → HALCYON → silence → the glass → SPARK →
//   silence → the readout → he pops the hatch, goes up through it, and his light falls back in
// SPARK is in the car with you from the first frame, close enough to touch.
//
// It is first person throughout, and the view never cuts: it drifts, the way eyes do when nobody can look at anybody.
// `release` settles the whole scene, once, however it ends. The hatch then opens by itself, whatever the player does.
import * as THREE from 'three';
import { audio } from '../../audio';
import type { Game, Lamp } from '../../game/game';
import { aimAt, minJerk, wrap, type GuideHandle, type GuideLine } from '../../game/guided';
import { frostify } from '../../render/materials';
import { frostTexture, growFrost, windowFrost, type WindowFrost } from '../../render/window-frost';
import { T } from '../../tuning';
import { CAR_PANE_SIZE, CAR_PANES, HATCH_X, HATCH_Z, type LiftCar, ROOF_Y, ROPE_HITCH } from '../shared/liftcar';
import { lineCues } from '../shared/line-cues';
import { SHAFT_ROPE_TOP, SPIRE } from '../shared/spire-shaft';
import { dressCar } from '../shared/car-dress';
import { CHECK_YOUR_HUD, heatReadoutBeat } from './heat-readout';
import { inShaft, STRANDED_Y } from './layout';

const K = T.strandedLift, Q = K.quiet;
const EMERGENCY = 0x9db8c9;
export const SPARK_LAMP = 0xffb066;
const ICE_DUST = new THREE.Color(0.8, 0.9, 1);

/** How far below its resting place the car is, `t` seconds in: climbing, bitten to a stop, then bobbing on its ropes. */
export function strandedRide(t: number) {
  const stop = K.glide * K.biteFor / 2, held = t - K.brakeAt - K.biteFor;
  if (t <= K.brakeAt) return -K.glide * (K.brakeAt - t) - stop;
  if (held < 0) return -stop * (held / K.biteFor) ** 2;
  return -K.bob * Math.sin(held * K.bobRate * Math.PI * 2) * Math.exp(-held * K.bobDecay);
}

/** What you look at, in the car's own space: the dark car past SPARK, the glass, the way out. */
const OPENING: [number, number, number] = [2.2, 1.68, -1.75], GLASS: [number, number, number] = [-2.476, 1.5, -0.92];
const HATCH_VIEW: [number, number, number] = [HATCH_X + 0.1, ROOF_Y - 0.35, HATCH_Z - 0.1];
const LATCH: [number, number, number] = [HATCH_X + 0.55, ROOF_Y - 0.21, HATCH_Z + 0.64];
/** Where SPARK is, in the car's space: riding with you, closer once you say his name, under the latch, and out over the hatch. */
const SEAT = new THREE.Vector3(0.02, 1.70, -0.86), CLOSE = new THREE.Vector3(-0.4, 1.63, -0.72), AT_LATCH = new THREE.Vector3(HATCH_X + 0.6, ROOF_Y - 0.54, HATCH_Z + 0.77);
/** The middle of the open half of the hatch: his way out bends through here, clear of the coaming and the raised lid. */
const THROUGH = new THREE.Vector3(HATCH_X + 0.22, ROOF_Y - 0.1, HATCH_Z + 0.7), OUTSIDE = new THREE.Vector3(HATCH_X + 0.38, ROOF_Y + 0.8, HATCH_Z + 0.45);
/** The pane you end up looking at: the near one on the ladder's side. */
const NEAR_PANE = 0;

type Look = { yaw: number; pitch: number };

export function strandedLift(g: Game, car: LiftCar, ropes: THREE.Mesh[], workLight: Lamp) {
  const cues = lineCues(g), readout = heatReadoutBeat(g);
  let phase: 'waiting' | 'held' | 'released' = 'waiting';
  let waited = 0, t = 0, since = 0, handle: GuideHandle | undefined;
  let dip = 0; // s left of the blink of black that turns you to the hatch when you skip
  let hatch: 'shut' | 'swinging' | 'open' = 'shut', popAt = Infinity, directed = false;
  let post: THREE.Vector3 = SEAT, watchingGlass = false, exit = 0; // SPARK's place, and how far out through the hatch he is, 0..1

  // ---- the ice
  const ice = frostTexture(growFrost(CAR_PANE_SIZE, 1280, 9));
  const grow = { value: K.frost.from as number }, rime = { value: 0 };
  const panes: WindowFrost[] = CAR_PANES.map(({ pos, yaw }, i) => {
    const pane = windowFrost(ice, CAR_PANE_SIZE, grow, [i % 2 ? -1 : 1, i % 3 === 1 ? -1 : 1]);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(...CAR_PANE_SIZE), pane.material);
    mesh.name = 'Window frost';
    // On the inside of the glass, where the damp is.
    mesh.position.set(pos[0] - Math.sin(yaw) * 0.006, pos[1], pos[2] - Math.cos(yaw) * 0.006);
    mesh.rotation.y = yaw + Math.PI;
    mesh.renderOrder = 2;
    mesh.userData.noShadow = true;
    car.car.add(mesh);
    return pane;
  });
  // This car's steel whitens too, in the ring's own hoarfrost.
  const weather = { value: new THREE.Vector3(0, 0.05, 0.12) };
  const ventGlow = dressCar(g, car, weather);
  ventGlow(1);
  // Its materials are the station's, so it gets its own.
  const cold = new Map<THREE.Material, THREE.Material>();
  const freezes = new Set(['grate', 'hazard'].map((name) => g.mats[name]));
  car.car.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !freezes.has(o.material)) return;
    if (!cold.has(o.material)) cold.set(o.material, frostify(o.material as THREE.MeshStandardMaterial, rime));
    o.material = cold.get(o.material)!;
  });

  // ---- the light
  const shaft = g.lamps.filter((lamp) => inShaft(lamp.pos) && lamp !== car.lamp && lamp !== workLight && !car.beacons.includes(lamp));
  const fill = g.scene.environmentIntensity;
  const battery = { on: 0, colour: new THREE.Color(EMERGENCY) };
  /** SPARK's headlamp: a real beam, so once he is out on the roof the hatch throws its shadow down into the car. */
  const beam = g.addLamp({ pos: car.local(...LATCH).toArray(), color: SPARK_LAMP, intensity: 42, dist: 9, spot: { dir: [0, -1, 0], angle: 0.52, len: 4.6, beam: 0.34 } });
  beam.gain = workLight.gain = 0;
  let lamp = 0, lampTo: number = K.lamp.idle, power = 1;
  const lens = new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false });
  const flare = new THREE.SpriteMaterial({ map: glow(), color: 0x000000, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false });

  const headlamp = new THREE.Group();
  function wearLamp() {
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.03, 0.05, 14), g.mats.steel!);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.028, 16), lens), halo = new THREE.Sprite(flare);
    for (const part of [housing, glass, halo]) part.position.set(0, -0.085, -0.125);
    housing.rotation.x = Math.PI / 2;
    glass.position.z = -0.152; glass.rotation.y = Math.PI;
    halo.position.z = -0.17; halo.scale.setScalar(0.62);
    for (const part of [glass, halo]) part.userData.noShadow = true;
    headlamp.add(housing, glass, halo);
    g.spark.add(headlamp);
  }

  // ---- where you look
  const eye = () => g.player.eye();
  const lean = new THREE.Vector3(), leanTo = new THREE.Vector3();
  const drift = { from: { yaw: 0, pitch: 0 }, t: 0, dur: 1, to: (): Look => at(car.local(...OPENING)) };
  const look = { yaw: 0, pitch: 0 }, aim = new THREE.Vector3();
  let glassAt = Infinity;
  const at = (p: THREE.Vector3): Look => aimAt(eye().add(leanTo), p);

  function drifting(to: () => Look, dur: number, forward?: THREE.Vector3) {
    drift.from = { ...look }; drift.t = 0; drift.dur = dur; drift.to = to;
    if (forward) leanTo.copy(forward); else leanTo.set(0, 0, 0);
  }

  function gaze(dt: number) {
    drift.t += dt;
    const k = minJerk(drift.t / drift.dur), to = drift.to();
    look.yaw = drift.from.yaw + wrap(to.yaw - drift.from.yaw) * k;
    look.pitch = drift.from.pitch + (to.pitch - drift.from.pitch) * k;
    // nobody holds their head perfectly still
    const yaw = look.yaw + Math.sin(t * 0.61) * 0.006, pitch = look.pitch + Math.sin(t * 0.83 + 1) * 0.005;
    aim.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(6).add(eye());
  }

  // ---- the words
  const lines: GuideLine[] = [
    { who: 'halcyon', text: 'I have stopped the lift. It is cold where you are, Engineer. Rest there.' },
    { who: 'player', text: 'SPARK… HALCYON said our fire was seen.', pause: Q.spark, onStart: () => { post = CLOSE; drifting(() => at(g.spark.position), K.toSpark); } },
    { who: 'spark', text: 'Seen by who?', pause: Q.seenBy, onStart: () => { lampTo = K.lamp.low; } },
    { who: 'player', text: 'Not who. What. It looks for heat.', pause: Q.what, onStart: () =>
      cues.during('Not who. What. It looks for heat.', K.cues.heat, K.cues.heatLength, () => {
        const pane = car.local(...GLASS);
        drifting(() => at(pane), K.toGlass, pane.clone().sub(eye()).setY(-0.02).setLength(K.lean));
        glassAt = t + K.toGlass * 0.7;
        watchingGlass = true; // he turns to see what you see, and his lamp with him
      }) },
    { who: 'spark', text: 'How do you know?', pause: Q.how },
    { who: 'player', text: '…I just do.', pause: Q.justDo },
    { who: 'spark', text: '…And I lit a fireball.', pause: Q.fireball, onStart: () => {
      drifting(() => at(g.spark.position), K.toSpark);
      watchingGlass = false;
      glassAt = Infinity;
      lampTo = K.lamp.on;
    } },
    { who: 'player', text: 'We both did.', pause: Q.both },
    { who: 'spark', text: 'Seven hundred and twelve people.', pause: Q.people, onStart: () => { lampTo = K.lamp.grief; } },
    { who: 'player', text: 'So if we run hot again, it could come back.', pause: Q.again },
    { ...readout.line, pause: Q.cold, onStart: () => {
      lampTo = K.lamp.on;
      cues.during(readout.line.text, CHECK_YOUR_HUD.clip, CHECK_YOUR_HUD.length, () => {
        readout.settle(); // the view stays put while it arrives
      });
      cues.during(readout.line.text, K.cues.wayUp, CHECK_YOUR_HUD.length, () => {
        post = AT_LATCH;
        drifting(() => at(car.local(...HATCH_VIEW)), K.toHatch);
      });
    } },
  ];

  function begin() {
    phase = 'held';
    // Every line is due at the same moment: `after` counts from here, and the order does the rest.
    handle = g.guided(() => aim, lines.map((line) => ({ ...line, after: K.firstLine })), {
      id: 'stranded-lift', maxHold: K.maxHold, linger: K.linger, turn: 0.6, zoom: 0.1, breakOnDamage: false, onEnd: release,
    });
  }

  /** However it ended, this is how it leaves things: control back, the readout on, and the hatch about to go. */
  function release(reason: string) {
    if (phase === 'released') return;
    phase = 'released';
    since = 0;
    handle = undefined;
    cues.clear();
    leanTo.set(0, 0, 0);
    glassAt = Infinity;
    readout.settle();
    g.restraint.release('stranded-lift');
    dip = reason === 'skipped' ? K.skipDip : 0;
    g.hud.fade(dip ? 1 : 0);
    lampTo = K.lamp.way;
    post = AT_LATCH;
    watchingGlass = false;
    if (reason !== 'done') seated.copy(AT_LATCH); // behind the skip's blink, or your own death
    battery.on = 1;
    struck = true;
    popAt = reason === 'skipped' ? K.skipDip : K.popAt;
    if (reason === 'done' || reason === 'skipped') direct();
  }

  /** Where to go. A player who died or restarted in here still hears it, once. */
  function direct() {
    if (directed) return;
    directed = true;
    g.say('spark', "Roof hatch. I'll light the way.", { priority: 'story', group: 'roof-hatch', valid: () => inShaft(g.player.pos) && g.player.pos.y < STRANDED_Y + ROOF_Y, finish: true });
  }

  // ---- the car
  let bitten = false, died = false, struck = false, creakAt = 0, tickAt = 0, spoke = 0, breath = 0;

  function ride() {
    const drop = strandedRide(t);
    car.car.position.y = STRANDED_Y + drop;
    car.lamp.pos.y = car.local(0, 2.18, 0).y + drop;
    for (const rope of ropes) {
      rope.position.y = STRANDED_Y + drop + ROPE_HITCH;
      rope.scale.y = SHAFT_ROPE_TOP - rope.position.y;
    }
    return drop;
  }

  function iceDust(count: number, from: () => THREE.Vector3) {
    for (let i = 0; i < count; i++) g.fx.smoke.spawn(from(), new THREE.Vector3((Math.random() - 0.5) * 0.3, -0.5 - Math.random() * 0.6, (Math.random() - 0.5) * 0.3),
      ICE_DUST, 0.02 + Math.random() * 0.03, 2.4 + Math.random() * 2, 0.12, 0.8, 0, 0.6);
  }

  function bite() {
    if (bitten || t < K.brakeAt) return;
    bitten = true;
    audio.play('lift_brake', { follow: () => car.local(-2.6, 4.2, 0) });
    audio.play('rope_ring', { follow: () => car.local(0, 5.4, 0) });
    g.fx.addTrauma(0.62);
    for (const side of [-1, 1]) {
      const shoe = car.local(side * 2.74, 2.3, 0.04);
      g.fx.sparkBurst(shoe, new THREE.Vector3(-side * 0.1, -1, 0), 60, 0xffc080, 6);
      g.fx.flash(shoe, 0xffb070, 30, 6, 0.24);
    }
    iceDust(40, () => car.local((Math.random() - 0.5) * 4.6, 2.42, (Math.random() - 0.5) * 4.6));
    screen('BRAKE SET', 0);
  }

  /** The lamp dies, and after a while in the dark the battery one strikes. */
  function blackout() {
    if (!died && t >= K.brakeAt + K.darkAfter) {
      died = true;
      car.lamp.gain = 0;
      audio.play('light_pop', { pos: car.lamp.pos, volume: 0.6, pitch: 0.8 });
      audio.play('power_drop', { pos: car.local(0, 4, 0), volume: 0.45, pitch: 0.8 });
    }
    const dark = K.brakeAt + K.darkAfter, lit = dark + K.darkFor;
    if (!struck && t >= lit) {
      struck = true;
      audio.play('gear_latch', { pos: car.lamp.pos, volume: 0.32, pitch: 1.5 });
    }
    battery.on = THREE.MathUtils.smoothstep(t, lit, lit + K.strikeFor) * (t < lit + K.strikeFor ? 0.35 + 0.65 * Number(Math.sin(t * 47) + Math.sin(t * 31) > -0.4) : 1);
    // in out of Level 1's black, then the real thing: nothing left but SPARK's own glow
    g.hud.fade(t < dark ? 1 - THREE.MathUtils.smoothstep(t, 0, 0.45) : K.black * (1 - THREE.MathUtils.smoothstep(t, lit, lit + 0.5)));
  }

  function screen(state: string, speed: number) {
    car.drawScreen({
      deck: SPIRE.deck, state, ascending: speed > 0, arrived: false, active: true, gate: 'LOCKED', brake: speed > 0 ? 'OFF' : 'SET', speed,
      chevrons: null, pos01: (STRANDED_Y - SPIRE.y0) / (SPIRE.landing - SPIRE.y0), ticks: 2, from: 'D2', to: 'D3 HYDROPONICS', blink: 0,
    }, true);
  }

  function lights(dt: number) {
    const climbed = !inShaft(g.player.pos) ? 1 : THREE.MathUtils.smoothstep(g.player.pos.y, STRANDED_Y + 0.6, STRANDED_Y + ROOF_Y);
    const to = phase === 'held' ? Number(!bitten) : THREE.MathUtils.lerp(K.inCar, 1, climbed);
    power += (to - power) * (1 - Math.exp(-dt * (phase === 'held' ? 14 : 1.4)));
    if (phase === 'released' && climbed === 1 && power > 0.99) power = 1;
    for (const lamp of shaft) lamp.gain = THREE.MathUtils.lerp(K.outside, 1, power);
    g.mains = THREE.MathUtils.lerp(K.fill, 1, power);
    g.scene.environmentIntensity = fill * g.mains;
    ventGlow(0.1 + 0.9 * power);
    if (died || phase === 'released') {
      car.lamp.def.color = EMERGENCY; car.lamp.def.intensity = K.emergency; car.lamp.def.flicker = 'steady';
      car.lamp.mat?.emissive.copy(battery.colour);
      car.lamp.gain = battery.on;
    }
    lamp += (lampTo - lamp) * (1 - Math.exp(-dt * K.lampEase));
    // Past the roof his lamp is only a work light again.
    const inside = THREE.MathUtils.clamp((STRANDED_Y + ROOF_Y - 0.4 - g.player.pos.y) / 0.8, 0, 1);
    // In the car he is an arm's length from the steel he lights, and from you.
    const near = THREE.MathUtils.lerp(0.45, 1, exit);
    workLight.gain = phase === 'released' ? Math.min(1, lamp) * near : lamp * 0.45;
    beam.gain = lamp * (phase === 'released' ? inside * near : 1);
    beam.moving = beam.gain > 0.02;
    if (beam.beam) beam.beam.userData.base = hatch === 'shut' ? 0.10 : 0.13;
    const k = Math.min(1.2, lamp) * THREE.MathUtils.lerp(0.5, 1, exit);
    lens.color.setHex(SPARK_LAMP).multiplyScalar(k * 5);
    flare.color.setHex(SPARK_LAMP).multiplyScalar(k * 0.55);
  }

  /** The frost keeps growing after the scene. Nothing in here ever gets warmer. */
  function freeze(dt: number) {
    const F = K.frost, watching = t >= glassAt;
    if (phase === 'held') grow.value = Math.min(F.to, grow.value + dt * ((F.to - F.from) / F.over + (watching ? F.closeUp : 0)));
    else grow.value += (F.after - grow.value) * (1 - Math.exp(-dt / F.afterFor));
    rime.value = K.rime * Math.min(1, (grow.value - F.from) / (F.to - F.from));
    weather.value.set(rime.value * 0.12, 0.04 + rime.value * 0.3, 0.12);
    const { x, y, z } = panes[NEAR_PANE]!.breath.value, age = t - glassAt;
    const puffs = K.breaths.map((when) => age - when).filter((a) => a >= 0);
    const last = puffs.length ? Math.min(...puffs) : Infinity;
    const wet = phase === 'held' && last < Infinity ? Math.min(1, last / 0.7) * Math.exp(-Math.max(0, last - 0.7) / K.breathFade) : 0;
    panes[NEAR_PANE]!.breath.value.set(x, y, z, wet);
    if (puffs.length > breath) { breath = puffs.length; audio.play('exhale', { volume: 0.4, pitch: 0.82 }); }
    if (watching && phase === 'held' && t >= tickAt) {
      tickAt = t + 0.7 + Math.random() * 0.9;
      audio.play('frost_form', { follow: () => car.local(...GLASS), volume: 0.9 });
    }
  }

  /** The cables, while nobody is talking. They leave the words alone, and the silences belong to them. */
  function creak(dt: number) {
    spoke = g.dialogue.current ? 0 : spoke + dt;
    if (!struck || spoke < K.creakAfter || t < creakAt) return;
    creakAt = t + K.creakEvery[0] + Math.random() * (K.creakEvery[1] - K.creakEvery[0]);
    const cx = (Math.random() - 0.5) * 2, cy = 5 + Math.random() * 4;
    audio.play('cable_creak', { follow: () => car.local(cx, cy, 0), volume: 0.75, pitch: 0.85 + Math.random() * 0.3 });
  }

  function open(dt: number) {
    since += dt;
    if (dip > 0) {
      const up = at(car.local(...HATCH_VIEW));
      if (dip === K.skipDip) { g.player.yaw = up.yaw; g.player.pitch = up.pitch; lean.set(0, 0, 0); }
      dip = Math.max(0, dip - dt);
      g.hud.fade(Math.min(1, dip / K.skipDip * 1.4));
    }
    if (hatch === 'shut' && since >= popAt) {
      hatch = 'swinging';
      const latch = car.local(...LATCH);
      audio.play('arc_crackle', { pos: latch, volume: 0.6 });
      audio.play('gear_latch', { pos: latch, volume: 0.8, pitch: 1.1 });
      g.fx.sparkBurst(latch, new THREE.Vector3(-0.2, -0.75, 0.35), 34, 0xffc27a, 3.4);
      g.fx.flash(latch, 0xffc890, 30, 5, 0.16);
      iceDust(30, () => car.local(HATCH_X + (Math.random() - 0.5) * 1.3, ROOF_Y - 0.06, HATCH_Z + (Math.random() - 0.5) * 1.3));
      audio.startMusic();
    }
    if (hatch === 'shut') return;
    const swung = (since - popAt) / K.swing;
    exit = Math.min(1, Math.max(0, (since - popAt - K.exitAt) / K.exitFor));
    if (hatch === 'open') return;
    car.setHatch(swung < 1 ? minJerk(Math.max(0, swung)) : 1);
    if (swung < 1) return;
    hatch = 'open';
    g.level.ladders.push(car.serviceLadder());
    audio.play('door_bang', { pos: car.local(HATCH_X - 0.65, ROOF_Y, HATCH_Z + 0.55), pitch: 1.18, volume: 0.5 });
    g.fx.addTrauma(0.06);
  }

  // ---- SPARK, in the car with you
  const facing = new THREE.Vector3(), face = new THREE.Vector3(), place = new THREE.Vector3(), beamAim = new THREE.Vector3(), lit = new THREE.Vector3();
  /** where he is in the car's space, without the bobbing */
  const seated = SEAT.clone();

  /** Beside you; at the worst of it he can't look. Then up under the latch, and out ahead of you once the lid is over. */
  function placeSpark(dt: number, drop: number) {
    const grieving = lampTo === K.lamp.grief, working = phase === 'released' && exit === 0, held = t - K.brakeAt;
    seated.lerp(post, 1 - Math.exp(-dt * (post === AT_LATCH ? 4.2 : 1.7)));
    place.copy(seated);
    if (exit > 0) {
      const k = exit * exit * (3 - 2 * exit), l = 1 - k;
      place.multiplyScalar(l * l).addScaledVector(THROUGH, 2 * l * k).addScaledVector(OUTSIDE, k * k);
    }
    place.y += (grieving ? -0.16 : 0) + Math.sin(g.time.now * 2.1) * (grieving ? 0.012 : 0.028);
    // the car stops and he doesn't, quite
    if (held > 0) place.y += K.jolt * Math.sin(Math.min(Math.PI * 2, held * 6)) * Math.exp(-held * 1.6);
    g.spark.position.copy(car.local(place.x, place.y, place.z)).y += drop;
    face.copy(eye());
    if (grieving) face.copy(car.local(1.6, 0.7, 0.9));
    else if (watchingGlass) face.copy(car.local(...GLASS));
    else if (working || (phase === 'held' && post === AT_LATCH)) face.copy(car.local(...LATCH));
    if (facing.lengthSq() === 0) facing.copy(face);
    facing.lerp(face, 1 - Math.exp(-dt * (grieving ? 1.3 : working ? 6 : 3.2)));
    faceSpark(g.spark, facing);
    // His lamp stays off your face: it lights the deck between you, or what he is looking at.
    if (exit > 0 || phase === 'waiting') face.copy(eye()).y -= 0.5;
    else if (!watchingGlass && !working && post !== AT_LATCH) face.lerp(g.spark.position, 0.42).setY(STRANDED_Y + drop);
    if (lit.lengthSq() === 0) lit.copy(face);
    lit.lerp(face, 1 - Math.exp(-dt * 4));
  }

  function carryLamp() {
    const { position } = g.spark, staged = exit < 1;
    if (!staged) lit.copy(eye()).y -= 0.5;
    beamAim.copy(lit).sub(position).normalize();
    beam.pos.copy(position).addScaledVector(beamAim, 0.2);
    if (staged) workLight.pos.copy(position);
    beam.def.spot!.dir = beamAim.toArray();
    if (beam.beam) {
      beam.beam.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, beamAim.clone().negate());
      beam.beam.position.copy(beam.pos).addScaledVector(beamAim, beam.def.spot!.len / 2);
    }
  }

  let drop = strandedRide(0);
  return {
    start() {
      wearLamp();
      g.restraint.hold('stranded-lift');
      g.hud.fade(1);
      screen('ASCENDING', K.glide);
      Object.assign(look, at(car.local(...OPENING)));
      drift.from = { ...look };
      g.player.yaw = look.yaw; g.player.pitch = look.pitch;
      const pane = panes[NEAR_PANE]!.breath.value, [, py, pz] = CAR_PANES[NEAR_PANE]!.pos;
      pane.set(-(GLASS[2] - pz) * 1, GLASS[1] - py, 0.23, 0);
      gaze(0);
      placeSpark(0, drop);
    },
    /** dt: game time. real: seconds, which is what the words and the view run on */
    update(dt: number, real: number) {
      const riding = inShaft(g.player.pos);
      // Put down somewhere else in the level (the playtest tools do it): the scene has nobody to play to.
      if (!riding && phase !== 'released') { if (handle) handle.cancel(); else release('cancelled'); }
      if (phase === 'waiting') {
        // On a fresh page the sound is still starting, and the brake is the first thing you should hear.
        waited += real;
        if (!audio.starting || waited > 2) begin();
      }
      if (phase === 'waiting') return;
      t += real;
      cues.update();
      bite();
      if (phase === 'held') { blackout(); gaze(real); g.hud.setFrost(0.16 * rime.value / K.rime); }
      else open(dt);
      drop = ride();
      if (phase === 'held') placeSpark(real, drop);
      lean.lerp(leanTo, 1 - Math.exp(-real / (phase === 'held' ? 1.1 : K.leanFor / 3)));
      if (riding || power < 1) lights(real);
      beam.on = headlamp.visible = riding;
      if (!riding) { beam.moving = false; return; }
      creak(real);
      freeze(real);
      carryLamp();
    },
    /** The view rides the car, and leans in to the glass. */
    camera(cam: THREE.PerspectiveCamera) {
      cam.position.add(lean).y += drop;
    },
    /** SPARK's place is the scene's until he is out on the roof. */
    get staging() { return exit < 1; },
    /** From control coming back until he is out. Before the level starts, his place beside you. */
    placeSpark(dt: number) { if (phase !== 'held') placeSpark(dt, drop); },
    get open() { return hatch === 'open'; },
    /** He has nothing left to say in here. */
    get quiet() { return phase === 'released' && g.dialogue.pending('roof-hatch') === 0; },
    onRespawn() {
      if (handle) handle.cancel(); else release('cancelled');
      g.hud.setFrost(0);
      direct();
    },
    dispose() { ice.dispose(); flare.map?.dispose(); g.mains = 1; g.scene.environmentIntensity = fill; },
  };
}

/** SPARK's eye is on his -Z side. */
export function faceSpark(spark: THREE.Object3D, target: THREE.Vector3) {
  spark.lookAt(target);
  spark.rotateY(Math.PI);
}

/** a soft round falloff, for the glare off a lamp */
function glow() {
  const size = 64, data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const r = Math.hypot(x - 31.5, y - 31.5) / 31.5, k = Math.max(0, 1 - r) ** 2.6;
    data.set([255, 255, 255, 255 * k].map(Math.round), (y * size + x) * 4);
    for (let c = 0; c < 3; c++) data[(y * size + x) * 4 + c] = 255 * k;
  }
  const map = new THREE.DataTexture(data, size, size);
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

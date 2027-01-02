// All shaft heights are measured from casting. Only the car and its collision stay in Habitation space.
import { BoxGeometry, BufferGeometry, CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion, SRGBColorSpace, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { audio } from '../../audio';
import { doorSound } from '../../game/door-sound';
import type { Game } from '../../game/game';
import { FREIGHT as F } from '../foundry-refit/layout';
import { freightParts } from '../foundry-refit/freight-shaft';
import { GUIDES } from '../foundry-refit/freight-gear';
import { blockoutMaterial, checkerUV, slabGeometry, type BlockoutSurface } from '../shared/blockout';
import { GATE, GATE_HEIGHT, LIFT, shaft, type Point } from './layout';

const rad = Math.PI / 180, up = new Vector3(0, 1, 0);
const { x, z } = LIFT, gateYaw = 65 * rad;
const width = Math.hypot(GATE[0][0] - GATE[1][0], GATE[0][1] - GATE[1][1]);
const sill = LIFT.shaft * Math.cos(27 * rad);
const outline = shaft.map(([u, w]): Point => [u - x, w - z]);

// One draw per checker colour for each moving assembly.
function assembly(g: Game, root: Group) {
  const lots = new Map<BlockoutSurface, BufferGeometry[]>();
  function add(role: BlockoutSurface, geo: BufferGeometry) {
    if (!lots.has(role)) lots.set(role, []);
    lots.get(role)!.push(checkerUV(geo));
  }
  return {
    add,
    box(role: BlockoutSurface, w: number, h: number, d: number, u: number, y: number, v: number, yaw = 0) {
      add(role, new BoxGeometry(w, h, d).rotateY(yaw).translate(u, y, v));
    },
    finish() {
      for (const [role, lot] of lots) root.add(new Mesh(mergeGeometries(lot), g.mats[blockoutMaterial(role)]));
    },
  };
}

function sign(root: Group, text: string, u: number, y: number, v: number, w: number, h: number, ink = '#ffe5ae') {
  if (typeof document === 'undefined') return;
  const canvas = document.createElement('canvas');
  canvas.width = 768; canvas.height = Math.round(canvas.width * h / w);
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#151b23'; c.fillRect(0, 0, canvas.width, canvas.height);
  c.font = '900 ' + canvas.height * 0.75 + 'px Arial';
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = ink;
  c.fillText(text, 384, canvas.height * 0.54, 714);
  const map = new CanvasTexture(canvas); map.colorSpace = SRGBColorSpace;
  const panel = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map }));
  panel.rotation.y = Math.PI; panel.position.set(u, y, v); root.add(panel);
}

function landing(g: Game, wall: Group) {
  const dock = new Group();
  wall.add(dock); dock.position.y = F.dock; dock.rotation.y = gateYaw;
  const { box, add, finish } = assembly(g, dock);
  box('floor', 12.4, 0.38, 2.8, 0, -0.19, 7.49);
  box('interactive', 12.42, 0.32, 0.12, 0, -0.18, 6.06);
  for (const s of [-1, 1]) {
    box('floor', 3.98, 4, 0.24, 2*s, 2, 8.72);
    for (const y of [0.65, 2, 3.35]) box('drum', 3.38, 1.12, 0.11, 2*s, y, 8.55);
    box('interactive', 0.17, 3.8, 0.12, 0.22*s, 2, 8.48);
    box('interactive', 0.32, 4.2, 0.4, 4.16*s, 2.1, 8.6);
  }
  // Upright bridge plate with a marked lip, seen first from below.
  box('floor', 5.8, 2.55, 0.19, 0, 1.28, 6.24);
  for (let i = -5; i <= 5; i++) box('drum', 0.37, 2.32, 0.08, i*0.51, 1.27, 6.12);
  box('interactive', 5.84, 0.18, 0.24, 0, 2.53, 6.2);
  sign(dock, 'DOCKS', 0, 1.32, 6.04, 4.9, 1.18);
  sign(dock, 'DOCKS', 0, 4.8, 8.36, 8.4, 1.3);
  const lamp = new Mesh(new BoxGeometry(4.62, 0.15, 0.5), new MeshBasicMaterial({ color: 0xffdfab }));
  lamp.position.set(0, 5.55, 8.22); dock.add(lamp);
  sign(dock, '↑ HABITATION', 4.5, 3.04, 6.39, 3.1, 0.64, '#90ffdf');
  sign(dock, '↓ FOUNDRY', -4.5, 3.04, 6.39, 3.1, 0.64, '#ffad68');
  for (const u of [-5.94, 5.94]) box('floor', 0.09, 3, 0.09, u, 1.5, 6.48);
  for (const u of [3.6, 4.85]) {
    box('main', 1.07, 0.16, 1.38, u, 0.28, 7.33);
    for (const s of [-1, 1]) {
      box('drum', 0.07, 1.34, 0.07, u + s*0.48, 1, 6.74);
      for (const v of [6.82, 7.8]) box('floor', 0.15, 0.22, 0.22, u + s*0.42, 0.11, v);
    }
    box('drum', 1.04, 0.08, 0.08, u, 1.68, 6.74);
    box('cover', 0.87, 0.68, 0.55, u, 0.7, 7.36);
    box('amberCard', 0.12, 0.7, 0.58, u, 0.7, 7.36);
  }
  for (const u of [3, 4.4, 5.8]) box('drum', 0.06, 1.07, 0.06, u, 0.54, 6.23);
  box('main', 2.86, 0.11, 0.06, 4.4, 1.02, 6.23);
  // Empty paired saddles under the down arrow.
  box('floor', 3, 0.34, 1.74, -4.57, 0.17, 7.25);
  for (const v of [6.6, 7.84]) for (const s of [-1, 1]) {
    box('interactive', 0.36, 1.46, 0.26, -4.57 + s*1.26, 1, v);
    box('drum', 0.78, 0.64, 0.26, -4.57 + s*0.93, 0.65, v);
    box('cover', 0.51, 0.16, 0.3, -4.57 + s*1.19, 1.78, v);
  }
  const strip = new Mesh(new BoxGeometry(3.6, 0.09, 0.16), lamp.material);
  strip.position.set(0, -0.33, 5.97); dock.add(strip);
  for (const u of [-3.85, -1.45, 1.45, 3.85]) {
    box('drum', 0.32, 0.52, 2.69, u, -0.39, 7.53);
    add('drum', new BoxGeometry(0.19, 0.19, 3.05).rotateX(0.54).translate(u, -1.16, 7.56));
  }
  finish();
}

function scenery(g: Game) {
  const wall = new Group(), gate = new Group();
  wall.add(gate); gate.rotation.y = gateYaw; gate.position.y = F.receiving + GATE_HEIGHT;
  const shutter = assembly(g, gate);
  shutter.box('main', width, GATE_HEIGHT, 0.13, 0, -GATE_HEIGHT/2, sill - 0.07);
  for (let i = 1; i < 10; i++) shutter.box('floor', width, 0.06, 0.1, 0, -i/2, sill - 0.15);
  sign(gate, 'RECEIVING', 0, -2.5, sill - 0.23, 6, 1);
  shutter.finish();
  const { box, add, finish } = assembly(g, wall);
  const hole = Array.from({length: 64}, (_, i): Point => [5.68*Math.cos(i*Math.PI/32), 5.68*Math.sin(i*Math.PI/32)]);
  add('floor', slabGeometry(outline, F.receiving, 0.23, [hole]));
  add('ceiling', slabGeometry(outline, F.roof + 0.25, 0.25));
  add('floor', slabGeometry(outline, 0, 0.25));
  for (let i = 0; i < outline.length; i++) {
    const [a,b] = outline[i], [c,d] = outline[(i+1)%outline.length];
    const yaw = Math.atan2(b-d,c-a), w = Math.hypot(c-a,d-b);
    const panel = (role: BlockoutSurface, low: number, high: number) =>
      box(role, w+0.04, high-low, 0.14, (a+c)/2, (low+high)/2, (b+d)/2, yaw);
    panel('floor', 0, F.dock+6);
    panel('wall', F.dock+6, i === outline.length-1 ? F.receiving : F.roof);
    if (i === outline.length-1) panel('wall', F.receiving+GATE_HEIGHT, F.roof);
    else if (i%3 === 1) box('drum', 0.24, F.roof, 0.36, a*0.98, F.roof/2, b*0.98, yaw);
  }
  // The open shaft below receiving ends in a guarded cable slot at the back of the apron.
  box('floor', 0.55, 0.16, 6, -7.5, F.receiving + 0.08, 0);
  for (const angle of GUIDES) {
    const a = angle*rad;
    box('drum', 0.38, F.roof, 0.45, 9.58*Math.sin(a), F.roof/2, -9.58*Math.cos(a), -a);
  }
  for (const s of [-1,1]) {
    box('drum', 0.94, F.roof, 0.32, -7.5, F.roof/2, 4*s);
    box('drum', 0.1, F.roof, 0.06, -9.5, F.roof/2, -1.32+s*0.23);
  }
  for (let i = 1; i < F.roof*3; i++) box('drum', 0.1, 0.04, 0.46, -9.46, i/3, -1.32);
  finish();
  landing(g, wall);
  return { wall, gate };
}

export function rideIn(g: Game) {
  const root = new Group(), { wall, gate } = scenery(g);
  const { deck, weight, lower } = freightParts(g, true);
  deck.rotation.y = weight.rotation.y = Math.PI/2;
  deck.position.y = -0.288;
  weight.position.x = -7.5;
  wall.add(weight);
  root.position.set(x, 0, z); root.add(deck, wall);
  g.scene.add(root); g.tagZone(root, root.position);
  const post = (angle: number, r: number) => new Vector3(x + r*Math.sin(angle*rad), 0, z - r*Math.cos(angle*rad));
  const [start, end, radius] = F.rail;
  for (let a = start; a < end; a += 12.5) g.physics.addRail(post(a, radius), post(a+12.5, radius), 1.06);
  const [px,,pz] = F.pedestal;
  g.physics.addStaticBox(new Vector3(x+pz-F.centre[1], 0.55, z-px+F.centre[0]), new Vector3(0.28, 0.55, 0.19), new Quaternion().setFromAxisAngle(up, F.yaw+Math.PI/2));
  g.physics.addStaticBox(new Vector3(x-7.5, 3, z), new Vector3(0.28, 3, 3));
  const collar = Array.from({length: 36}, (_, i) => g.physics.addRail(post(i*10, 5.52), post(i*10+10, 5.52), 8));
  const release = () => { for (const c of collar.splice(0)) g.physics.world.removeCollider(c, false); };

  const gatePos = new Vector3(x + sill*Math.sin(gateYaw), 1.5, z + sill*Math.cos(gateYaw));
  const brake = 1, duration = (F.receiving-F.resume)/F.speed + brake/2;
  let nextJoint: number = F.resume;
  let elapsed = 0, done = false, opening = 0;
  function place(height: number) {
    wall.position.y = -height;
    lower(height);
  }
  function stop(skip: boolean) {
    if (done) return;
    done = true;
    place(F.receiving);
    release();
    gate.visible = !skip;
    if (!skip) audio.play('lift_stop', { pos: root.position });
    g.hud.fade(0);
    g.emit('arrived');
  }
  const skip = () => stop(true);
  place(F.resume);
  g.hud.fade(1);
  g.guide.offerSkip({ id: 'ride-in', live: () => !done, skip }, { skip: g.input.down('Space') });
  return {
    get done() { return done; },
    skip,
    update(dt: number) {
      if (done) {
        if (gate.visible) {
          const was = opening;
          opening = Math.min(1, opening + dt / 0.55);
          doorSound(was, opening, gatePos, 'heavy');
          gate.scale.y = (1-opening)**2;
          gate.visible = opening < 1;
        }
        return;
      }
      if (!elapsed) g.player.pitch = 0.24;
      elapsed += dt;
      if (elapsed >= duration) return stop(false);
      if (elapsed < 0.7 + dt) g.hud.fade(Math.max(0, 1-elapsed/0.7));
      // Integral of constant speed followed by one second of uniform braking.
      const braking = Math.max(0, elapsed-duration+brake);
      const height = F.resume + F.speed*(elapsed-braking*braking/(2*brake));
      if (height >= nextJoint) {
        audio.play('lift_clack', { pos: new Vector3(x, 0, z + (nextJoint % 4 ? 2.5 : -2.5)), volume: 0.65 });
        nextJoint += 2;
      }
      if (braking > 0 && braking <= dt) audio.play('lift_brake', { pos: root.position });
      place(height);
    },
    dispose() {
      release();
      if (!done) g.guide.offerSkip(null);
    },
  };
}

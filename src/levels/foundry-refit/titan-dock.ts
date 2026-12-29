// Where the HX-8 stands when nobody needs it: two clamp towers, a yoke for its back and the head that charges it.
// Everything is behind z = 3.9, so it never reaches the ground the Titan walks out over. Origin on the back wall, +z to the hall.
import { Color, Group, Mesh, MeshBasicMaterial, TubeGeometry, CatmullRomCurve3, Vector3 } from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { Part } from '../kit/paint';
import { box, rod, tube, turn } from '../kit/shape';
import { loose } from '../kit/live';
import { RING } from '../../render/materials/ring';
import { DOCK } from './layout';

const { PI } = Math;
const ink = 0xe6ddbd;
const lie = (r: number, w: number, seg = 16) => rod(r, w, seg).translate(0, -w / 2, 0).rotateZ(PI / 2);
const point = (r: number, w: number, seg = 16) => rod(r, w, seg).translate(0, -w / 2, 0).rotateX(PI / 2);

/** One tower and its arm. `s` is the side it stands on. The arm is thrown open: the machine let itself out. */
function tower(s: number) {
  const p = new Part();
  // Two channels laced together, on a bolted shoe.
  p.add('castGrey', box(1.7, 0.16, 1.9, 0.03).translate(0, 0.08, 0));
  for (const x of [-0.7, 0.7]) for (const z of [-0.78, 0.78]) p.add('stainless', rod(0.06, 0.13, 6).translate(x, 0.14, z));
  for (const x of [-0.42, 0.42]) {
    p.add('foundryOrange', box(0.12, 8.5, 0.92, 0.014).translate(x, 4.4, 0), { wear: 1 });
    for (const z of [-0.46, 0.46]) p.add('foundryOrange', box(0.3, 8.5, 0.07, 0.012).translate(x, 4.4, z), { wear: 1 });
    p.add('steel', box(0.05, 0.7, 1.5, 0.01).translate(x, 0.5, 0));
  }
  for (let k = 0; k < 11; k++) {
    const y = 0.95 + k * 0.74;
    for (const z of [-0.47, 0.47]) p.add('hullBlack', box(0.92, 0.09, 0.05).rotateZ((k % 2 ? 1 : -1) * 0.62).translate(0, y, z));
    if (k % 3 === 0) p.add('foundryOrange', box(1.0, 0.18, 0.98, 0.012).translate(0, y + 0.32, 0), { shade: 0.85 });
  }
  p.add('castGrey', box(1.3, 0.3, 1.2, 0.05).translate(0, 8.72, 0));
  // Hydraulics up the outer face.
  for (const [z, r] of [[-0.24, 0.05], [-0.08, 0.05], [0.12, 0.032]]) p.add('railSteel', rod(r, 6.1, 10).translate(s * 0.62, 0.3, z));
  for (const y of [1.2, 2.7, 4.2, 5.7]) p.add('steel', box(0.12, 0.08, 0.62).translate(s * 0.62, y, -0.06));
  p.add('charcoal', box(0.4, 0.95, 0.7, 0.05).translate(s * 0.78, 1.35, 0));
  p.add('stainless', lie(0.11, 0.05).translate(s * 1.0, 1.55, 0.14));
  p.add('red', lie(0.06, 0.09).translate(s * 1.0, 1.2, -0.12));
  // The arm: a knuckle, a curved jaw lined with rubber, its ram pulled right in.
  return p;
}

function jaw(s:number){
  const arm = new Part();
  arm.add('castGrey', rod(0.46, 1.25, 24).translate(0, -0.62, 0));
  arm.add('stainless', rod(0.2, 1.5, 18).translate(0, -0.75, 0));
  for (const y of [-0.36, 0.36]) arm.add('foundryOrange', tube([[0, y, 0], [s * 0.35, y, 0.9], [s * 0.3, y, 1.7], [-s * 0.25, y, 2.35]], 0.17, 8), { wear: 1 });
  for (const [x, z, a] of [[0.24, 0.62, 0.32], [0.35, 1.3, -0.02], [0.08, 1.98, -0.62]]) arm.add('foundryOrange', box(0.13, 0.86, 0.3, 0.02).rotateY(s * a).translate(s * x, 0, z), { wear: 1 });
  for (const [x, z, a] of [[0.06, 0.95, 0.28], [0.08, 1.62, -0.2], [-0.32, 2.2, -0.75]]) {
    arm.add('steel', box(0.1, 1.15, 0.62, 0.02).rotateY(s * a).translate(s * x, 0, z));
    arm.add('rubber', box(0.17, 1.06, 0.54, 0.05).rotateY(s * a).translate(s * (x - 0.12), 0, z), { shade: 1.4 });
    for (let k = -2; k <= 2; k++) arm.add('black', box(0.02, 0.05, 0.5).rotateY(s * a).translate(s * (x - 0.21), k * 0.2, z));
  }
  arm.add('yellow', box(0.32, 1.0, 0.2, 0.04).rotateY(-s * 0.75).translate(-s * 0.4, 0, 2.46));
  for (let k = -2; k <= 2; k++) arm.add('black', box(0.35, 0.09, 0.23, 0.01).rotateY(-s * 0.75).translate(-s * 0.4, k * 0.2, 2.46));
  return arm;
}

function fixedTower(s:number){
  const p=tower(s);
  // Flood under the cap, aimed at the machine that isn't there.
  p.add('hullBlack', box(0.5, 0.32, 0.36, 0.04).rotateX(0.5).translate(-s * 0.2, 8.2, 0.72));
  p.lens(box(0.4, 0.22, 0.03, 0.01).rotateX(0.5).translate(-s * 0.2, 8.13, 0.89), 0xffdfb4, 2.1);
  return p;
}

/** The charging head on its slide: a cast shroud, three copper jaws on ribbed insulators. */
function head() {
  const p = new Part();
  p.add('foundryOrange', box(1.9, 1.5, 0.5, 0.12).translate(0, 0, -0.15), { wear: 1 });
  p.add('hullBlack', box(1.62, 1.2, 0.2, 0.08).translate(0, 0, 0.14));
  for (const x of [-0.82, 0.82]) for (const y of [-0.62, 0.62]) p.add('stainless', point(0.055, 0.08, 6).translate(x, y, 0.13));
  for (const [x, y] of DOCK.pins) {
    p.add('boneCeramic', turn([[0, 0], ...Array.from({ length: 6 }, (_, k): [number, number][] => [[0.2, k * 0.09], [0.27, k * 0.09 + 0.02], [0.27, k * 0.09 + 0.045], [0.17, k * 0.09 + 0.07]]).flat(), [0.13, 0.56], [0, 0.56]], 22).rotateX(PI / 2).translate(x, y, 0.2));
    // Copper jaws, blue-black where they arc.
    for (const a of [0, 1, 2, 3]) p.add('copper', box(0.075, 0.17, 0.42, 0.015).rotateX(0.16).translate(0, 0.105, 0).rotateZ(a * PI / 2).translate(x, y, 0.92), { wear: 1 });
    p.add('steel', point(0.165, 0.06, 18).translate(x, y, 0.76));
  }
  for(let j=-4;j<=4;j++) p.add('yellow',box(.081,.11,.025).rotateZ(-.34).translate(j*.165,-.683,.117));
  return p;
}

function cabinet(w: number, h: number, seed: number) {
  const p = new Part();
  p.add('hullBlack', box(w + 0.1, 0.18, 0.98).translate(0, 0.09, 0));
  p.add('sageDark', box(w, h, 0.9, 0.03).translate(0, h / 2 + 0.16, 0), { shade: 0.62, wear: 0.8 });
  const n = Math.round(w / 0.8);
  for (let k = 0; k < n; k++) {
    const x = ((k + 0.5) / n - 0.5) * w, d = w / n - 0.08;
    p.add('sageDark', box(d, h - 0.2, 0.05, 0.015).translate(x, h / 2 + 0.16, 0.46), { shade: 0.74, wear: 1 });
    for (let j = 0; j < 7; j++) p.add('black', box(d - 0.18, 0.026, 0.02).translate(x, 0.5 + j * 0.075, 0.488));
    p.add('steel', box(0.04, 0.24, 0.06, 0.01).translate(x + d * 0.4, h * 0.52, 0.5));
    if ((k + seed) % 2) p.decal({ kind: 'dial', unit: k % 2 ? 'A' : 'V', w: 0.26, max: k % 2 ? 900 : 480, at: k % 2 ? 0.06 : 0.86 }, x, h * 0.8, 0.488);
    else for (let j = 0; j < 3; j++) p.lens(point(0.026, 0.02, 10).translate(x + (j - 1) * 0.12, h * 0.8, 0.49), [0xffa030, 0xffa030, 0xff3a20][j], 1.4);
  }
  return p;
}

/** How full it is, for somebody across the hall: eleven bars in a tall frame. The last two are still out. */
function gauge() {
  const p = new Part();
  p.add('hullBlack', box(0.95, 3.9, 0.16, 0.03));
  p.add('steel', box(1.06, 0.09, 0.22).translate(0, 1.98, 0)); p.add('steel', box(1.06, 0.09, 0.22).translate(0, -1.98, 0));
  for (let k = 0; k < 11; k++) {
    const y = -1.62 + k * 0.324, lit = k < 9;
    if (lit) p.lens(box(0.66, 0.2, 0.05, 0.02).translate(0, y, 0.09), k < 3 ? 0xff7a1c : 0xffa840, 0.75 + k * 0.05);
    else p.add('charcoal', box(0.66, 0.2, 0.05, 0.02).translate(0, y, 0.09));
  }
  return p;
}

/** Three jaws, one arc: it jumps, holds for a blink, and is gone for a few seconds. */
class Arc extends Mesh<TubeGeometry, MeshBasicMaterial> {
  private clock = 0;
  private shots: TubeGeometry[] = [];
  constructor() {
    const strand = (n: number) => {
      const [a, b] = [DOCK.pins[n % 3], DOCK.pins[(n + 1) % 3]];
      return new TubeGeometry(new CatmullRomCurve3(Array.from({ length: 9 }, (_, k) => {
        const t = k / 8, j = Math.sin(t * PI);
        return new Vector3(a[0] + (b[0] - a[0]) * t + Math.sin(n * 7 + k * 2.6) * 0.09 * j, a[1] + (b[1] - a[1]) * t + Math.cos(n * 5 + k * 3.4) * 0.12 * j, 1.1 + 0.2 * j);
      })), 24, 0.013, 4);
    };
    const shots = [0, 1, 2, 3, 4, 5].map(strand);
    super(shots[0], new MeshBasicMaterial({ color: new Color(0x9fc4ff).multiplyScalar(3.2) }));
    this.shots = shots;
    this.name = 'Titan dock arc';
    this.userData.noShadow = true;
    this.visible = false;
  }
  tick(dt: number) {
    this.clock += dt;
    const t = this.clock % 4.7, on = (t > 0.2 && t < 0.34) || (t > 0.42 && t < 0.48) || (t > 2.9 && t < 2.98);
    this.visible = on;
    if (on) this.geometry = this.shots[Math.floor(this.clock * 31) % 6];
  }
}

export function titanDock(b: LevelBuilder) {
  const p = new Part(), at: V3 = [...DOCK.at];
  for (const s of [-1, 1]) p.merge(fixedTower(s), s * DOCK.half, 0, DOCK.depth);
  // Portal beam and the yoke that takes its back.
  for (const y of [7.62, 8.28]) p.add('foundryOrange', box(DOCK.half * 2, 0.09, 0.62, 0.012).translate(0, y, DOCK.depth), { wear: 1 });
  p.add('foundryOrange', box(DOCK.half * 2, 0.6, 0.09, 0.01).translate(0, 7.95, DOCK.depth), { wear: 1 });
  for (let k = -4; k <= 4; k++) p.add('foundryOrange', box(0.06, 0.58, 0.56).translate(k * 0.86, 7.95, DOCK.depth), { shade: 0.8 });
  p.decal({ kind: 'stencil', text: 'HX-8', size: 0.46, color: ink, worn: 0.3 }, 0, 7.95, DOCK.depth + 0.06);
  // Slide rails down the middle, the head on them, two pads for the hips.
  for (const s of [-1, 1]) {
    p.add('hullBlack', box(0.24, 7.6, 0.34, 0.02).translate(s * 0.72, 3.8, 0.6));
    p.add('stainless', box(0.09, 7.2, 0.07, 0.01).translate(s * 0.72, 3.8, 0.8));
    p.add('steel', box(0.2, 0.22, 1.5).translate(s * 0.72, 2.0, 1.2));
    p.add('steel', box(1.05, 1.3, 0.16, 0.05).translate(s * 1.15, 2.1, 1.95));
    p.add('rubber', box(0.92, 1.16, 0.22, 0.09).translate(s * 1.15, 2.1, 2.09), { shade: 1.35 });
    for (let k = -2; k <= 2; k++) p.add('black', box(0.8, 0.05, 0.03).translate(s * 1.15, 2.1 + k * 0.22, 2.205));
  }
  for (const y of [0.8, 2.6, 6.4]) p.add('hullBlack', box(1.7, 0.2, 0.2).translate(0, y, 0.55));

  p.add('stainless', rod(0.09, 2.3, 14).translate(0, DOCK.head + 0.7, 0.95));
  p.add('hullBlack', rod(0.16, 1.5, 14).translate(0, DOCK.head + 1.7, 0.95));
  // Cables as thick as your leg, from the cabinets up over the beam and down to the head.
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
    const o = k * 0.2;
    p.add('rubber', tube([[s * (5.6 - o), 2.2, 0.55], [s * (5.5 - o), 5.4, 0.42 + o * 0.4], [s * (4.4 - o), 6.95 + o * 0.6, 0.5], [s * (2.6 - o * 0.5), 6.5 - o * 0.5, 0.6 + o], [s * (1.45 - o * 0.3), 5.35 - o, 0.9 + o * 0.7], [s * (0.95 - o * 0.6), DOCK.head + 0.3 - o * 1.4, 1.0]], 0.088, 9), { shade: 0.9 });
    p.add('brass', rod(0.115, 0.14, 12).translate(s * (5.6 - o), 2.12, 0.55));
  }
  p.merge(cabinet(2.4, 2.0, 0), -5.55, 0, 0.55); p.merge(cabinet(2.4, 2.0, 1), 5.55, 0, 0.55);
  p.merge(gauge(), 3.02, 4.55, 0.35);
  p.decal({ kind: 'stencil', text: 'CHARGE', size: 0.2, color: ink }, 3.02, 6.75, 0.17);
  // Where it stands: two plates polished by the same feet for years, stops behind the heels, a slotted drain between.
  for (const s of [-1, 1]) {
    p.add('hullBlack', box(1.9, 0.03, 2.9, 0.008).translate(s * 1.45, 0.012, 4.5));
    p.add('cutSteel', box(1.36, 0.02, 2.2, 0.01).translate(s * 1.45, 0.03, 4.5), { shade: 0.72, wear: 1 });
    for (const x of [-0.84, 0.84]) p.decal({ kind: 'hazard', w: 2.7, h: 0.1 }, s * 1.45 + x, 0.031, 4.5, 0, -PI / 2, PI / 2);
    p.add('yellow', box(1.7, 0.3, 0.26, 0.06).translate(s * 1.45, 0.16, 2.85));
  }
  // Guide lines out to the hall.
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) p.add('yellow', box(0.16, 0.012, 1.15, 0).translate(s * 3.1, 0.008, 3.6 + k * 1.9), { wear: 1, shade: 0.8 });
  p.lamp(-2.2, 6.6, 5.2, 0xffd9a8, 150, 17); p.lamp(2.6, 4.3, 2.8, 0xff9d3e, 34, 10);
  p.place(b, at, 0, { shadow: false });
  const dock=new LoaderDock();
  dock.position.set(...at);
  b.live(dock,at,(dt)=>dock.tick(dt));
}

function moving(part:Part){
  const mesh=new Mesh(loose(part));
  mesh.userData.mat=RING;
  mesh.userData.noShadow=true;
  return mesh;
}

/** Only the passive loader drives these. Reset the mechanism behind the closed leaf. */
export class LoaderDock extends Group {
  closed=false;
  private arc=new Arc();
  private plug=moving(head());
  private arms=[-1,1].map(s=>{
    const pivot=moving(jaw(s));
    pivot.position.set(s*DOCK.half,DOCK.clamp,DOCK.depth+.72);
    const housing=new Part(); housing.add('hullBlack',rod(.14,.59,12)); const barrel=moving(housing);
    const piston=new Part(); piston.add('stainless',rod(.073,1,10)); const ram=moving(piston);
    barrel.position.set(s*(DOCK.half+.55),DOCK.clamp-.9,DOCK.depth+.1);
    ram.position.copy(barrel.position);
    this.add(pivot,barrel,ram);
    return {pivot,barrel,ram,s};
  });
  private liveArc=false;
  constructor(){
    super();
    this.name='HX-8 charging cradle';
    this.add(this.plug,this.arc);
    this.pose(0,0);
  }
  pose(grip:number,slide:number,contact=false){
    for(const {pivot,barrel,ram,s} of this.arms){
      pivot.rotation.y=s*(DOCK.open-(DOCK.open+.85)*grip);
      const axis=new Vector3(s*.34,-.35,.92).applyQuaternion(pivot.quaternion).add(pivot.position).sub(ram.position);
      ram.scale.y=axis.length();
      ram.quaternion.setFromUnitVectors(new Vector3(0,1,0),axis.normalize());
      barrel.quaternion.copy(ram.quaternion);
    }
    this.plug.position.set(0,DOCK.head,1.25+.84*slide);
    this.arc.position.copy(this.plug.position);
    this.liveArc=contact;
  }
  tick(dt:number){
    this.arc.tick(dt);
    if(this.plug.position.z>1.25)this.arc.visible=this.liveArc;
    if(this.closed)this.arc.visible=false;
  }
}

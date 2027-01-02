import { orbital } from './orbital';
import { station, heading, terminal, screenYaw } from './inspection-layout';
import { LoaderDock } from './titan-dock';
import { DOCK, FREIGHT, loaderRoute } from './layout';
import * as THREE from 'three';
import { audio } from '../../audio';
import type { Game } from '../../game/game';
import { TitanMotor } from '../../game/titan';
import { setLevelMeshShadows } from '../../render/lampshadows';
import { buildTitan, titanSkin } from '../../render/titan';
import { rides } from '../kit/live';
import { freightParts } from './freight-shaft';
import { T } from '../../tuning';

const V = THREE.Vector3;
// The window looks down the east aisle. Cross the sightline to the gate before turning north into the bay.
export function crossing(g: Game) {
  const root = new THREE.Group();
  const { paint, frame } = titanSkin();
  const eye = new THREE.MeshStandardMaterial({
    color: 0x050505,
    emissive: 0x9fd8ff,
    emissiveIntensity: 4,
    toneMapped: false,
  });
  const rig = buildTitan(root, { armor: paint, dark: frame, steel: frame, rubber: frame, eye });
  rig.lensMat.emissive.setHex(0x9fd8ff);
  // In the scene from the start, unseen, so that its shaders and its skin are on the card before it walks in.
  root.name='HX-8 off shift';
  root.visible=false;
  g.scene.add(root);
  root.traverse((o) => {
    if (o instanceof THREE.Mesh) setLevelMeshShadows(o, false);
  });
  const path = new THREE.CatmullRomCurve3(loaderRoute.map(p => new V(...p)));
  const motor = new TitanMotor(root, rig);
  motor.ground = () => 0;
  motor.onStep = (pos) => {
    audio.play('titan_step', { pos });
    g.fx.addTrauma(Math.max(0, 0.15 - 0.003 * pos.distanceTo(g.player.pos)));
  };
  const dock = g.level.live.map(l => l.object).find((o): o is LoaderDock => o instanceof LoaderDock)!;
  const gate = new V(-36, 4.4, -59), at = gate.clone();
  const end = path.getPointAt(1), tangent = path.getTangentAt(1);
  const yaw = Math.atan2(-tangent.x, -tangent.z);
  const plug = new V(DOCK.at[0], DOCK.head, DOCK.at[2]+3.18);
  const ease = THREE.MathUtils.smoothstep;
  const arrival = T.foundry.crossing + 3;
  let t = -1, released = false;
  function begin(){
    t=0;
    released=false;
    dock.closed=false;
    dock.pose(0,0);
    root.position.copy(path.getPointAt(0));
    const dir=path.getTangentAt(0);
    root.rotation.y=Math.atan2(-dir.x,-dir.z);
    eye.emissiveIntensity=4;
    rig.lensMat.emissiveIntensity=5;
    motor.settle();
    root.visible=true;
  }
  function stow(closed:boolean){
    root.visible=false;
    t=-1;
    dock.closed=closed;
    dock.pose(0,0);
  }
  return {
    begin,
    shot: () => ({ eye: new V(-19, 3.6, -9.5), at }),
    end(){
      // The guide calls this on skip too, even before the first line starts.
      if(t<0)begin();
      released=true;
      at.copy(gate);
    },
    tick(dt:number){
      if(t<0)return;
      if(released&&!g.flags.has('loader_seen')){stow(false);return;}
      if(g.zone?.id==='cast'||g.zone?.id==='loader'){stow(true);return;}
      const previous=t-arrival;
      t+=dt;
      if(!released)t=Math.min(t,arrival);
      const d=t-arrival;
      if(d>=15.4){stow(true);return;}
      if(d>=12.9){dock.closed=true;return;}
      if(previous>=6.9)return;

      // Keep the crossing cue at full pace, then coast down the last six seconds of track.
      const coast=Math.max(0,t-(arrival-6));
      const u=d>=0?1:(t-coast*coast/12)/T.foundry.crossing;
      const pos=path.getPointAt(u);
      if(d<0){
        const dir=path.getTangentAt(u);
        root.rotation.y=Math.atan2(-dir.x,-dir.z);
      }else{
        root.rotation.y=yaw+(Math.PI-yaw)*ease(d,0,2.75);
        pos.z=end.z-4.5*ease(d,2.8,5.04);
        pos.y=.04*ease(d,4,5);
      }
      const velocity=pos.clone().sub(root.position).divideScalar(Math.max(dt,.0001));
      root.position.copy(pos);
      const glance=ease(t,.4,1.65)*(1-ease(t,2.35,3.65));
      const turn=ease(d,-.28,.72)*(1-ease(d,1.7,2.82));
      motor.lookYaw=-1.03*glance+.47*turn;
      motor.lookPitch=-.22*glance-.17*ease(d,5.25,6.8);
      motor.update(dt,velocity,-.62*glance+.19*turn);
      const grip=ease(d,5.18,5.96),slide=ease(d,6.02,6.62);
      dock.pose(grip,slide,d>6.48&&d<6.71);
      if(previous<5.96&&d>=5.96)audio.play('gate_bolt',{pos:plug});
      if(previous<6.62&&d>=6.62){
        audio.play('gate_stop',{pos:plug,pitch:.82});
        // The casing masks the pins from the glass. Light escaping either side catches the tower webs.
        for(const side of [-1,1]){
          const edge=plug.clone().add(new V(2.85*side,.58,.85));
          g.fx.flash(edge,0x83ccff,760,12,.36);
          g.fx.sparkBurst(edge,{x:side,y:.4,z:1},19,0x90dbff,7);
        }
        g.fx.sparkBurst(plug,{x:1,y:.3,z:0},32,0xb8e9ff,10);
      }
      const glow=1-.97*ease(d,6.62,6.9);
      eye.emissiveIntensity=4*glow;
      rig.lensMat.emissiveIntensity=5*glow;
      for(const l of rig.lights)l.cone.visible=glow>.18;
      if(!released)at.copy(gate).lerp(pos.clone().setY(4.4+glance*2.45),ease(t,0,1.1)*(1-ease(t,8.2,10)));
    }
  };
}

export function inspection(g: Game) {
  const mount = orbital();
  mount.position.set(...station);
  mount.rotation.y = heading;
  g.scene.add(mount);
  workOrder(g, mount);
  g.tagZone(mount, mount.position, true);
}

/** The repair's own paperwork: a clipboard on the cradle, the same order on a terminal. */
function workOrder(g: Game, mount: THREE.Object3D) {
  const sheet = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext('2d')!);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    return map;
  };
  const form = (c: CanvasRenderingContext2D, w: number, h: number, paper: string, ink: string) => {
    c.fillStyle = paper;
    c.fillRect(0, 0, w, h);
    c.fillStyle = c.strokeStyle = ink;
    c.fillRect(w * 0.06, h * 0.05, w * 0.88, h * 0.1);
    c.fillStyle = paper;
    c.font = `600 ${h * 0.055}px Arial, sans-serif`;
    c.fillText('WORK ORDER 0412', w * 0.09, h * 0.12);
    c.fillStyle = ink;
    c.font = `${h * 0.042}px Arial, sans-serif`;
    c.fillText('Weather satellite. Returned for service.', w * 0.06, h * 0.21);
    // The satellite in outline: body, dish, one wing fitted and one off.
    c.lineWidth = h * 0.005;
    c.save();
    c.translate(w * 0.5, h * 0.35);
    c.scale(h / 256, h / 256);
    c.strokeRect(-22, -12, 44, 24);
    c.strokeRect(-80, -8, 50, 16);
    for (let x = -70; x < -30; x += 10) c.strokeRect(x, -8, 0.1, 16);
    c.setLineDash([4, 4]);
    c.strokeRect(30, -8, 50, 16);
    c.setLineDash([]);
    c.beginPath();
    c.arc(0, -24, 13, 0.25, Math.PI - 0.25);
    c.stroke();
    c.restore();
    c.lineWidth = h * 0.006;
    ['Drain propellant', 'Remove wing B', 'Replace sensor window', 'Test sensor', 'Refit wing B', 'Return to orbit'].forEach((job, i) => {
      const y = h * (0.52 + i * 0.075), s = h * 0.034;
      c.strokeRect(w * 0.07, y - s, s, s);
      c.fillText(job, w * 0.14, y);
      if (i > 3) return;
      c.beginPath();
      c.moveTo(w * 0.072, y - s * 0.55);
      c.lineTo(w * 0.07 + s * 0.42, y - s * 0.12);
      c.lineTo(w * 0.07 + s * 1.15, y - s * 1.2);
      c.stroke();
    });
  };
  // Clipboard, hung by its clip from the near side of the cradle.
  const board = new THREE.Group();
  const frame = new THREE.MeshStandardMaterial({ color: 0x4a4340, roughness: 0.55 });
  board.add(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.46, 0.012), frame));
  board.add(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.04, 0.03).translate(0, 0.22, 0.012), frame));
  const paper = new THREE.PlaneGeometry(0.3, 0.41, 6, 8), at = paper.attributes.position;
  for (let i = 0; i < at.count; i++) at.setZ(i, 0.011 + 0.014 * Math.max(0, -at.getY(i) - 0.08) / 0.12 + 0.002 * Math.sin(at.getX(i) * 24));
  paper.computeVertexNormals();
  board.add(new THREE.Mesh(paper, new THREE.MeshStandardMaterial({ map: sheet(384, 512, (c) => form(c, 384, 512, '#d9d6cc', '#2b2f36')), roughness: 0.95, side: THREE.DoubleSide })));
  board.position.set(-0.476, 0.41, 0.876);
  board.rotation.set(-0.06, 0, 0.05);
  mount.add(board);
  const monitor = new THREE.Group();
  monitor.add(new THREE.Mesh(new THREE.PlaneGeometry(0.887, 0.592), new THREE.MeshBasicMaterial({
    map: sheet(768, 512, (c) => form(c, 768, 512, '#bbc5cb', '#101419')), color: 0xd5d7dc,
  })));
  monitor.position.set(...terminal);
  monitor.rotation.y = screenYaw;
  monitor.translateX(-0.82).translateY(1.87).translateZ(0.082);
  g.scene.add(monitor);
  g.tagZone(monitor, monitor.position, true);
}

export function freight(g: Game) {
  const { deck, weight, lower } = freightParts(g), up = rides(deck), down = rides(weight);
  const [cx, cz] = FREIGHT.centre;
  deck.position.set(cx, -0.16, cz);
  g.scene.add(deck, weight);
  // The control pedestal and its button ride with the deck. The script holds you still through the ride, so the pedestal's body stays below.
  const [x, y, z] = FREIGHT.pedestal, at = new THREE.Vector3(x, y + 0.55, z);
  g.physics.addStaticBox(at, new THREE.Vector3(0.28, 0.55, 0.19), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), FREIGHT.yaw));
  const [start, end, r] = FREIGHT.rail, post = (deg: number) => new THREE.Vector3(cx + r * Math.cos((deg * Math.PI) / 180), 0.1, cz + r * Math.sin((deg * Math.PI) / 180));
  for (let deg = start; deg < end; deg += 12.5) g.physics.addRail(post(deg), post(deg + 12.5), 1.08);
  g.handGear.carry(FREIGHT.signal, deck);
  weight.position.set(-31.5, FREIGHT.weight, -78);
  lower(0);
  return (height: number) => {
    deck.position.y = height - 0.16; up.y = height;
    lower(height); down.y = -height / 3;
  };
}

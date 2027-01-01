import {
  AdditiveBlending,
  CanvasTexture,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
} from 'three';
import type { Game } from '../../game/game';
import { rides } from '../kit/live';
import { RING } from '../../render/materials/ring';
import { Part, hash } from '../kit/paint';
import { box, plate, rod, turn, tube, type V3 } from '../kit/shape';
import { hexBolt } from '../kit/panels';
import { lockLevels, slotLevel } from '../kit/freight-door';

function ease(t: number) {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
}
// Absolute phase keeps a reversed motor and a checkpoint snap in register.
// Load the teeth, free them, run fast through the centre, then brake.
export function travel(phase: number) {
  const t = phase * 3.6;
  const run = Math.min(1, Math.max(0, (t - 1.08) / 2.45));
  return (
    0.028 * ease((t - 0.9) / 0.115) -
    0.013 * ease((t - 1.015) / 0.105) +
    0.985 * ease(run * (2 - run)) +
    0.009 * ease((t - 3.26) / 0.16) -
    0.009 * ease((t - 3.42) / 0.18)
  );
}
export const drawPin = (phase: number, i: number) => ease((phase * 3.6 - 0.218 * i) / 0.246);

function hardware(side: number, W: number, h: number) {
  const p = new Part(),
    edge = -side * W;
  for (let j = 0; j < 32; j++) {
    const y = ((j - 15.5) * h) / 32;
    if (j % 2 === (side > 0 ? 1 : 0)) {
      p.add(
        'steel',
        plate(
          [
            [-0.296, -0.157],
            [0.12, -0.157],
            [0.18, -0.08],
            [0.18, 0.088],
            [0.12, 0.157],
            [-0.296, 0.157],
          ],
          0.118,
          { c: 0.016, back: true },
        )
          .rotateY(side > 0 ? Math.PI : 0)
          .translate(edge, y, side > 0 ? 0.096 : 0.214),
      );
      p.add('railSteel', hexBolt(0.046, 0.027).translate(edge + side * 0.12, y, 0.21));
    }
  }
  for (const f of lockLevels) {
    const y = (f - 0.5) * h;
    const x = edge + side * 1.06;
    p.add('steelDark', box(0.59, 0.87, 0.24, 0.045).translate(x, y, 0.14));
    p.add('steel', box(0.44, 0.64, 0.46, 0.079).translate(x, y, 0.38), { wear: 1.9 });
    for (const s of [-1, 1]) p.add('cutSteel', hexBolt(0.056).translate(x + s * 0.136, y + 0.25, 0.604));
    p.add('hullBlack', box(0.245, 0.56, 0.48, 0.034).translate(x, y, 0.4));
    p.add('steel', box(0.37, 0.51, 0.13, 0.026).translate(x, y, -0.16));
    for (const s of [-1, 1])
      p.add(
        'cutSteel',
        hexBolt(0.051)
          .rotateY(Math.PI)
          .translate(x, y + s * 0.132, -0.22),
      );
  }
  return p;
}

function cable(x: number, h: number, pitch: number) {
  const p = new Part();
  for (let i = 0; i * pitch < h - 0.98; i++) {
    const loop: V3[] = [];
    for (let j = 0; j <= 8; j++) {
      const a = (j * Math.PI) / 4,
        u = 0.082 * Math.cos(a);
      loop.push([x + (i % 2 ? u : 0), 0.46 + pitch * i + Math.sin(a) * 0.158, 1.46 + (i % 2 ? 0 : u)]);
    }
    p.add('steel', tube(loop, 0.031, 5));
  }
  return p;
}
function roller() {
  const p = new Part();
  p.add(
    'steel',
    turn(
      [
        [0, -0.38],
        [0.428, -0.38],
        [0.44, -0.31],
        [0.35, -0.28],
        [0.35, 0.28],
        [0.44, 0.31],
        [0.428, 0.38],
        [0, 0.38],
      ],
      24,
    ).rotateZ(-Math.PI / 2),
  );
  for (const dx of [-0.205, 0.205])
    p.add(
      'railSteel',
      rod(0.405, 0.054, 22)
        .rotateZ(-Math.PI / 2)
        .translate(dx - 0.027, 0, 0),
    );
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    p.add('steelDark', box(0.32, 0.058, 0.068).translate(0, 0, 0.36).rotateX(a));
  }
  return p;
}

function lettering() {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 192;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#c4b191';
  c.font = '900 144px Impact, sans-serif';
  c.textAlign = 'center';
  c.fillText('FREIGHT 1', 384, 150, 724);
  for (let i = 0; i < 3800; i++) c.clearRect(hash(i, 1) * 768, hash(i, 2) * 192, hash(i, 3) * 6, hash(i, 4) * 4);
  return new Mesh(
    new PlaneGeometry(2.08, 0.71),
    new MeshBasicMaterial({ map: new CanvasTexture(canvas), transparent: true, depthWrite: false }),
  );
}

export function freightDrive(g: Game, leaves: Mesh[], centre: Vector3, yaw: number, half: number, h: number) {
  const root = new Group();
  root.position.copy(centre);
  root.rotation.y = yaw;
  g.scene.add(root);
  const make = (p: Part, parent: Group | Mesh, x: number, y: number, z: number) => {
    const mesh = new Mesh(p.bake(), g.mats[RING]);
    mesh.receiveShadow = true;
    parent.add(mesh);
    mesh.position.set(x, y, z);
    return mesh;
  };
  const pins = lockLevels.map((f, i) => {
    const side = i % 2 ? 1 : -1;
    const bar = new Part();
    bar.add(
      'steel',
      rod(0.169, 2.51, 16)
        .rotateZ(-Math.PI / 2)
        .translate(-1.255, 0, 0),
    );
    for (const dx of [-0.25, 0, 0.25])
      bar.add(
        dx ? 'railSteel' : 'steelDark',
        rod(0.201, 0.108, 16)
          .rotateZ(-Math.PI / 2)
          .translate(dx - 0.054, 0, 0),
      );
    return make(bar, leaves[i % 2], (-side * half) / 2, (f - 0.5) * h, 0.361);
  });
  const pitch = 0.22;
  const weights = new Part(),
    chains = new Part();
  const wheels: Mesh[] = [];
  const glass = new MeshBasicMaterial({ color: 0x81a6cb, side: DoubleSide });
  for (const [i, leaf] of leaves.entries()) {
    const side = i ? 1 : -1,
      x = side * (half + 0.72);
    make(hardware(side, half / 2, h), leaf, 0, 0, 0);
    const pane = new Mesh(new PlaneGeometry(half - 1.31, 0.81), glass);
    pane.position.set(side * 0.13, h * (slotLevel - 0.5), -0.022);
    leaf.add(pane);
    if (!i && typeof document !== 'undefined') {
      const sign = lettering();
      sign.position.set(-0.55, 2.35 - h / 2, -0.058);
      leaf.add(sign);
    }
    for (const y of [0.63, h - 0.63]) wheels.push(make(roller(), root, x, y, 1.07));
    chains.merge(cable(x, h, pitch));
    weights.add('hullBlack', box(0.47, 2.74, 0.42, 0.043).translate(x, 0, 1.376));
    for (let j = -3; j <= 3; j++) {
      weights.add('steel', box(0.94, 0.321, 0.63, 0.045).translate(x, j * 0.362, 1.394), {
        slide: true,
        shade: 0.58 + hash(i, j) * 0.19,
        frost: j === -3 ? 0.3 : 0,
      });
      for (const s of [-1, 1]) weights.add('railSteel', hexBolt(0.049).translate(x + s * 0.34, j * 0.362, 1.704));
    }
  }
  const weight = make(weights, root, 0, 0, 0),
    chain = make(chains, root, 0, 0, 0),
    sunk = rides(weight);
  const shift = { value: 0 };
  const spill = new Mesh(
    new PlaneGeometry(12, 8),
    new ShaderMaterial({
      uniforms: { shift },
      depthWrite: false,
      transparent: true,
      blending: AdditiveBlending,
      vertexShader: `varying vec2 pos;void main(){pos=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 pos; uniform float shift;
 void main(){
 float z=4.-pos.y,x=abs(pos.x)/(1.+z*.065);
 float u=x-shift-2.03;
 float bars=smoothstep(.055,.17,abs(fract(u/.306)-.5));
 float stripe=(1.-smoothstep(1.08,1.22,abs(u)))*bars*(1.-smoothstep(0.,1.57,shift))*smoothstep(.15,1.5,z);
 float gate=1.-smoothstep(shift,shift+.28,x);
 float grain=fract(sin(dot(floor(pos*62.),vec2(31.73,43.17)))*4278.);
 gl_FragColor=vec4(vec3(.56,.76,1.)*(.78+.22*grain)*(stripe*.47+gate*.21*min(1.,shift*5.))*(1.-smoothstep(1.,7.6,z)),1.);
 }`,
    }),
  );
  spill.rotation.x = -Math.PI / 2;
  spill.position.set(0, 0.013, 4);
  root.add(spill);
  return (phase: number, distance: number) => {
    shift.value = distance;
    weight.position.y = 7.2 - distance; sunk.y = -distance;
    chain.position.y = -(distance % (2 * pitch));
    for (const wheel of wheels) wheel.rotation.x = distance / 0.39;
    for (const [i, pin] of pins.entries()) pin.position.x = (i % 2 ? 1 : -1) * (1.5 * drawPin(phase, i) - half / 2);
  };
}

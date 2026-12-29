// Test racks and benches round the back of the Last Bay, where the satellite is checked and mended.
import { Quaternion, Vector3 } from 'three';
import type { LevelBuilder } from '../../game/level';
import { Part } from '../kit/paint';
import { labFootprints } from './lab-room';
import { repairBench, testRack } from './lab-gear';
import { box, rod, tube } from '../kit/shape';

const { PI } = Math;
const spots = [212, 236, 298, 322].map((deg, i) => {
  const a = (deg * PI) / 180, r = i % 3 ? 9.72 : 9.62;
  return { x: -65 + r * Math.cos(a), z: -115 + r * Math.sin(a), yaw: Math.atan2(-Math.cos(a), -Math.sin(a)), tall: i % 3 !== 0 };
});
const g = (n: number) => n.toFixed(3);
/** Everything that stands on this floor: x, z, yaw, half width, half depth. */
const standing = [...labFootprints, ...spots.map((s) => [s.x, s.z, s.yaw, s.tall ? 1.15 : 1.1, 0.31]), [-68.22, -122.5, 0.13, 0.73, 0.35], [-60.1, -115.95, -1.06, 0.73, 0.35], [-65.82, -121.91, -0.18, 1.05, 0.4]];
/** The floor's shading in GLSL: soft shadows thrown away from the ring, worn paths, trolley marks, and less light by the walls. */
export const labShade = `{
  vec2 q=vDeckW.xz, c=q-vec2(-64.,-117.);
  float far=length(c), dark=1.;
  ${standing
    .map(([x, z, a, w, d]) => {
      const l = Math.hypot(x + 64, z + 117), ox = ((x + 64) / l) * 0.2, oz = ((z + 117) / l) * 0.2;
      const local = (sx: number, sz: number) => `mat2(${g(Math.cos(a))},${g(Math.sin(a))},${g(-Math.sin(a))},${g(Math.cos(a))})*(q-vec2(${g(sx)},${g(sz)}))`;
      return `{vec2 e=max(abs(${local(x + ox, z + oz)})-vec2(${g(w)},${g(d)}),0.);vec2 k=max(abs(${local(x, z)})-vec2(${g(w)},${g(d)}),0.);
      dark*=(1.-.42*(1.-smoothstep(0.,.85,length(e))))*(1.-.42*(1.-smoothstep(0.,.16,length(k))));}`;
    })
    .join('\n  ')}
  float cloud=deckNoise(q*.9)*.6+deckNoise(q*2.7+7.)*.4;
  float walk=1.-smoothstep(.35,1.5,abs(far-3.2));
  vec2 ab=q-vec2(-73.5,-110.), dir=normalize(vec2(7.,-4.));
  walk=max(walk,(1.-smoothstep(.3,1.2,abs(dot(ab,vec2(-dir.y,dir.x)))))*step(3.,far));
  float fine=deckNoise(vec2(dot(q,vec2(.8,.6))*3.,dot(q,vec2(-.6,.8))*34.));
  dark*=1.-.17*cloud-.2*walk*smoothstep(.35,.75,fine*.55+cloud*.55);
  // Rubber left by the trolleys: pairs of arcs, broken where the wheel lifted.
  vec2 t=q-vec2(-70.5,-113.6);float ring=length(t);
  float line=min(min(abs(ring-4.1),abs(ring-4.72)),min(abs(length(q-vec2(-62.,-108.))-5.3),abs(length(q-vec2(-62.,-108.))-5.92)));
  dark*=1.-.34*(1.-smoothstep(.014,.034+fwidth(line),line))*smoothstep(.42,.6,deckNoise(q*1.3+3.));
  dark*=mix(1.,.7,smoothstep(4.5,11.,far));
  outgoingLight*=dark;
}`;

export function labWall(b: LevelBuilder) {
  for (const [i, { x, z, yaw, tall }] of spots.entries()) {
    (tall ? testRack(i) : repairBench(i)).place(b, [x, -3, z], yaw);
    b.physics.addStaticBox(new Vector3(x, tall ? -1.84 : -1.95, z), new Vector3(1.2, tall ? 1.16 : 1.05, 0.4), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw));
  }
  // Test leads across the floor from both racks to the stand, taped down where people step over them.
  const p = new Part();
  for (const [n, s] of [spots[1], spots[2]].entries()) for (const k of [0, 1]) {
    const a = [s.x + Math.sin(s.yaw) * 0.36 + k * 0.16, s.z + Math.cos(s.yaw) * 0.36], c = [-64 + (n ? 0.5 : -0.7) - k * 0.1, -117.9 - k * 0.1];
    p.add('rubber', tube(Array.from({ length: 15 }, (_, j): [number, number, number] => {
      const t = j / 14, sway = Math.sin(t * PI) * (0.35 * Math.sin(t * 7 + k * 0.7 + n * 2) + 0.12 * k);
      return [a[0] + (c[0] - a[0]) * t + sway, -2.985 + (j === 0 ? 0.25 : 0), a[1] + (c[1] - a[1]) * t + sway * 0.5];
    }), 0.014, 7), { shade: 0.8 });
  }
  // They end in a junction box by the stand.
  for (const [x, yaw] of [[-64.75, 0.2], [-63.55, -0.25]]) {
    const q = new Part();
    q.add('foundryOrange', box(0.42, 0.13, 0.24, 0.015).translate(0, 0.075, 0.08), { wear: 1 });
    for (const s of [-1, 0, 1]) q.add('ink', rod(0.03, 0.05, 12).rotateX(-PI / 2).translate(s * 0.11, 0.075, -0.04));
    q.add('rubber', tube([[0.12, 0.08, 0.2], [0.14, 0.09, 0.32], [0.1, 0.3, 0.5], [0.05, 0.62, 0.52]], 0.016, 8));
    p.merge(q, x, -3, -117.9, yaw);
  }
  p.place(b, [0, 0, 0]);
}

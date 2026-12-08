// The arc furnace hall's moving set pieces, as Props the level script turns into live objects: the electrode rig (it
// lowers into the furnace at ignition), the clamp breakers (their levers throw), the charging-bay doors (the Titan comes
// through them). Static geometry is in ./hall.ts. Local frames: front = +z, origin on the floor.
import * as THREE from 'three';
import { at, cbox, cyl, rod, torus, sphere, lathe } from '../../render/models';
import { Prop } from '../../game/furniture';
import { FURNACE as FU } from './layout';

/** where each electrode stands, relative to the furnace centre (x, z): a triangle on the pitch circle */
export const ELECTRODES: [number, number][] = [0, 120, 240].map((d) => { const t = (d * Math.PI) / 180; return [FU.pitch * Math.cos(t), -FU.pitch * Math.sin(t)] as [number, number]; });
/** electrode geometry: raised (cold) bottom height, length, how far they drop at ignition, the arms' height */
export const RIG = { bottom: 8.3, len: 9, drop: 2.7, arm: 14.6 };

/**
 * The three graphite electrodes on their arms, with the clamp heads, the arm busbars and the sleeves that ride the masts.
 * Placed at the furnace centre; the script lowers the whole group by RIG.drop.
 */
export function electrodeRig(): Prop {
  const p = new Prop(), mx = FU.mastX - FU.x;
  ELECTRODES.forEach(([ex, ez], i) => {
    const y0 = RIG.bottom, ay = RIG.arm + i * 0.0;
    // the column: three 3 m sections joined by threaded nipples, the tip a little worn
    for (let k = 0; k < 3; k++) {
      const yc = y0 + 1.5 + k * 3;
      p.add(k === 0 ? 'graphite2~f' : 'graphite~f', at(cyl(0.36, 2.94, 20), ex, yc, ez));
      if (k) p.add('graphite2~f', at(cyl(0.375, 0.07, 20), ex, yc - 1.5, ez));
    }
    p.add('graphite2~f', lathe([[0, -0.12], [0.22, -0.1], [0.34, 0], [0.36, 0.02]], 20).translate(ex, y0, ez));
    // the clamp head at the arm tip: a copper contact ring in a steel housing
    p.add('copper2~f', at(torus(0.44, 0.08, 10, 24), ex, ay, ez, Math.PI / 2), at(torus(0.44, 0.08, 10, 24), ex, ay + 0.34, ez, Math.PI / 2));
    p.add('hullDark~f', at(cbox(1.2, 0.8, 1.1, 0.06), ex + (mx < ex ? -0.2 : 0.2), ay + 0.17, ez));
    // the arm back to its mast, with two water-cooled copper tubes along the top and a sleeve that rides the mast
    const x0 = mx + 0.62, x1 = ex - 0.5;
    p.add('hullDark~f', at(cbox(x1 - x0, 0.62, 0.52, 0.05), (x0 + x1) / 2, ay + 0.17, ez));
    for (const s of [-0.14, 0.14]) p.add('copper~f', rod([x0, ay + 0.56, ez + s], [x1, ay + 0.56, ez + s], 0.07, 10));
    p.add('paintYellow2~f', at(cbox(1.3, 2.6, 1.3, 0.06), mx, ay - 0.2, ez));
    p.add('hazard', at(cbox(1.32, 0.18, 1.32, 0.01), mx, ay + 1.0, ez));
    // the flexible cables: a heavy festoon from each arm root back up the mast (they ride with it)
    for (const s of [-0.3, 0.3]) {
      const c = new THREE.CatmullRomCurve3([new THREE.Vector3(x0 + 0.4, ay + 0.5, ez + s), new THREE.Vector3(x0 - 0.2, ay - 1.4, ez + s * 1.4), new THREE.Vector3(mx - 0.8, ay + 0.4, ez + s), new THREE.Vector3(mx - 0.75, ay + 2.6, ez + s)]);
      p.add('rubber', new THREE.TubeGeometry(c, 20, 0.09, 8));
    }
  });
  return p;
}

/** an electrode clamp breaker cabinet (the lever is separate: see breakerLever) */
export function breakerCabinet(): Prop {
  const p = new Prop();
  p.add('hullDark~f', at(cbox(1.1, 1.9, 0.5, 0.04), 0, 0.95, 0));
  p.add('castIron3~f', at(cbox(1.2, 0.12, 0.6, 0.02), 0, 1.96, 0), at(cbox(1.16, 0.08, 0.56, 0.02), 0, 0.04, 0));
  p.add('hazard', at(cbox(1.12, 0.12, 0.02, 0.005), 0, 1.75, 0.26), at(cbox(1.12, 0.12, 0.02, 0.005), 0, 0.2, 0.26));
  p.add('steel~f', at(cbox(0.7, 0.9, 0.03, 0.01), -0.1, 1.05, 0.26)); // the door panel
  for (const y of [0.75, 1.35]) p.add('steel', at(cyl(0.035, 0.08, 8), -0.42, y, 0.28, Math.PI / 2)); // hinges
  p.add('copper2~f', rod([0, 1.96, 0], [0, 3.2, -0.2], 0.08, 8)); // the busbar feed up the wall
  p.add('steel', at(cbox(0.16, 0.3, 0.16, 0.02), 0.42, 1.25, 0.32)); // the lever's pivot boss
  p.solid([0, 0.98, 0], [0.56, 0.98, 0.26]);
  return p;
}
/** the breaker's lever: pivot at its origin (the cabinet's boss at [0.42, 1.25, 0.32]); up = engaged, the script throws it down */
export function breakerLever(): Prop {
  const p = new Prop();
  p.add('steel', rod([0, 0, 0], [0, 0.72, 0.1], 0.035, 8));
  p.add('paintYellow', at(cyl(0.06, 0.22, 10), 0, 0.78, 0.11));
  p.add('hazard', at(cbox(0.14, 0.05, 0.14, 0.01), 0, 0.62, 0.09));
  return p;
}

/** one leaf of the charging-bay doors: a 6 x 10 m ribbed steel slab with hazard chevrons and a viewing slot */
export function chargingLeaf(w = 6, h = 10): Prop {
  const p = new Prop();
  p.add('hullDark', at(cbox(w, h, 0.4, 0.05), 0, h / 2, 0));
  for (let y = 1.2; y < h - 0.5; y += 1.6) p.add('castIron3', at(cbox(w - 0.3, 0.22, 0.12, 0.02), 0, y, 0.24), at(cbox(w - 0.3, 0.22, 0.12, 0.02), 0, y, -0.24));
  for (const x of [-w / 2 + 0.3, w / 2 - 0.3]) p.add('castIron3', at(cbox(0.3, h, 0.5, 0.03), x, h / 2, 0));
  p.add('hazard', at(cbox(w - 0.6, 0.6, 0.02, 0.005), 0, 0.5, 0.25), at(cbox(w - 0.6, 0.6, 0.02, 0.005), 0, h - 0.5, 0.25));
  p.add('glass', at(cbox(1.2, 0.3, 0.42, 0.01), 0, 6.2, 0));
  void sphere;
  return p;
}

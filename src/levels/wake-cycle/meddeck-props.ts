// Medical equipment is built with its head against the services, front facing the working aisle (-z).
import * as THREE from 'three';
import { cable, Prop, wallScreen } from '../../game/furniture';
import type { LevelBuilder, V3 } from '../../game/level';
import { LIGHT } from '../../render/lighting';
import { at, cbox, cyl, front, lathe, rod, torus, warp, type P2 } from '../../render/models';

const sterile = 'medPanel', cloth = 'medTextile';
const status = 'emi_79e6bf_1.25', amber = 'emi_ffbb72_1.15';
const tube = (points: V3[], radius: number, segments = 20) => new THREE.TubeGeometry(
  new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), segments, radius, 8,
);

export function recoveryBay(b: LevelBuilder, x: number, z: number, yaw: number, ceiling: (x: number, z: number) => number, occupied: boolean) {
  const p = new Prop();
  // Docking headwall: crash bumper, service chase, low-voltage / oxygen / suction ports, and a nurse call handset.
  p.add('hullDark', at(cbox(2.62, 1.83, 0.18, 0.06), 0, 1.16, -0.10));
  p.add(sterile, at(cbox(2.48, 1.64, 0.13, 0.054), 0, 1.19, -0.206));
  p.add('gunmetal', at(cbox(2.48, 0.29, 0.059, 0.024), 0, 1.40, -0.292));
  p.add('rubber', at(cbox(2.39, 0.11, 0.048, 0.026), 0, 0.53, -0.298));
  p.add('medTrim', at(cbox(2.49, 0.17, 0.13, 0.038), 0, 2.073, -0.26));
  p.add('emi_daeef0_1.35', at(cbox(1.71, 0.027, 0.071, 0.009), 0.14, 2.001, -0.295, 0.2));
  for (const [i, material] of [status, amber, 'lino', 'lino'].entries()) {
    const u = -0.91 + i * 0.29;
    p.add('steel', at(cyl(0.069, 0.045, 12), u, 1.4, -0.34, Math.PI / 2));
    p.add(material, at(cyl(0.044, 0.018, 12), u, 1.4, -0.37, Math.PI / 2));
    p.add('hullDark', at(cyl(0.021, 0.020, 10), u, 1.4, -0.382, Math.PI / 2));
  }
  p.add('steel', at(cbox(0.23, 0.35, 0.065, 0.021), 0.94, 1.72, -0.314));
  p.add('rubber', at(cbox(0.10, 0.24, 0.075, 0.028), 0.94, 1.74, -0.362));
  p.add(amber, at(cbox(0.038, 0.043, 0.01, 0.004), 0.94, 1.794, -0.402));
  p.add('rubber', tube([[0.94, 1.62, -0.38], [0.95, 1.45, -0.43], [0.91, 1.33, -0.41], [0.83, 1.41, -0.33]], 0.009));

  // Transfer cot, with a scissor lift, lockable castors, cranked backrest and release grips.
  const bed = -1.61;
  p.add('gunmetal', at(cbox(0.86, 0.16, 1.91, 0.055), 0, 0.23, bed));
  p.add(sterile, at(cbox(1.07, 0.16, 2.24, 0.064), 0, 0.64, bed));
  p.add('steel', at(cbox(0.81, 0.086, 1.65, 0.023), 0, 0.51, bed));
  for (const side of [-1, 1]) {
    const u = side * 0.38;
    for (const d of [-0.79, 0.79]) {
      p.add('steel', at(cyl(0.058, 0.13, 10), u, 0.16, bed + d));
      p.add('rubber', at(cyl(0.094, 0.076, 12), u, 0.093, bed + d, 0, 0, Math.PI / 2));
      p.add('steel', at(cyl(0.052, 0.084, 12), u, 0.093, bed + d, 0, 0, Math.PI / 2));
    }
    p.add('steel', at(cbox(0.061, 0.09, 1.18, 0.016), u, 0.387, bed, side * 0.26));
    p.add('gunmetal', at(cbox(0.058, 0.071, 1.12, 0.015), u, 0.38, bed, -side * 0.245));
    const railY = occupied ? 1.04 : 0.85;
    const edge = side * 0.55;
    p.add('steel', tube([[edge, 0.65, -2.18], [edge, railY - 0.08, -2.18], [edge, railY, -2.03],
      [edge, railY, -1.30], [edge, railY - 0.08, -1.15], [edge, 0.65, -1.15]], 0.026));
    p.add('rubber', rod([edge, railY, -1.93], [edge, railY, -1.40], 0.036));
  }
  p.add('lino', at(cbox(0.91, 0.16, 1.30, 0.059), 0, 0.795, -1.98));
  p.add('lino', at(cbox(0.91, 0.16, 0.91, 0.062), 0, 0.898, -0.885, -0.26));
  p.add('padded', at(cbox(0.65, 0.105, 0.34, 0.048), 0, 1.056, -0.67, -0.26));
  p.add(sterile, at(cbox(1.04, 0.34, 0.12, 0.053), 0, 0.81, -2.75));
  p.add('gunmetal', at(cbox(0.43, 0.105, 0.028, 0.016), 0, 0.853, -2.827));
  p.add(status, at(cbox(0.22, 0.025, 0.009, 0.005), -0.055, 0.859, -2.845));
  // Some bays are made up, one was stripped for the next patient, and the others are waiting in standby.
  if (occupied) {
    const cover = warp(new THREE.PlaneGeometry(1.01, 1.13, 20, 24).rotateX(-Math.PI / 2), (v) => {
      v.y = 0.016 * Math.sin(v.z * 25 + v.x * 5) - 0.12 * (Math.abs(v.x) / 0.51) ** 12;
      v.x += Math.sin(v.z * 14) * 0.018;
    });
    p.add(cloth, at(cover, 0, 0.894, -2.01, 0, 0.022));
  } else {
    p.add(cloth, at(cbox(0.64, 0.061, 0.32, 0.025), -0.09, 0.91, -2.35, 0, -0.08));
    p.add('padded', at(cbox(0.59, 0.025, 0.29, 0.012), -0.086, 0.948, -2.35, 0, -0.08));
  }
  // Integrated infusion pole keeps the bed on the aisle, without a wheeled stand at the foot.
  p.add('steel', rod([0.63, 0.57, -0.72], [0.63, 2.09, -0.72], 0.024),
    rod([0.63, 2.09, -0.72], [0.94, 2.09, -0.72], 0.015));
  p.add('gunmetal', at(cbox(0.18, 0.22, 0.123, 0.022), 0.69, 1.52, -0.75));
  p.add(status, at(cbox(0.109, 0.06, 0.01, 0.011), 0.69, 1.56, -0.817));
  p.add(occupied ? 'glass' : 'padded', at(cbox(0.16, 0.235, 0.071, 0.027), 0.87, 1.94, -0.72));
  p.add('steel', rod([0.87, 2.06, -0.72], [0.87, 2.09, -0.72], 0.011));
  p.add('rubber', tube([[0.87, 1.82, -0.72], [0.83, 1.67, -0.81], [0.74, 1.53, -0.815], [0.72, 1.16, -0.86], [0.48, 1.00, -0.99]], 0.007));
  p.solid([0, 0.56, -1.56], [0.56, 0.56, 1.24]);
  p.solid([0.71, 1.08, -0.72], [0.22, 1.03, 0.095]);

  const sin = Math.sin(yaw), cos = Math.cos(yaw);
  const world = (u: number, d: number): [number, number] => [x + u * cos + d * sin, z - u * sin + d * cos];
  const [mx, mz] = world(-0.85, -0.33);
  wallScreen(b, mx, 1.85, mz, yaw, occupied ? 'vitals' : 'off', 0.46);

  // Ceiling-hung track. Suspend it at the head and the two returns, directly into the overhead coffer.
  const railY = 2.77;
  p.add('steel', tube([[-1.40, railY, -0.13], [-1.40, railY, -1.32], [-1.37, railY, -2.63], [-1.16, railY, -2.94],
    [0, railY, -2.98], [1.16, railY, -2.94], [1.37, railY, -2.63], [1.40, railY, -1.32], [1.40, railY, -0.13]], 0.036, 52));
  for (const [u, d] of [[-1.40, -0.36], [1.40, -0.36], [-1.37, -2.63], [1.37, -2.63]]) {
    const [wx, wz] = world(u, d);
    const cap = ceiling(wx, wz);
    p.add('steel', rod([u, railY, d], [u, cap, d], 0.022, 8));
    p.add(sterile, at(cyl(0.081, 0.09, 12), u, cap - 0.033, d));
    p.add('gunmetal', at(cyl(0.051, 0.08, 10), u, railY + 0.03, d));
  }
  // Parked at the head of each cot, leaving both the foot and most of each bedside open.
  const length = occupied ? 1.30 : 0.60, side = occupied ? -1 : 1;
  const pleat = (t: number) => 0.071 * Math.sin(t * Math.PI * (occupied ? 10 : 12));
  const fabric = warp(new THREE.PlaneGeometry(length, 2.30, 44, 14), (v) => {
    const t = v.x / length + 0.5, drop = (1 - v.y / 1.15) * 0.5;
    v.set(side * 1.4 + pleat(t) * (1 + drop * 0.50) + 0.034 * Math.sin(drop * 5 + t * 9) * drop,
      2.67 - drop * (2.30 + Math.sin(t * 24) * 0.028), -0.18 - t * length + 0.03 * Math.sin(drop * 4) * t);
  });
  p.add(cloth, fabric);
  for (let i = 0; i <= 5; i++) {
    const t = i / 5;
    p.add('steel', at(torus(0.039, 0.009, 5, 10), side * 1.40, railY - 0.027, -0.18 - t * length, 0, Math.PI / 2));
    p.add('steel', rod([side * 1.40, railY - 0.054, -0.18 - t * length],
      [side * 1.40 + pleat(t), 2.67, -0.18 - t * length], 0.008, 5));
  }
  p.place(b, x, 0, z, yaw);
}

/** A knee-clear scrub trough with an integral backsplash, twin electronic taps, soap, and a sealed waste return. */
export function scrubSink(b: LevelBuilder, x: number, z: number, yaw: number) {
  const p = new Prop();
  p.add(sterile, at(cbox(2.54, 0.96, 0.115, 0.047), 0, 1.40, -0.083));
  p.add('gunmetal', at(cbox(2.34, 0.19, 0.68, 0.046), 0, 0.88, -0.43));
  p.add('steel', at(cbox(2.36, 0.05, 0.72, 0.02), 0, 0.98, -0.45));
  for (const u of [-0.60, 0.60]) {
    p.add('hullDark', at(cbox(0.98, 0.016, 0.44, 0.008), u, 1.009, -0.47));
    p.add('steel', at(cbox(1.04, 0.052, 0.053, 0.011), u, 1.034, -0.23),
      at(cbox(1.04, 0.052, 0.053, 0.011), u, 1.034, -0.716));
    p.add('steel', tube([[u, 1.02, -0.211], [u, 1.29, -0.219], [u, 1.35, -0.36], [u, 1.27, -0.49]], 0.027));
    p.add('steel', at(cyl(0.055, 0.015, 12), u, 1.023, -0.52), at(cyl(0.032, 0.15, 10), u, 0.39, -0.24));
    p.add('gunmetal', at(cbox(0.15, 0.29, 0.09, 0.02), u + 0.29, 1.47, -0.17));
    p.add('padded', at(cbox(0.103, 0.074, 0.016, 0.007), u + 0.29, 1.44, -0.22));
    p.add(status, at(cbox(0.021, 0.011, 0.01, 0.002), u + 0.29, 1.52, -0.22));
  }
  p.add('medTrim', at(cbox(0.66, 0.60, 0.42, 0.06), 0, 0.36, -0.33));
  p.add('rubber', at(cbox(0.36, 0.07, 0.046, 0.016), 0, 0.57, -0.56));
  p.solid([0, 0.50, -0.42], [1.18, 0.52, 0.39]);
  p.place(b, x, 0, z, yaw);
}

/** Locked wall trolley. Sealed packs, bin lips, drawer pulls and the red emergency release are visible at the point of use. */
export function supplyDock(b: LevelBuilder, x: number, z: number, yaw: number, emergency = false) {
  const p = new Prop();
  p.add('gunmetal', at(cbox(1.46, 1.69, 0.57, 0.052), 0, 0.915, -0.34));
  p.add(sterile, at(cbox(1.48, 0.06, 0.65, 0.022), 0, 1.25, -0.36), at(cbox(1.49, 0.11, 0.65, 0.030), 0, 1.81, -0.36));
  for (const u of [-0.68, 0.68]) p.add(sterile, at(cbox(0.11, 1.50, 0.62, 0.032), u, 0.96, -0.39));
  for (let i = 0; i < 4; i++) {
    const y = 0.37 + i * 0.224;
    p.add(emergency && i === 3 ? 'medTrim' : sterile, at(cbox(1.20, 0.20, 0.08, 0.024), 0, y, -0.665));
    p.add('rubber', at(cbox(0.37, 0.043, 0.043, 0.013), 0, y + 0.02, -0.722));
  }
  for (const [i, u] of [-0.40, 0, 0.39].entries()) {
    p.add(i === 1 ? 'medTrim' : 'lino', at(cbox(0.33, 0.21, 0.38, 0.025), u, 1.40, -0.44, 0, (i - 1) * 0.09));
    p.add('padded', at(cbox(0.18, 0.055, 0.007, 0.008), u, 1.43, -0.635));
  }
  p.add(emergency ? amber : status, at(cbox(0.14, 0.031, 0.012, 0.006), 0.53, 1.80, -0.692));
  p.solid([0, 0.93, -0.37], [0.75, 0.93, 0.39]);
  p.place(b, x, 0, z, yaw);
}

/** Anaesthesia bay beside the scanner head, with gas connections above the parked trolley. */
export function anaesthesiaBay(b: LevelBuilder, x: number, z: number) {
  const p = new Prop();
  for (const u of [-0.55, 0.55]) {
    p.add('gunmetal', at(cbox(0.076, 2.06, 0.086, 0.014), u, 1.03, 0.016));
    p.add('steel', at(cbox(0.17, 0.055, 0.17, 0.012), u, 2.042, 0.016));
  }
  p.add('gunmetal', at(cbox(1.34, 1.83, 0.106, 0.038), 0, 1.03, -0.068));
  p.add(sterile, at(cbox(1.22, 1.66, 0.077, 0.034), 0, 1.05, -0.154));
  p.add('gunmetal', at(cbox(1.10, 0.27, 0.10, 0.027), 0, 1.42, -0.212));
  p.add('medTrim', at(cbox(0.98, 0.66, 0.54, 0.07), -0.06, 0.52, -0.39));
  p.add('steel', at(cbox(1.06, 0.106, 0.65, 0.028), -0.06, 0.90, -0.43));
  p.add('hullDark', at(cbox(0.52, 0.25, 0.38, 0.038), -0.13, 1.075, -0.43));
  p.add(status, at(cbox(0.30, 0.063, 0.012, 0.012), -0.20, 1.105, -0.625));
  p.add('rubber', at(cyl(0.061, 0.06, 12), 0.063, 1.055, -0.63, Math.PI / 2));
  for (const u of [-0.44, 0.33]) for (const d of [-0.22, -0.59]) {
    p.add('steel', rod([u, 0.30, d], [u, 0.114, d], 0.035));
    p.add('rubber', at(cyl(0.105, 0.064, 12), u, 0.105, d, 0, 0, Math.PI / 2));
  }
  for (const [i, u] of [-0.35, 0.06, 0.39].entries()) {
    p.add('steel', at(cyl(0.072, 0.05, 12), u, 1.43, -0.279, Math.PI / 2));
    p.add(i === 1 ? amber : status, at(cyl(0.05, 0.02, 12), u, 1.43, -0.311, Math.PI / 2));
    // Hoses are plugged in and routed into the ventilator, away from the working side.
    p.add(i === 1 ? 'rubber' : 'hoseBlue', tube([[u, 1.43, -0.32], [u, 1.38, -0.42],
      [u * 0.82, 1.08, -0.49], [u * 0.70, 1.015, -0.51], [-0.12 + i * 0.13, 1.17, -0.465]], 0.017));
  }
  p.add('glass', at(cyl(0.076, 0.26, 16), 0.39, 1.075, -0.47));
  p.add('steel', at(cyl(0.083, 0.042, 16), 0.39, 1.209, -0.47), at(cyl(0.083, 0.035, 16), 0.39, 0.954, -0.47));
  p.solid([0, 0.56, -0.43], [0.58, 0.57, 0.34]);
  p.place(b, x, 0, z, -Math.PI / 2);
  wallScreen(b, x + 0.18, 1.77, z, -Math.PI / 2, 'vitals', 0.58);
}

/** Open tomography ring and low, cantilevered table. The credential sits in a reader at the foot end. */
export function surgicalScanner(b: LevelBuilder, x: number, z: number) {
  const p = new Prop(), yaw = -Math.PI / 2, gantry = 0.58, ringY = 1.54;
  const arc = (r: number, reverse = false): P2[] => Array.from({ length: 43 }, (_, i) => {
    const a = (0.33 + (reverse ? 42 - i : i) * 1.34 / 42) * Math.PI;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
  const shell = (ri: number, ro: number, d: number) => front([...arc(ro), ...arc(ri, true)], d, 0.022);
  p.add('gunmetal', at(cbox(2.37, 0.22, 1.67, 0.071), -0.19, 0.11, 0.48));
  p.add(sterile, at(shell(0.93, 1.43, 0.54), 0, ringY, gantry));
  p.add('gunmetal', at(shell(0.99, 1.13, 0.047), 0, ringY, gantry - 0.282));
  p.add(status, at(shell(0.972, 1.003, 0.018), 0, ringY, gantry - 0.314));
  for (const side of [-1, 1]) {
    p.add('gunmetal', at(cbox(0.38, 0.22, 0.43, 0.047), 0.59, ringY + side * 0.99, gantry));
    p.add('steel', at(cbox(0.205, 0.047, 0.29, 0.017), 0.59, ringY + side * 0.86, gantry));
    p.add(status, at(cbox(0.11, 0.014, 0.22, 0.007), 0.60, ringY + side * 0.83, gantry));
  }
  for (let i = 0; i < 7; i++) {
    const a = (0.48 + i * 0.173) * Math.PI;
    const u = Math.cos(a) * 1.29, v = ringY + Math.sin(a) * 1.29;
    p.add('steel', at(cyl(0.021, 0.023, 6), u, v, gantry - 0.271, Math.PI / 2));
  }
  p.add('hullDark', at(cbox(0.87, 0.45, 1.82, 0.10), 0.1, 0.28, -0.49));
  p.add('steel', at(cyl(0.33, 0.60, 16), 0.11, 0.51, -0.33));
  p.add(sterile, at(cbox(1.18, 0.141, 2.48, 0.065), 0.11, 0.85, -0.37));
  p.add('gunmetal', at(cbox(1.04, 0.105, 2.37, 0.046), 0.11, 0.938, -0.37));
  p.add('medGrip', at(cbox(0.81, 0.10, 1.93, 0.048), 0.11, 1.03, -0.27));
  p.add('lino', at(cbox(0.57, 0.126, 0.43, 0.063), 0.11, 1.07, 0.63, -0.05));
  for (const u of [-0.48, 0.70]) {
    p.add('steel', rod([u, 0.84, -1.43], [u, 0.84, 0.52], 0.036));
    for (const d of [-1.36, 0.43]) p.add('steel', rod([u, 0.84, d], [0.11, 0.84, d], 0.024));
  }
  p.add(sterile, at(cbox(0.71, 0.39, 0.32, 0.061), 0.11, 0.91, -1.65, -0.15));
  p.add('gunmetal', at(cbox(0.63, 0.054, 0.36, 0.027), 0.11, 1.11, -1.67));
  p.add('steel', at(cbox(0.29, 0.078, 0.135, 0.03), 0.11, 1.15, -1.69));
  for (const u of [-0.10, 0.32]) p.add(status, at(cbox(0.045, 0.014, 0.16, 0.005), u, 1.146, -1.69));
  p.solid([0.1, 0.54, -0.51], [0.63, 0.55, 1.34]);
  p.solid([-0.38, 0.65, gantry], [0.93, 0.65, 0.30]);
  p.solid([-1.14, 1.56, gantry], [0.30, 0.88, 0.30]);
  p.solid([-0.34, 2.71, gantry], [0.85, 0.27, 0.30]);
  p.place(b, x, 0, z, yaw);
  b.data.pickups.push({ kind: 'card_cyan', pos: [x + 1.70, 1.54, z + 0.11], lockedUntil: 'theatre_done' });
  cable(b, [[x - 0.3, 0.34, z - 1.45], [x - 0.4, 0.11, z - 1.48], [x - 1.1, 0.055, z - 1.46], [x - 1.43, 0.052, z - 0.93]], 0.027);
}

/** Counterweighted ceiling booms with segmented, shadow-reducing LED heads. */
export function theatreLights(b: LevelBuilder, x: number, z: number, ceiling: number) {
  const p = new Prop();
  p.add('gunmetal', at(lathe([[0.38, -0.20], [0.52, -0.06], [0.52, 0.14]], 28), 0, ceiling, 0));
  p.add(sterile, at(cyl(0.22, 0.98, 16), 0, ceiling - 0.54, 0));
  p.add('steel', at(cyl(0.29, 0.28, 16), 0, ceiling - 1.15, 0));
  for (const side of [-1, 1]) {
    const y = ceiling - 1.23 + side * 0.17, u = side * 1.27, d = side * 0.77, headY = 4.07 + side * 0.25;
    p.add(sterile, rod([0, y, 0], [u, y, d], 0.092, 12));
    p.add('steel', at(cyl(0.14, 0.24, 14), u, y, d));
    p.add(sterile, rod([u, y, d], [u * 0.73, headY + 0.16, d], 0.071, 12));
    const w = u * 0.73;
    p.add(sterile, at(lathe([[0, -0.10], [0.56, -0.10], [0.61, -0.04], [0.57, 0.06], [0.40, 0.15], [0, 0.15]], 36), w, headY, d));
    p.add('gunmetal', at(torus(0.55, 0.022, 6, 36), w, headY - 0.106, d, Math.PI / 2));
    p.add('steel', at(cyl(0.07, 0.20, 14), w, headY - 0.19, d));
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      const px = w + 0.34 * Math.cos(a), pz = d + 0.34 * Math.sin(a);
      p.add('steel', at(cyl(0.151, 0.026, 12), px, headY - 0.114, pz));
      p.add('emi_fff0d7_2.4', at(cyl(0.119, 0.017, 12), px, headY - 0.131, pz));
    }
    b.lamp([x + w, headY - 0.19, z + d], LIGHT.halogen, 34, 7, {
      spot: { dir: [-side * 0.23, -1, -side * 0.20], angle: 0.57, len: 4, beam: 0.034 },
    });
  }
  p.place(b, x, 0, z);
}

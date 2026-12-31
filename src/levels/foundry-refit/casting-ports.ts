import { steelDeck } from './deck-steel';
import { quads, type Quad } from '../shared/blockout-round';
import { PlaneGeometry, DoubleSide, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import type { LevelBuilder } from '../../game/level';
import { Part, put } from '../kit/paint';
import { box, plate, type V2 } from '../kit/shape';
import { foundryDoorFrame, type FoundryDoor } from '../kit/foundry-door';
import { foundryLamp } from '../kit/foundry-fittings';
import { glint } from '../kit/glints';
import * as L from './layout';

export function castingPorts(b: LevelBuilder) {
  function frame([a, c]: L.Point[], h: number, kind: FoundryDoor) {
    const dx = c[0] - a[0],
      dz = c[1] - a[1],
      w = Math.hypot(dx, dz);
    const p = foundryDoorFrame(w, h, kind);
    const yaw = -Math.atan2(dz, dx), turn = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw);
    // What stands out over a tall door bears, like the rim it interrupts. In the frame's own space, `z` out from the wall.
    const bears = (wide: number, y0: number, y1: number, z: number) =>
      b.physics.addStaticBox(
        new Vector3(0, (y0 + y1) / 2, z / 2).applyQuaternion(turn).add(new Vector3((a[0] + c[0]) / 2, 0, (a[1] + c[1]) / 2)),
        new Vector3(wide / 2, (y1 - y0) / 2, z / 2),
        turn,
      );
    if (kind === 'freight') {
      const y = h + 3.68;
      bears(w + 2.7, h, h + 0.58, 1.32);
      bears(w + 0.72, y - 0.89, y + 0.89, 0.6);
      p.add('hullBlack', box(w + 0.72, 1.78, 0.24, 0.06).translate(0, y, 0.48), { wear: 1.64 });
      for (const s of [-1, 1]) {
        p.add('steelDark', box(0.21, 2.26, 0.53, 0.018).translate(s * (w / 2 - 0.31), y - 0.31, 0.18));
        p.add('railSteel', box(w + 0.61, 0.047, 0.076, 0.009).translate(0, y + s * 0.786, 0.605));
        for (const dy of [-0.62, 0.62])
          p.add('galv', box(0.08, 0.08, 0.065, 0.014).translate(s * (w / 2 + 0.19), y + dy, 0.609));
      }
      p.decal({ kind: 'stencil', text: 'FREIGHT LIFT', size: 1.16, color: 0xffffff, worn: 0.03 }, 0, y, 0.606);
      p.add('hullBlack', box(0.68, 0.94, 1.03, 0.04).translate(-1.21, h + 1.86, 0.49));
      p.merge(foundryLamp(), -1.21, h + 1.86, 1);
      p.lens(box(0.34, 0.58, 0.13, 0.055).translate(-1.21, h + 1.86, 1.11), 0xff7508, 2.1);
      for (const y of [-0.29, -0.12, 0.12, 0.29])
        p.add('steel', box(0.48, 0.039, 0.28).translate(-1.21, h + 1.86 + y, 1.088));
      for (const x of [-0.17, 0, 0.17]) p.add('railSteel', box(0.026, 0.67, 0.04).translate(-1.21 + x, h + 1.86, 1.23));
      p.lamp(-1.21, h + 1.86, 1.65, 0xff6508, 16, 5);
      p.wash(0xff7416, 0.41, 2.35, 2.1, -1.21, h + 1.86, 1.21);
      glint(p, [-1.21, h + 1.65, 1.28], [-1.21, h + 2.07, 1.28], 0xff9022, 24);
      p.decal({ kind: 'bloom', w: 5, h: 3.4, color: 0x0a0907, strength: 1 }, 0, h + 2.45, 0.116);
      for (const s of [-1, 1]) p.lamp(s * 2.05, h * 0.54, 2.14, 0xb7daff, 11, 9);
    }
    if (kind === 'open') {
      bears(w + 2.1, h + 0.47, h + 0.915, 0.55);
      for (const s of [-1, 1])
        p.add('hullBlack', box(0.6, h + 0.8, 0.32).translate(s * (w / 2 + 0.76), h / 2 + 0.4, 0.24));
      p.add('steel', box(w + 2.1, 0.45, 0.44).translate(0, h + 0.69, 0.33));
    }
    p.place(b, [(a[0] + c[0]) / 2, 0, (a[1] + c[1]) / 2], yaw);
  }
  // One unbroken sheet across the control room, with its sill and head following the arc.
  // Broad specular reflections here turn each desk pendant into a false flood on the far wall.
  const glass = b.derive(
    'casting-window',
    'glass',
    () =>
      new MeshStandardMaterial({
        color: 0x152231,
        roughness: 0.085,
        metalness: 0.72,
        transparent: true,
        opacity: 0.18,
        side: DoubleSide,
        depthWrite: false,
      }),
  );
  for (let i = 1; i < L.windowEdge.length; i++) {
    const [x, z] = L.windowEdge[i - 1],
      dx = L.windowEdge[i][0] - x,
      dz = L.windowEdge[i][1] - z;
    const yaw = -Math.atan2(dz, dx),
      w = Math.hypot(dx, dz);
    b.geo(glass, new PlaneGeometry(w, 2.65).rotateY(yaw).translate(x + dx / 2, 4.025, z + dz / 2), {
      castShadow: false,
    });
    const casing = new Part();
    for (const y of [2.69, 5.36]) {
      casing.add('steel', box(w + 0.02, 0.11, 0.68, 0.009).translate(w / 2, y, 0));
      casing.add('rubber', box(w + 0.01, 0.155, 0.14, 0).translate(w / 2, y, 0));
    }
    casing.place(b, [x, 0, z], yaw);
  }
  frame(L.gate, 12, 'freight');
  frame(L.loader, 10, 'open');
  frame(L.blue, 5, 'service');
  frame(L.issue, 4, 'service');
  frame(L.returning, 4, 'service');
}

export function loaderBay(b: LevelBuilder) {
  const plan = L.bay.map(([x, z]): V2 => [x, -z]);
  const deck = steelDeck(b, {
    name: 'loader-deck',
    outline: L.bay,
    levels: [0],
    traffic: [
      {
        path: [
          [-57, -76],
          [-57, -62],
        ],
        width: 5,
        weight: 1,
      },
    ],
  });
  b.geo(deck, quads([[L.bay[0], L.bay[3], L.bay[2], L.bay[1]].map((c) => L.feet(c)) as Quad]), { floor: true });
  put(
    b,
    'hullBlack',
    plate(plan, 0.24, { c: 0 })
      .rotateX(-Math.PI / 2)
      .translate(0, -0.03, 0),
  );
  put(
    b,
    'hullBlack',
    plate(plan, 0.25, { back: true, c: 0 })
      .rotateX(-Math.PI / 2)
      .translate(0, 10.25, 0),
  );
  for (let i = 1; i < L.bay.length; i++) {
    const a = L.bay[i],
      c = L.bay[(i + 1) % L.bay.length],
      dx = c[0] - a[0],
      dz = c[1] - a[1],
      w = Math.hypot(dx, dz);
    const p = new Part();
    p.add('black', box(w + 0.12, 10, 0.2, 0).translate(w / 2, 5, 0.1));
    for (let j = 0; j < 6; j++) {
      const x = ((j + 0.5) * w) / 6;
      p.add('hullBlack', box(w / 6 - 0.06, 9.5, 0.18).translate(x, 5, -0.06));
      for (const y of [1, 7.8]) p.add('steel', box(w / 6 - 0.1, 0.16, 0.12).translate(x, y, -0.19), { shade: 0.42 });
    }
    // The long walls carry the lights that lead it in, a duct and a scuffed rail at hip height.
    if (i !== 2) {
      for (let j = 1; j < 6; j++) {
        const x = (j * w) / 6;
        p.add('hullBlack', box(0.34, 3.5, 0.16, 0.03).translate(x, 4.4, -0.2));
        p.lens(box(0.13, 3.1, 0.04, 0.02).translate(x, 4.4, -0.29), 0xffb35c, 1.15);
        for (const y of [3.1, 4.4, 5.7]) p.add('steel', box(0.4, 0.05, 0.1).translate(x, y, -0.28));
      }
      p.add('foundryOrange', box(w - 0.3, 0.36, 0.14, 0.03).translate(w / 2, 1.75, -0.24), { wear: 1 });
      p.add('hullBlack', box(w - 0.3, 0.09, 0.2, 0.02).translate(w / 2, 1.52, -0.25));
      p.add('steel', box(w - 0.3, 0.62, 0.62, 0.05).translate(w / 2, 8.75, -0.46), { shade: 0.6 });
      for (let j = 0; j < 9; j++)
        p.add('railSteel', box(0.09, 0.7, 0.7, 0.01).translate(0.5 + (j * (w - 1)) / 8, 8.75, -0.46));
    }
    p.place(b, L.feet(a), -Math.atan2(dz, dx));
  }
}

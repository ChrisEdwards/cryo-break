import { PlaneGeometry, DoubleSide, MeshStandardMaterial } from 'three';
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
    if (kind === 'freight')
      for (const s of [-1, 1]) {
        const x = s * (w / 2 - 0.32);
        p.merge(foundryLamp(), x, h + 0.28, 0.64);
        p.lamp(x, h + 0.46, 2, 0xffba70, 78, 13);
        p.wash(0xff922e, 0.5, 2.5, 1.5, x, h + 0.28, 0.84);
        glint(p, [x - 0.12, h, 0.8], [x + 0.12, h, 0.8], 0xffbb72, 15);
      }
    if (kind === 'open') {
      for (const s of [-1, 1]) p.add('hullBlack', box(0.6, h + 0.8, 0.32).translate(s * (w / 2 + 0.76), h / 2 + 0.4, 0.24));
      p.add('steel', box(w + 2.1, 0.45, 0.44).translate(0, h + 0.69, 0.33));
    }
    p.place(b, [(a[0] + c[0]) / 2, 0, (a[1] + c[1]) / 2], -Math.atan2(dz, dx));
  }
  // One unbroken sheet across the control room, with its sill and head following the arc.
  const glass = b.derive(
    'casting-window',
    'glass',
    () =>
      new MeshStandardMaterial({
        color: 0x152231,
        roughness: 0.23,
        metalness: 0.28,
        transparent: true,
        opacity: 0.59,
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
    b.geo(glass, new PlaneGeometry(w, 2.65).rotateY(yaw).translate(x + dx / 2, 4.025, z + dz / 2), { castShadow: false });
    const casing = new Part();
    for (const y of [2.69, 5.36]) {
      casing.add('steel', box(w + 0.02, 0.11, 0.68, 0.009).translate(w / 2, y, 0));
      casing.add('rubber', box(w + 0.01, 0.155, 0.14, 0).translate(w / 2, y, 0));
    }
    casing.place(b, [x, 0, z], yaw);
  }
  frame(L.gate, 12, 'freight');
  frame(L.loader, 10, 'open');
  frame(L.blue, 5, 'blue');
  frame(L.issue, 4, 'service');
  frame(L.returning, 4, 'service');
}

export function loaderBay(b: LevelBuilder) {
  const plan = L.bay.map(([x, z]): V2 => [x, -z]);
  put(b, 'foundryDeck', plate(plan, 0.24, { c: 0 }).rotateX(-Math.PI / 2));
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
    p.place(b, L.feet(a), -Math.atan2(dz, dx));
  }
}

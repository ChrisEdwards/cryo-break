import * as THREE from 'three';
import type { Game } from '../../game/game';
import type { LevelBuilder, V3 } from '../../game/level';
import { at, cbox, rod } from '../../render/models';
import { plateTexture } from '../shared/liftcar';

export function lightBar(b: LevelBuilder, [x, y, z]: V3, w: number, color: number, intensity: number, reach: number, yaw = 0, hung = false) {
  // Its lamp sits just below the bar, so a bar hung under a high ceiling would throw a great dark blot up on to it.
  b.geo('gunmetal', at(cbox(w + 0.15, 0.144, 0.23, 0.045), x, y, z, 0, yaw), hung ? { castShadow: false } : undefined);
  const longX = yaw === 0;
  const a = (w - 0.08) / 2, s = 0.065;
  b.strip([x - (longX ? a : s), y - 0.088, z - (longX ? s : a)], [x + (longX ? a : s), y - 0.063, z + (longX ? s : a)], color, 2.6);
  b.lamp([x, y - 0.18, z], color, intensity, reach);
}

export function rail(b: LevelBuilder, a: V3, c: V3) {
  for (const h of [0.12, 0.54, 1.05]) b.geo(h === 1.05 ? 'copper2' : 'gunmetal', rod([a[0], a[1] + h, a[2]], [c[0], c[1] + h, c[2]], h === 1.05 ? 0.043 : 0.028, 8));
  const count = Math.max(1, Math.ceil(Math.hypot(c[0] - a[0], c[2] - a[2]) / 1.45));
  for (let i = 0; i <= count; i++) {
    const t = i / count, x = a[0] + (c[0] - a[0]) * t, y = a[1] + (c[1] - a[1]) * t, z = a[2] + (c[2] - a[2]) * t;
    b.geo('steel', at(cbox(0.1, 1.07, 0.1, 0.024), x, y + 0.52, z));
    b.geo('gunmetal', at(cbox(0.19, 0.055, 0.18, 0.019), x, y + 0.028, z));
  }
  const dx = c[0] - a[0], dy = c[1] - a[1], dz = c[2] - a[2];
  const horizontal = Math.hypot(dx, dz);
  const guard = cbox(Math.hypot(horizontal, dy), 1.06, 0.1, 0.003)
    .rotateZ(Math.atan2(dy, horizontal))
    .rotateY(Math.atan2(-dz, dx)).translate((a[0] + c[0]) / 2, (a[1] + c[1]) / 2 + 0.52, (a[2] + c[2]) / 2);
  b.physics.addStaticTrimesh(guard);
}

export function fixturePlate(g: Game, pos: [number, number, number], yaw: number, w: number, h: number, lines: [string, number, string][], edge: string) {
  const backing = new THREE.Mesh(cbox(w + 0.06, h + 0.06, 0.085, 0.026), g.mats.gunmetal);
  const print = plateTexture(lines, 960, Math.round(960 / w * h), '#172524', edge);
  const label = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({
    map: print, emissiveMap: print, emissive: 0xcfe5d9, emissiveIntensity: 0.46, roughness: 0.72,
  }));
  label.position.z = 0.046;
  backing.position.set(...pos); backing.rotation.y = yaw; backing.add(label);
  g.scene.add(backing);
  g.tagZone(backing, backing.position);
}

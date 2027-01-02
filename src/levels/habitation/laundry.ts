import { DoubleSide, Mesh, MeshStandardMaterial, PlaneGeometry, Vector3 } from 'three';
import type { Game } from '../../game/game';
import { at, rad } from './polar';

/** The return run is above the ceiling. The hems stay high enough to show
 * feet and charge lamps. Shots and bodies pass straight through. */
export function conveyor(g: Game) {
  const cloth = new PlaneGeometry(2.4, 3.5, 5, 6);
  const pos = cloth.getAttribute('position');
  for (let i = 0; i < pos.count; i++) pos.setZ(i, 0.18 * Math.sin((i % 6) * 2.5));
  cloth.computeVertexNormals();
  const linen = new MeshStandardMaterial({ color: 0xffefd7, transparent: true, opacity: 0.59, depthWrite: false, side: DoubleSide });
  const sheets = Array.from({ length: 5 }, () => {
    const m = new Mesh(cloth, linen);
    m.rotation.y = rad(94);
    g.scene.add(m);
    g.tagZone(m, new Vector3(...at(41, 184, 27)));
    return m;
  });
  let offset = 0;
  return (dt: number) => {
    offset = (offset + dt * 1.7) % 20;
    for (const [i, m] of sheets.entries()) {
      const d = (offset + i * 4) % 20;
      const k = Math.min(1, d / 2, (20 - d) / 2);
      m.scale.x = Math.max(0.01, k);
      m.position.set(...at(31 + d, 184, 27.05));
      m.rotation.z = 0.055 * Math.sin(d * 1.3);
    }
  };
}

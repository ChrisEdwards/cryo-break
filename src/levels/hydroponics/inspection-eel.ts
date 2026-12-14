import * as THREE from 'three';
import type { Game } from '../../game/game';
import { at, cbox, cyl, Kit, lathe, rod, torus } from '../../render/models';
import { FIN, paintFin, spec, wearSmall } from '../../render/robots-skin';
import { ModelSkin, P } from '../../render/skin/model';
import { INSPECTION_FLANGE, INSPECTION_Y } from './quarantine';

const OLIVE = paintFin('#8e9461', { rough: 0.53, dirt: 0.73, rust: 0.36 });
const OCHRE = paintFin('#bb792c', { rough: 0.57, wear: 0.71 });
const casing = (head: boolean) => spec(head ? OCHRE : OLIVE, (p) => {
  if (p.axis === '+y') {
    p.panel(0.045, 0.04, p.w - 0.09, p.h - 0.08, { r: 0.033, wd: 0.008, bolts: true });
    p.text(head ? 'EEL / 03' : 'AEGIS-9 IRRIGATION', p.w / 2, p.h * 0.49, head ? 0.069 : 0.024, '#242a22', { align: 'center' });
  }
  if (p.side) p.hazard(0, p.h * 0.78, p.w, p.h * 0.22, 0.027);
  wearSmall(p, 2.2, 0.032);
});
const axis = new THREE.Vector3(0, 0, 1);
const SPACING = 0.48;
const START_DISTANCE = 3.45;
const LINKS = 7;

function buildEelLink(root: THREE.Object3D, head: boolean, m: { armor: THREE.Material; steel: THREE.Material; rubber: THREE.Material; eye: THREE.Material }) {
  const kit = new Kit(), rollers: THREE.Group[] = [];
  kit.add(m.steel, at(P(cbox(0.42, 0.28, 0.42, 0.077), spec(FIN.frame, (p) => wearSmall(p))), 0, -0.015, 0));
  const cover = P(cbox(0.46, head ? 0.23 : 0.17, head ? 0.47 : 0.37, 0.072), casing(head));
  kit.add(m.armor, at(cover, 0, 0.111, head ? 0.025 : -0.014));
  if (head) {
    kit.add(m.steel, at(P(cbox(0.36, 0.22, 0.20, 0.057), spec(FIN.steel, (p) => {
      if (p.axis === '+z') p.panel(0.021, 0.014, p.w - 0.043, p.h - 0.028, { bolts: true });
    })), 0, 0, 0.21));
    kit.add(m.eye, at(cyl(0.073, 0.026, 16), 0, 0.018, 0.311, Math.PI / 2));
    for (const x of [-0.12, 0.12]) kit.add(m.eye, at(cbox(0.046, 0.028, 0.017, 0.007), x, 0.018, 0.317));
  }
  kit.add(m.rubber, at(P(lathe([[0.082, -0.135], [0.10, -0.08], [0.083, -0.035], [0.102, 0], [0.083, 0.035], [0.10, 0.08], [0.082, 0.135]], 12),
    spec(FIN.rubber, undefined, { map: 'wrap' })), 0, -0.034, -0.235, Math.PI / 2));
  for (const s of [-1, 1]) {
    kit.add(m.steel, at(P(cbox(0.08, 0.19, 0.29, 0.025), spec(FIN.steel, undefined, { share: 'eelShoe' })), s * 0.213, -0.091, 0.031));
    const wheel = new THREE.Group();
    wheel.position.set(s * 0.231, -0.127, 0.035);
    const tire = P(lathe([[0.111, -0.049], [0.128, -0.033], [0.13, 0.033], [0.111, 0.049]], 16),
      spec(FIN.rubber, (p) => { if (p.axis === 'wrap') for (let i = 0; i < 13; i++) p.seam(p.w * i / 13, 0, p.w * i / 13 + 0.023, p.h, 0.01); },
        { map: 'wrap', share: 'eelWheel' }));
    new Kit().add(m.rubber, tire.rotateZ(Math.PI / 2))
      .add(m.steel, at(P(cyl(0.07, 0.099, 12), spec(FIN.steel, undefined, { map: 'wrap', share: 'eelHub' })), 0, 0, 0, 0, 0, Math.PI / 2)).into(wheel);
    rollers.push(wheel);
    root.add(wheel);
    kit.add(m.steel, rod([s * 0.172, 0.018, -0.119], [s * 0.26, -0.068, 0.062], 0.02, 8));
    kit.add(m.armor, at(torus(0.065, 0.017, 6, 14), s * 0.235, -0.037, -0.07, 0, Math.PI / 2));
  }
  kit.into(root);
  return rollers;
}

export function makeInspectionEel(g: Game) {
  const optic = new THREE.MeshStandardMaterial({ color: 0x081d28, emissive: 0x56cdfb, emissiveIntensity: 2.9, toneMapped: false });
  // These skins belong to the scene and are retired with it. Repeat drive modules share one set of geometry and UVs.
  const shell = new ModelSkin('Eel module', 512, (root, m) => buildEelLink(root, false, m), { edge: 0.19 });
  const headSkin = new ModelSkin('Eel sensor head', 512, (root, m) => buildEelLink(root, true, m), { edge: 0.19 });
  const model = (skin: typeof shell) => {
    const root = new THREE.Group(), { paint, frame } = skin.materials();
    skin.build(root, { armor: paint, steel: frame, rubber: frame, dark: frame, eye: optic });
    return root;
  };
  const head = model(headSkin), drive = model(shell);
  const links = [head, drive, ...Array.from({ length: LINKS - 2 }, () => drive.clone())];
  const root = new THREE.Group();
  root.name = 'Quarantine inspection Eel';
  root.add(...links);
  g.scene.add(root);
  g.tagZone(root, new THREE.Vector3(20.15, INSPECTION_Y, -95.4));
  const y = INSPECTION_Y + 0.03;
  // A supported trolley bed opens into the dry inspection main. The drive shoes roll under each link.
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(17.02, y, -95.63), new THREE.Vector3(18.53, y, -95.53),
    new THREE.Vector3(19.58, y + 0.07, -95.24), new THREE.Vector3(20.59, y + 0.04, -95.25),
    new THREE.Vector3(21.65, y, -95.61), new THREE.Vector3(22.78, y, -95.68),
    new THREE.Vector3(INSPECTION_FLANGE[0], y - 0.03, INSPECTION_FLANGE[2]), new THREE.Vector3(28, y - 0.03, -95.62),
  ]);
  const length = path.getLength(), tangent = new THREE.Vector3();
  function pose(distance: number) {
    links.forEach((link, i) => {
      const s = Math.max(0, (distance - i * SPACING) / length);
      path.getPointAt(s, link.position);
      path.getTangentAt(s, tangent);
      link.quaternion.setFromUnitVectors(axis, tangent);
      for (const wheel of link.children.slice(0, 2)) wheel.rotation.x = -distance / 0.13;
    });
  }
  pose(START_DISTANCE);
  return {
    root, head,
    update(time: number) {
      const travel = Math.max(0, time - 0.46);
      // Accelerate under load, then hold close to a constant belt speed.
      const distance = Math.min(length, START_DISTANCE + 2.36 * (travel - 0.38 * (1 - Math.exp(-travel / 0.38))));
      optic.emissive.setHex(time < 0.19 ? 0x56cdfb : 0xffa33c);
      if (time < 0.46) {
        path.getTangentAt(START_DISTANCE / length, tangent);
        head.rotation.y = Math.atan2(tangent.x, tangent.z) - Math.sin(Math.PI * time / 0.46) * 0.72;
      } else pose(distance);
      root.visible = distance < length;
      return root.visible;
    },
  };
}

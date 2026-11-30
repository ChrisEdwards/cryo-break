// First-person weapon models. Units are metres in the viewmodel camera; forward = -z.
import * as THREE from 'three';
import { Kit, at, cbox, prof, lathe, cyl, torus, fins, rod } from './models';

export interface VMParts { group: THREE.Group; muzzle: THREE.Object3D; heat?: THREE.Mesh; coils?: THREE.MeshStandardMaterial; pump?: THREE.Object3D }
export interface VMMats { steel: THREE.Material; dark: THREE.Material; rubber: THREE.Material; hull: THREE.Material; hazard: THREE.Material; cyan: THREE.MeshStandardMaterial }

/** ridged rubber grip along y, centred */
const gripLathe = (r: number, h: number) => lathe(Array.from({ length: 9 }, (_, i) => [r * (i % 2 ? 1.12 : 1), -h / 2 + (i / 8) * h] as [number, number]), 10);

export function buildViewmodels(m: VMMats): Record<'wrench' | 'pulse' | 'scatter' | 'lance', VMParts> {
  // ---- Arc-Wrench: insulated haft, open jaw with arc emitters on the tips
  const wrench = (() => {
    const gr = new THREE.Group(), muzzle = new THREE.Object3D(), k = new Kit();
    k.add(m.rubber, at(gripLathe(0.021, 0.16), 0, -0.04, 0.05, 0.3));
    k.add(m.steel, at(lathe([[0, -0.02], [0.026, -0.02], [0.028, 0], [0.02, 0.012]], 10), 0, -0.065, 0.13, 0.3 + Math.PI));
    k.add(m.steel, prof([[-0.03, -0.02], [0.25, 0.055], [0.25, 0.095], [-0.03, 0.012]], 0.028, 0.006));
    k.add(m.cyan, prof([[0.0, 0.009], [0.22, 0.075], [0.22, 0.079], [0.0, 0.013]], 0.008, 0));
    k.add(m.dark, rod([0, -0.005, 0.0], [0, 0.06, -0.2], 0.008, 6));
    k.into(gr);
    const head = new THREE.Group(); head.position.set(0, 0.08, -0.28); head.rotation.x = 0.3; gr.add(head);
    const h = new Kit();
    h.add(m.steel, prof([[-0.045, -0.035], [0.02, -0.05], [0.075, -0.036], [0.098, -0.012], [0.062, -0.006], [0.04, -0.016], [0.015, -0.013], [0.015, 0.013], [0.04, 0.016], [0.062, 0.006], [0.098, 0.012], [0.075, 0.036], [0.02, 0.05], [-0.045, 0.035]], 0.05, 0.006));
    h.add(m.dark, at(cbox(0.06, 0.07, 0.05, 0.01), 0, 0, 0.06), at(fins(3, 0.064, 0.03, 0.006, 0.018), 0, 0, 0.09));
    for (const y of [-0.026, 0.026]) h.add(m.cyan, at(cyl(0.007, 0.06, 8), 0, y, -0.085, Math.PI / 2));
    h.add(m.cyan, at(torus(0.03, 0.004, 6, 16), 0, 0, 0.02));
    h.into(head);
    muzzle.position.set(0, 0.08, -0.38); gr.add(muzzle);
    gr.position.set(0.03, -0.02, 0.06); gr.rotation.set(0, 0, -0.25);
    return { group: gr, muzzle, coils: m.cyan };
  })();

  // ---- Pulse Repeater: compact energy carbine with coil-wrapped barrel
  const pulse = (() => {
    const gr = new THREE.Group(), muzzle = new THREE.Object3D(), coil = m.cyan.clone(), k = new Kit();
    k.add(m.dark, prof([[-0.085, -0.04], [0.2, -0.04], [0.24, -0.018], [0.24, 0.034], [0.12, 0.044], [-0.02, 0.05], [-0.09, 0.03]], 0.068, 0.009));
    k.add(m.hull, prof([[-0.05, 0.045], [0.17, 0.04], [0.2, 0.058], [0.0, 0.07], [-0.06, 0.06]], 0.05, 0.006));
    k.add(m.dark, at(cbox(0.02, 0.022, 0.04, 0.004), 0, 0.08, -0.02), at(cbox(0.02, 0.026, 0.01, 0.003), 0, 0.08, 0.02));
    k.add(m.rubber, prof([[-0.035, -0.035], [0.035, -0.035], [0.012, -0.15], [-0.04, -0.16], [-0.055, -0.13]], 0.042, 0.008));
    k.add(m.steel, prof([[0.03, -0.04], [0.1, -0.04], [0.1, -0.075], [0.085, -0.075], [0.085, -0.05], [0.03, -0.05]], 0.012, 0.002));
    // energy cell
    k.add(m.hull, at(cbox(0.05, 0.08, 0.045, 0.006), 0, -0.075, -0.15, -0.15));
    k.add(m.steel, at(cyl(0.02, 0.2, 14), 0, 0.005, -0.33, Math.PI / 2));
    k.add(m.dark, at(lathe([[0.03, 0], [0.034, 0.01], [0.034, 0.03], [0.026, 0.04], [0.022, 0.04]], 14), 0, 0.005, -0.4, -Math.PI / 2));
    k.add(m.steel, at(fins(5, 0.085, 0.012, 0.009, 0.012), 0, 0.012, 0.04));
    k.add(m.dark, at(cbox(0.074, 0.012, 0.03, 0.003), 0, 0.044, -0.24), at(cbox(0.074, 0.012, 0.03, 0.003), 0, -0.034, -0.24));
    k.into(gr);
    const c = new Kit();
    for (let i = 0; i < 4; i++) c.add(coil, at(torus(0.026, 0.006, 6, 16), 0, 0.005, -0.27 - i * 0.035));
    c.add(coil, at(cbox(0.052, 0.04, 0.003, 0.001), 0, -0.08, -0.172, -0.15));
    c.into(gr);
    const heat = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.018, 0.12), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x5cf0a0, emissiveIntensity: 0.9, toneMapped: false }));
    heat.position.set(-0.036, 0.02, -0.08); gr.add(heat);
    muzzle.position.set(0, 0.005, -0.44); gr.add(muzzle);
    // heat glow shell over the barrel + muzzle (blackbody colour driven by the heat meter)
    const glow = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const gb = new THREE.Mesh(cyl(0.0215, 0.2, 14), glow); gb.position.set(0, 0.005, -0.33); gb.rotation.x = Math.PI / 2; gr.add(gb);
    const gm = new THREE.Mesh(cyl(0.035, 0.04, 14), glow); gm.position.set(0, 0.005, -0.42); gm.rotation.x = Math.PI / 2; gr.add(gm);
    // side vent flaps: hinged at the top edge, blow open on overheat to show the glowing heat sink behind them
    const vents: THREE.Object3D[] = [];
    for (const sx of [-1, 1]) {
      const sink = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.03, 0.09), glow); sink.position.set(sx * 0.034, 0.012, -0.17); gr.add(sink);
      const hinge = new THREE.Object3D(); hinge.position.set(sx * 0.037, 0.03, -0.17);
      const flap = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.032, 0.1), m.steel); flap.position.y = -0.016; hinge.add(flap);
      hinge.userData.side = sx; gr.add(hinge); vents.push(hinge);
    }
    return { group: gr, muzzle, heat, coils: coil, glow, vents };
  })();

  // ---- Scatter-Blaster: twin barrels, pump slide, glowing shells in a side caddy
  const scatter = (() => {
    const gr = new THREE.Group(), muzzle = new THREE.Object3D(), k = new Kit();
    k.add(m.dark, prof([[-0.1, -0.05], [0.2, -0.05], [0.25, -0.02], [0.25, 0.05], [-0.02, 0.062], [-0.12, 0.02]], 0.11, 0.012));
    for (const x of [-0.028, 0.028]) {
      k.add(m.steel, at(cyl(0.025, 0.36, 16), x, 0.02, -0.3, Math.PI / 2));
      k.add(m.dark, at(lathe([[0.03, 0], [0.032, 0.01], [0.032, 0.035], [0.028, 0.04], [0.02, 0.04]], 14), x, 0.02, -0.44, -Math.PI / 2));
    }
    k.add(m.dark, at(cbox(0.014, 0.012, 0.3, 0.003), 0, 0.052, -0.3));
    k.add(m.hazard, at(cbox(0.12, 0.02, 0.05, 0.005), 0, 0.055, -0.4));
    k.add(m.rubber, prof([[-0.04, -0.05], [0.03, -0.05], [0.005, -0.16], [-0.05, -0.17], [-0.065, -0.14]], 0.05, 0.01));
    k.add(m.steel, at(cbox(0.012, 0.07, 0.07, 0.003), 0.058, -0.01, -0.06));
    k.into(gr);
    const sh = new Kit();
    for (let i = 0; i < 4; i++) sh.add(m.cyan, at(cyl(0.011, 0.05, 8), 0.07, -0.03 + (i % 2) * 0.03, -0.04 - Math.floor(i / 2) * 0.03, 0, 0, Math.PI / 2));
    sh.add(m.cyan, at(cbox(0.05, 0.004, 0.05, 0.001), 0, 0.063, -0.04));
    sh.into(gr);
    const pump = new THREE.Group(); gr.add(pump);
    const p = new Kit();
    p.add(m.rubber, at(cbox(0.09, 0.05, 0.13, 0.014), 0, -0.045, -0.3));
    for (let i = 0; i < 4; i++) p.add(m.dark, at(cbox(0.094, 0.008, 0.012, 0.002), 0, -0.07, -0.25 - i * 0.033));
    p.into(pump);
    muzzle.position.set(0, 0.02, -0.5); gr.add(muzzle);
    return { group: gr, muzzle, pump, coils: m.cyan };
  })();

  // ---- Volt-Lance: open rail-gun with capacitor brackets and a scope
  const lance = (() => {
    const gr = new THREE.Group(), muzzle = new THREE.Object3D(), coil = m.cyan.clone(); coil.emissive.set(0x9fe8ff);
    const k = new Kit();
    k.add(m.hull, prof([[-0.13, -0.045], [0.14, -0.045], [0.18, -0.01], [0.16, 0.045], [-0.08, 0.052], [-0.14, 0.01]], 0.08, 0.01));
    for (const x of [-0.032, 0.032]) k.add(m.steel, at(prof([[0.1, -0.012], [0.56, -0.002], [0.56, 0.022], [0.1, 0.034]], 0.018, 0.004), x, 0, 0));
    for (let i = 0; i < 4; i++) k.add(m.dark, at(cbox(0.1, 0.06, 0.018, 0.005), 0, 0.01, -0.22 - i * 0.09));
    k.add(m.rubber, prof([[-0.03, -0.045], [0.03, -0.045], [0.0, -0.16], [-0.05, -0.17], [-0.06, -0.14]], 0.045, 0.009));
    k.add(m.steel, at(cyl(0.017, 0.14, 14), 0, 0.085, -0.03, Math.PI / 2), at(cbox(0.012, 0.03, 0.04, 0.003), 0, 0.06, -0.03));
    k.add(m.dark, at(cyl(0.022, 0.02, 14), 0, 0.085, -0.1, Math.PI / 2), at(cyl(0.022, 0.02, 14), 0, 0.085, 0.04, Math.PI / 2));
    k.into(gr);
    const c = new Kit();
    c.add(coil, at(cbox(0.03, 0.012, 0.46, 0.003), 0, 0.01, -0.3), at(cyl(0.012, 0.004, 12), 0, 0.085, -0.112, Math.PI / 2));
    c.add(coil, at(cbox(0.082, 0.008, 0.08, 0.002), 0, 0.0, 0.0));
    c.into(gr);
    muzzle.position.set(0, 0.01, -0.56); gr.add(muzzle);
    return { group: gr, muzzle, coils: coil };
  })();

  return { wrench, pulse, scatter, lance };
}

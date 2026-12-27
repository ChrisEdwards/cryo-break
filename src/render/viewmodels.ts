// First-person weapon models. Units are metres in the viewmodel camera; forward = -z.
import * as THREE from 'three';
import { Kit, at, cbox, prof, lathe, cyl, torus, fins, rod } from './models';

export interface VMParts { group: THREE.Group; muzzle: THREE.Object3D; heat?: THREE.Mesh; coils?: THREE.MeshStandardMaterial; pump?: THREE.Object3D; drum?: THREE.Object3D; barrel?: THREE.Object3D; counter?: (n: number, max: number) => void }
export interface VMMats { steel: THREE.Material; dark: THREE.Material; rubber: THREE.Material; hull: THREE.Material; hazard: THREE.Material; cyan: THREE.MeshStandardMaterial }

/** ridged rubber grip along y, centred */
const gripLathe = (r: number, h: number) => lathe(Array.from({ length: 9 }, (_, i) => [r * (i % 2 ? 1.12 : 1), -h / 2 + (i / 8) * h] as [number, number]), 10);

export function buildViewmodels(m: VMMats): Record<'wrench' | 'pulse' | 'scatter' | 'lance' | 'nova' | 'quench', VMParts> {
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

  // ---- Nova Mortar: a shoulder-braced breech launcher. A six-chamber drum indexes on every shot, the barrel slams back
  // in its cradle, and a little screen on the receiver counts the shells you carry (12 pips and a number)
  const nova = (() => {
    const gr = new THREE.Group(), muzzle = new THREE.Object3D(), glow = m.cyan.clone(), k = new Kit();
    glow.emissive.set(0x9fd8ff);
    // receiver, top strap, shoulder brace and pad, the fore-grip
    k.add(m.hull, prof([[-0.14, -0.055], [0.2, -0.055], [0.23, -0.01], [0.21, 0.065], [-0.04, 0.075], [-0.15, 0.035]], 0.13, 0.014));
    k.add(m.dark, at(cbox(0.05, 0.014, 0.2, 0.005), 0, 0.08, -0.05), at(cbox(0.02, 0.03, 0.05, 0.005), 0, 0.095, -0.15)); // sight rail and post
    for (const z of [0.02, -0.12]) k.add(m.dark, rod([0, 0.075, z], [0, 0.12, z - 0.02], 0.008, 6)); k.add(m.dark, rod([0, 0.12, 0], [0, 0.12, -0.14], 0.01, 6)); // carry handle
    k.add(m.hazard, at(cbox(0.136, 0.012, 0.04, 0.003), 0, 0.03, -0.205));
    k.add(m.dark, rod([0, -0.02, 0.12], [0, -0.06, 0.3], 0.012, 8), rod([0, 0.03, 0.12], [0, -0.02, 0.3], 0.012, 8));
    k.add(m.rubber, at(cbox(0.06, 0.12, 0.03, 0.012), 0, -0.04, 0.31, -0.2));
    k.add(m.rubber, prof([[-0.04, -0.055], [0.035, -0.055], [0.01, -0.17], [-0.045, -0.18], [-0.06, -0.15]], 0.05, 0.01));
    k.add(m.rubber, at(cbox(0.04, 0.1, 0.045, 0.012), 0, -0.1, -0.3, 0.25));
    // the barrel cradle: two rails the barrel slides back along
    for (const x of [-0.052, 0.052]) k.add(m.steel, at(cbox(0.012, 0.016, 0.34, 0.004), x, -0.035, -0.36));
    k.into(gr);
    // the drum: chambers glow while loaded (the front face is what you see indexing round)
    const drum = new THREE.Group(); drum.position.set(0, 0.012, -0.14); gr.add(drum);
    const d = new Kit();
    d.add(m.steel, at(cyl(0.078, 0.13, 18), 0, 0, 0, Math.PI / 2));
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; d.add(m.dark, at(cbox(0.012, 0.03, 0.132, 0.003), Math.cos(a + 0.52) * 0.077, Math.sin(a + 0.52) * 0.077, 0, 0, 0, a + 0.52)); d.add(glow, at(cyl(0.017, 0.004, 10), Math.cos(a) * 0.048, Math.sin(a) * 0.048, -0.066, Math.PI / 2)); }
    d.add(m.dark, at(cyl(0.02, 0.15, 10), 0, 0, 0, Math.PI / 2));
    d.into(drum);
    // the barrel: a fat tube with a slotted brake and a glowing bore
    const barrel = new THREE.Group(); gr.add(barrel);
    const b = new Kit();
    b.add(m.dark, at(cyl(0.052, 0.34, 20), 0, 0.012, -0.38, Math.PI / 2));
    b.add(m.steel, at(lathe([[0.058, 0], [0.064, 0.01], [0.064, 0.07], [0.058, 0.08], [0.04, 0.08]], 20), 0, 0.012, -0.55, -Math.PI / 2));
    for (let i = 0; i < 3; i++) b.add(m.dark, at(cbox(0.135, 0.012, 0.014, 0.003), 0, 0.012, -0.57 - i * 0.02));
    for (let i = 0; i < 3; i++) b.add(m.steel, at(torus(0.054, 0.006, 6, 20), 0, 0.012, -0.25 - i * 0.07));
    b.add(glow, at(cyl(0.036, 0.004, 16), 0, 0.012, -0.625, Math.PI / 2));
    b.into(barrel);
    // the shell counter: a little screen on the back of the receiver, tipped up toward your eye
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    // on the left flank above the grip, turned out and up toward your eye
    const n = new THREE.Vector3(-1, 0.75, 0.35).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
    const sp = new THREE.Vector3(-0.078, 0.05, -0.07);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.0375), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    scr.quaternion.copy(q); scr.position.copy(sp).addScaledVector(n, 0.006); gr.add(scr);
    const bz = new Kit(); bz.add(m.dark, cbox(0.085, 0.048, 0.008, 0.002).applyQuaternion(q).translate(sp.x, sp.y, sp.z)); bz.into(gr);
    let shown = -1;
    const counter = (n: number, max: number) => {
      if (n === shown) return; shown = n;
      const x = cv.getContext('2d')!;
      x.fillStyle = '#02080c'; x.fillRect(0, 0, 128, 64);
      for (let i = 0; i < max; i++) { x.fillStyle = i < n ? '#9fe8ff' : '#16303a'; x.fillRect(6 + (i % 6) * 12, i < 6 ? 10 : 36, 9, 18); }
      x.fillStyle = n === 0 ? '#ff5a50' : n <= 3 ? '#ffc070' : '#e8fbff'; x.font = 'bold 40px monospace'; x.textAlign = 'right'; x.fillText(String(n), 124, 48);
      tex.needsUpdate = true;
    };
    counter(0, 12);
    muzzle.position.set(0, 0.012, -0.64); gr.add(muzzle);
    gr.position.set(0.01, -0.02, 0.05); gr.scale.setScalar(0.8);
    return { group: gr, muzzle, coils: glow, drum, barrel, counter };
  })();

  // ---- Quench gun: a stand-in until the Foundry is dressed. A coolant flask slung under a lagged pipe, a flared nozzle
  const quench = (() => {
    const gr = new THREE.Group(), muzzle = new THREE.Object3D(), flask = m.cyan.clone(), k = new Kit();
    flask.emissive.set(0xbfeeff);
    k.add(m.hull, prof([[-0.12, -0.03], [0.14, -0.03], [0.17, 0.0], [0.15, 0.05], [-0.1, 0.05]], 0.08, 0.01));
    k.add(m.rubber, prof([[-0.04, -0.03], [0.035, -0.03], [0.01, -0.15], [-0.045, -0.16], [-0.06, -0.13]], 0.046, 0.009));
    k.add(m.steel, at(cyl(0.024, 0.3, 14), 0, 0.015, -0.3, Math.PI / 2));
    for (let i = 0; i < 5; i++) k.add(m.dark, at(torus(0.027, 0.007, 6, 16), 0, 0.015, -0.2 - i * 0.045));
    k.add(m.steel, at(lathe([[0.024, 0], [0.03, 0.02], [0.055, 0.09], [0.05, 0.09], [0.02, 0.02]], 20), 0, 0.015, -0.43, -Math.PI / 2));
    k.add(m.dark, rod([0, -0.03, -0.1], [0, -0.065, -0.14], 0.012, 8));
    for (const z of [-0.12, -0.27]) k.add(m.steel, at(torus(0.05, 0.008, 6, 20), 0, -0.06, z));
    k.into(gr);
    const tank = new THREE.Group(); tank.position.set(0, -0.06, -0.195); gr.add(tank);
    const t = new Kit(); t.add(flask, at(cyl(0.045, 0.2, 18), 0, 0, 0, Math.PI / 2)); t.into(tank);
    muzzle.position.set(0, 0.015, -0.53); gr.add(muzzle);
    gr.position.set(0.015, -0.02, 0.03); gr.scale.setScalar(0.82);
    return { group: gr, muzzle, coils: flask };
  })();

  return { wrench, pulse, scatter, lance, nova, quench };
}

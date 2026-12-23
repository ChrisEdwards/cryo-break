// What the gallery is for: feeding the plants. Concentrate stands in day tanks along the sump, metering pumps lift it a
// drop at a time through tubes coloured by what they carry, and the rows overhead take it round the ring. Four stations,
// all alike because one crew looked after them, and no two left the same.
import * as THREE from 'three';
import type { LevelBuilder } from '../../game/level';
import { rimeDetail } from '../../render/materials/ice-detail';
import { macroNoise } from '../../render/materials/macro';
import { eachTier } from '../../render/tiers';
import { BANK, BANK_HEIGHT, COVER, COVER_HEIGHT, GALLERY_FLOOR as Y } from './gallery-layout';
import { roundRect } from '../kit/access';
import { JADE, ROSE, growStrip, mount, panelLight } from '../kit/fixtures';
import { drift } from '../kit/drift';
import { fringe, rime } from '../kit/ice';
import { cabinet, controlBox, nameplate, skid } from '../kit/machines';
import { hash, pick, Part, type Paint } from '../kit/paint';
import { handle, hexBolt, panel, screw, type PanelKind } from '../kit/panels';
import { band, gauge, pipe, sightGlass, valve } from '../kit/pipes';
import { barX, box, plate, rod, tube, turn, type G, type V2, type V3 } from '../kit/shape';
import { runs } from '../kit/run';

const DOSE = 'gallery-dose';
const GREEN = 0x4f9a62, AMBERS = 0xc98a35, CLEAR = 0x9fb4b6;

/** Milky moulded plastic with concentrate behind it. The vertex colour is the liquid; uv.y is height over its surface. */
function doseMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.38, metalness: 0, envMapIntensity: 0.6 });
  m.name = DOSE;
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uDoseNoise = { value: macroNoise() }; shader.uniforms.uDoseRime = { value: rimeDetail() };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 color; varying vec4 vDose; varying vec2 vOver; varying vec3 vDoseW; varying vec3 vDoseN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDose = color; vOver = uv; vDoseW = (modelMatrix * vec4(transformed, 1.0)).xyz; vDoseN = objectNormal;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uDoseNoise, uDoseRime; varying vec4 vDose; varying vec2 vOver; varying vec3 vDoseW; varying vec3 vDoseN; float doseFrost = 0.0;
      vec4 doseTex(vec2 q) { return texture2D(uDoseNoise, q); }`)
      .replace('#include <map_fragment>', `
        vec2 q = vOver; float over = vOver.y, foot = vDose.a * 4.0;
        vec4 slow = doseTex(q * vec2(0.19, 0.31)), fine = doseTex(q * 0.9 + 0.3), grit = doseTex(q * 3.1 + 0.4), rime = texture2D(uDoseRime, q * 1.35), dust = texture2D(uDoseRime, q * 3.7 + 0.5);
        // The fill line has frozen and thawed for eleven years: it is a band, not an edge.
        float full = smoothstep(0.05, -0.07, over + (fine.g - 0.5) * 0.16 + (grit.r - 0.5) * 0.05), depth = clamp(-over, 0.0, 2.0);
        vec3 liquid = vDose.rgb * vDose.rgb, shell = vec3(0.44, 0.49, 0.48);
        // Milky plastic in front of it: concentrate shows through strongest where it presses against the wall.
        float body = 0.72 + 0.3 * (slow.r - 0.5) + 0.26 * (fine.b - 0.5) - depth * 0.12;
        diffuseColor.rgb = mix(shell * (0.74 + 0.34 * slow.g), mix(liquid, shell, 0.12) * body, full);
        diffuseColor.rgb = mix(diffuseColor.rgb, liquid * 0.6, smoothstep(0.34, 0.0, over) * (1.0 - full) * smoothstep(0.42, 0.7, grit.g * 0.5 + fine.g * 0.5) * 0.45);
        // Rime in flakes on the outside: a crust at the foot and shoulder and along the fill line, thinning between.
        float cold = max(smoothstep(0.34, 0.0, abs(over - 0.02)) * 0.62, max(smoothstep(0.7, 0.05, foot) * 0.85, max(smoothstep(0.25, 0.85, vDoseN.y), 0.22)));
        // Hoar where it is thick, single feathers where it isn't, and a breath of white between them.
        float grown = 1.02 - cold * 0.62, crust = rime.b * 0.42 + dust.b * 0.2 + grit.g * 0.26 + fine.a * 0.16;
        float feather = smoothstep(0.35, 0.8, rime.a) * 0.75 + smoothstep(0.5, 0.9, dust.a) * 0.4;
        doseFrost = clamp(smoothstep(grown - 0.06, grown + 0.2, crust + 0.2) + feather * smoothstep(0.18, 0.8, cold) * 0.62, 0.0, 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, shell * 1.15, cold * 0.2);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.64, 0.70, 0.71) * (0.66 + 0.5 * rime.b), doseFrost * 0.88);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.3, 0.85, doseFrost);')
      .replace('#include <emissivemap_fragment>', `
        // Light gets in at the open top and through the back, and comes out coloured: deepest where you look straight in.
        float facing = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
        totalEmissiveRadiance += liquid * full * (0.07 + 0.55 * pow(facing, 1.6)) * (0.55 + 0.7 * slow.r) * exp(-depth * 0.75) * (1.0 - doseFrost * 0.6);
        totalEmissiveRadiance += liquid * (1.0 - full) * 0.07 * smoothstep(0.6, 0.0, over) * facing;`);
  };
  m.customProgramCacheKey = () => DOSE;
  return m;
}
/** Tint a shape's skin with its liquid. `fill` and `foot` are heights in the shape's own space. */
function dose(b: LevelBuilder, g: G, m: THREE.Matrix4, color: number, fill: number, round = 0) {
  const c = new THREE.Color(color).convertLinearToSRGB(), off = hash(m.elements[12], m.elements[14]) * 9;
  eachTier(g, (t) => {
    const at = t.getAttribute('position'), uv = t.getAttribute('uv') as THREE.BufferAttribute, a = new Uint8Array(at.count * 4);
    for (let i = 0; i < at.count; i++) { uv.setXY(i, round ? off + Math.atan2(at.getX(i), at.getZ(i)) * round : off + at.getX(i) + at.getZ(i), at.getY(i) - fill); a.set([c.r * 255, c.g * 255, c.b * 255, Math.min(255, Math.max(0, at.getY(i)) * 63)], i * 4); }
    t.setAttribute('color', new THREE.BufferAttribute(a, 4, true));
  });
  b.derive(DOSE, 'steel', doseMaterial);
  b.geo(DOSE, g.applyMatrix4(m), { nativeUV: true, batch: 'dose' });
}

interface Tank { r: number; h: number; color: number; fill: number; name: string; seed: number }
function dayTank(p: Part, { r, h, color, fill, name, seed }: Tank) {
  const wall: V2[] = [[0, 0.02], [r * 0.9, 0.02], [r * 0.985, 0.05], [r, 0.12]];
  for (const t of [0.34, 0.66]) { const y = h * t; wall.push([r, y - 0.05], [r * 0.975, y - 0.02], [r * 0.975, y + 0.02], [r, y + 0.05]); }
  wall.push([r, h - 0.24], [r * 0.985, h - 0.15], [r * 0.93, h - 0.08], [r * 0.8, h - 0.03], [r * 0.55, h - 0.005], [0, h]);
  p.then((b, m) => dose(b, turn(wall, 44, { soft: true, from: Math.PI / 2 }), m, color, fill, r));
  // Lids: a big screwed one with grips, a small one for the dip tube.
  const grip = (R: number, H: number) => { const cap = new Part(); cap.add('rubberGrey', turn([[R, 0], [R * 1.03, 0.008], [R * 1.03, H - 0.014], [R * 0.95, H], [0, H]], 40, { flute: (a, i) => i > 0 && i < 3 ? 1 + 0.03 * Math.sign(Math.sin(a * 13)) : 1 }), { frost: 0.35 });  return cap; };
  p.merge(grip(r * 0.36, 0.06), 0, h - 0.012, r * 0.14); p.merge(grip(r * 0.13, 0.045), -r * 0.5, h - 0.035, -r * 0.3);
  // Held to the skid by two straps and a buckle.
  for (const t of [0.34, 0.66]) { p.add('stainless', turn([[r * 0.976, -0.017], [r * 0.99, -0.015], [r * 0.99, 0.015], [r * 0.976, 0.017]], 40).translate(0, h * t, 0), { frost: 0.25 }); p.add('castGrey', box(0.09, 0.05, 0.02, 0.005).translate(r * 0.42, h * t, r * 0.9), { frost: 0.25 }); }
  p.add('stainless', turn([[r * 1.0, 0], [r * 1.05, 0], [r * 1.05, 0.05], [r * 1.01, 0.055]], 40), { frost: 0.5 });
  // Moulded scale and the stencil you read from the walkway.
  for (let i = 0; i < 11; i++) { const y = 0.3 + (h - 0.62) * i / 10, a = -0.52, w = i % 5 ? 0.05 : 0.09; p.add('charcoal', box(w, 0.006, 0.0025, 0, { open: ['-z', '+x', '-x', '+y', '-y'] }).translate(w / 2, y, r + 0.0015).rotateY(a), {}); }
  p.wrap({ kind: 'stencil', text: name, size: 0.095, color: 0x20302a, worn: 0.35 }, r + 0.001, new THREE.Matrix4().makeRotationY(0.16).setPosition(0, h * 0.5, 0));
  p.wrap({ kind: 'drip', w: 0.36, h: 0.8, seed: seed % 5, strength: 0.4 }, r + 0.001, new THREE.Matrix4().makeRotationY(-0.4).setPosition(0, h * 0.62, 0));
}

const LINES: { paint: Paint; bent: Paint }[] = [{ paint: 'tubeGreen', bent: 'tubeGreen' }, { paint: 'pvcTeal', bent: 'pvcTeal' }, { paint: 'tubeAmber', bent: 'tubeAmber' }, { paint: 'red', bent: 'red' }];

/** A peristaltic head on its drive: display, clear cover over three rollers, unions in and out. Faces +z, 0.36 m high. */
function meteringPump(p: Part, live: boolean, seed: number) {
  const f = 0.22;
  p.add('castDark', box(0.17, 0.27, 0.2, 0.018, { open: ['-z'] }).translate(0, 0.21, 0.1), { slide: true, frost: f });
  p.add('castGrey', box(0.185, 0.035, 0.215, 0.01).translate(0, 0.355, 0.1), { slide: true, frost: 0.5 });
  p.add('black', box(0.1, 0.045, 0.006, 0.002).translate(0, 0.305, 0.201), {});
  p.lens(box(0.086, 0.032, 0.002, 0.0005).translate(0, 0.305, 0.205), live ? 0xa9efc9 : 0x3b5a50, live ? 1.1 : 0.3);
  p.add('stainless', turn([[0, 0], [0.072, 0], [0.076, 0.005], [0.076, 0.03], [0.07, 0.036], [0.062, 0.036], [0.062, 0.026], [0, 0.026]], 26).rotateX(Math.PI / 2).translate(0, 0.19, 0.2), { frost: f });
  const spin = seed * 1.3;
  for (let i = 0; i < 3; i++) { const a = spin + i / 3 * Math.PI * 2; p.add('pvcWhite', rod(0.017, 0.014, 12).rotateX(Math.PI / 2).translate(Math.cos(a) * 0.036, 0.19 + Math.sin(a) * 0.036, 0.226), {}); p.add('castGrey', box(0.046, 0.014, 0.008, 0.002).translate(0.02, 0, 0).rotateZ(a).translate(0, 0.19, 0.229), {}); }
  p.add('stainless', hexBolt(0.012).translate(0, 0.19, 0.236), {});
  p.ice(turn([[0.066, 0.036], [0.06, 0.045], [0, 0.05]], 20, { soft: true }).rotateX(Math.PI / 2).translate(0, 0.19, 0.2), 0.22);
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) * Math.PI / 2; p.add('stainless', hexBolt(0.0075).translate(Math.cos(a) * 0.067, 0.19 + Math.sin(a) * 0.067, 0.235), {}); }
  for (const y of [0.075, 0.375]) { p.add('stainless', turn([[0, 0], [0.02, 0], [0.02, 0.018], [0.014, 0.022], [0.014, 0.05], [0, 0.05]], 6).translate(0, y === 0.075 ? 0.03 : y, 0.13), { frost: f }); }
  p.add('castGrey', box(0.14, 0.05, 0.16, 0.008).translate(0, 0.045, 0.09), { frost: 0.4 });
}

/** The pump board: controller, metering pumps on a manifold, their coloured lines, a sight column and a damper. */
function pumpBoard(p: Part, o: { pumps: number; missing?: number; seed: number }) {
  const W = 1.22, z = 0.03;
  p.merge(skid(W, 0.56, 0.18, { paint: 'aluminiumDark', frost: 0.36 }), 0, 0, 0.3);
  p.add('coldSage', box(W - 0.06, 1.2, 0.03, 0.008).translate(0, 0.8, 0), { slide: true, frost: 0.3 });
  for (const x of [-0.42, 0.42]) for (const y of [0.3, 1.3]) p.add('stainless', screw(0.012).translate(x, y, 0.015), {});
  // Tube frame round it, bent in one piece.
  p.add('stainless', tube([[-W / 2, 0.17, 0.05], [-W / 2, 1.38, 0.05], [-W / 2 + 0.03, 1.46, 0.05], [-W / 2 + 0.11, 1.49, 0.05], [W / 2 - 0.11, 1.49, 0.05], [W / 2 - 0.03, 1.46, 0.05], [W / 2, 1.38, 0.05], [W / 2, 0.17, 0.05]], 0.021, 10), { slide: true, frost: 0.3 });
  for (const s of [-1, 1]) p.add('stainless', tube([[s * W / 2, 0.17, 0.52], [s * W / 2, 0.72, 0.52], [s * W / 2, 0.77, 0.47], [s * W / 2, 0.78, 0.05]], 0.017, 8), { frost: 0.3 });
  rime(p, [-W / 2 + 0.1, 1.508, 0.05], [W / 2 - 0.1, 1.508, 0.05], { r: 0.024, seed: o.seed, cover: 0.85, needles: 12 });
  p.merge(controlBox(0.26, 0.42, 0.14, { paint: 'castGrey', frost: 0.28, lamp: o.missing === undefined ? 0x9fe8b8 : 0xffb45c, glands: 3, lead: 0.24 }), -0.43, 1.08, 0.015);
  p.merge(nameplate('METERING SKID', ['PERISTALTIC', '0.4 L / H'], 0.17, 0.08), -0.43, 0.42, 0.016);
  // Suction manifold along the foot.
  const x0 = -0.3, x1 = 0.36, my = 0.29;
  pipe(p, [[x0 - 0.06, my, 0.36], [x1 + 0.08, my, 0.36], [x1 + 0.08, 0.72, 0.36]], 0.024, { paint: 'stainless', flange: 0, frost: 0.4, seg: 10 });
  for (let i = 0; i < o.pumps; i++) {
    const x = x0 + 0.02 + (x1 - x0 - 0.04) * i / Math.max(1, o.pumps - 1), line = LINES[(i + o.seed) % LINES.length]!, gone = i === o.missing;
    p.add('stainless', rod(0.012, 0.13, 8).translate(x, my, 0.3), {}); band(p, { at: [x, my, 0.36], dir: [1, 0, 0] }, 0.026, 0.04, 'castGrey', 0.3);
    p.add('aluminiumDark', box(0.2, 0.02, 0.26, 0.005).translate(x, 0.44, 0.15), { frost: 0.35 });
    if (gone) {
      // Taken away for repair: a plate, four studs and a capped line.
      for (const a of [-1, 1]) for (const c of [-1, 1]) p.add('stainless', rod(0.006, 0.04, 6).translate(x + a * 0.055, 0.45, 0.15 + c * 0.06), {});
      p.decal({ kind: 'tag', title: 'OUT FOR REPAIR', w: 0.085, red: true }, x, 0.62, 0.02);
      p.add(line.bent, tube([[x, 1.24, 0.06], [x, 0.98, 0.1], [x + 0.01, 0.84, 0.16], [x - 0.01, 0.72, 0.17]], 0.013, 8, { caps: true }), {});
    } else {
      const q = new Part(); meteringPump(q, hash(o.seed, i) < 0.7, o.seed + i); p.merge(q, x, 0.45, 0.05);
      // Up, over and back into the header: a bow that says which line it is.
      const back = i % 2 ? 0.1 : -0.1;
      p.add(line.bent, tube([[x, 0.87, 0.18], [x, 1.08, 0.185], [x + back * 0.18, 1.19, 0.18], [x + back * 0.55, 1.245, 0.16], [x + back * 0.86, 1.23, 0.12], [x + back, 1.15, 0.085], [x + back, 0.98, 0.06]], 0.0135, 9), {});
    }
  }
  // Sight column and pulsation damper on the delivery side.
  const c = x1 + 0.08;
  p.add('stainless', turn([[0, 0], [0.05, 0], [0.05, 0.025], [0.034, 0.03], [0.034, 0.045], [0, 0.045]], 14).translate(c, 0.72, 0.36), { frost: 0.3 });
  p.lens(turn([[0.024, 0.045], [0.024, 0.15]], 12).translate(c, 0.72, 0.36), 0xa9efc9, 0.7);
  p.ice(turn([[0.031, 0.045], [0.031, 0.27]], 16, { soft: true }).translate(c, 0.72, 0.36), 0.34);
  p.add('stainless', turn([[0, 0.27], [0.034, 0.27], [0.034, 0.285], [0.05, 0.29], [0.05, 0.315], [0.02, 0.33], [0.012, 0.4], [0, 0.4]], 14).translate(c, 0.72, 0.36), { frost: 0.45 });
  p.add('tank', turn([[0, 0], [0.05, 0.012], [0.064, 0.05], [0.064, 0.2], [0.05, 0.235], [0.014, 0.25], [0.014, 0.3], [0, 0.3]], 18, { soft: true }).translate(c + 0.02, 0.2, 0.17), { frost: 0.3 });
}

/** A thousand-litre caged bottle, its concentrate long since frozen. */
function caged(p: Part, seed: number) {
  const W = 1.02, D = 0.92, H = 1.12, y0 = 0.2;
  p.merge(skid(W + 0.06, D + 0.04, y0, { paint: 'galv', frost: 0.42 }));
  p.then((b, m) => dose(b, box(W - 0.09, H - 0.04, D - 0.09, 0.075).translate(0, y0 + H / 2, 0), m, CLEAR, y0 + H * pick(0.55, 0.8, seed)));
  const r = 0.0125, loop = (y: number): V3[] => { const a = W / 2, c = D / 2, k = 0.09; return [[-a + k, y, c], [a - k, y, c], [a, y, c - k], [a, y, -c + k], [a - k, y, -c], [-a + k, y, -c], [-a, y, -c + k], [-a, y, c - k], [-a + k, y, c]]; };
  for (let i = 0; i < 5; i++) p.add('galv', tube(loop(y0 + 0.05 + (H - 0.08) * i / 4), i === 4 ? r * 1.4 : r, 7), { slide: true, frost: i === 4 ? 0.6 : 0.3 });
  for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6 - 0.5; for (const s of [-1, 1]) { p.add('galv', rod(r, H, 7).translate(t * (W - 0.1), y0, s * (D / 2 + 0.013)), { frost: 0.28 }); p.add('galv', rod(r, H, 7).translate(s * (W / 2 + 0.013), y0, t * (D - 0.1)), { frost: 0.28 }); } }
  p.add('rubberGrey', turn([[0, 0], [0.13, 0], [0.13, 0.05], [0.11, 0.06], [0, 0.06]], 24).translate(0, y0 + H, 0), { frost: 0.6 });
  // Outlet with its yellow lever, and the plate bolted to the cage.
  p.add('pvcGrey', rod(0.04, 0.16, 14).rotateX(Math.PI / 2).translate(0, y0 + 0.13, D / 2 - 0.02), { frost: 0.3 }); p.add('castDark', box(0.09, 0.1, 0.08, 0.012).translate(0, y0 + 0.13, D / 2 + 0.08), { frost: 0.3 });
  p.add('amber', box(0.15, 0.018, 0.03, 0.005).rotateZ(0.12).translate(0.06, y0 + 0.2, D / 2 + 0.09), { frost: 0.15 });
  p.add('aluminium', box(0.4, 0.26, 0.004, 0.001).translate(-0.18, y0 + 0.72, D / 2 + 0.028), { frost: 0.1 }); p.decal({ kind: 'warning', title: 'CORROSIVE', text: 'CONCENTRATE  40%', w: 0.34, h: 0.2 }, -0.18, y0 + 0.72, D / 2 + 0.031);
}

const EAST = 114.84, WEST = 101.24, FRONT = -13.36, BOARD = -12.36, BASE = 0.14, STATION = (EAST - WEST) / 4;

function bank(b: LevelBuilder) {
  const p = new Part(), into = Math.PI, len = 118.2 - 98.6;
  // Everything stands on one curbed base; behind it, a service board closes the bank up to the height it blocks.
  p.add('galvDark', box(EAST - WEST + 0.3, 0.03, BOARD - FRONT + 0.02, 0.006).translate((EAST + WEST) / 2, Y + BASE - 0.015, (FRONT + BOARD) / 2), { slide: true, frost: 0.5 });
  p.add('stainless', barX([[0, 0], [0.05, 0], [0.05, BASE - 0.01], [0.04, BASE + 0.012], [0, BASE + 0.012]], EAST - WEST + 0.3, { bevel: 0.004 }).rotateY(into).translate(EAST + 0.15, Y, FRONT + 0.05), { slide: true, frost: 0.45 });
  const boards = Math.round(len / 1.23), kinds: PanelKind[] = ['plain', 'pressed', 'plain', 'hatch', 'plain', 'pressed', 'plain', 'vent'];
  const q = new Part();
  for (let i = 0; i < boards; i++) for (const [y0, y1] of [[0, 1.3], [1.3, BANK_HEIGHT]] as const) {
    const a = -len / 2 + len * i / boards, c = -len / 2 + len * (i + 1) / boards;
    panel(q, y0 ? kinds[(i * 3 + 1) % kinds.length]! : 'plain', a, c, y0, y1, 0, { paint: hash(i, y0, 71) < 0.65 ? 'coldSage' : 'coldSageDeep', seed: i * 1.7 + y0, frost: pick(0.12, 0.34, i, y0, 72) });
  }
  p.merge(q, 98.6 + len / 2, Y, BOARD + 0.04, into);
  p.add('black', plate(BANK.map(([x, z]): V2 => [x, -z]).reverse(), 0.02).rotateX(-Math.PI / 2).translate(0, Y + BANK_HEIGHT - 0.03, 0.5), { shade: 0.7 });

  const fills = [[1.46, 1.3], [1.12, 1.58], [1.62, 0.46], [1.38, 1.2]] as const;
  for (let k = 0; k < 4; k++) {
    const x = EAST - STATION * k, z = FRONT + 0.5, at = (part: Part, px: number, pz = z) => p.merge(part, px, Y + BASE, pz, into);
    const pumps = new Part(); pumpBoard(pumps, { pumps: 4, missing: k === 2 ? 1 : undefined, seed: k }); at(pumps, x - 0.67, FRONT + 0.62);
    for (const [i, off, color] of [[0, 1.86, GREEN], [1, 2.87, AMBERS]] as const) {
      const t = new Part(), h = 1.98, r = 0.475;
      dayTank(t, { r, h, color, fill: fills[k]![i], name: i ? `AMB ${k + 1}` : `GRN ${k + 1}`, seed: k * 2 + i }); at(t, x - off);
      // Out of the lid, up and over into its row on the gantry; and its light on the board behind and the lining below.
      const X = x - off - 0.1, top = Y + BASE + h, row = i ? 2 : 0;
      p.add(i ? 'tubeAmber' : 'tubeGreen', tube([[X, top - 0.03, z], [X, top + 0.2, z], [X + 0.02, top + 0.31, z + 0.04], [X + 0.09, top + 0.36, z + 0.12], [X + 0.2, Y + ROWS[row]!, GANTRY - 0.03]], 0.016, 9), {});
      p.wash(color, 0.34, 1.5, 2.1, x - off, Y + 1.05, BOARD - 0.012, into); p.wash(color, 0.24, 1.3, 0.5, x - off, Y - 0.32, FRONT, into);
    }
    if (k !== 1) sightGlass(p, [x - 2.37, Y + 0.72, FRONT + 0.05], 0.62, { yaw: into, color: k === 2 ? 0xffc27a : 0xa8f0cc, fill: pick(0.3, 0.8, k), frost: 0.3 });
  }
  gantry(p);

  // The bank's two tapered ends: caged stock waiting to be used, a cabinet, and their feet frozen down.
  const stock = new Part(); caged(stock, 1); p.merge(stock, 115.82, Y, FRONT + 0.52, into);
  const spare = new Part(); caged(spare, 2); p.merge(spare, 100.42, Y, -12.72, into + 0.2);
  p.merge(cabinet(0.86, 2.12, 0.42, { title: 'DOSING', paint: 'coldSageLight', doors: 1, lamps: [0xffb45c, 0x9fe8b8], frost: 0.3, seed: 4 }), 117.02, Y, -12.95, into - 0.02);
  p.merge(cabinet(0.9, 2.12, 0.5, { title: 'REAGENTS', paint: 'coldSage', doors: 1, vents: false, frost: 0.36, seed: 7 }), 99.35, Y, -12.42, into + 0.22);
  const riser = pipe(p, [[118.0, Y, -13.1], [118.0, Y + 3.62, -13.1]], 0.075, { paint: 'pvcTeal', joint: 'castGrey', at: [0.35, 2.1], frost: 0.4, ice: 0.2 });
  valve(p, riser.station(1.12), 0.075, { up: [0, 0, -1], paint: 'castWhite', wheel: 'castTeal', size: 0.13, frost: 0.4, tag: 'CV-40' });
  // The west flank, seen as you come from the coils.
  const flank = new Part(); for (const [y0, y1] of [[0, 1.3], [1.3, BANK_HEIGHT]] as const) for (const [a, c] of [[-1.44, 0], [0, 1.44]] as const) panel(flank, y0 ? 'pressed' : 'plain', a, c, y0, y1, -0.04, { paint: 'coldSage', seed: a + y0 + 5, frost: 0.3 });
  p.merge(flank, 98.2, Y, -11.35, -Math.PI / 2 - 0.137);
  for (const [a, c, k] of [[118.4, 115.3, 5], [103.5, 99.1, 8]] as const) drift(p, Array.from({ length: 14 }, (_, i): V3 => [a + (c - a) * i / 13, Y - 0.006, FRONT - 0.04]), () => [0, 0, -1], { reach: 0.5, height: 0.08, seed: k });
  // The tanks and the island throw the bank's shadows; tubing and pumps would cost six times what they show.
  p.place(b, [0, 0, 0], 0, { shadow: false });
}

/** Heights of the coloured rows, and the line they hang on. */
const ROWS = [2.62, 2.68, 2.74, 2.8], GANTRY = -12.62;
function gantry(p: Part) {
  const top = 3.0, x0 = 99.6, x1 = 118.1, into = Math.PI;
  for (let k = 0; k <= 4; k++) {
    const x = EAST + 0.05 - STATION * k;
    p.add('aluminiumDark', box(0.085, top - BASE, 0.085, 0.01).translate(x, Y + (top + BASE) / 2, GANTRY + 0.09), { slide: true, frost: 0.34 });
    p.add('castGrey', box(0.18, 0.025, 0.18, 0.005).translate(x, Y + BASE + 0.0125, GANTRY + 0.09), { frost: 0.5 });
    p.add('stainless', box(0.05, 0.3, 0.02, 0.004).translate(x, Y + 2.7, GANTRY - 0.045), { frost: 0.3 });
    const box1 = controlBox(0.17, 0.26, 0.1, { paint: k % 2 ? 'castSage' : 'castGrey', frost: 0.35, glands: 2, lead: 0.3 }); p.merge(box1, x, Y + 1.72, GANTRY + 0.045, into);
  }
  p.add('aluminiumDark', box(x1 - x0, 0.07, 0.05, 0.006).translate((x0 + x1) / 2, Y + top - 0.02, GANTRY + 0.05), { slide: true, frost: 0.4 });
  rime(p, [x0 + 0.1, Y + top + 0.018, GANTRY + 0.05], [x1 - 0.1, Y + top + 0.018, GANTRY + 0.05], { r: 0.03, seed: 12, cover: 0.85, needles: 10 });
  fringe(p, [x0 + 0.2, Y + top - 0.055, GANTRY + 0.05], [x1 - 0.2, Y + top - 0.055, GANTRY + 0.05], { max: 0.2, cover: 0.4, density: 7, seed: 13 });
  LINES.forEach(({ paint }, i) => { pipe(p, [[x0 - 0.2, Y + ROWS[i]!, GANTRY - 0.03], [x1 - 0.1 - i * 0.07, Y + ROWS[i]!, GANTRY - 0.03], [x1 - 0.1 - i * 0.07, Y + 0.05, GANTRY - 0.03]], 0.0175, { paint, flange: 0, frost: 0.16, seg: 8, seed: i }); });
  for (let x = x0 + 0.5; x < x1; x += 0.84) p.add('stainless', box(0.026, 0.25, 0.012, 0.003).translate(x, Y + 2.71, GANTRY - 0.052), { frost: 0.2 });
  // Work lights over the stations: every other one a grow strip, on standby like the rest.
  for (let k = 0; k < 4; k++) {
    const x = EAST - STATION * (k + 0.5), tilt = (g: Part, px: number) => p.mergeAt(g, mount([px, Y + 2.93, GANTRY - 0.1], [0, -0.72, -0.7], [-1, 0, 0]));
    p.add('aluminiumDark', box(0.05, 0.05, 0.18, 0.004).translate(x + 0.5, Y + 2.96, GANTRY), {}); p.add('aluminiumDark', box(0.05, 0.05, 0.18, 0.004).translate(x - 0.8, Y + 2.96, GANTRY), {});
    tilt(panelLight(0.86, 0.13, { color: JADE, strength: k === 2 ? 0.3 : 3.2, frost: 0.2 }), x + 0.5); tilt(growStrip(0.72, { color: ROSE, strength: k === 1 ? 0.2 : 2.6, frost: 0.2 }), x - 0.8);
    if (k !== 2) p.wash(JADE, 0.3, 2.2, 1.5, x + 0.5, Y + 2.05, BOARD - 0.011, into);
    if (k !== 1) p.wash(ROSE, 0.26, 1.5, 1.2, x - 0.8, Y + 2.1, BOARD - 0.0105, into);
    if (k === 0 || k === 3) p.lamp(x + 0.1, Y + 2.25, -14.75, 0xc4efd8, 34, 9);
  }
}

/** The mixing set in the middle: a low sage casing, louvred, its lids iced over. Same block to walk round and hide behind. */
function island(b: LevelBuilder) {
  const sides: PanelKind[][] = [['plain'], ['vent', 'hatch', 'vent', 'plain'], ['hatch', 'vent'], ['plain'], ['hatch', 'plain', 'vent', 'hatch', 'plain', 'vent'], ['plain']], H = COVER_HEIGHT;
  const list = runs(COVER, { outside: true, face: 0 });
  list.forEach((run, i) => {
    const p = new Part(), L = run.length, kinds = sides[run.edge % sides.length]!, n = Math.max(1, Math.round(L / 1.15));
    p.add('rubber', box(L - 0.06, 0.1, 0.03, 0.004).translate(L / 2, 0.05, -0.06), { frost: 0.5 });
    p.add('black', box(L, H - 0.12, 0.02, 0.002).translate(L / 2, 0.1 + (H - 0.12) / 2, -0.06), {});
    for (let k = 0; k < n; k++) panel(p, kinds[k % kinds.length]!, 0.035 + (L - 0.07) * k / n, 0.035 + (L - 0.07) * (k + 1) / n, 0.11, H - 0.12, -0.046, { paint: hash(i, k) < 0.7 ? 'coldSageLight' : 'coldSage', metal: 'aluminiumDark', seed: i * 5 + k, frost: pick(0.16, 0.36, i, k) });
    p.add('stainless', barX([[-0.05, H - 0.11], [0.012, H - 0.11], [0.018, H - 0.1], [0.018, H - 0.02], [0.004, H], [-0.05, H]], L, { bevel: 0.004 }), { slide: true, frost: 0.5 });
    p.add('castGrey', box(0.09, H - 0.1, 0.09, 0.02).translate(0, H / 2 - 0.05, -0.034), { slide: true, frost: 0.4 });
    fringe(p, [0.1, H - 0.11, 0.008], [L - 0.1, H - 0.11, 0.008], { max: 0.15, cover: 0.45, density: 8, seed: i + 30 });
    drift(p, Array.from({ length: 2 + Math.ceil(L / 0.28) }, (_, k, all = 1 + Math.ceil(L / 0.28)): V3 => [L * k / all, -0.006, -0.03]), () => [0, 0, 1], { reach: 0.48, height: 0.08, seed: i + 40 });
    // The end toward the pumps carries the set's own dosing lines, up out of the deck and in under the lid.
    if (run.edge === 3 || run.edge === 5) LINES.forEach(({ paint }, k) => { const x = L * 0.25 + k * 0.095; pipe(p, [[x, 0, 0.035], [x, 0.92 - k * 0.05, 0.035], [x, 0.92 - k * 0.05, -0.05]], 0.019, { paint, flange: 0, frost: 0.2, seg: 9 }); for (const y of [0.25, 0.65]) band(p, { at: [x, y, 0.035], dir: [0, 1, 0] }, 0.02, 0.025, 'stainless'); });
    if (run.edge === 1) { p.merge(nameplate('MIXING SET 2', ['NUTRIENT  ·  BRINE', '3 STAGE'], 0.3, 0.14), L * 0.62, 0.84, 0.0); gauge(p, [L * 0.08, 0.72, 0.01], [0, 0, 1], { r: 0.055, stem: 0.03 }); }
    p.place(b, run.matrix.clone().multiply(new THREE.Matrix4().makeTranslation(0, Y, 0)));
  });
  const t = new Part(), top = COVER.map(([x, z]): V2 => [x, -z]);
  t.add('aluminiumDark', plate(THREE.ShapeUtils.isClockWise(top.map(([x, y]) => new THREE.Vector2(x, y))) ? [...top].reverse() : top, 0.03, { c: 0.01 }).rotateX(-Math.PI / 2).translate(0, Y + H, 0), { slide: true, frost: 0.62 });
  for (const [x, z, w, d, k] of [[105.2, -20.5, 1.3, 1.2, 1], [107.2, -20.55, 1.5, 1.35, 2], [109.35, -20.55, 1.5, 1.35, 3], [111.35, -20.4, 0.9, 0.9, 4]] as const) {
    const q = new Part();
    q.add('coldSageLight', plate(roundRect(w, d, 0.09, 4), 0.014, { c: 0.005 }), { slide: true, frost: pick(0.3, 0.65, k) });
    for (const a of [-1, 0, 1]) for (const c of [-1, 1]) q.add('stainless', hexBolt(0.011, 0.005).translate(a * (w / 2 - 0.06), c * (d / 2 - 0.06), 0), {});
    handle(q, 0, -d * 0.3, 0, 0.18, 0.3, 'castDark');
    t.mergeAt(q, new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(x, Y + H + 0.014, z));
  }
  for (const [a, c] of [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]] as const) rime(t, [COVER[a]![0], Y + H + 0.002, COVER[a]![1]], [COVER[c]![0], Y + H + 0.002, COVER[c]![1]], { r: 0.026, seed: a + 2, cover: 0.85, needles: 9 });
  t.place(b, [0, 0, 0]);
}

export function galleryDosing(b: LevelBuilder) { bank(b); island(b); }

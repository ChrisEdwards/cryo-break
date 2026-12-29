import * as T from 'three';
import { Kit, at, cbox, cyl, torus, rod, lathe, warp, front, boltRing } from '../../render/models';
import { tube, type V3 } from '../kit/shape';
import { inspectionScale, rise } from './inspection-layout';
import { orbitalSkin } from './orbital-skin';
const { PI, sin, cos } = Math;
const tau = 2 * PI;
const metal = (color: number, metalness = 0.55, roughness = 0.48) => new T.MeshStandardMaterial({ color, metalness, roughness });
// Soft room reflection on brushed titanium. Blur the skirt and annulus
// separately so the equator stays readable below the ring.
function titanium() {
  const m = metal(0x949294, 0.79, 0.48);
  m.customProgramCacheKey = () => 'inspection-titanium';
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 ray = inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      // Break up the reflected annulus at the baffles and soften its
      // centre into the pale hood so it never reads as a countersink.
      float ring = 1.-smoothstep(.016,.133,abs(ray.y-.813));
      ring *= .17+.83*smoothstep(-.38,.44,ray.z-ray.x*.48);
      ring += .43*smoothstep(.69,.991,ray.y);
      float horizon = smoothstep(.036,.19,abs(ray.y+.195));
      float room = .057 + horizon*(.084+.093*smoothstep(-.8,.2,ray.y));
      float side = smoothstep(.1,.76,abs(ray.x+.32));
      float workLamp = 1.-smoothstep(.02,.27,length(vec2(ray.x-.57,ray.y-.43)));
      room += workLamp*.38;
      room *= .86+.14*smoothstep(.04,.23,abs(ray.x+.46));
      float contact = 1.-.48*smoothstep(.62,1.,abs(inverseTransformDirection(normal,viewMatrix).y));
      outgoingLight = (vec3(.98,.948,.925)*(room*(.43+.57*side)+ring*.54)
                       + min(outgoingLight,.45)*.14)*contact;
      #include <opaque_fragment>`,
    );
  };
  return m;
}

// Flat fields of film with a pinched lip on one side of each crease.
// Keep the outer edge down against the frame, including the hatch's six sides.
export function folded(w: number, h: number, seed: number, bevel = 0, back = false) {
  const nx = Math.max(back ? 6 : 2, Math.round(w / 0.16)),
    ny = Math.max(2, 2 * Math.round(h / 0.31));
  const xyz: number[] = [];
  const tri = (a: V3, b: V3, c: V3) => xyz.push(...a, ...b, ...c);
  const jitter = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function facet(a: V3, b: V3, c: V3) {
    const t = 0.18 + jitter() * 0.64;
    const lip = (inset: number, lift: number): V3 =>
      a.map((x, i) => (x + (b[i] - x) * t) * (1 - inset) + c[i] * inset + (i === 2 ? lift : 0)) as V3;
    const peak = lip(0.042, 0.002 + jitter() * 0.007),
      foot = lip(0.089, 0.0005);
    const crease = lip(0.014, 0.0005);
    tri(a, b, crease);
    // Broken, narrow returns beside the ridge catch the lamp in short runs.
    const pucker = lip(0.022, 0.0035);
    tri(a, crease, pucker);
    tri(crease, b, pucker);
    tri(a, pucker, peak);
    tri(pucker, b, peak);
    tri(a, peak, foot);
    tri(peak, b, foot);
    if (jitter() < 0.57) {
      const pinch = lip(0.64, 0.004);
      tri(a, foot, pinch);
      tri(foot, b, pinch);
      tri(a, pinch, c);
      tri(pinch, b, c);
    } else {
      tri(a, foot, c);
      tri(foot, b, c);
    }
  }
  let previous: V3[] = [];
  for (let j = 0; j <= ny; j++) {
    const row: V3[] = [];
    for (let i = 0; i <= nx; i++) {
      const end = !i || i === nx,
        edge = !j || j === ny;
      const v = (j + (edge || (end && j === ny / 2) ? 0 : 0.45 * (jitter() - 0.5))) / ny - 0.5;
      const u = (i + (end ? 0 : 0.62 * (jitter() - 0.5))) / nx - 0.5;
      row.push([u * (w - 4 * bevel * Math.abs(v)), v * h, edge || end ? 0 : 0.004 + 0.026 * jitter()]);
      if (!i || !j) continue;
      const a = previous[i - 1],
        b = previous[i],
        c = row[i],
        d = row[i - 1];
      if (jitter() < 0.5) {
        facet(a, c, d);
        facet(b, c, a);
      } else {
        facet(b, d, a);
        facet(d, c, b);
      }
    }
    previous = row;
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  // The second UV tile selects the exposed aluminium backing. Offset each
  // piece inside the scan so a seam never runs down the middle of a sheet.
  const uv = [];
  const sx = 0.5 + (0.49 - w / 4) * sin(seed * 91),
    sy = 0.5 + (0.49 - h / 4) * cos(seed * 17);
  for (let i = 0; i < xyz.length; i += 3) uv.push((back ? 2 : 0) + sx + xyz[i] * 0.5, sy + xyz[i + 1] * 0.5);
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

function tape(seed: number) {
  return folded(0.15, 0.049, seed, 0.009, true).scale(1, 1, 0.16);
}

export function film() {
  const m = metal(0x8a5a12, 0.97, 0.18);
  if (typeof document !== 'undefined') {
    const scan = new T.TextureLoader().load(`${import.meta.env.BASE_URL}textures/inspection-film.avif`);
    scan.wrapS = scan.wrapT = T.MirroredRepeatWrapping;
    scan.anisotropy = 4;
    m.normalMap = scan;
  }
  m.side = T.DoubleSide;
  m.customProgramCacheKey = () => 'inspection-film';
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <normal_fragment_maps>',
        `
      float backing = step(1.5,vNormalMapUv.x);
      vec3 crinkle=texture2D(normalMap,vNormalMapUv).rgb;
      vec3 fine=texture2D(normalMap,vNormalMapUv*3.73+vec2(.13,.31)).rgb;
      vec2 slope=(crinkle.rg-.5)*.39+(fine.rg-.5)*.22;
      normal=normalize(tbn*vec3(slope,1.));
    `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
      vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float ring=1.-smoothstep(.013,.088,abs(ray.y-.86));
      float wall=smoothstep(-.32,.38,ray.y);
      float skirt=1.-smoothstep(.025,.13,abs(ray.y+.16));
      float h=clamp(crinkle.b*.8+fine.b*.45-.09,0.,1.);
      vec3 amber=mix(vec3(.27,.047,.002),vec3(1.87,.711,.048),h);
      vec3 base=mix(amber,vec3(.67+1.59*h),backing);
      vec3 glint=mix(vec3(1.,.69,.25),vec3(.92,.94,1.),backing);
      outgoingLight=min(outgoingLight,.65)*.11+base*(.091+.116*wall-.041*skirt+.22*smoothstep(.49,.73,ray.y))
        + glint*ring*2.4+vec3(1.,.91,.74)*smoothstep(.58,.94,h)*1.65;
      #include <opaque_fragment>`,
      );
  };
  return m;
}

// A turned highlight over longitudinal brush marks on machined stock.
function machined() {
  const m = metal(0x88898a, 0.76, 0.41);
  m.customProgramCacheKey = () => 'orbital-machined';
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 stock;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nstock=position;');
    shader.fragmentShader =
      'varying vec3 stock;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float line=stock.y*425.+stock.z*167.+stock.x*3.;
      float grain=fract(sin(floor(line)*13.741)*6321.7)-.5;
      float reflection=.18*(1.-smoothstep(.01,.16,abs(ray.y-.807)));
      outgoingLight=min(outgoingLight,vec3(.74))*.54+vec3(.021+reflection);
      outgoingLight*=1.+grain*.24*(1.-smoothstep(.4,1.5,fwidth(line)));
      #include <opaque_fragment>`,
      );
  };
  return m;
}

export function orbital() {
  const root = new T.Group(),
    k = new Kit();
  root.scale.setScalar(inspectionScale);
  root.name = 'Orbital 0412';
  const { paint } = orbitalSkin.materials();
  orbitalSkin.build(root, { armor: paint, dark: paint, steel: paint, rubber: paint, eye: paint });
  // One draw per finish, with the tube and fitting colours on the vertices.
  const polished = metal(0xffffff, 0.64, 0.37),
    matte = metal(0xffffff, 0.39, 0.54);
  polished.vertexColors = matte.vertexColors = true;
  const brass = { batch: polished, color: new T.Color(0xc68f47) },
    pipe = { batch: polished, color: new T.Color(0xb69273) },
    cast = { batch: matte, color: new T.Color(0x514f50) },
    dark = { batch: matte, color: new T.Color(0x1b1a20) };
  type Finish = T.MeshStandardMaterial | typeof brass;
  const steel = machined(),
    rubber = metal(0x0d0b0c, 0.03, 0.84),
    red = new T.MeshPhysicalMaterial({ color: 0x850612, roughness: 0.89, specularIntensity: 0.23 }),
    white = metal(0xe6e3db, 0.14, 0.61),
    blue = metal(0x193d84, 0.47, 0.34),
    gold = film(),
    silver = titanium();
  // Filter the silver fingers to their average coverage below pixel size.
  blue.defines = { USE_UV: '' };
  blue.customProgramCacheKey = () => 'orbital-cells';
  blue.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec2 grid=vUv*vec2(16.,3.);
      vec2 width=max(fwidth(grid),vec2(.0001));
      vec2 d=abs(fract(grid)-.5);
      vec2 bars = clamp((vec2(.055,.024)-d)/width+.5,0.,1.);
      bars=mix(bars,vec2(.11,.048),smoothstep(.42,1.,width));
      outgoingLight=mix(outgoingLight,vec3(.53,.53,.57),max(bars.x,bars.y));
      #include <opaque_fragment>`,
    );
  };
  const add = (m: Finish, ...gs: T.BufferGeometry[]) => {
    for (const g of gs) {
      g.deleteAttribute('color');
      if ('batch' in m) {
        const rgb = new Float32Array(g.getAttribute('position').count * 3);
        for (let i = 0; i < rgb.length; i += 3) m.color.toArray(rgb, i);
        g.setAttribute('color', new T.BufferAttribute(rgb, 3));
      }
    }
    k.add('batch' in m ? m.batch : m, ...gs);
  };
  const line = (a: V3, b: V3, r = 0.013, m: Finish = steel) => add(m, rod(a, b, r, 8));
  const bolt = (x: number, y: number, z: number, r = 0.009) => add(steel, at(cyl(r, 0.011, 6), x, y, z, PI / 2));
  const wire = (pts: V3[], r = 0.01, m: Finish = pipe) => add(m, tube(pts, r, 7));
  // The silver fabric and white cable sheaths share a draw. Only the
  // nose carries the basket weave, filtered as the threads disappear.
  white.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 fabric;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfabric=position;');
    shader.fragmentShader =
      'varying vec3 fabric;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      if(fabric.x<-.9){
        vec2 threads=vec2(fabric.x*380.,atan(fabric.y-1.68,fabric.z)*66.);
        vec2 coverage=1.-smoothstep(vec2(.17),vec2(.56),fwidth(threads));
        vec2 yarn=sin(threads*6.283)*coverage;
        vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        float sheen=.17*smoothstep(.08,.96,ray.y);
        outgoingLight=outgoingLight*(.48+.12*yarn.x*yarn.y)+vec3(.022+sheen);
      }
      #include <opaque_fragment>`,
      );
  };
  white.customProgramCacheKey = () => 'orbital-weave';
  // Folded nose. Each rib lands in a separate clevis at the compression band.
  const nose = (x: number, r: number, a: number): V3 => [x, 1.68 + r * cos(a), r * sin(a)];
  add(
    white,
    at(
      warp(
        lathe(
          [
            [0.242, 0.92],
            [0.239, 1.075],
            [0.19, 1.325],
            [0.103, 1.539],
            [0.072, 1.556],
          ],
          192,
        ),
        (v) => {
          const a = Math.atan2(v.z, v.x),
            f = 1 - 0.092 * Math.abs(sin(12 * a)) + 0.014 * cos(11 * a + 33 * v.y);
          v.x *= f;
          v.z *= f;
        },
      ),
      0,
      1.68,
      0,
      0,
      0,
      PI / 2,
    ),
  );
  for (let j = 0; j < 24; j++) {
    const a = (j * tau) / 24;
    const path = [nose(-0.92, 0.258, a), nose(-1.086, 0.255, a), nose(-1.34, 0.201, a), nose(-1.538, 0.113, a), nose(-1.581, 0.08, a)];
    wire(path, j % 3 ? 0.005 : 0.008, cast);
    add(dark, at(cbox(0.053, 0.025, 0.029, 0.003), ...path[4], a));
    if (j % 3 === 0)
      add(steel, at(cbox(0.072, 0.032, 0.056, 0.004), ...path[0], a), at(cbox(0.04, 0.027, 0.023, 0.003), ...path[2], a));
  }
  for (const [x, r, w] of [
    [-0.948, 0.248, 0.066],
    [-1.258, 0.232, 0.054],
    [-1.076, 0.269, 0.048],
    [-1.53, 0.115, 0.028],
    [-1.592, 0.068, 0.041],
  ]) {
    add(x === -1.258 || x === -1.076 ? rubber : steel, at(cyl(r, w, 48), x, 1.68, 0, 0, 0, PI / 2));
    for (const e of [-1, 1]) add(steel, at(torus(r, 0.005, 5, 48), x + e * w * 0.48, 1.68, 0, 0, PI / 2));
  }
  add(steel, at(boltRing(0.051, 8, 0.008), -1.615, 1.68, 0, 0, -PI / 2), at(cyl(0.032, 0.045), -1.62, 1.68, 0, 0, 0, PI / 2));
  // Spring strap buckle and pinned ends.
  for (const [x, z] of [
    [-1.258, 0.235],
    [-1.076, 0.272],
  ]) {
    add(cast, at(cbox(0.078, 0.077, 0.014, 0.004), x, 1.68, z));
    for (const e of [-1, 1]) {
      add(brass, at(cyl(0.007, 0.076, 8), x, 1.68 + e * 0.029, z + 0.012, 0, 0, PI / 2));
      add(steel, at(cbox(0.009, 0.075, 0.013, 0.002), x + e * 0.033, 1.68, z + 0.014));
    }
    add(dark, at(cbox(0.047, 0.033, 0.012, 0.003), x, 1.68, z + 0.016));
  }
  for (let j = 0; j < 8; j++) {
    const a = (j * PI) / 4;
    line(nose(-0.974, 0.27, a), nose(-1.031, 0.267, a), 0.016, cast);
    line(nose(-1.48, 0.154, a), nose(-1.521, 0.137, a), 0.012, brass);
  }
  // Edge returns close the blankets over the end bulkheads.
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      add(gold, at(folded(0.165, 0.71, 4 + s * t), s * 0.916, 1.68, t * 0.405, 0, (s * PI) / 2));
      for (const y of [1.39, 1.68, 1.974]) add(steel, at(cbox(0.012, 0.036, 0.139, 0.003), s * 0.953, y, t * 0.414));
      for (let i = 0; i < 7; i++) add(dark, at(cyl(0.01, 0.016, 6), s * 0.955, 1.394 + i * 0.097, t * 0.474, 0, 0, PI / 2));
      wire(
        [
          [s * 0.923, 1.367, 0.378 * t],
          [s * 1.03, 1.38, 0.307 * t],
          [s * 1.064, 1.34, 0.292 * t],
          [s * 1.02, 1.15, 0.244 * t],
          [s * 0.625, 1.122, 0.246 * t],
        ],
        0.014,
      );
      add(steel, at(cyl(0.03, 0.104, 6), s * 0.89, 1.122, 0.246 * t, 0, 0, PI / 2));
    }
    for (const [r, x] of [
      [0.29, 0.963],
      [0.336, 0.938],
    ]) {
      add(dark, at(torus(r, 0.014, 6, 40), s * x, 1.68, 0, 0, PI / 2));
      add(steel, at(boltRing(r, 22, 0.011, 0.023), s * (x + 0.008), 1.68, 0, 0, PI / 2));
    }
    for (const y of [1.342, 2.018]) {
      add(steel, at(cbox(0.771, 0.025, 0.024), s * 0.914, y, 0, 0, PI / 2));
    }
  }
  // Service bay, its stepped rails and torn insulation.
  add(rubber, at(cbox(1.7, 0.767, 0.61), 0, 1.68, -0.124));
  for (const s of [-1, 1]) {
    add(steel, at(cbox(1.76, 0.056, 1.02), 0, 1.68 + s * 0.351, 0));
    add(gold, at(folded(1.73, 0.29, s), 0, 1.084, 0.397 * s, 0, s < 0 ? PI : 0));
    for (const t of [-1, 1]) {
      const a = -s * t * 0.5;
      add(cast, at(cbox(0.07, 0.194, 0.068, 0.007), t * 0.492, 1.68 + s * 0.294, 0.533, 0, 0, a));
      add(gold, at(folded(0.338, 0.79, t + 3 * s), t * 0.708, 1.68, 0.543 * s, 0, s < 0 ? PI : 0));
      for (let j = 0; j < 6; j++) bolt(t * (0.59 + j * 0.041), 1.68 + s * 0.373, 0.562);
      add(
        cast,
        at(
          front(
            [
              [0, 0],
              [t * 0.154, 0],
              [0, -s * 0.187],
            ],
            0.011,
            0.002,
          ),
          t * 0.54,
          1.68 + s * 0.37,
          0.572,
        ),
      );
    }
    for (let i = -17; i <= 17; i++) {
      const x = i * 0.05,
        y = 1.68 + s * 0.39;
      add(dark, at(cyl(0.011, 0.006, 8), x, y, 0.551, PI / 2));
      bolt(x, y, 0.557, 0.007);
    }
  }
  add(gold, at(folded(1.02, 0.754, 7), 0, 1.68, -0.535, 0, PI));
  for (const x of [-0.48, -0.18, 0.19, 0.51]) add(steel, at(cbox(0.022, 0.744, 0.012, 0.002), x, 1.68, -0.577));
  for (const s of [-1, 1]) {
    for (let j = 0; j < 12; j++) {
      const y = 1.36 + 0.056 * j;
      line([s * 0.519, y, 0.557], [s * 0.57, y + 0.035, 0.582], 0.004, white);
      bolt(s * 0.563, y + 0.035, 0.58, 0.006);
    }
    for (const y of [1.38, 1.97]) add(gold, at(tape(Math.round(s * y * 40)), s * 0.705, y, 0.574, 0, 0, s * y * 0.22));
  }
  // The foil turns over the hexagonal service rim. Keep the exposed dark
  // reveal between the gasket and the brackets even on the short diagonals.
  const rim: V3[] = [
    [-0.364, 2.049, 0.581],
    [0.364, 2.049, 0.581],
    [0.515, 1.771, 0.581],
    [0.515, 1.581, 0.581],
    [0.364, 1.311, 0.581],
    [-0.364, 1.311, 0.581],
    [-0.515, 1.581, 0.581],
    [-0.515, 1.771, 0.581],
  ];
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i],
      b = rim[(i + 1) % rim.length],
      dx = b[0] - a[0],
      dy = b[1] - a[1];
    const angle = Math.atan2(dy, dx),
      x = (a[0] + b[0]) / 2,
      y = (a[1] + b[1]) / 2;
    add(steel, at(cbox(Math.hypot(dx, dy) + 0.017, 0.047, 0.038, 0.005), x, y, 0.582, 0, 0, angle));
    line([a[0] * 0.956, 1.68 + (a[1] - 1.68) * 0.95, 0.544], [b[0] * 0.956, 1.68 + (b[1] - 1.68) * 0.95, 0.544], 0.014, dark);
    if (i % 2 === 1) add(gold, at(folded(0.351, 0.154, i), x - 0.079 * sin(angle), y + 0.079 * cos(angle), 0.568, 0, 0, angle));
    const count = Math.ceil(Math.hypot(dx, dy) / 0.05);
    for (let j = 0; j < count; j++) {
      const px = a[0] + (dx * j) / count,
        py = a[1] + (dy * j) / count;
      add(dark, at(cyl(0.01, 0.005, 8), px, py, 0.602, PI / 2));
      bolt(px, py, 0.606, 0.006);
    }
  }
  for (const s of [-1, 1]) {
    add(gold, at(folded(1.71, 0.117, s * 4), 0, 2.069, 0.503 * s, -0.77 * s, s < 0 ? PI : 0));
    for (let j = 0; j < 8; j++) add(steel, at(cbox(0.027, 0.066, 0.035, 0.003), (j - 3.5) * 0.214, 2.053, 0.562 * s));
    line([s * 0.907, 2.078, -0.474], [s * 0.907, 2.078, 0.474], 0.021);
    for (let j = 0; j < 4; j++) add(steel, at(torus(0.039, 0.008), s * 0.925, 2.059, 0.3 - j * 0.2, 0, PI / 2));
  }
  // The loose silver backing rolls across the lower sill.
  add(gold, at(folded(0.35, 0.123, 5, 0.037, true), 0.473, 1.331, 0.615, 0.43, 0.13, 0.51));
  add(steel, at(cbox(0.314, 0.337, 0.047), -0.705, 1.687, 0.591));
  // The padded sensor cover gathers only at its four eyelets. A shallow
  // stitched diamond field is compressed near the rolled perimeter.
  const cover = warp(new T.BoxGeometry(0.262, 0.29, 0.03, 52, 58, 1), (v) => {
    const u = v.x / 0.131,
      q = v.y / 0.145;
    const billow = (1 - u * u) * (1 - q * q);
    const quilt = Math.abs(sin((v.x + v.y) * 42) * sin((v.x - v.y) * 42));
    const gather = Math.abs(u * q) ** 3 * sin(125 * v.x + 90 * v.y);
    v.z += 0.009 * billow + 0.0025 * Math.sqrt(quilt) * billow + 0.006 * gather;
    v.x *= 1 - 0.029 * q * q;
    v.y *= 1 - 0.025 * u * u;
  });
  add(red, at(cover, -0.705, 1.687, 0.627));
  for (const e of [-1, 1]) {
    const side: V3[] = [],
      edge: V3[] = [];
    for (let i = -10; i <= 10; i++) {
      const t = i / 10;
      side.push([-0.705 + e * (0.128 - 0.004 * t * t), 1.687 + 0.139 * t, 0.642 + 0.003 * sin(t * 13)]);
      edge.push([-0.705 + 0.125 * t, 1.687 + e * (0.142 - 0.004 * t * t), 0.642 + 0.002 * cos(t * 15)]);
    }
    wire(side, 0.006, red);
    wire(edge, 0.006, red);
  }
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      const x = -0.705 + s * 0.115,
        y = 1.687 + t * 0.127;
      add(brass, at(torus(0.009, 0.003, 5, 16), x, y, 0.65));
      add(dark, at(cyl(0.007, 0.01, 12), x, y, 0.645, PI / 2));
      const anchor: V3 = [x + s * 0.034, y + t * 0.032, 0.613];
      for (const e of [-1, 1])
        wire(
          [
            [x + e * 0.003, y, 0.65],
            [x + s * 0.013 + e * 0.004, y + t * 0.016, 0.659],
            [x + s * 0.03 + e * 0.004, y + t * 0.031, 0.636],
            anchor,
          ],
          0.0024,
          white,
        );
      bolt(...anchor);
    }
  // One drop follows the right side of the trays. Carry the strands together
  // until the last tie, then fan out in order into three backshells.
  const path = new T.CatmullRomCurve3([
    new T.Vector3(0.171, 2.015, 0.409),
    new T.Vector3(0.22, 1.913, 0.49),
    new T.Vector3(0.259, 1.659, 0.499),
    new T.Vector3(0.232, 1.551, 0.49),
    new T.Vector3(0.173, 1.48, 0.483),
    new T.Vector3(0.107, 1.445, 0.478),
  ]);
  const n = 18,
    spine = path.getSpacedPoints(n * 2);
  for (let j = 0; j < 7; j++) {
    const route: V3[] = spine.map((v, i) => {
      const tangent = path.getTangentAt(i / (n * 2));
      const side = new T.Vector3(tangent.y, -tangent.x, 0).normalize();
      return v
        .clone()
        .addScaledVector(side, (j - 3) * 0.009)
        .toArray();
    });
    const y = 1.45 + (j < 2 ? -0.056 : j < 5 ? 0 : 0.056) + 0.009 * (j < 2 ? j - 0.5 : j < 5 ? j - 3 : j - 5.5);
    route.push([0.055, y, 0.468], [0.014, y, 0.44], [0.014, y, 0.406]);
    add(white, tube(route, 0.0046, 6));
  }
  for (let j = 0; j <= n; j++) {
    const v = spine[2 * j],
      t = path.getTangentAt(j / n);
    // The model torus starts in XY. Put its short axis along the depth.
    const band = torus(0.032, 0.002, 4, 16)
      .scale(1, 0.26, 1)
      .rotateX(PI / 2)
      .rotateZ(Math.atan2(-t.x, t.y));
    if (j === 4 || j === 12) {
      const clip = cbox(0.082, 0.025, 0.032, 0.004).rotateZ(Math.atan2(-t.x, t.y));
      add(cast, clip.translate(v.x, v.y, v.z + 0.004));
      line([v.x, v.y, 0.325], [v.x, v.y, v.z], 0.012, steel);
    }
    add(j % 4 ? dark : steel, band.translate(v.x, v.y, v.z));
  }
  for (const y of [1.394, 1.45, 1.506]) {
    add(cast, at(cyl(0.026, 0.062, 12), 0.014, y, 0.363, PI / 2));
    add(brass, at(cyl(0.021, 0.02, 8), 0.014, y, 0.397, PI / 2));
    add(dark, at(torus(0.015, 0.004, 5, 16), 0.014, y, 0.408));
  }
  add(cast, at(cbox(0.083, 0.048, 0.092, 0.005), 0.171, 1.999, 0.41));
  for (const [x, y0, y1] of [
    [-0.377, 1.435, 1.906],
    [-0.087, 1.613, 1.97],
    [0.158, 1.602, 1.972],
  ]) {
    for (const dx of [-0.009, 0, 0.009]) line([x + dx, y0, 0.411], [x + dx, y1, 0.411], 0.004, steel);
    for (let y = y0; y < y1; y += 0.083) add(cast, at(cbox(0.037, 0.009, 0.234, 0.002), x, y, 0.303));
  }
  // Each bottle drops into two welded U webs. A split strap picks up the
  // two studs through lugs at the equator. Keep the pole fittings exposed.
  function cradle(x: number, y: number, z: number, r: number, end = false) {
    const yaw = end ? PI / 2 : 0;
    const point = (u: number, v: number, w: number): V3 => [x + u * cos(yaw) + w * sin(yaw), y + v, z + w * cos(yaw) - u * sin(yaw)];
    const arc = (radius: number, reverse = false): [number, number][] =>
      Array.from({ length: 21 }, (_, j) => {
        const a = (PI * (reverse ? 20 - j : j)) / 20;
        return [radius * cos(a), -radius * sin(a)];
      });
    const inner = Math.sqrt(r * r - 0.056 * 0.056);
    for (const e of [-1, 1]) {
      add(cast, at(front([...arc(inner + 0.024), ...arc(inner + 0.002, true)], 0.022, 0.002), ...point(0, 0, 0.056 * e), 0, yaw));
      add(steel, at(torus(inner + 0.002, 0.004, 5, 32, PI), ...point(0, 0, 0.056 * e), 0, yaw, PI));
      add(cast, at(cbox(0.059, 0.032, 0.16, 0.004), ...point(0.179 * e, -0.018, 0), 0, yaw));
      line(point(0.19 * e, 0, 0), point(0.19 * e, 0.24, 0), 0.012, steel);
      add(dark, at(cyl(0.02, 0.035, 6), ...point(0.19 * e, 0.211, 0)));
      add(steel, at(cyl(0.033, 0.018, 16), x, y + e * r, z), at(cyl(0.022, 0.033, 12), x, y + e * (r + 0.014), z));
      add(brass, at(cyl(0.017, 0.022, 6), x, y + e * (r + 0.037), z));
      add(dark, at(torus(r + 0.003, 0.0024, 5, 48), x, y + 0.015 * e, z, PI / 2));
    }
    add(
      steel,
      at(
        lathe(
          [
            [r, -0.015],
            [r + 0.004, -0.014],
            [r + 0.004, 0.014],
            [r, 0.015],
          ],
          56,
        ),
        x,
        y,
        z,
      ),
    );
    add(cast, at(cbox(0.219, 0.046, 0.166, 0.008), ...point(0, -0.206, 0), 0, yaw));
    add(dark, at(cbox(0.187, 0.021, 0.151, 0.003), ...point(0, -0.232, 0), 0, yaw));
    add(cast, at(cyl(0.041, 0.036, 12), x, y + 0.222, z));
  }
  // Welded vessels and the plumbing between the saddles.
  for (const s of [-1, 1]) {
    const x = 0.545 * s,
      z = 0.487;
    for (const e of [-1, 1]) {
      // Angled takeoffs above and below the welded equator.
      const port = (r: number): V3 => [x + s * 0.51 * r, 1.052 + e * 0.65 * r, z + 0.56 * r];
      line(port(0.163), port(0.187), 0.029, cast);
      line(port(0.184), port(0.212), 0.02, brass);
      wire(
        [
          port(0.21),
          port(0.232),
          [x + s * 0.148, 1.052 + e * 0.18, z + 0.13],
          [x + s * 0.148, 1.052 + e * 0.186, z + 0.07],
          [x, 1.052 + e * 0.211, z],
        ],
        0.007,
      );
    }
    add(silver, at(new T.SphereGeometry(0.176, 48, 32), x, 1.052, z));
    cradle(x, 1.052, z, 0.176);
    wire(
      [
        [x, 1.22, z],
        [x, 1.24, 0.688],
        [s * 0.282, 1.24, 0.688],
        [s * 0.246, 1.194, 0.61],
        [s * 0.246, 1.04, 0.61],
        [s * 0.246, 1.04, 0.363],
      ],
      0.011,
    );
    add(brass, at(cyl(0.028, 0.074, 6), s * 0.246, 1.04, 0.446, PI / 2));
    add(cast, at(cbox(0.2, 0.104, 0.192), x, 0.799, z));
  }
  // Split straps tie each sphere to the two longitudinal struts.
  for (const s of [-1, 1]) {
    const x = 0.545 * s;
    for (const e of [-1, 1]) {
      const u = x + e * 0.183;
      add(cast, at(cbox(0.042, 0.061, 0.083, 0.005), u, 1.052, 0.498));
      add(steel, at(cbox(0.053, 0.044, 0.012, 0.003), u, 1.052, 0.546));
      for (const t of [-1, 1]) {
        bolt(u + t * 0.015, 1.052, 0.555, 0.006);
        const y = 1.052 + t * 0.148;
        add(brass, at(cyl(0.021, 0.031, 6), u + e * 0.007, y, 0.487));
        add(cast, at(torus(0.022, 0.004, 5, 12), u + e * 0.007, y + t * 0.016, 0.487, PI / 2));
      }
    }
    // Bolted feet beneath the two saddle crossbars.
    for (const t of [-1, 1]) {
      add(cast, at(cbox(0.245, 0.047, 0.162, 0.008), x, 0.686, 0.744 * t));
      for (const e of [-1, 1]) add(steel, at(cyl(0.017, 0.018, 6), x + e * 0.09, 0.718, 0.755 * t));
    }
    // Diagonal drop stays connect the end mounts back to the cradle.
    line([s * 0.955, 0.839, 0], [s * 1.115, 0.652, 0], 0.036, cast);
    add(cast, at(cbox(0.17, 0.043, 0.205, 0.006), s * 1.106, 0.677, 0));
    for (const t of [-1, 1]) {
      add(brass, at(cyl(0.02, 0.018, 6), s * 1.13, 0.706, t * 0.075));
      line([s * 0.947, 0.834, 0.085 * t], [s * 0.565, 0.745, 0.463 * t], 0.021, steel);
    }
  }
  // Two recessed end bottles leave the harness outlet clear.
  for (const end of [-1, 1]) {
    const x = end * 0.888;
    add(silver, at(new T.SphereGeometry(0.165, 48, 32), x, 1.053, 0));
    cradle(x, 1.053, 0, 0.165, true);
    for (const t of [-1, 1]) {
      add(brass, at(cyl(0.016, 0.039, 6), x + end * 0.097, 1.104, t * 0.167));
      wire(
        [
          [x, 1.24, 0],
          [x + end * 0.064, 1.244, t * 0.128],
          [x + end * 0.092, 1.207, t * 0.164],
          [x + end * 0.102, 0.957, t * 0.171],
          [x + end * 0.067, 0.875, t * 0.139],
          [x, 0.86, t * 0.083],
        ],
        0.009,
      );
    }
  }
  // Wear pads on the two rear mounts and twin return lines under the keel.
  for (const x of [-0.55, 0.55]) {
    add(steel, at(cbox(0.23, 0.078, 0.327), x, 0.79, -0.337));
    add(dark, at(cbox(0.183, 0.098, 0.32), x, 0.862, -0.337));
    for (const y of [0.966, 1.16])
      wire(
        [
          [x, y, -0.348],
          [x, y, -0.461],
          [x * 0.36, y, -0.461],
          [x * 0.36, y, -0.371],
        ],
        0.016,
      );
  }
  // Bell, liner and gimbal.
  add(
    dark,
    at(
      lathe(
        [
          [0.113, 1.087],
          [0.084, 1.231],
          [0.101, 1.282],
          [0.147, 1.362],
          [0.223, 1.48],
          [0.259, 1.565],
          [0.247, 1.565],
          [0.21, 1.48],
          [0.092, 1.282],
          [0.069, 1.228],
          [0.061, 1.206],
        ],
        48,
      ),
      0,
      1.68,
      0,
      0,
      0,
      -PI / 2,
    ),
  );
  // Stiffening hoops down the bell, closer together toward the throat.
  for (const [x, r] of [[1.262, 0.096], [1.29, 0.107], [1.322, 0.125], [1.357, 0.146], [1.395, 0.17], [1.436, 0.195], [1.48, 0.224], [1.524, 0.243]])
    add(steel, at(torus(r, 0.0075, 6, 48), x, 1.68, 0, 0, PI / 2));
  // The last gimbal ends at x=1.2025. Recess the drilled injector
  // against that face and return the throat liner over its edge.
  add(rubber, at(cyl(0.068, 0.006, 48), 1.207, 1.68, 0, 0, 0, PI / 2));
  for (const [r, n] of [
    [0.048, 12],
    [0.023, 6],
  ]) {
    add(cast, at(torus(r, 0.003, 5, 36), 1.211, 1.68, 0, 0, PI / 2));
    for (let j = 0; j < n; j++) add(dark, at(cyl(0.006, 0.007, 8), ...nose(1.213, r, (j * tau) / n), 0, 0, PI / 2));
  }
  for (const [x, r] of [
    [1.224, 0.068],
    [1.246, 0.074],
    [1.28, 0.091],
  ])
    add(cast, at(torus(r, 0.0025, 5, 40), x, 1.68, 0, 0, PI / 2));
  for (const [x, r] of [
    [0.939, 0.329],
    [1.032, 0.277],
    [1.127, 0.217],
    [1.16, 0.156],
    [1.565, 0.255],
  ]) {
    add(steel, at(torus(r, x > 1.5 ? 0.006 : 0.019, 8, 48), x, 1.68, 0, 0, PI / 2));
    if (x < 1.5)
      add(
        x === 1.032 ? dark : steel,
        at(cyl(r, 0.085, 36), x, 1.68, 0, 0, 0, -PI / 2),
        at(boltRing(r - 0.03, 16, 0.012, 0.015), x + 0.044, 1.68, 0, 0, PI / 2),
      );
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4;
    wire([nose(1.102, 0.201, a), nose(1.173, 0.245, a), nose(1.11, 0.306, a), nose(0.915, 0.367, a)], 0.012);
    add(brass, at(cyl(0.024, 0.065, 6), ...nose(0.956, 0.351, a), 0, 0, PI / 2));
  }
  for (const s of [-1, 1]) {
    // Hinged, folded arrays.
    const tilt = s * 0.35;
    for (const t of [-1, 1]) {
      add(steel, at(cbox(1.67, 0.038, 0.525, 0.005), 0, 2.165 + t * 0.028, s * 0.302, tilt));
    }
    for (let j = 0; j < 12; j++)
      for (let i = -1; i <= 1; i++) {
        const x = (j - 5.5) * 0.132,
          z = s * 0.302 + i * 0.145;
        add(blue, at(new T.BoxGeometry(0.128, 0.009, 0.149), x, 2.222 - i * s * 0.053, z, tilt));
      }
    for (const x of [-0.811, 0, 0.811])
      add(steel, at(cbox(0.025, 0.104, 0.548, 0.004), x, 2.172, s * 0.302, tilt), at(cyl(0.044, 0.099), x, 2.254, 0, 0, 0, PI / 2));
  }
  line([1.05, 1.902, 0.17], [1.08, 1.932, 0.266], 0.009, brass);
  line([0.735, 1.208, 0.49], [0.714, 1.22, 0.689], 0.009, brass);
  // Folded safety flags.
  for (const [x, y, z] of [
    [-1.574, 1.58, 0.02],
    [-0.292, 1.302, 0.552],
    [1.08, 1.936, 0.258],
    [0.714, 1.231, 0.686],
  ]) {
    add(steel, at(torus(0.034, 0.005), x, y - 0.031, z));
    const flag = warp(new T.BoxGeometry(0.056, 0.316, 0.006, 3, 15, 1), (v) => {
      v.z += 0.014 * sin(v.y * 23) + v.x * sin(v.y * 13) * 0.46;
      v.x += 0.09 * (0.157 - v.y);
    });
    add(red, at(flag, x, y - 0.214, z));
    bolt(x, y - 0.068, z, 0.011);
  }
  // Swivel castors, locking levers, tie eyes and gussets.
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      const x = s * 1.125,
        z = t * 0.788;
      add(rubber, at(cyl(0.112, 0.084, 32), x, 0.114 - rise, z, PI / 2));
      add(
        steel,
        at(cbox(0.198, 0.034, 0.188), x, 0.292 - rise, z),
        at(cyl(0.076, 0.043, 24), x, 0.256 - rise, z),
        at(cyl(0.061, 0.118, 20), x, 0.114 - rise, z, PI / 2),
        at(torus(0.054, 0.013), x, 0.707, z),
      );
      for (const e of [-1, 1]) {
        line([x, 0.114 - rise, z + e * 0.065], [x - 0.042, 0.246 - rise, z + e * 0.065], 0.028);
        add(dark, at(cyl(0.021, 0.027, 6), x, 0.114 - rise, z + e * 0.095, PI / 2));
      }
      line([x, 0.331 - rise, z], [x - s * 0.288, 0.591, z], 0.027);
      line([x, 0.331 - rise, z], [x, 0.591, z - t * 0.276], 0.027);
      add(steel, at(cbox(0.113, 0.019, 0.087, 0.005), x + 0.105, 0.226 - rise, z));
    }
  add(steel, at(torus(0.038, 0.007), -0.476, 0.666, 0.856));
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      const x = s * 1.125,
        z = t * 0.788;
      for (const y of [0.315 - rise, 0.544]) add(steel, at(cbox(0.151, 0.018, 0.155, 0.004), x, y, z));
      for (const e of [-1, 1]) bolt(x + e * 0.035, 0.602, z + 0.053);
      line([x - s * 0.145, 0.614, z + t * 0.045], [x - s * 0.145, 0.614, z + t * 0.129], 0.013);
      line([x - s * 0.331, 0.614, z + t * 0.045], [x - s * 0.331, 0.614, z + t * 0.129], 0.013);
      line([x - s * 0.145, 0.614, z + t * 0.129], [x - s * 0.331, 0.614, z + t * 0.129], 0.013);
    }
  // Removed access hatch against the outer rail.
  const panel = (m: Finish, g: T.BufferGeometry) => add(m, at(g, 0.801, 0.437 - rise, 1.024, -0.39, -0.17));
  const outline = (r: number, h: number, cut: number): [number, number][] => [
    [-r, 0],
    [-r + cut, -h],
    [r - cut, -h],
    [r, 0],
    [r - cut, h],
    [-r + cut, h],
  ];
  const rimPoints = outline(0.484, 0.42, 0.177);
  panel(steel, front(outline(0.508, 0.443, 0.184), 0.043, 0.006));
  panel(dark, front(outline(0.456, 0.394, 0.167), 0.005, 0.001).translate(0, 0, 0.023));
  panel(gold, folded(0.892, 0.768, 3, 0.163).translate(0, 0, 0.027));
  for (let i = 0; i < 6; i++) {
    const [x, y] = rimPoints[i],
      [u, v] = rimPoints[(i + 1) % 6];
    const n = Math.ceil(Math.hypot(x - u, y - v) / 0.078);
    for (let j = 0; j < n; j++) {
      const a = x + ((u - x) * j) / n,
        b = y + ((v - y) * j) / n;
      panel(dark, at(cyl(0.011, 0.005, 8), a, b, 0.024, PI / 2));
      panel(steel, at(cyl(0.007, 0.009, 6), a, b, 0.027, PI / 2));
      if (j === 2 || j === 5) {
        panel(white, rod([a, b, 0.032], [a * 0.86, b * 0.86, 0.046], 0.004, 6));
        panel(dark, at(torus(0.009, 0.003, 4, 10), a * 0.86, b * 0.86, 0.046));
      }
    }
  }
  for (const [x, y, a] of [
    [-0.268, 0.32, -0.88],
    [-0.325, 0.163, 0.34],
    [0.257, -0.32, 1.76],
    [-0.204, -0.32, 1.45],
    [0.335, 0.14, 1.86],
  ])
    panel(gold, at(tape(Math.round(x * 100)), x, y, 0.047, 0, 0, a));
  panel(gold, at(folded(0.212, 0.103, 43, 0.042, true), -0.339, -0.063, 0.049, 0.11, 0, -0.79));
  panel(steel, at(cbox(0.123, 0.067, 0.009, 0.002), -0.108, -0.043, 0.05));
  for (const s of [-1, 1])
    for (const t of [-1, 1]) panel(dark, at(cyl(0.005, 0.005, 6), -0.108 + s * 0.052, -0.043 + t * 0.024, 0.056, PI / 2));
  add(steel, at(cyl(0.052, 0.201, 12), 0.084, 1.08, 0.481, PI / 2));
  for (let j = 0; j < 3; j++)
    add(j === 0 ? brass : cast, at(cyl(0.045 - j * 0.006, 0.026, 12), 0.084, 1.08, 0.583 + j * 0.032, PI / 2));
  const cable: V3[] = [
    [0.084, 1.08, 0.56],
    [0.085, 1.066, 0.79],
    [0.084, 0.981, 0.926],
    [0.08, 0.577, 1.068],
    [0.018, 0.097 - rise, 1.261],
    [0.055, 0.022 - rise, 1.389],
  ];
  for (let j = 0; j <= 140; j++) {
    const a = j * 0.108 + PI,
      r = 0.318 - j * 0.00053;
    cable.push([0.377 + r * cos(a), 0.019 - rise + j * 0.0003, 1.39 + r * sin(a)]);
  }
  wire(cable, 0.016, rubber);
  add(steel, at(cyl(0.031, 0.108, 12), ...cable.at(-1)!, PI / 2));
  k.into(root);
  for (const m of root.children) m.castShadow = m.receiveShadow = true;
  return root;
}

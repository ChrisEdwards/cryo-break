// The ring kit at 1 m and 10 m, without hands or robots:
//   npm run playtest -- kit-lab --run scripts/playtests/kit-lab.js --size 1600x900
//   some views: -e 'globalThis.ONLY = ["pipes"]' before --run
const VIEWS = {
  far: [[5, 0, 7.6], [-5, 1.4, -8]], back: [[-5, 1.4, -10], [4, 1.4, 6]], wall: [[4.5, 0, -8], [9, 1.5, -5]], near: [[7.4, 0, -7.4], [8.9, 1.5, -7]],
  floor: [[1.5, 0, 2.6], [-3, 0, -2]], stairs: [[1.4, 0, -8], [-3, 0.7, -10.4]], ramp: [[-3.4, 0, -1.6], [-6, 0.6, -5.6]],
  pipes: [[-5.4, 0, 3], [-8.2, 1.2, -2.4]], valve: [[-6.9, 0, -0.9], [-8.2, 1.1, -1.9]], ceiling: [[2, 0, 5], [-1, 4.4, -1]], lights: [[7, 0, -2.4], [8.9, 2.2, -4]], drift: [[-3.6, 0, 5.6], [-0.8, 0, 8.2]], ice: [[4.2, 0, 6.6], [5.6, 1.6, 8.8]], glaze: [[5.2, 0, 7.3], [5.4, 2.1, 8.8]], puddle: [[-5.6, 0, 0.6], [-6.9, 0, -0.6]],
  handvalve: [[3.7, 0, 4.7], [2.55, 0.85, 6.8]], 'handvalve-side': [[1.2, 0, 7.4], [2.7, 0.9, 6.7]],
  drum: [[22, 0, -10], [35, 2.2, -6]], quilt: [[33, 0, -7.6], [34.6, 2, -5.6]], styles: [[34, 0, -7.4], [27, 1.6, -14]], vault: [[50.6, 0, -11], [62, 1.8, -11]], frames: [[55, 0, -10.6], [57, 1.9, -13.6]], hatch: [[63.2, 0, -11], [66, 1.3, -11]],
  plant: [[57, 0, 0.6], [57, 1.5, -5]], pump: [[55.8, 0, -2.4], [55.2, 1.2, -4.4]], vessel: [[53.4, 0, -2], [52.4, 1.8, -4.4]], cabinet: [[62, 0, -2.6], [61.8, 1.2, -5]], posts: [[55, 0, -9], [57.5, 0.8, -7.4]], styles2: [[30, 0, -7.4], [38, 1.6, -14]],
  // the cryo deck, against reference-images/wake-cycle/WM4.jpeg
  bays: [[79, 0, -5.4], [79, 2, -14]], bay: [[77.2, 0, -9.6], [76.4, 1.9, -14]], cornice: [[76.2, 0, -12.3], [75.6, 3.7, -13.8]], quilting: [[76.4, 0, -12.6], [75.4, 1.5, -13.9]], mount: [[80.4, 0, -11.6], [79.2, 2, -14]],
  clinic: [[79.5, 0, -8.6], [79, 2, -3]], 'clinic-near': [[77.6, 0, -4.8], [76.4, 1.7, -3]], 'deck-door': [[81, 0, -8.5], [86, 1.7, -8.5]], 'door-near': [[84.2, 0, -7.4], [86, 1.7, -9.2]], cryo: [[72.9, 0, -4.4], [84, 2, -12]],
  wm4a: [[79.05, 0, -10.6], [78.2, 2.05, -14]], wm4b: [[78, 0, -5.6], [77.6, 2.05, -3]], arch: [[99, 0, -4.2], [99, 3.1, -13.6]], 'arch-side': [[93.4, 0, -8.8], [97, 2.6, -13.6]], pipes2: [[95.6, 0, -11.6], [95.2, 1.6, -13.5]], socket: [[97.5, 0, -11.3], [96, 0.4, -13.4]], splice: [[97, 0, -11.9], [96, 2, -13.3]],
};
// FM6 and FM7. Distances are measured to the detail, including for views looking up or down.
const samples = {
  graphite: [130,2.48,-11.7], oxide: [131.2,2.48,-11.7], timber: [132.4,2.48,-11.7],
  blueKit: [140,1.4,-10.88], amberKit: [147,1.4,-10.88], freight: [156,2.5,-10.88],
  serviceKit: [165,1.25,-10.88], portalKit: [172,4.27,-10.33], reader: [149.77,1.39,-10.36],
  seal: [137.6,4.9,-10.55,0.34,-0.2], shoe: [152,0.37,-10.25,0.31,0.18],
  plateKit: [125,0,-9.95,0.12,0.45], pathKit: [121,0,-10.6,0.25,0.45], rampKit: [132,0.65,-10,-0.52,0.43],
  lip: [118,-0.15,-9.58], grip: [117.38,1.04,-9.83,-0.5,0.21],
  flood: [120,3.61,-10.9,0.42,-0.18], cage: [124,1.6,-11.23], whiteKit: [120,1.6,-11.23],
  ceramic: [118, 2.1, -11.92], smoke: [122, 1.9, -11.92], repair: [125.7, 2.1, -11.92],
  web: [120, 3.25, -11.66, -0.78, 0.12], vaultKit: [122, 4.3, -9, 0.3, -0.74],
};
for (const [part, [x,y,z,s = -0.24,t = 0]] of Object.entries(samples)) {
  for (const d of [1,4,15]) {
    const k = t >= 0 ? 1 : Math.min(1, (y + 0.25) / (Math.abs(t) * d || 1));
    VIEWS[part + d] = [[x + s*d, y - 1.62 + t*d*k, z + Math.sqrt(1-s*s-t*t*k*k)*d], [x,y,z]];
  }
}
for (const [name,x,y] of [['blue',135,2.5],['amber',144,3.5],['gate',155,6],['service',166,2]]) {
  VIEWS[name+'Half'] = [[x+1, y-1.62, y>4 ? -2 : 4], [x,y,12]];
}
const out = {};
g.player.god = true;
for (const [name, [from, at]] of Object.entries(VIEWS)) {
  if (globalThis.ONLY && !globalThis.ONLY.includes(name)) continue;
  p.pose(from, at); p.step(0.4); p.camera([from[0], from[1] + 1.62, from[2]], at); g.spark.visible = false; p.render();
  const f = c.render(); out[name] = [f.calls - f.shadowCalls, f.triangles - f.shadowTriangles];
  await shot(name); p.camera();
}
return out;

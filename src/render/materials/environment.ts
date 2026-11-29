import * as THREE from 'three';

/**
 * PMREM environment from a procedural dim industrial interior with a few emissive light
 * panels (cool white, some cyan, a little warm orange). Use as scene.environment; control
 * strength with scene.environmentIntensity (material.envMapIntensity is ignored for
 * scene.environment in three r163+).
 */
export function createEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const scene = new THREE.Scene();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const basic = (c: number, k: number, side: THREE.Side = THREE.FrontSide): THREE.MeshBasicMaterial => {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side, toneMapped: false });
    mats.push(m);
    return m;
  };
  const add = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x: number, y: number, z: number, rx = 0, ry = 0): THREE.Mesh => {
    geos.push(g);
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, 0);
    scene.add(mesh);
    return mesh;
  };

  // Room (eye at origin, floor at y=-1.6). +x,-x,+y,-y,+z,-z faces.
  const W = 24, H = 7, D = 24;
  const wallA = basic(0x30353b, 0.9, THREE.BackSide), wallB = basic(0x262b31, 0.9, THREE.BackSide);
  add(new THREE.BoxGeometry(W, H, D), [wallA, wallB, basic(0x2a2e33, 0.7, THREE.BackSide), basic(0x14171a, 0.8, THREE.BackSide), wallB, wallA], 0, H / 2 - 1.6, 0);

  // Ceiling light panels: mostly cool white, one cyan.
  const cool = basic(0xdde8ff, 7, THREE.DoubleSide), cyan = basic(0x5fe3f0, 4, THREE.DoubleSide), warm = basic(0xff8a2a, 3.5, THREE.DoubleSide);
  const ceilY = H - 1.6 - 0.05;
  for (const [x, z] of [[-6, -5], [5, -7], [-4, 6], [7, 5], [0, -1]]) add(new THREE.PlaneGeometry(4.5, 0.7), cool, x, ceilY, z, Math.PI / 2, 0);
  add(new THREE.PlaneGeometry(3, 3), cyan, 2.5, ceilY, 8.5, Math.PI / 2, 0);
  // Wall strips
  add(new THREE.PlaneGeometry(0.25, 3.5), cool, -W / 2 + 0.05, 1.2, 3, 0, Math.PI / 2);
  add(new THREE.PlaneGeometry(0.25, 3.5), cool, W / 2 - 0.05, 1.2, -4, 0, -Math.PI / 2);
  add(new THREE.PlaneGeometry(5, 1.4), cyan, 0, 1.6, -D / 2 + 0.05, 0, 0);
  // Small warm emergency lamps
  add(new THREE.PlaneGeometry(0.5, 0.5), warm, W / 2 - 0.05, 2.2, 6, 0, -Math.PI / 2);
  add(new THREE.PlaneGeometry(0.4, 0.4), warm, -5, 2.4, D / 2 - 0.05, 0, Math.PI);
  // Dark pillars and a low console block to break up the reflections
  const dark = basic(0x101214, 1);
  for (const [x, z] of [[-8, -8], [8, -3], [-9, 5], [4, 9]]) add(new THREE.BoxGeometry(1.2, H, 1.2), dark, x, H / 2 - 1.6, z);
  add(new THREE.BoxGeometry(6, 1.1, 1.6), basic(0x1b1f23, 1), -2, -1.05, -7);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(scene, 0.03, 0.1, 100);
  pmrem.dispose();
  for (const g of geos) g.dispose();
  for (const m of mats) m.dispose();
  return rt.texture;
}

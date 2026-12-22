import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { LevelBuilder } from '../src/game/level';
import { Greenery, dice } from '../src/levels/shared/blockout-greenery';
import { Physics } from '../src/game/physics';
import { castShadows } from '../src/render/lampshadows'; // importing it patches three.js, and throws if it can't
import { MovingShadows, movingShadowUniforms } from '../src/render/moving-shadows';

describe('lamp shadows', () => {
  it('has the lamps sample one atlas, not a texture slot each', () => {
    expect(THREE.ShaderChunk.shadowmap_pars_fragment).toContain('sampler2DShadow lampShadowAtlas');
    expect(THREE.ShaderChunk.shadowmap_pars_fragment).not.toContain('pointShadowMap');
    expect(THREE.ShaderChunk.lights_fragment_begin).toContain('getLampShadow(');
    expect(THREE.ShaderChunk.lights_fragment_begin).not.toContain('getPointShadow(');
  });

  it('guards both lamp loops without rejecting backlighting on physical materials', () => {
    const lights = THREE.ShaderChunk.lights_fragment_begin;
    for (const kind of ['Point', 'Spot']) {
      const loop = lights.split(`get${kind}LightInfo(`)[1]!.split('#pragma unroll_loop_end')[0]!;
      expect(loop).toContain('defined( STANDARD ) && ! defined( PHYSICAL )');
      expect(loop).toContain('if ( directLight.visible && dot( geometryNormal, directLight.direction ) > 0.0 )');
      expect(loop).toMatch(/#else\s+if \( directLight.visible \) \{\s+#endif[\s\S]*RE_Direct\([^;]+;\s*\}/);
    }
  });

  it('gives every material the same atlas, not a copy', () => {
    const atlas = THREE.ShaderLib.standard.uniforms.lampShadowAtlas!.value;
    for (const id of ['standard', 'physical'] as const) expect(THREE.UniformsUtils.clone(THREE.ShaderLib[id].uniforms).lampShadowAtlas!.value).toBe(atlas);
  });

  it('shares moving silhouettes with lit materials and uses them for both lamp types', () => {
    const cloned = THREE.UniformsUtils.clone(THREE.ShaderLib.standard.uniforms);
    for (const [name, { value }] of Object.entries(movingShadowUniforms)) expect(cloned[name]!.value).toBe(value);
    const lights = THREE.ShaderChunk.lights_fragment_begin;
    expect(lights).toContain('getMovingShadow( pointLight.position,');
    expect(lights).toContain('getMovingShadow( spotLight.position,');
  });

  it('uses the current card pose and drops silhouettes when their owner stops rendering', () => {
    const scene = new THREE.Scene(), parent = new THREE.Group();
    const camera = new THREE.PerspectiveCamera();
    const card = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.03), new THREE.MeshStandardMaterial());
    const beacon = new THREE.Mesh(new THREE.BoxGeometry(4, 4, 4), new THREE.MeshBasicMaterial());
    card.add(beacon);
    card.position.z = -3;
    scene.add(parent); parent.add(card);
    const shadows = new MovingShadows(scene);
    shadows.add(card);
    castShadows(scene);
    expect(card.castShadow).toBe(false);
    expect(card.receiveShadow).toBe(true);
    expect(beacon.castShadow).toBe(false);

    const { movingShadowCount, viewToMovingShadow, movingShadowShapeSize } = movingShadowUniforms;
    shadows.update(camera, true);
    expect(movingShadowCount.value[0]).toBe(1);
    expect(movingShadowShapeSize.value[2]).toBeCloseTo(0.015);
    expect(viewToMovingShadow.value[0]).toBeCloseTo(1);
    card.rotation.y = Math.PI / 2;
    parent.position.y = 1;
    shadows.update(camera, true);
    expect(viewToMovingShadow.value[0]).toBeCloseTo(0);
    expect(viewToMovingShadow.value[13]).toBeCloseTo(-1);

    parent.visible = false;
    shadows.update(camera, true);
    expect(movingShadowCount.value[0]).toBe(0);
    parent.visible = true;
    card.layers.set(7);
    shadows.update(camera, true);
    expect(movingShadowCount.value[0]).toBe(0);
    card.layers.set(0);
    card.removeFromParent();
    shadows.update(camera, true);
    expect(movingShadowCount.value[0]).toBe(0);
  });

  it('turns shadows on for solid meshes only', () => {
    const box = new THREE.BoxGeometry(), root = new THREE.Group();
    const add = (material: THREE.Material | THREE.Material[], parent: THREE.Object3D = root) => { const m = new THREE.Mesh(box, material); parent.add(m); return m; };
    const solid = add(new THREE.MeshStandardMaterial());
    const glass = add(new THREE.MeshStandardMaterial({ transparent: true }));
    const clear = add(new THREE.MeshPhysicalMaterial({ transmission: 1 }));
    const glow = add(new THREE.MeshBasicMaterial());
    const marked = add(new THREE.MeshStandardMaterial()); marked.userData.noShadow = true;
    const own = new THREE.Group(); own.userData.ownShadows = true; root.add(own);
    const robot = add(new THREE.MeshStandardMaterial(), own);

    castShadows(root);
    expect([solid, glass, clear, glow, marked, robot].map((m) => m.castShadow)).toEqual([true, false, false, false, false, false]);
    expect(solid.receiveShadow).toBe(true);

    solid.castShadow = false; // a later change stands
    castShadows(root);
    expect(solid.castShadow).toBe(false);
  });

  it('keeps distant garden beds independently cullable without losing their shadows', () => {
    const b = new LevelBuilder(new Physics());
    const plants = new Greenery(b, dice(12));
    for (const x of [1, 3, b.cell + 1]) plants.clump('leaf', [x, 0, 2], 0.5);
    plants.build();
    const root = b.build({ 'blockout-leaf': new THREE.MeshStandardMaterial() });
    castShadows(root);
    expect(root.children).toHaveLength(2);
    expect(root.children.every((mesh) => mesh.castShadow && mesh.receiveShadow)).toBe(true);
  });

  it('preserves static batch shadow settings through the scene scan', () => {
    const b = new LevelBuilder(new Physics());
    b.geo('steel', new THREE.BoxGeometry().translate(-2, 0, 0));
    b.geo('steel', new THREE.BoxGeometry(), { castShadow: false });
    b.geo('glass', new THREE.BoxGeometry().translate(2, 0, 0));
    const root = b.build({
      steel: new THREE.MeshStandardMaterial(),
      glass: new THREE.MeshStandardMaterial({ transparent: true }),
    });
    castShadows(root);
    const meshes = root.children as THREE.Mesh[];
    expect(meshes.map((m) => [m.castShadow, m.receiveShadow])).toEqual([[true, true], [false, true], [false, false]]);
  });
});

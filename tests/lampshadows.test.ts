import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { LevelBuilder } from '../src/game/level';
import { Physics } from '../src/game/physics';
import { castShadows } from '../src/render/lampshadows'; // importing it patches three.js, and throws if it can't

describe('lamp shadows', () => {
  it('has the lamps sample one atlas, not a texture slot each', () => {
    expect(THREE.ShaderChunk.shadowmap_pars_fragment).toContain('sampler2DShadow lampShadowAtlas');
    expect(THREE.ShaderChunk.shadowmap_pars_fragment).not.toContain('pointShadowMap');
    expect(THREE.ShaderChunk.lights_fragment_begin).toContain('getLampShadow(');
    expect(THREE.ShaderChunk.lights_fragment_begin).not.toContain('getPointShadow(');
  });

  it('gives every material the same atlas, not a copy', () => {
    const atlas = THREE.ShaderLib.standard.uniforms.lampShadowAtlas!.value;
    for (const id of ['standard', 'physical'] as const) expect(THREE.UniformsUtils.clone(THREE.ShaderLib[id].uniforms).lampShadowAtlas!.value).toBe(atlas);
  });

  it('shares SPARK’s current pose with lit materials and uses it for both lamp types', () => {
    const { uniforms } = THREE.ShaderLib.standard;
    const cloned = THREE.UniformsUtils.clone(uniforms);
    expect(cloned.viewToSpark!.value).toBe(uniforms.viewToSpark!.value);
    expect(cloned.sparkShadowCenter!.value).toBe(uniforms.sparkShadowCenter!.value);
    const lights = THREE.ShaderChunk.lights_fragment_begin;
    expect(lights).toContain('getSparkShadow( pointLight.position,');
    expect(lights).toContain('getSparkShadow( spotLight.position,');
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

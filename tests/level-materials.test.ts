// The materials are shared by every level of a session, but what a level derives is its own.
import { expect, it } from 'vitest';
import * as THREE from 'three';
import { LevelBuilder } from '../src/game/level';
import { Physics } from '../src/game/physics';

it('a second level gets its own material under a name the first one used', async () => {
  const mats: Record<string, THREE.Material> = { steel: new THREE.MeshStandardMaterial() }, sheet = new THREE.Texture(); let let_go = 0;
  sheet.addEventListener('dispose', () => let_go++);
  const visit = async (level: string, own?: THREE.Texture) => {
    const p = new Physics(); await p.init(); const b = new LevelBuilder(p); b.level = level;
    b.derive('labels', 'steel', () => { const m = new THREE.MeshStandardMaterial(); if (own) m.userData.owns = [own]; return m; });
    b.geo('labels', new THREE.BoxGeometry()); b.build(mats); return mats.labels!;
  };
  const one = await visit('one', sheet), again = await visit('one'), two = await visit('two');
  expect(again).toBe(one);
  expect(two).not.toBe(one);
  expect(let_go).toBe(1);
  expect(mats.steel!.userData.level).toBeUndefined();
});

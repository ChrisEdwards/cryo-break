import { Mesh } from 'three';
import { RING } from '../../render/materials/ring';
import type { Game } from '../../game/game';
import { Part } from '../kit/paint';
import { foundryLeaves, type FoundryDoor } from '../kit/foundry-door';

// Centred like the scripted collision box. The script owns visibility and physics.
export function shutterArt(g: Game, width: number, height: number, kind: FoundryDoor) {
  const p = new Part();
  for (const leaf of foundryLeaves(width, height, kind)) p.merge(leaf.part, leaf.x, leaf.y - height / 2);
  const mesh = new Mesh(p.bake(), g.mats[RING]);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

// What `Shutter` and `Roller` share: a slatted leaf in one draw call, drawn only while a room on either side of it is.
import { BoxGeometry, Color, Float32BufferAttribute, Mesh, MeshStandardMaterial, Vector3, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Game } from '../../game/game';

function painted(geo: BufferGeometry, color: number) {
  const c = new Color(color), n = geo.attributes.position!.count;
  return geo.setAttribute('color', new Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3));
}

/** Its origin is the middle of its foot. The slats let you see it move. */
export function slatted(width: number, height: number, thick: number, color: number, pitch: number) {
  const parts = [painted(new BoxGeometry(width, height, thick).translate(0, height / 2, 0), color)];
  for (let y = pitch * 0.6; y < height; y += pitch) parts.push(painted(new BoxGeometry(width, 0.06, thick + 0.04).translate(0, y, 0), 0x2c2024));
  return new Mesh(mergeGeometries(parts), new MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }));
}

/** Put a leaf in the scene for the two rooms it parts: `middle` is the foot of its opening, `yaw` its turn. */
export function hangLeaf(g: Game, leaf: Mesh, middle: Vector3, yaw: number) {
  leaf.rotation.y = yaw;
  g.scene.add(leaf);
  const out = new Vector3(Math.sin(yaw), 0, Math.cos(yaw)), from = middle.clone().setY(middle.y + 1.5);
  g.tagZone(leaf, [from.clone().addScaledVector(out, 1.2), from.addScaledVector(out, -1.2)]);
}

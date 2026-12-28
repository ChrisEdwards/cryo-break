import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Eel } from '../src/game/eel';
import { IceFall, onIce } from '../src/levels/hydroponics/ice-fall';
import { ICE_BOUNDS, ICE_MIDDLE, PUMP_FLOOR, PUMP_ICE, SHELF_FLOOR } from '../src/levels/hydroponics/pump-layout';
import { CrackWeb } from '../src/render/ice-cracks';
import { crackBox } from '../src/render/ice-sheet';
import { IceBreak } from '../src/render/ice-break';
import { EEL } from '../src/render/robots-hydro';
import { T } from '../src/tuning';
import { arena, v } from './hydro-arena';

const { x0, x1, z0, z1 } = ICE_BOUNDS, [mx, mz] = ICE_MIDDLE;
type Arena = Awaited<ReturnType<typeof arena>>;

describe('The lake ice', () => {
  let a: Arena, ice: IceFall, panel: IceBreak;
  beforeEach(async () => {
    a = await arena();
    // The shelf, the lake round the section (a frame of four boxes), and the section.
    a.physics.addStaticBox(v(mx, SHELF_FLOOR - 0.25, mz), v(20, 0.25, 20));
    const y = PUMP_FLOOR - 0.1;
    a.physics.addStaticBox(v(x0 - 10, y, mz), v(10, 0.1, 20)); a.physics.addStaticBox(v(x1 + 10, y, mz), v(10, 0.1, 20));
    a.physics.addStaticBox(v(mx, y, z0 - 10), v((x1 - x0) / 2, 0.1, 10)); a.physics.addStaticBox(v(mx, y, z1 + 10), v((x1 - x0) / 2, 0.1, 10));
    const collider = a.physics.addStaticBox(v(mx, y, mz), v((x1 - x0) / 2, 0.1, (z1 - z0) / 2));
    const { slabs, rim } = crackBox(x0, z0, x1, z1, [6, 5], 7302), material = new THREE.MeshStandardMaterial();
    panel = new IceBreak({ slabs, rim, y: PUMP_FLOOR, thickness: 0.32, depth: 0.5, floor: SHELF_FLOOR, material, seed: 1, settle: ({ centre }) => ({ x: centre[0], z: centre[1], tilt: 0.1, lift: 0 }) });
    const cracks = new CrackWeb({ y: PUMP_FLOOR, under: 0.3, speed: T.iceFall.crackSpeed, ice: () => true, panel: (x, z) => onIce({ x, z }) });
    panel.mesh.userData.ice = { panel, cracks };
    const fract = { def: { id: PUMP_ICE, own: { object: panel.mesh, shatter: () => panel.shatter() } }, mesh: panel.mesh };
    Object.assign(a.g, { fracts: [fract], pickups: [], hitFract: () => { a.physics.world.removeCollider(collider, true); panel.shatter(); } });
    Object.assign(a.g.player, { yaw: 0, pitch: 0, dead: false });
    ice = new IceFall(a.g);
  });
  afterEach(() => { vi.restoreAllMocks(); a.physics.world.free(); });
  const run = (seconds: number, each?: () => boolean | void) => a.run(seconds, () => { ice.update(1 / 60); return each?.(); });

  it('cracks for about half a second, then goes, once', () => {
    let t = 0;
    ice.start({ x: mx, z: mz });
    expect(ice.state).toBe('cracking');
    run(3, () => { t += 1 / 60; return ice.state === 'gone'; });
    expect(t).toBeGreaterThan(0.45); expect(t).toBeLessThan(0.65);
    ice.start({ x: mx, z: mz });
    expect(ice.state).toBe('gone');
    expect(ice.allows(PUMP_ICE)).toBe(false);
    run(3);
    // Nothing of the section is left up where it was.
    const p = panel.mesh.geometry.getAttribute('position');
    for (let i = 0; i < p.count; i++) expect(p.getY(i) + panel.mesh.position.y).toBeLessThan(SHELF_FLOOR + 1.8);
  });

  it('counts as seen only when you face it, from above or below, and not through a wall', () => {
    const { player } = a.g, look = (seconds = 0.4) => { let seen = false; ice.watched(0); for (let t = 0; t < seconds; t += 0.05) seen = ice.watched(0.05); return seen; };
    player.pos.set(mx, PUMP_FLOOR, z0 - 8); player.yaw = Math.PI; // south, at it
    expect(look()).toBe(true); expect(look(0.1)).toBe(true);
    player.yaw = 0; expect(look()).toBe(false);
    player.yaw = Math.PI; player.dead = true; expect(look()).toBe(false); player.dead = false;
    player.pitch = 1.2; expect(look()).toBe(false); player.pitch = 0;
    player.pos.set(mx, SHELF_FLOOR, z0 - 8); expect(look()).toBe(true); // up at its underside
    a.physics.addStaticBox(v(mx, SHELF_FLOOR + 1.5, z0 - 2), v(12, 1.5, 0.1)); a.physics.step();
    expect(look()).toBe(false);
  });

  it('takes an Eel down with it, stunned, whole and lying on the shelf, and lets it go again', () => {
    const eel = a.add(new Eel(a.g), v(mx, PUMP_FLOOR, mz)); eel.alerted = true;
    eel.cue = { act: 'charge', at: v(mx + 1, PUMP_FLOOR, mz - 1) };
    ice.start({ x: mx, z: mz });
    run(2, () => ice.state === 'gone');
    expect(eel.stunned).toBe(true);
    let stunned = 0, worst = 0, least = 9;
    run(T.iceFall.stunned + 2, () => {
      if (eel.stunned) stunned += 1 / 60;
      const at = eel.motion.at;
      for (let i = 1; i < eel.length; i++) { const d = at[i]!.distanceTo(at[i - 1]!); worst = Math.max(worst, d); least = Math.min(least, d); }
      expect(a.damage).not.toHaveBeenCalled();
      return !eel.stunned;
    });
    expect(worst).toBeLessThan(EEL.pitch * 1.45); expect(least).toBeGreaterThan(EEL.pitch * 0.6);
    expect(stunned).toBeGreaterThan(T.iceFall.stunned);
    for (const p of eel.motion.at) { expect(p.y).toBeGreaterThan(SHELF_FLOOR + 0.05); expect(p.y).toBeLessThan(SHELF_FLOOR + 0.9); }
    expect(eel.pos.y).toBeCloseTo(SHELF_FLOOR, 0);
    expect(eel.dead).toBe(false); expect(eel.mode).toBe('recover');
  });

  it('breaks an Eel that was frozen when it fell', () => {
    const eel = a.add(new Eel(a.g), v(mx, PUMP_FLOOR, mz)); eel.alerted = true;
    ice.start({ x: mx, z: mz }); eel.freeze();
    expect(run(2, () => eel.dead)).toBe(true);
    expect(a.shattered).toContain(eel);
  });
});

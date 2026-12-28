import { CylinderGeometry, ExtrudeGeometry, Shape } from 'three';
import type { LevelBuilder } from '../../game/level';
import { coilIce } from '../../render/coil-ice';
import { blockBox, blockIncline, blockMesh, blockWalls, slabGeometry } from '../shared/blockout';
import {
  COIL_HIGH_CHECKPOINT, COIL_LOW_CHECKPOINT, COIL_PIT, COIL_PLAN, COIL_ROOF, COIL_TOP, COIL_VAULT,
  DRAIN_GLASS, DRAIN_MAIN, DRAIN_WHEEL, DROP_COOLANT, EAST_RECOVERY, HIGH_FLIGHT, HIGH_WALK, JACKET_ENTRY, JACKET_OPEN, JACKET_SILL,
  LANDING_END, LOW_WALK, MIDDLE_WALK, RACK_TOPS, RACKS, SOUTH_FLIGHT, SOUTH_RECOVERY, SUMP, SUMP_HEIGHT, VALVE_LANDING, WEST_FLIGHT, WEST_TURN,
} from './coil-layout';
import { ARCHIVE } from './archive-layout';
import { buildFrostFall } from './coil-air';
import { buildDrainGlass } from './coil-drain';
import { laneDoor } from './coil-door';
import { buildFallenIce, buildFloorIce } from './coil-ice-floor';
import { lightCoilVault } from './coil-light';
import { buildDrain, buildPitMains, buildRackGear, buildRingMain, buildSkid, buildSump } from './coil-plant';
import { bySector, buildDome, buildShadowShell, buildWallLights, buildWalls } from './coil-shell';
import { buildDecks, buildFloors, buildRails, buildValveStand } from './coil-walk';
import { COIL_ENTRY, COIL_SILL, GALLERY, GALLERY_FLOOR, GALLERY_ROOF } from './gallery-layout';
import { JACKET_LANE } from './jacket-layout';
import { HAND_VALVE } from '../kit/hand-valve';
import { collidersOnly } from '../kit/paint';
import { HALL_FLOOR } from './tower-layout';

function recoveryRamp(b: LevelBuilder, { low, high, width }: typeof EAST_RECOVERY) {
  blockIncline(b, low, high, width);
  // Fill below the tread so a robot on the pit floor skirts the ramp instead of chasing underneath it.
  const [x0, y0, z] = low, [x1, y1] = high;
  const side = new Shape().moveTo(x0, y0 - 0.08).lineTo(x1, y0 - 0.08).lineTo(x1, y1 - 0.11).closePath();
  blockMesh(b, 'wall', new ExtrudeGeometry(side, { depth: width - 0.024, bevelEnabled: false })
    .translate(0, 0, z - width / 2 + 0.012));
}

export function buildCoilVault(b: LevelBuilder) {
  b.data.zones.push({
    id: COIL_VAULT, name: 'COIL VAULT', min: [41.7, COIL_PIT - 0.35, -35.25], max: [82.05, COIL_ROOF + 0.15, 8.1],
    checkpoint: COIL_LOW_CHECKPOINT, yaw: Math.PI / 2, sees: [`${GALLERY}@${COIL_SILL}`, `${JACKET_LANE}@${JACKET_SILL}`, `${ARCHIVE}@${JACKET_SILL}`], // the archive's mouth shows down the lane
    reverb: 'hall', fog: 0x5b7480, fogDensity: 0.0038, sky: 0xe2f4ff, ground: 0x8d9aa2, amb: 0.52, exposure: 1.14, cold: 1,
  });
  // The blockout still carries bodies and shots; what you see is built over it, below.
  collidersOnly(b, () => {
    blockMesh(b, 'floor', slabGeometry(COIL_PLAN, COIL_PIT, 0.38));
    blockMesh(b, 'ceiling', slabGeometry(COIL_PLAN, COIL_ROOF + 0.3, 0.3));
    blockWalls(b, COIL_PLAN, COIL_PIT - 0.04, COIL_ROOF, [
      // The gallery supplies the jambs, shutter and lintel on this shared edge.
      { edge: 2, along: COIL_ENTRY[2] + 20, width: 6.28, bottom: GALLERY_FLOOR - 0.02, top: GALLERY_ROOF },
      { edge: 11, along: JACKET_ENTRY[0] - 53, width: 4.8, bottom: COIL_TOP, top: COIL_TOP + 3.0 },
    ]);
    for (const [plan, y] of [[LOW_WALK, GALLERY_FLOOR], [WEST_TURN, HALL_FLOOR],
      [MIDDLE_WALK, VALVE_LANDING], [HIGH_WALK, COIL_TOP]] as const) blockMesh(b, 'floor', slabGeometry(plan, y, 0.28));
    for (const { low, high, width } of [SOUTH_FLIGHT, WEST_FLIGHT, HIGH_FLIGHT]) blockIncline(b, low, high, width);
    recoveryRamp(b, EAST_RECOVERY);
    recoveryRamp(b, SOUTH_RECOVERY);
    // A low coil foundation breaks up fire across the sump, clear of both ways out.
    blockMesh(b, 'cover', slabGeometry(SUMP, COIL_PIT + SUMP_HEIGHT, SUMP_HEIGHT));
    const [vx, , vz] = DRAIN_WHEEL, [mx, mz] = DRAIN_MAIN, pipeZ = vz + HAND_VALVE.behind, y = COIL_PIT, drainRun = COIL_ROOF - COIL_PIT - 0.18, [cx, cy, cz] = DROP_COOLANT;
    blockMesh(b, 'main', new CylinderGeometry(0.43, 0.43, drainRun, 12).translate(mx, COIL_PIT + drainRun / 2 + 0.16, mz));
    // The valve with its frame, the run to it from the main's foot, and the glass riser beyond.
    blockBox(b, 'interactive', [vx - 0.78, y, vz + 0.085], [vx + 0.78, y + 1.15, vz + 0.74]);
    blockBox(b, 'interactive', [vx - 0.2, y + 1.15, vz + 0.24], [vx + 0.2, y + 1.92, vz + 0.68]);
    blockBox(b, 'main', [mx - 0.26, y, pipeZ - 0.24], [vx - 0.78, y + 0.98, pipeZ + 0.24]);
    blockBox(b, 'main', [mx - 0.26, y, pipeZ + 0.24], [mx + 0.26, y + 0.98, mz - 0.4]);
    blockBox(b, 'main', [vx + 0.78, y, pipeZ - 0.34], [DRAIN_GLASS.x + 0.34, DRAIN_GLASS.y1 + 0.3, pipeZ + 0.34]);
    blockBox(b, 'interactive', [cx - 0.47, cy - 0.29, -20.04], [cx + 0.47, cy, cz + 0.48]);
  });
  const [x, , z] = JACKET_ENTRY;
  b.data.doors.push({
    id: JACKET_SILL, axis: 'x', pos: [x, COIL_TOP + 1.5, z], size: [4.8, 3, 0.29], openOn: JACKET_OPEN, sight: true,
    leaf: laneDoor(4.8, 3, 0.29),
  });
  RACKS.forEach(({ plan, bottom, hanger: [hx, hz] }, i) => {
    // The blockout's prism still stops shots and bodies. What you see grows round it (src/render/coil-ice.ts).
    b.physics.addStaticTrimesh(slabGeometry(plan, COIL_ROOF - 0.01, COIL_ROOF - bottom - 0.01));
    b.live(coilIce({ plan, bottom, top: RACK_TOPS[i]!, seed: i + 3, clear: { x: hx, z: hz, r: 1.05 } }), [plan[0][0], COIL_PIT + 1, plan[0][1]]);
  });
  b.data.canisters.push(DROP_COOLANT);
  const [lx, ly, lz] = LANDING_END;
  b.data.pickups.push({ kind: 'cells', pos: [lx + 1, ly + 0.28, lz - 0.4], amount: 20 }, { kind: 'health', pos: [58.4, COIL_PIT + 0.28, -26.4], amount: 25 });
  buildDrainGlass(b);

  // By hand: at the doors its walls reach into its neighbours' zone boxes.
  b.claim(COIL_VAULT, () => {
    buildShadowShell(b);
    bySector(b, false, () => {
      buildWalls(b); buildWallLights(b); buildDome(b); buildRingMain(b); buildRackGear(b); buildFallenIce(b);
    });
    bySector(b, true, () => {
      buildFloors(b); buildDecks(b); buildRails(b); buildValveStand(b); buildDrain(b); buildPitMains(b); buildSump(b); buildSkid(b);
    });
    buildFloorIce(b);
    lightCoilVault(b); buildFrostFall(b);
  });
}

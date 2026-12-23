// Level 1 — WAKE CYCLE: puts the rooms together. Geometry: podbay.ts, thaw.ts, atrium.ts, meddeck.ts, cold-room.ts. Its story
// beats are in ./script.ts. Each room is drawn only while you can see into it: whatever a room adds goes inside its `claim`.
import { at } from '../../render/models';
import { type LevelBuilder, type V3 } from '../../game/level';
import type { EmitterDef } from '../../audio/emitters';
import { buildPodBay } from './podbay';
import { buildMedDeck } from './meddeck';
import { SPIRE } from '../shared/spire-shaft';
export { SPIRE } from '../shared/spire-shaft';
import { buildAtrium, dressAtrium } from './atrium';
import { buildColdRoom, dressColdRoom } from './cold-room';
import { buildLiftShaft, dressLiftDoor } from './spire-room';
import { buildThaw, dressThaw } from './thaw';

export function buildLevel1(b: LevelBuilder) {
  const D = b.data;
  b.localDoorFrames = true;
  b.cell = 0; // the rooms do the culling: the grid's x = 0 line would only cut each of them down the middle, for twice the draws
  b.claim('A', () => buildPodBay(b)); // the nave, your pod and your family's, the stacks through the glass, the S1 hatch
  b.claim('B', () => buildThaw(b));
  b.claim('C', () => buildAtrium(b));
  b.claim('D', () => buildMedDeck(b));
  b.claim('E', () => buildColdRoom(b));
  // ---------------- G. SPIRE LIFT ----------------
  D.zones.push({ id: 'G', name: 'SPIRE LIFT', min: [-3, SPIRE.y0, -108], max: [3, SPIRE.top, SPIRE.south], reverb: 'corridor', fog: 0x131e22, fogDensity: 0.026, checkpoint: [0, SPIRE.y0, -104], yaw: 0, sees: ['C@dCG', 'B@dB'], exposure: 1.05, sky: 0xa8b4d3, ground: 0x14161f, amb: 0.42 });
  b.claim('G', () => buildLiftShaft(b));
  // The whole car floor inside the gate line (the gate is at -102.5).
  D.triggers.push({ id: 'exit', min: [-2.6, SPIRE.y0 - 0.3, -107.6], max: [2.6, SPIRE.y0 + 5, -102.85], once: true });
  // what was lived and worked in
  b.claim('B', () => dressThaw(b));
  b.claim('C', () => { dressAtrium(b); dressLiftDoor(b); });
  b.claim('E', () => dressColdRoom(b));

  // ---------------- SOUNDSCAPE: what each space sounds like up close ----------------
  const snd = (kind: EmitterDef['kind'], ...ps: V3[]) => { for (const pos of ps) D.sounds.push({ kind, pos }); };
  snd('spark', [0.3, 4.15, -52], [-2.2, 3.3, -48.5]);              // the dead batten's torn feed + a split conduit
  snd('steam', [2.1, 4.0, -38.5]);                                // leaking pipe over the pit
  snd('drip', [-1.5, -3.4, -41], [1.2, -3.4, -38.6]);             // water pooling in the trench
  snd('fan', [0, 4.4, -26.5], [0, 4.4, -58.5]);
  snd('core', [0, 4, -81]);                                        // the AI's core: you hear it across the hall
  snd('transformer', [-19.5, 1.5, -66], [19.5, 1.5, -96]);
  snd('fan', [-19.8, 9, -75], [19.8, 9, -88], [0, 13.5, -66], [0, 13.5, -96]);
  snd('steam', [19.5, 12, -70]);
  snd('ice', [34, 3, -81], [30, 6, -88], [38, 6, -73]);           // the cold storage groans as it contracts
  snd('fan', [21.2, 8.5, -80], [46.8, 8.5, -74], [34, 9.8, -94]);
  snd('steam', [46.6, 1.2, -69.5], [22.6, 6, -89.5]);               // coolant venting
  snd('transformer', [0, SPIRE.top - 1.5, -105]); // the hoist motor up in the cap

  // a couple of supply pickups along the critical path
  D.pickups.push({ kind: 'cells', pos: [0, 0.5, -62.5], amount: 40 }, { kind: 'health', pos: [-18.5, 6.5, -95], amount: 25 }, { kind: 'cells', pos: [18.5, 6.5, -66], amount: 60 }, { kind: 'overcharge', pos: [0, 6.5, -99.5] });
  b.gatherGlows();
}


import { craneWalk } from './crane-walk';
import { freightShaft } from './freight-shaft';
import { dispatchTunnel } from './dispatch-tunnel';
import { lastBay } from './last-bay';
import { repairLine } from './repair-line';
import { toolCrib } from './tool-crib';
import { terraceColliders } from './crib-terrace';
import { ingotGallery } from './ingot-gallery';
import { controlRoom } from './control-room';
import { bendRadius, bendStart, returnX } from './quench-plant';
import { quenchChannel } from './quench-channel';
import { mouthFloor, mouthHole, MOUTH_FOOT, MOUTH_SPANS, quenchMouth } from './quench-mouth';
import { THROAT } from '../shared/main-bore';
import { loaderBay } from './casting-ports';
import { titanDock } from './titan-dock';
import { castingSurfaces } from './casting-surfaces';
import { collidersOnly } from '../kit/paint';
import { castingHall } from './casting-hall';
import type { Opening } from '../kit/run';
import { T } from '../../tuning';
import { BoxGeometry, CylinderGeometry } from 'three';
import type { LevelBuilder, V3 } from '../../game/level';
import { blockBox, blockMesh, type Outline } from '../shared/blockout';
import { startButton } from '../shared/start-button';
import { between, railing, sweep } from '../shared/blockout-round';
import { floor } from './floor';
import { entry } from './entry';
import * as L from './layout';
import { ceiling, passage, slab, strip, walls, zone } from './shell';

function approach(b: LevelBuilder) {
  zone(b, 'channel', 'QUENCH CHANNEL', L.plan(L.channel), MOUTH_FOOT, 10, L.start, Math.PI + 0.25, ['control', 'cast', 'gallery', 'tunnel'], () => {
    collidersOnly(b, () => {
      passage(b, L.channel, (r) => L.datum(r) + 8, -3.3, true, MOUTH_SPANS);
      slab(b, mouthFloor, L.MOUTH.y, 'floor', 0.3, [mouthHole(THROAT)]);
      blockBox(b, 'wall', [-1, 5.6, -9.69], [3, 10, -9.6]);
      for (let z = -38; z < -33.6; z += 0.4) blockBox(b, 'cover', [-2.5, 2, z], [9.5, 2.08, z + 0.1]);
      const [x, y, z] = L.pipeCollar;
      blockMesh(b, 'main', between([-4, y, z], [x + bendStart, y, z], 0.5));
      blockMesh(b, 'main', between([x + bendStart, y, z], [x + returnX, y + bendRadius, z], 0.5));
      blockMesh(b, 'main', between([x + returnX, y + bendRadius, z], [x + returnX, 6, z], 0.5));
      blockMesh(b, 'interactive', between([x - 0.5, y, z], [x + 0.5, y, z], 0.75), false);
    });
    quenchChannel(b);
    quenchMouth(b);
  });
  zone(
    b,
    'control',
    'CONTROL ROOM',
    L.control,
    2,
    5.6,
    [-2, 2, -6],
    1.5,
    ['cast', 'channel', 'gallery', 'lift', 'loader', 'crib', 'repair', 'tunnel'],
    () => {
      let gaps: Opening[] = [];
      collidersOnly(b, () => {
        slab(b, L.control, 2);
        ceiling(b, L.control, 5.6);
        gaps = walls(b, L.control, 2, 5.6, [[L.stock, 2, 5.6], [L.intake, 2, 5.6]], 'control');
      });
      controlRoom(b, gaps);
    },
  );
  // Both routes out can give a long view of the plant. Keep both adjoining
  // rooms resident and trim the distant rooms to the two actual openings.
  const galleryViews = ['control', 'crib'];
  for (const [id, edge, height] of [['stock-mouth', L.stock, 3.6], ['booth-mouth', L.booth, 3.8]] as const) {
    const [[x, z], [end]] = edge;
    b.data.openings.push({ id, axis: 'x', pos: [(x + end) / 2, 2 + height / 2, z], size: [end - x, height, 0.3] });
    // The quench channel opens only into Control. Including the Crib mouth
    // too disables per-cell trimming for the entire channel between both doors.
    if (id === 'stock-mouth') galleryViews.push('channel@' + id);
    for (const room of ['cast', 'lift', 'loader', 'tunnel']) galleryViews.push(room + '@' + id);
  }
  zone(b, 'gallery', 'INGOT GALLERY', L.gallery, -3, 14, [-10, 2, 11], 1.72, galleryViews, () => {
    let gaps: Opening[] = [];
    collidersOnly(b, () => {
      slab(b, L.gallery, 2, 'floor', 5.25, [L.plan(L.trench)]);
      strip(b, L.trench, -3.3);
      ceiling(b, L.gallery, 14);
      gaps = walls(b, L.gallery, 2, 14, [
        [L.stock, 2, 5.6],
        [L.booth, 2, 5.8],
      ]);
      for (let a = -19; a <= 19; a += 4) {
        const [x, z] = L.ingot(a, 77);
        blockMesh(b, 'cover', new BoxGeometry(1.6, 7, 2.4).rotateY((a * Math.PI) / 180).translate(x, 5.5, z));
      }
      // The booth frames the only exit.
      blockBox(b, 'main', [-75, 2, 16.4], [-72, 5, 16.8]);
      blockBox(b, 'main', [-75, 5, 10.7], [-63, 5.35, 16.8]);
      blockBox(b, 'interactive', [-63.8, 4.35, 10.8], [-63.3, 4.98, 16.4]);
    });
    ingotGallery(b, gaps);
  });
  zone(b, 'crib', 'TOOL CRIB', L.crib, 0, 6, [-69, 2, 9], 0, ['gallery', 'cast', 'control', 'repair', 'lift', 'loader', 'tunnel'], () => {
    let gaps: Opening[] = [], surface!: ReturnType<typeof strip>;
    collidersOnly(b, () => {
      terraceColliders(b);
      gaps = walls(b, L.crib, 0, 6, [
        [L.booth, 2, 5.8],
        [L.issue, 0, 4],
      ]);
      ceiling(b, L.crib, 6);
      surface = strip(b, L.cribSlope, -0.3);
      for (const x of [-71, -67]) blockBox(b, 'interactive', [x - 0.15, 2, 8.3], [x + 0.15, 5.2, 8.6]);
    });
    toolCrib(b, gaps, surface);
  });
}

function casting(b: LevelBuilder) {
  zone(
    b,
    'cast',
    'CASTING FLOOR',
    L.castPlan,
    -3,
    28,
    [-69, 0, -3],
    -0.6,
    ['control', 'crib', 'repair', 'lift', 'loader', 'tunnel', 'gallery', 'channel'],
    () => {
      let openings: Opening[] = [];
      const surfaces: ReturnType<typeof strip>[] = [];
      const rails: V3[][] = [];
      collidersOnly(b, () => {
        slab(b, L.shell, 0, 'floor', 3.3, [L.plan(L.pit)]);
        surfaces.push(strip(b, L.pit, -3.35));
        ceiling(b, L.shell, 28);
        openings = walls(
          b,
          L.shell,
          0,
          28,
          [
            [L.issue, 0, 4],
            ...L.shell.slice(12,19).map((a,i): [Outline,number,number] => [[a,L.shell[13+i]],2,22]),
            [L.blue, 0, 5],
            [L.returning, 0, 4],
            [L.loader, 0, 10],
            [L.gate, 0, 12],
          ],
          'hall',
        );
        for (const [a, c] of L.walks) {
          const edge = [...L.angles(a - 9, a), ...L.angles(a, c).slice(1), ...L.angles(c, c + 9).slice(1)];
          surfaces.push(strip(
            b,
            edge.map((t) => ({ left: L.hall(t, 4), right: L.hall(t, 0.1), y: 2 * Math.min(1, (t - a + 9) / 9, (c + 9 - t) / 9) })),
            -0.1,
          ));
          rails.push(
            L.angles(a, c).map((t) => L.feet(L.hall(t, 3.94), 2)),
          );
          railing(b, rails[rails.length-1], {parapet:0});
        }
        for (const [a, c] of L.decks) {
          const edge = L.angles(a, c);
          surfaces.push(strip(
            b,
            edge.map((t) => ({ left: L.hall(t, 5), right: L.hall(t, 0.1), y: 6 })),
            5.64,
            'stair',
            true,
          ));
          rails.push(
            edge.map((t) => L.feet(L.hall(t, 4.95), 6)),
          );
          railing(b, rails[rails.length-1], {parapet:0});
        }
        blockMesh(b, 'main', new CylinderGeometry(9, 9, 2.6, 48).translate(-52, 1.3, -30));
        for (let a = 0; a < 12; a++)
          blockMesh(b, 'cover', new CylinderGeometry(1.3, 1.5, 1.3, 12).translate(0, 0.65, 0).translate(...L.mouldAt(a)));
        blockMesh(b, 'cover', new CylinderGeometry(3.8, 2.6, 6, 16).rotateX(0.76).translate(-58.15, 13, -30));
        blockMesh(b, 'drum', between(L.pour, [-58.15, 13, -27.6], 0.53));
        for (const x of [-62.35, -53.95]) blockMesh(b, 'main', between([x, 13, -30], [x, 21, -30], 0.21));
      });
      const firstPad = b.data.lamps.length;
      for (const [from, to] of L.pads) b.gravLift(from, to);
      for (const lamp of b.data.lamps.slice(firstPad)) lamp.dist = 2.2;
      castingHall(b, openings);
      craneWalk(b);
      castingSurfaces(b,surfaces,rails);
    },
  );
  zone(b, 'loader', 'LOADER BAY', L.bay, 0, 10, [-57, 0, -71], Math.PI, ['cast', 'control', 'lift', 'tunnel', 'crib', 'repair', 'gallery'], () => {
    collidersOnly(b,()=>{
    slab(b, L.bay, 0);
    ceiling(b, L.bay, 10);
    walls(b, L.bay, 0, 10, [[L.loader, 0, 10]]);
    });
    loaderBay(b);
    // Towers, cabinets and the head fill the back of the bay from wall to wall: one plain block to walk into.
    b.physics_box([L.DOCK.at[0], 4.5, L.DOCK.at[2] + 1.22], [6.95, 4.5, 1.22]);
    titanDock(b);
  });
  zone(b, 'lift', 'FREIGHT LIFT', L.lift, 0, L.FREIGHT.roof, [-32, 0, -70], 2.7, ['cast', 'loader', 'control', 'repair', 'crib', 'gallery', 'tunnel'], () => {
    let gaps: Opening[] = [];
    collidersOnly(b, () => {
      slab(b, L.lift, 0);
      ceiling(b, L.lift, L.FREIGHT.roof);
      gaps = walls(b, L.lift, 0, L.FREIGHT.roof, [[L.gate, 0, 12]]);
      slab(b, [...L.angles(146, 444).map((t) => L.polar(-31.5, -70.5, 5.6, t))], 0.08, 'stair', 0.14);
      for (const x of [-35.5,-27.5]) blockBox(b, 'cover', [x-.15,0,-78.5], [x+.15,L.FREIGHT.roof,-77.5]);
      blockBox(b, 'interactive', [-37, 0, -76], [-36, 4, -75]);
    });
    freightShaft(b, gaps);
    const [x, y, z] = L.FREIGHT.pedestal;
    b.handGear(startButton(L.FREIGHT.signal, { x, y, z, yaw: L.FREIGHT.yaw }, { at: [0, 1.1, 0.06], tilt: Math.PI / 2 }));
  });
}

function repair(b: LevelBuilder) {
  const first = L.line[0],
    last = L.line.at(-1)!;
  const entry: Outline = [...L.blue, first.left, first.right];
  const end: Outline = [last.left, ...L.bayEntry, last.right];
  const outline = L.repairOutline;
  zone(b, 'repair', 'REPAIR LINE', outline, -3, 13, [-97, 0, -32], 0.4, ['cast', 'last', 'tunnel', 'crib', 'control', 'lift', 'loader'], () => {
    let gaps: Opening[] = [];
    const surfaces: ReturnType<typeof strip>[] = [];
    collidersOnly(b, () => {
      gaps = walls(
        b,
        outline,
        -3,
        13,
        [
          [L.blue, 0, 5],
          [L.bayEntry, -3, 4],
        ],
        'line',
      );
      slab(b, L.recess, -2.2, 'tank');
      ceiling(b, L.recess, 1.6);
      const blind = L.recess.slice(-3).concat([L.slot[0]]);
      for (let i = 1; i < blind.length; i++) {
        const [x, z] = blind[i - 1],
          [u, v] = blind[i];
        blockMesh(
          b,
          'tank',
          new BoxGeometry(Math.hypot(u - x, v - z) + 0.05, 3.8, 0.12)
            .rotateY(-Math.atan2(v - z, u - x))
            .translate((u + x) / 2, -0.3, (v + z) / 2),
        );
      }
      slab(b, entry, 0);
      slab(b, end, -3);
      slab(b, L.loft, 3, 'stair');
      blockMesh(b, 'amberCard', between(L.feet(L.bayEntry[0], 4.2), L.feet(L.bayEntry[1], 4.2), 0.3));
      ceiling(b, outline, 13);
      surfaces.push(strip(b, L.line, -3.3));
      surfaces.push(strip(b, L.store, -3.08, 'stair'));
      for (let a = 174; a < 215; a += 8) {
        // Clear the climbing capsule as it crosses the hanging load's underside.
        const reach = (a - 174) % 16 === 0 ? 57.5 : 58;
        blockMesh(b, 'main', sweep({ x: -50, z: -58 }, { inner: 54, outer: reach, from: a - 3, to: a + 3, y0: 8, y1: 8, thick: 4.6 }));
        blockMesh(b, 'cover', between(L.feet(L.repair(a, 56), 8), L.feet(L.repair(a, 56), 13), 0.18));
        blockMesh(b, 'cover', between(L.feet(L.repair(a, 51), 2), L.feet(L.repair(a, 51), 13), 0.25));
        blockMesh(b, 'cover', between(L.feet(L.repair(a, T.foundry.hookRadius), 7), L.feet(L.repair(a, T.foundry.hookRadius), 13), 0.12));
        // Paired fingers on a pattern base, kept against the outside wall.
        const r = 58 + L.widthAt(a) - 1.6;
        blockMesh(b, 'drum', new BoxGeometry(2, 1, 3).rotateY((-a * Math.PI) / 180).translate(...L.feet(L.repair(a, r), 3.5)));
        for (const delta of [-0.8, 0.8])
          blockMesh(b, 'cover', between(L.feet(L.repair(a + delta, r), 4), L.feet(L.repair(a + delta, r - 0.65), 6.2), 0.38));
      }
    });
    repairLine(b, gaps, surfaces, entry, end);
  });
  zone(b, 'last', 'LAST BAY', L.last, -3, 7, [-72, -3, -111], -2, ['repair', 'tunnel'], () => {
    let gaps: Opening[] = [];
    collidersOnly(b, () => {
      slab(b, L.last, -3);
      ceiling(b, L.last, 7);
      gaps = walls(b, L.last, -3, 7, [
        [L.bayEntry, -3, 4],
        [L.exit, -3, 1],
      ]);
      blockMesh(b, 'main', new CylinderGeometry(3.6, 3.6, 1, 16).translate(-64, 4, -117));
    });
    lastBay(b, gaps);
  });
  // Two bends hide either end of the tunnel from most of it. Each mouth stands askew, so its opening
  // is a wider square-on one: just inside the head, and just outside the foot, across the way to the Repair Line's door.
  b.data.openings.push({ id: 'tunnel-head', axis: 'x', pos: [-74.7, 1.7, -57.9], size: [5.6, 5, 0.3], askew: true }, { id: 'tunnel-foot', axis: 'z', pos: [-60.3, -0.8, -110], size: [0.3, 5, 9.6], askew: true });
  zone(
    b,
    'tunnel',
    'DISPATCH TUNNEL',
    L.plan(L.tunnel),
    -6,
    4,
    [-55, -4.5, -104],
    -2,
    ['last', 'repair@tunnel-foot', ...['cast', 'loader', 'lift', 'repair', 'crib', 'gallery', 'channel', 'control'].map((room) => room + '@tunnel-head')],
    () => {
      collidersOnly(b, () => passage(b, L.tunnel, (r) => r.y + 4, -6.25));
      const [dx, dy, dz] = L.cradleHalf;
      for (const [x, y, z] of L.cradles)
        b.physics_box([x, y + dy, z], [dx, dy, dz]);
      for (const { at: [x, y, z] } of L.cases) b.physics_box([x, y + L.casesHalf[1], z], L.casesHalf);
      b.physics_box([L.tugAt[0], L.tugAt[1] + L.tugHalf[1], L.tugAt[2]], L.tugHalf);
      dispatchTunnel(b);
    },
  );
}
export function build(b: LevelBuilder) {
  b.reinforce({
    doors: false, budget: T.foundry.squadBudget, cooldown: T.foundry.squadCooldown,
    squads: [
      { units: ['crawler', 'crawler'], weight: T.foundry.crawlerWeight },
      { units: ['bulwark', 'crawler', 'crawler'] },
      { units: ['strider', 'crawler', 'crawler'] },
    ],
  });
  b.data.start = L.start;
  b.data.startYaw = Math.PI + 0.25;
  approach(b);
  entry(b);
  casting(b);
  floor(b);
  repair(b);
}

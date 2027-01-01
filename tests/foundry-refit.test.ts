import { clearFooting } from '../src/levels/hydroponics/ground-navigation';
import { ring } from '../src/levels/foundry-refit/pursuit';
import { it, expect } from 'vitest';
import { CatmullRomCurve3, Mesh, Vector3 } from 'three';
import { walk, type Point } from '../src/dev/playtest';
import { LevelBuilder, insidePoly, JUMP_HEADROOM } from '../src/game/level';
import { Physics, Q_MOVE_PLAYER, Q_WORLD } from '../src/game/physics';
import { loftPosts } from '../src/levels/foundry-refit/patterns';
import { foundryRefit } from '../src/levels/foundry-refit';
import * as L from '../src/levels/foundry-refit/layout';
import config from '../src/levels/foundry-refit/playtest.json';
import { lone } from './lone-player';
import { T } from '../src/tuning';

it('keeps both triangles of each curved tread facing the same way, even at flared ends', () => {
  const turn = ([x, z]: L.Point, [u, v]: L.Point, [a, b]: L.Point) => (u - x) * (b - z) - (v - z) * (a - x);
  for (const [name, path] of Object.entries({
    channel: L.channel,
    tunnel: L.tunnel,
    store: L.store,
    line: L.line,
    pit: L.pit,
    trench: L.trench,
    crib: L.cribSlope,
  })) {
    const sign = Math.sign(turn(path[0].left, path[1].left, path[0].right));
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i];
      const corners = [a.left, b.left, b.right, a.right];
      for (let j = 0; j < 4; j++)
        expect(turn(corners[j], corners[(j + 1) % 4], corners[(j + 2) % 4]) * sign, name + ' ' + i).toBeGreaterThan(0);
    }
  }
});

it('holds heat squads from the first stair through the track and cab while leaving the decks live', () => {
  for (const key of ['crane-stairs', 'crane-track', 'crane-west-1', 'crane-west-2', 'crane-west-3', 'crane-west-4', 'crane-beam-west'] as const)
    for (const [x,y,z] of config.routes[key].slice(key === 'crane-stairs' ? 1 : 0))
      expect(L.onCrane({ x,y,z }), key + ' ' + [x,y,z]).toBe(true);
  expect(L.onCrane(new Vector3(...L.cabSwitch))).toBe(true);
  for (const [base, deck] of L.pads) for (const pos of [base, deck])
    expect(L.onCrane(new Vector3(...pos))).toBe(false);
});

it('keeps the views, overhead clearance and continuous routes from the riser to the lift', async () => {
  const physics = new Physics();
  await physics.init();
  try {
    const b = new LevelBuilder(physics);
    foundryRefit.build(b);
    expect(b.materialNames().filter(name => name.startsWith('blockout-'))).toEqual([]);
    expect(b.data.reinforce).toMatchObject({ doors: false, budget: 5, cooldown: 44 });
    expect(b.data.squadPorts.map(p => p.zones?.join() + '/' + p.kind).sort()).toEqual([
      'cast/gate', 'cast/vent', 'cast/vent', 'gallery/vent', 'gallery/vent', 'repair/vent', 'repair/vent',
    ]);
    physics.step();
    for (const path of L.galleryPaths) {
      for (let i = 1; i < path.length; i++) {
        const a = new Vector3(...path[i - 1]), c = new Vector3(...path[i]);
        expect(clearFooting(physics, a, c) && clearFooting(physics, c, a), path.slice(i - 1, i + 1).join()).toBe(true);
      }
    }
    // The whole four-metre approach to the booth stays clear at buffer height.
    for (let x = -70.98; x < -67; x += 0.08) {
      expect(physics.ray(new Vector3(x, 2.42, 15), new Vector3(0, 0, -1), 3.9, Q_WORLD), String(x)).toBeNull();
    }
    // At both end trucks a standing runner must fit under the bridge.
    for (const angle of [0, 180]) for (const offset of [-4,-2,0,2,4]) {
      const foot = new Vector3(...L.feet(L.wheel(angle + offset, 30.725), 18.42));
      expect(physics.ray(foot, new Vector3(0,1,0), 2.3, Q_WORLD)).toBeNull();
    }
    expect(b.data.ladders.filter(l => l.top.y === 23.1).map(l => l.base.y).sort()).toEqual([16,18.4,18.4]);
    const operator = new Vector3(-72.95,17.62,-28.67), door = new Vector3(-89,2,-30);
    for (const [a,c] of [[operator,door],[door,operator]]) {
      expect(physics.los(a,c)).toBe(false);
    }
    expect(physics.los(new Vector3(-70.8,17,-28.42),new Vector3(-69,17,-28.42))).toBe(false);
    expect(physics.los(new Vector3(-70.8,17,-28.42),new Vector3(-70.8,15,-28.42))).toBe(false);
    for (const [from, to] of L.views) {
      const eye = new Vector3(...from);
      eye.y += T.player.eye;
      expect(physics.los(eye, new Vector3(...to)), String(from)).toBe(true);
    }
    // The iron frames that border the pattern loft stop you, the two at its doorway included.
    const posts = loftPosts();
    expect(posts).toHaveLength(9);
    for (const { at: [x, , z], run } of posts) {
      const out = new Vector3().setFromMatrixColumn(run.matrix, 2), from = new Vector3(x, 4, z).addScaledVector(out, 1);
      const hit = physics.ray(from, out.clone().negate(), 0.8, Q_MOVE_PLAYER);
      expect(hit && from.distanceTo(hit.point), `${x}, ${z}`).toBeCloseTo(0.75, 1);
    }
    // Probe the full clear width in dispatch. The usual 18% samples there are inside freight.
    const { min, max } = L.ambush.clear;
    expect(Math.min(max[0] - min[0], max[2] - min[2])).toBeGreaterThanOrEqual(9);
    for (const i of [L.loading.first - 1, L.loading.last + 1]) {
      const { left, right, y } = L.tunnel[i];
      for (const t of [0.1, 0.5, 0.9]) {
        const eye = new Vector3(...L.feet(left, y + T.player.eye)).lerp(new Vector3(...L.feet(right, y + T.player.eye)), t);
        for (const [x, floor, z] of L.ambush.hides) {
          for (const dx of [-0.45, 0.45]) for (const dz of [-0.45, 0.45]) for (const h of [0.3, 2])
            expect(physics.los(eye, new Vector3(x + dx, floor + h, z + dz)), [i,t,x,z,dx,dz].join()).toBe(false);
        }
      }
    }
    for (const [i, { left, right, y }] of [...L.tunnel, ...L.channel].entries()) {
      for (const offset of [0.18, 0.5, 0.82]) {
        const point = new Vector3(...L.feet(left, y + 0.05)).lerp(new Vector3(...L.feet(right, y + 0.05)), offset);
        if (i >= L.loading.first && i <= L.loading.last) point.x = offset === 0.5 ? L.loading.x : offset < 0.5 ? min[0] : max[0];
        expect(physics.ray(point, new Vector3(0, 1, 0), JUMP_HEADROOM - 0.05, Q_WORLD), point.toArray().join()).toBeNull();
      }
    }
    const { body } = lone(physics);
    const r = config.routes;
    for (const [stock, repair] of [
      [r.trench, r.low],
      [r.racks, r.store],
    ]) {
      const path = [
        ...r['channel-control'],
        ...r['control-stock'],
        ...stock,
        ...r.crib,
        ...r.ring.slice(0, 7),
        ...r['blue-link'],
        ...r.blue,
        ...repair,
        ...r.bay.slice(0, 2),
        ...r.tunnel,
        ...r.lift,
      ] as Point[];
      body.place(new Vector3(...L.start));
      const result = walk(body, path);
      expect(result, JSON.stringify(result)).toMatchObject({ ok: true });
    }
  } finally {
    physics.world.free();
  }
});

it('draws the rooms visible from routes and across the floors, including oblique window views', async () => {
  const physics = new Physics();
  await physics.init();
  try {
    const b = new LevelBuilder(physics);
    foundryRefit.build(b);
    physics.step();
    const zones = b.data.zones;
    const at = ({ x, y, z }: Vector3) =>
      zones.find(
        (r) =>
          x >= r.min[0] &&
          x <= r.max[0] &&
          y >= r.min[1] &&
          y <= r.max[1] &&
          z >= r.min[2] &&
          z <= r.max[2] &&
          (!r.plan || insidePoly(r.plan, x, z)),
      );
    const missing = new Set<string>();
    const dirs = Array.from({ length: 1500 }, (_, i) => {
      const y = 0.5 - (i + 0.5) / 1500,
        r = Math.sqrt(1 - y * y),
        a = i * 2.39996;
      return new Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    });
    function sample(eye: Vector3) {
      eye.y += T.player.eye;
      const home = at(eye);
      if (!home) return;
      for (const d of dirs) {
        const h = physics.ray(eye, d, 160, Q_WORLD);
        if (!h) continue;
        const t = at(h.point.addScaledVector(d, -0.4));
        if (t && t !== home && !home.sees?.some(view => {
          const [room, opening] = view.split('@');
          if (room !== t.id) return false;
          if (!opening) return true;
          const way = b.data.openings.find(o => o.id === opening)!;
          const across = way.axis === 'x', side = across ? 'x' : 'z', on = across ? 0 : 2;
          const distance = across ? (way.pos[2] - eye.z) / d.z : (way.pos[0] - eye.x) / d.x;
          return distance >= 0 && distance < h.dist &&
            Math.abs(eye[side] + d[side] * distance - way.pos[on]) < way.size[on] / 2 + 0.4 &&
            Math.abs(eye.y + d.y * distance - way.pos[1]) < way.size[1] / 2 + 0.4;
        })) missing.add(home.id + '>' + t.id);
      }
    }
    for (const pts of Object.values(config.routes))
      for (let i = 1; i < pts.length; i++)
        for (let k = 0; k < 1; k += 0.34) sample(new Vector3().fromArray(pts[i - 1]).lerp(new Vector3().fromArray(pts[i]), k));
    for (const room of zones)
      for (let x = room.min[0] + 1; x < room.max[0]; x += 3)
        for (let z = room.min[2] + 1; z < room.max[2]; z += 3) {
          const floor = physics.ray(new Vector3(x, Math.min(room.max[1] - 0.1, 9), z), new Vector3(0, -1, 0), 16, Q_WORLD);
          if (floor && at(floor.point.clone().addScalar(0.01)) === room) sample(floor.point);
        }
    expect([...missing].sort()).toEqual([]);
  } finally {
    physics.world.free();
  }
});

it('keeps the full width of the loader clear on every approach and stops a charge at either edge', () => {
  const centre = ring.centre;
  let nearest = Infinity,
    furthest = 0,
    worst = 0;
  for (let a = 0; a < 360; a += 10) {
    const start = new Vector3(...L.feet(L.wheel(a, 21)));
    for (let b = 0; b < 360; b += 10) {
      const dir = new Vector3(...L.feet(L.wheel(b, 1))).sub(centre).multiplyScalar(0.2);
      const pos = start.clone();
      for (let i = 0; i < 99; i++) {
        ring.limit(pos, dir);
        pos.add(dir);
      }
      nearest = Math.min(nearest, pos.distanceTo(centre));
      furthest = Math.max(furthest, pos.distanceTo(centre));
    }
    for (const goal of [
      ...L.pads.slice(0, 3).map((pair) => pair[1]),
      ...L.walks.map(([a, b]) => L.feet(L.hall((a + b) / 2, 1), 2)),
      L.feet(L.wheel(90, 10), -3),
    ]) {
      const pos = start.clone(),
        target = new Vector3(...goal).setY(0);
      for (let i = 0; i < 450; i++) {
        const step = ring.pursuit(pos, target).clampLength(0, 0.2);
        ring.limit(pos, step);
        pos.add(step);
        nearest = Math.min(nearest, pos.distanceTo(centre));
        furthest = Math.max(furthest, pos.distanceTo(centre));
      }
      worst = Math.max(worst, pos.distanceTo(target));
    }
  }
  expect(nearest).toBeGreaterThan(13.5 + 2);
  expect(furthest).toBeLessThan(33 - 4 - 2);
  expect(worst).toBeLessThan(11.8);
});

it('puts an aid or ammo stop within two seconds of any point on the fighting ring', () => {
  const supplies = L.stores.map(({ at }) => new Vector3(...at)).filter(({ y }) => y === 0);
  for (let a = 0; a < 360; a += 2)
    for (const r of [16, 21, 26]) {
      const pos = new Vector3(...L.feet(L.wheel(a, r)));
      expect(Math.min(...supplies.map((s) => pos.distanceTo(s)))).toBeLessThan(T.player.speed * 2);
    }
});

it('stages the channel ambush, covers both branches and puts cells within reach on either approach', async () => {
  const physics = new Physics();
  await physics.init();
  try {
    const b = new LevelBuilder(physics);
    foundryRefit.build(b);
    const wave = (id: string) => b.data.waves.find(w => w.id === id)!.waves.flat();
    expect(wave('channel').filter(s => s.hang)).toHaveLength(2);
    // The broken plates are dressing. Test the drawn geometry, which a collision walk misses.
    const lid = b.data.live.find(item => item.object.name === 'Broken quench ice')!.object as Mesh;
    const vertices = lid.geometry.getAttribute('position');
    let lane = Infinity, spawn = Infinity;
    const crewSpots = wave('channel');
    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i), z = vertices.getZ(i);
      const j = L.channel.findIndex(r => r.left[1] >= z);
      const a = L.channel[j - 1], c = L.channel[j];
      const t = (z - a.left[1]) / (c.left[1] - a.left[1]);
      const centre = (r: L.Rib) => (r.left[0] + r.right[0]) / 2;
      lane = Math.min(lane, Math.abs(x - (centre(a) + t * (centre(c) - centre(a)))));
      for (const { pos } of crewSpots) spawn = Math.min(spawn, Math.hypot(x - pos[0], z - pos[2]));
    }
    expect(lane).toBeGreaterThan(1.8);
    expect(spawn).toBeGreaterThan(1.2);
    // The robots under the coolant pipe are the first you meet: nothing may stand between you and them.
    const [crew, ...later] = b.data.waves.find(w => w.id === 'channel')!.waves;
    for (const e of crew) expect(Math.hypot(e.pos[0] - L.pipeCollar[0], e.pos[2] - L.pipeCollar[2])).toBeLessThan(2);
    for (const e of later.flat()) expect(e.pos[2]).toBeGreaterThan(L.pipeCollar[2] + 10);
    const gallery = wave('gallery');
    expect(gallery.some(s => s.pos[1] < 0)).toBe(true);
    expect(gallery.some(s => s.pos[2] > 22)).toBe(true);
    expect(b.data.pickups.filter(p => p.kind.startsWith('card_')).map(p => p.kind)).toEqual(['card_amber']);
    const booth = b.data.pickups.find(p => p.kind === 'cells' && p.pos[0] === -68.5)!;
    for (const path of [config.routes.trench, config.routes.racks]) {
      const [x,y,z] = path.at(-1)!;
      expect(new Vector3(x,y+1,z).distanceTo(new Vector3(...booth.pos))).toBeLessThan(1.2);
    }
  } finally { physics.world.free(); }
});

it('keeps supplies finite and sends the loader crews around the ring and off the line', async () => {
  const physics = new Physics();
  await physics.init();
  try {
    const b = new LevelBuilder(physics);
    foundryRefit.build(b);
    const { waves, pickups } = b.data;
    const arena = waves.find(w=>w.id==='casting')!;
    expect(arena.waves.map(w=>w.length)).toEqual([4,5,5]);
    // Allow for the outstretched grab, the shield and another metre of open floor.
    const guard = arena.waves.flat().find(e => e.type === 'bulwark')!;
    const route = new CatmullRomCurve3(L.loaderRoute.map(p => new Vector3(...p)));
    const clearance = Math.min(...route.getPoints(500).map(p => p.distanceTo(new Vector3(...guard.pos))));
    expect(clearance).toBeGreaterThan(5);
    expect(arena.waves.flat().filter(e=>e.type==='strider'&&e.pos[1]===6)).toHaveLength(2);
    const hooks = waves.filter(w => w.id.startsWith('hooks'));
    expect(hooks).toHaveLength(2);
    for (const bank of hooks) {
      const drops = bank.waves.flat().filter(e => e.hang);
      expect(drops).toHaveLength(3);
      for (const { pos: [x, y, z] } of drops) {
        expect(Math.hypot(x + 50, z + 58)).toBeGreaterThan(59);
        expect(y).toBeGreaterThan(3);
      }
      expect(bank.waves.flat().every(e => e.hang || e.type === 'wasp')).toBe(true);
    }
    // The amber card is off the high lane, round a corner: neither lane passes it, and it is nowhere near the door it opens.
    const amber = new Vector3(...pickups.find(p=>p.kind==='card_amber')!.pos);
    for (const path of [config.routes.low, config.routes.store]) for (const [x, y, z] of path) expect(amber.distanceTo(new Vector3(x, y + 1, z))).toBeGreaterThan(7);
    expect(amber.distanceTo(new Vector3(...L.feet(L.bayEntry[0], -2)))).toBeGreaterThan(25);
    expect(waves.find(w => w.id === 'cache')!.trigger).toBe('cache_open');
    // Three on the way, one in the night shift's locker.
    expect(pickups.filter(p=>p.kind==='overcharge')).toHaveLength(4);
    expect(b.data.triggers.filter(({ id }) => id.startsWith('secret_'))).toHaveLength(foundryRefit.secrets);
    expect(pickups.filter(p=>p.kind==='health')).toHaveLength(5);
  } finally { physics.world.free(); }
});

it('keeps the crane on a level circular rail and the pour centred on a mould', () => {
  const radius = ([x,,z]: number[]) => Math.hypot(x+52,z+30);
  expect(L.rail.length).toBeGreaterThan(360);
  for (const point of L.rail) {
    expect(radius(point)).toBeCloseTo(32, 10);
    expect(point[1]).toBe(18.6);
  }
  const [west,east] = L.bridge;
  for (const end of L.bridge) {
    expect(L.rail).toContainEqual(end);
    expect(end[2]).toBeCloseTo(-30, 10);
  }
  expect((west[0]+east[0])/2).toBe(-52);
  expect((west[2]+east[2])/2).toBeCloseTo(-30, 10);
  const [x,,z] = L.mouldAt(6);
  expect(Math.hypot(x-L.pour[0],z-L.pour[2])).toBeLessThan(0.002);
});

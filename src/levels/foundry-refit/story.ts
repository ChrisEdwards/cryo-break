import { Vector3 } from 'three';
import { audio } from '../../audio';
import type { Game } from '../../game/game';
import { crane, type GuideHandle, type GuideLine, type Shot } from '../../game/guided';
import { T } from '../../tuning';
import type { Titan } from '../../game/titan';
import { lineCues } from '../shared/line-cues';
import { FREIGHT, bench } from './layout';
import { lines } from './lines';
import { crossing, freight, inspection } from './staging';

/** What the scene does as a line starts: how far the view leans in, and how many seconds into which recording the memory surfaces. */
export const SATELLITE_CUES: Record<string, { framing?: number; memory?: [clip: number, length: number] }> = {
  "I don't… Wait. I know this. I've had my hands inside one.": { memory: [1.65, 5.28] }, // after "Wait."
  'AEGIS. Satellites, built to stop missiles. They see the heat of a launch, and they ram it. I built them. All of them.': { framing: 0.64 },
  "But we're not a missile.": { framing: 1 },
  "…Why are they still running? It's been eleven years.": { framing: 0 },
};

/** From the cab's height, down to the floor in front of the freight door, with the crushed post beside it. */
const DOOR_SHOT: [Shot, Shot] = [
  { eye: { x: -73.5, y: 11, z: -23.5 }, at: { x: -88, y: 1.6, z: -30.4 } },
  { eye: { x: -77.6, y: 2.5, z: -26.2 }, at: { x: -89, y: 2.35, z: -30.2 } },
];

export function story(g: Game) {
  inspection(g);
  const loader = crossing(g),
    hoist = freight(g);
  const lens = new Vector3(-64.23, -1.32, -116.56);
  const cues = lineCues(g);
  let guide: GuideHandle | undefined,
    nextStep = 0,
    hushed = false;
  let ride = -1,
    fade = -1;
  let inspectionDistance = 0,
    framing = 0;
  let boarding: Vector3 | undefined;
  /** when the freight door may start up, once you are looking at it */
  let doorAt: number | undefined;
  let calm = 0, answeredSquad = false;
  const bay = bench(0).map((v, i) => v - (i ? 0 : 10.5));
  let fought = 0,
    told = false,
    froze = false,
    bared = false;
  const talk = (group: string, script: GuideLine[], valid?: () => boolean) => {
    for (const line of script) g.say(line.who, line.text, { priority: 'story', group, valid });
  };
  /** You can't see the freight door well from the cab's button, so the view goes down to it, and it waits for you to be there. */
  function showDoor() {
    const F = T.foundry;
    let shown = 0;
    doorAt = Infinity;
    guide = g.guided([-89, 2.5, -30], [{ ...lines.opened[0], after: F.doorLine }], {
      id: 'freight-door',
      maxHold: 12,
      camera: () => crane(...DOOR_SHOT, g.time.now - shown, F.doorCrane),
      onStart() {
        shown = g.time.now + T.guided.cutAfter;
        doorAt = shown + F.doorBeat;
      },
      onEnd: () => (doorAt = undefined),
    });
  }
  function reset() {
    guide?.cancel();
    cues.clear();
    g.dialogue.cut('notice');
    if (hushed) audio.setVacuum(0);
    hushed = false;
    ride = fade = -1;
    fought = 0;
    told = froze = bared = false;
    hoist(0);
    if (g.flags.has(FREIGHT.signal)) g.handGear.rearm(FREIGHT.signal); // back at the checkpoint, the lift waits for its button again
    g.restraint.release('exit');
    g.hud.fade(0);
  }
  return {
    reset,
    /** the freight door is about to be shown opening: not yet */
    doorHeld: () => doorAt !== undefined && g.time.now < doorAt,
    /** has this group been said, or skipped? */
    told: (group: string) => !g.dialogue.pending(group),
    dispose() {
      if (hushed) audio.setVacuum(0);
    },
    event(id: string) {
      if (id === 'channel_clear' && g.zone?.id === 'channel')
        talk('open', lines.open, () => g.zone?.id === 'channel');
      if (id === 'pipe_seen')
        talk('pipe', lines.pipe, () => !g.flags.has('pipe_burst') && !g.flags.has('channel_clear'));
      if (id === 'in_gallery') talk('gallery', lines.gallery, () => g.zone?.id === 'gallery');
      if (id === 'quench_issued') talk('issue', lines.issue);
      if (id === 'casting_clear') g.after(1.2, () => talk('floor', lines.floor, () => !g.flags.has('freight_open')));
      if (id === 'button_crushed') talk('crushed', lines.crushed, () => !g.flags.has('freight_open'));
      if (id === 'freight_open') showDoor();
      if (id === 'cache_open') g.after(0.8, () => talk('amber', lines.amber, () => !g.flags.has('bay_clear'))); // after the card's chime
      if (id === 'titan_dead') g.after(1, () => talk('fallen', lines.fallen));
    },
    notice() {
      talk('notice', lines.notice);
    },
    tick(dt: number, titan?: Titan) {
      cues.update();
      // Wait for an actual broadcast. A queued promise may expire behind other dialogue.
      const line = g.dialogue.current;
      if (!answeredSquad && line?.who === 'halcyon' && line.opts.key?.startsWith('squad_')) {
        answeredSquad = true;
        talk('heat', [lines.heat[2]]);
      }
      const p = g.player.pos,
        zone = g.zone?.id;
      const idle = !guide || guide.state === 'ended';
      if (zone === 'control' && (p.x < -6 || p.z > 0) && idle && !g.flags.has('loader_seen')) {
        guide = g.guided([-36, 4, -59], [{ ...lines.window[0], onStart: loader.begin }, { ...lines.window[1], after: T.foundry.gateLine }], {
          camera: loader.shot,
          id: 'loader',
          breakOnDamage: false,
          onEnd(reason) {
            loader.end();
            if (reason === 'done' || reason === 'skipped') g.emit('loader_seen');
          },
        });
      }
      loader.tick(dt);
      // SPARK's slip comes out of nowhere: once the gallery is clear, in the first few seconds with no robot after you and nobody talking.
      if (g.flags.has('gallery_clear') && !g.flags.has('quiet_said') && !g.cards.has('amber')) {
        const busy = !idle || (g.flags.has('casting_live') && !g.flags.has('casting_clear')) || g.dialogue.speaking || g.enemies.some(e => e.alerted && !e.dead);
        calm = busy ? 0 : calm + dt;
        if (calm > T.foundry.quiet) {
          g.flags.add('quiet_said');
          talk('quiet', lines.quiet);
        }
      }
      if (titan && g.dialogue.pending('notice')) fought = 0;
      else if (titan) {
        fought += dt;
        const F = T.foundry;
        if (titan.frozen > 0) froze = true;
        // How to fight it, once it has come at you; again later if it has still never been frozen.
        if (!froze && fought > (told ? F.freezeAgain : F.freezeHint)) {
          told = true;
          fought = 0;
          talk('freeze', lines.freeze, () => titan.frozen <= 0 && !titan.dead);
        }
        if (titan.plateGone && !bared) {
          bared = true;
          talk('core', lines.core, () => !titan.dead);
        }
      }
      // Nothing that got in with you may talk over it. The door has shut on the rest.
      const alone = !g.enemies.some(e => !e.dead && !g.director.owns(e) && Math.hypot(e.pos.x - bay[0], e.pos.z - bay[1]) < 9.8);
      const near = alone && zone === 'last' && !g.flags.has('bay_clear');
      if (near !== hushed) {
        hushed = near;
        audio.setVacuum(near ? 0.36 : 0);
      }
      if (near && idle && p.x > -71) {
        inspectionDistance = framing = 0;
        const from = g.player.eye();
        const close = lens.clone().add(from.clone().sub(lens).setLength(3.3));
        const script = lines.satellite.map((line) => ({
          ...line,
          onStart() {
            const cue = SATELLITE_CUES[line.text];
            if (cue?.framing !== undefined) framing = cue.framing;
            // The room drops away as it comes back to him, as it did for his first memory in the garden.
            if (cue?.memory) cues.during(line.text, ...cue.memory, () => audio.duck(T.heart.memoryDuck, T.heart.memoryFor));
          },
        }));
        guide = g.guided(lens, script, {
          camera: () => ({ eye: from.clone().lerp(close, inspectionDistance), at: lens }),
          id: 'satellite',
          maxHold: T.foundry.inspection,
          breakOnDamage: false,
          onEnd(reason) {
            if (reason !== 'done' && reason !== 'skipped') return;
            g.checkpoint.pos.set(-65, -2.92, -112);
            g.checkpoint.yaw = -1.95;
            g.emit('bay_clear');
          },
        });
      }
      const speed = framing === 1 ? 0.85 : 0.21;
      inspectionDistance += (framing - inspectionDistance) * (1 - Math.exp(-speed * dt));
      const below = !titan && zone === 'tunnel' && g.cards.has('amber') && !g.flags.has('titan_dead');
      if (below && g.time.now >= nextStep) {
        nextStep = g.time.now + 0.85;
        audio.play('titan_step', { pos: new Vector3(p.x, 0, p.z + 2) });
        g.fx.addTrauma(0.14);
      }
      if (
        zone === 'lift' &&
        g.flags.has(FREIGHT.signal) &&
        idle &&
        fade < 0 &&
        Math.hypot(p.x + 31.5, p.z + 70.5) < 5.1 &&
        !g.dialogue.pending('fallen')
      ) {
        const origin = p.clone();
        guide = g.guided(
          [-31, 7, -78],
          [
            lines.lift[0],
            lines.lift[1],
            {
              ...lines.lift[2],
              onStart() {
                ride = 0;
                audio.play('land_heavy');
                g.fx.addTrauma(0.25);
              },
            },
          ],
          {
            id: 'freight',
            breakOnDamage: false,
            // First the counterweight, hung 19 m up on its cables; then it drops past as you rise.
            camera: () => ({ eye: new Vector3(-33.6, 2.05 + origin.y, -67.6), at: new Vector3(-31.2, origin.y + 9.6 - 5.4 * Math.min(1, origin.y / 11), -78) }),
            onEnd(reason) {
              if (reason !== 'done' && reason !== 'skipped') return;
              fade = 0;
              g.restraint.hold('exit');
              g.stats.end = g.time.now;
            },
          },
        );
        boarding = origin;
      }
      if (ride >= 0 && boarding) {
        ride += dt;
        // A loaded deck gathers way slowly, and is still climbing when the picture goes black: there is no landing to stop at.
        const t = Math.max(0, ride - 0.35), slack = 0.8;
        const h = Math.min(18, (18 * (t - slack * (1 - Math.exp(-t / slack)))) / (T.foundry.ride - slack));
        hoist(h);
        boarding.y = h + 0.1;
        g.player.teleport(boarding, g.player.yaw, g.player.pitch);
      }
      if (fade >= 0 && !g.finished) {
        fade += dt;
        g.hud.fade(Math.min(1, fade / 0.7));
        if (fade > 1) g.finishLevel();
      }
    },
  };
}

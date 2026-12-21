// The first visit's way out (docs/level-2/rooms.md, 04 Tower Hall): the hall is clear → SPARK shows the pipe and why it
// matters → the keycard under the pit's east ramp → an ambush → both deck doors answer to the card.
// A player who finds the card early springs the ambush early, and SPARK leaves the card out of his briefing.
import { MathUtils, Vector3 } from 'three';
import { audio } from '../../audio';
import type { Enemy } from '../../game/enemies';
import type { Game } from '../../game/game';
import { crane, craneCurve, type GuideHandle, type GuideLine, type Shot } from '../../game/guided';
import { KEYS, keyLabel } from '../../game/keys';
import { T } from '../../tuning';
import { PIPE_X, PIPE_Z } from './tower-drum';
import { AMBUSH_POSTS, HALL_CARD, HALL_CARD_POS, PIPE_BRIEFED, TENDING_DECK, TOWER_EXITS_OPEN, TOWER_HALL } from './tower-layout';
import type { towerRobots } from './tower-robots';
import { TOWER_FIRST_CLEAR } from './pump-layout';

const K = T.towerKeycard;
const pipeLines = [
  { who: 'spark', text: 'See that pipe? It goes straight up to the Foundry.' },
  { who: 'player', text: 'And the freight lift.' },
  { who: 'spark', text: "The one HALCYON can't switch off. So we climb the pipe." },
  { who: 'player', text: "It's full of water." },
  { who: 'spark', text: 'Yes, we need to drain it. There are two valves to turn.' },
] as const;
const cardLine = { who: 'spark', text: "But the doors need a keycard. There's one down there." } as const;

const CARD = new Vector3(...HALL_CARD_POS);
/** Over the pit, where both stair tops can see him and his light reaches in under the ramp. */
const CARD_WATCH = new Vector3(95.5, TENDING_DECK - 3, -106);
const pipeAt = (up: number) => new Vector3(PIPE_X, TENDING_DECK + up, PIPE_Z - 0.95);
/** the work light that climbs the pipe as SPARK says where it goes (he narrates from off camera) */
const pipeLight = (up: number) => new Vector3(PIPE_X - 1.7, TENDING_DECK + up, PIPE_Z - 2.6);
/** The two shots. First up the pipe, its light climbing it, then down off the bridge into the pit. */
const PIPE_SHOT: [Shot, Shot] = [
  { eye: new Vector3(112.6, TENDING_DECK + 0.6, -95.5), at: pipeAt(1.6) },
  { eye: new Vector3(114.2, TENDING_DECK + 7.5, -103.5), at: pipeAt(5.6) },
];
const PIT_SHOT: [Shot, Shot] = [
  { eye: new Vector3(101, TENDING_DECK - 1.5, -103.5), at: CARD.clone().add(new Vector3(3, 4, 1.5)) },
  { eye: new Vector3(97.2, CARD.y + 3.2, -105.2), at: CARD },
];

interface Unit { robot: Enemy; post: Vector3; anchor: Vector3; idle: number }

export function towerKeycard(g: Game, field: ReturnType<typeof towerRobots>) {
  const glow = g.addLamp({ pos: [CARD.x + 0.5, CARD.y + 0.5, CARD.z], color: KEYS[HALL_CARD].color, intensity: 70, dist: 15 });
  const pipeLamp = g.addLamp({ pos: pipeAt(1).toArray(), color: 0xd8fff0, intensity: 85, dist: 13 });
  const cardLamp = g.addLamp({ pos: CARD_WATCH.toArray(), color: 0xc6ffe5, intensity: 60, dist: 18,
    spot: { dir: CARD.clone().sub(CARD_WATCH).normalize().toArray(), angle: 0.24, len: CARD_WATCH.distanceTo(CARD), beam: 0.2 } });
  pipeLamp.on = cardLamp.on = false;
  pipeLamp.key = cardLamp.key = true;

  let scene: GuideHandle | undefined, show: 'pipe' | 'card' | undefined, shownAt = 0;
  let quietSince: number | null = null, briefedAt = 0, marked = false, told = false, sprung = false;
  let units: Unit[] = [], nextCheck = 0;
  const hasCard = () => g.cards.has(HALL_CARD);
  const left = () => units.filter(({ robot }) => !robot.dead);
  const ambushOver = () => units.length > 0 && left().length === 0;
  const inHall = () => g.zone?.id === TOWER_HALL;

  function ambush() {
    if (units.length) return;
    const eye = g.player.eye();
    const hidden = (p: Vector3) => !g.physics.los(eye, p.clone().setY(p.y + 0.6)) && p.distanceTo(eye) > K.ambushGap;
    // Nothing appears in front of the player. From the pit every post is out of sight.
    const posts = AMBUSH_POSTS.map((p) => new Vector3(...p)).sort((a, b) => Number(hidden(b)) - Number(hidden(a)));
    units = posts.slice(0, K.ambushers).map((post) => {
      const robot = field.robot('crawler', post.toArray());
      robot.hold = false;
      robot.alert();
      return { robot, post, anchor: post.clone(), idle: 0 };
    });
    audio.play('impact_metal', { pos: units[0].post, pitch: 0.7, volume: 0.9 });
  }

  function brief() {
    const lines: GuideLine[] = pipeLines.map((line) => ({ ...line }));
    if (!hasCard()) lines.push({ ...cardLine, onStart: () => stage('card') });
    scene = g.guided(CARD, lines, {
      id: 'pipe-briefing', maxHold: 40,
      camera: () => {
        const t = g.time.now - shownAt;
        return show === 'card' ? crane(...PIT_SHOT, t, K.pitCrane) : crane(...PIPE_SHOT, t, K.pipeCrane);
      },
      valid: () => inHall() && !g.player.dead,
      onStart: () => stage('pipe'),
      onEnd: (reason) => {
        scene = undefined;
        if (reason === 'died' || reason === 'cancelled') { show = undefined; besidePlayer(); return; }
        // He keeps his light on the card until somebody has it.
        if (hasCard()) { show = undefined; besidePlayer(); }
        else if (show !== 'card') stage('card');
        briefedAt = g.time.now;
        g.emit(PIPE_BRIEFED);
      },
    });
  }

  /** SPARK takes his place at once: the cut to the shot hides it. For the pipe that place is behind the camera. */
  function stage(next: 'pipe' | 'card') {
    show = next;
    shownAt = g.time.now;
    if (next === 'card') g.spark.position.copy(CARD_WATCH).y += 1.5;
    else { offCamera(g.spark.position); pipeLamp.pos.copy(pipeLight(0)); }
  }
  /** just behind the pipe shot's lens, wherever the crane has it: he talks over the shot and is never in it */
  function offCamera(out: Vector3) {
    const { eye, at } = crane(...PIPE_SHOT, g.time.now - shownAt, K.pipeCrane);
    const back = new Vector3(eye.x - at.x, eye.y - at.y, eye.z - at.z).normalize();
    out.set(eye.x, eye.y + 0.25, eye.z).addScaledVector(back, 1.4);
    return out;
  }
  /** the cut back to the player hides him returning to his usual place at their shoulder */
  function besidePlayer() {
    const p = g.player, eye = p.eye();
    g.spark.position.set(eye.x + Math.cos(p.yaw) * 1.25 - Math.sin(p.yaw) * 1.5, eye.y + 0.55, eye.z - Math.sin(p.yaw) * 1.25 - Math.cos(p.yaw) * 1.5);
  }

  /** A crawler that stops where the player can't see it goes back to its post, so it can't hold the doors shut. */
  function recover() {
    if (g.time.now < nextCheck || g.player.dead) return;
    nextCheck = g.time.now + 0.5;
    for (const unit of left()) {
      const { robot } = unit;
      if (robot.frozen > 0 || robot.pos.distanceTo(unit.anchor) > 2 || (robot.canSee() && robot.pos.distanceTo(g.player.pos) < 14)) {
        unit.anchor.copy(robot.pos);
        unit.idle = 0;
      } else if ((unit.idle += 0.5) >= K.idleLimit) {
        robot.warp(unit.post);
        unit.anchor.copy(unit.post);
        unit.idle = 0;
      }
    }
  }

  return {
    update() {
      pipeLamp.on = show === 'pipe';
      cardLamp.on = show === 'card' && g.spark.position.distanceTo(CARD_WATCH) < 2;
      glow.key = show === 'card';
      if (hasCard()) { glow.on = false; if (show === 'card' && !scene) show = undefined; }
      recover();
      const clear = g.flags.has(TOWER_FIRST_CLEAR) && left().length === 0 && (!hasCard() || ambushOver());
      if (clear && hasCard()) g.emit(TOWER_EXITS_OPEN);
      if (!clear || g.player.dead || !inHall()) { quietSince = null; return; }
      quietSince ??= g.time.now;
      const quiet = g.time.now - quietSince;
      if (!g.flags.has(PIPE_BRIEFED)) {
        if (!scene && quiet > K.settle && g.player.grounded) brief();
      } else if (!hasCard()) {
        if (!marked && g.time.now - briefedAt > K.markerAfter) {
          marked = true;
          g.hud.objective(CARD, KEYS[HALL_CARD].css, keyLabel(HALL_CARD));
        }
      } else if (!told && !scene && quiet > K.lineAfter) {
        told = true;
        g.say('spark', 'That card opens both doors. Either way gets you to the valves.', { priority: 'story', valid: inHall });
      }
    },
    onCard() {
      if (sprung) return;
      sprung = true;
      g.after(K.ambushAfter, ambush);
    },
    onRespawn() {
      for (const unit of left()) if (unit.robot.pos.distanceTo(g.player.pos) < K.ambushGap) unit.robot.warp(unit.post);
    },
    placeSpark(dt: number) {
      if (!show) return false;
      // The light runs up the pipe from the deck as he says where it goes.
      const up = 9 * craneCurve(g.time.now - shownAt, K.sparkClimb);
      if (show === 'pipe') {
        pipeLamp.pos.lerp(pipeLight(up), 1 - Math.exp(-dt * 4));
        offCamera(g.spark.position);
        g.spark.lookAt(pipeAt(up));
        return true;
      }
      g.spark.position.lerp(CARD_WATCH, 1 - Math.exp(-dt * 4));
      g.spark.lookAt(CARD);
      return true;
    },
    /** The dev shortcut into the return: as if all of this had been played. */
    settle() {
      for (const { robot } of left()) g.removeEnemy(robot);
      scene?.cancel();
      show = undefined;
      sprung = told = marked = true;
      g.cards.add(HALL_CARD);
      g.hud.cards(g.cards);
      for (const pickup of g.pickups) if (pickup.kind === `card_${HALL_CARD}`) { pickup.taken = true; pickup.mesh.removeFromParent(); }
      glow.on = false;
      for (const flag of [PIPE_BRIEFED, TOWER_EXITS_OPEN]) g.emit(flag);
    },
    left: () => left().map(({ robot }) => robot),
    objective() {
      if (!g.flags.has(TOWER_FIRST_CLEAR)) return 'Clear the Tower Hall.';
      if (sprung) return 'Clear the crawlers in the Tower Hall.';
      return g.flags.has(PIPE_BRIEFED) ? 'Get the keycard from the pit. It opens both doors on the upper deck.' : 'Find a way up to the Foundry.';
    },
  };
}

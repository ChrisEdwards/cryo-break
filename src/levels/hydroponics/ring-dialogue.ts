import { Vector3 } from 'three';
import type { Game } from '../../game/game';
import { COIL_FIGHT_CLEAR, COIL_VAULT, JACKET_ENTRY } from './coil-layout';
import { JACKET_LANE } from './jacket-layout';
import { SPARK_GREEN } from './layout';
import { HEADER, PUMP_ENTRY, PUMP_HALL } from './pump-layout';
import { PUMP_FIGHT_CLEAR, ringValves } from './ring-valves';
import { PIPE_BRIEFED, TENDING_DECK, TOWER_HALL } from './tower-layout';

const gardenLines = [
  { who: 'player', text: 'What about this door?' },
  { who: 'spark', text: "The hatch is through there. It's warm inside, so I'm only opening it once." },
  { who: 'player', text: "What's in there?" },
  { who: 'spark', text: "…You'll see." },
] as const;

const GARDEN = new Vector3(100, TENDING_DECK + 2, -83.7);

export function gardenBriefing(g: Game) {
  let asked = false, stepped = false;
  return {
    /** Optional, for a player who comes up to the garden door once they know about the pipe. */
    gardenDoor(at: boolean) {
      if (asked || !g.flags.has(PIPE_BRIEFED) || g.guide.busy) return;
      // Standing here for the pipe briefing is not asking about the door.
      if (!at) { stepped = true; return; }
      if (!stepped) return;
      asked = true;
      g.guided(GARDEN, [...gardenLines], { id: 'garden-door-briefing', maxHold: 24, zoom: 0.04,
        onEnd: (reason) => { if (reason === 'died') asked = false; } });
    },
    pumpEntry(valid: () => boolean) {
      g.say('spark', "There's the supply valve. Middle of the ice.", { valid, maxWait: 14 });
    },
    pumpRattle() {
      g.say('spark', "That's not water. Something's in the pipes.", { priority: 'story' });
    },
  };
}

export const FIRST_VALVE_HEARD = 'hydroponics:first-valve-heard';
export const BOTH_VALVES_HEARD = 'hydroponics:both-valves-heard';
/** SPARK has started to say where to go next, whether or not you hear him out. */
export const BOTH_VALVES_TOLD = 'hydroponics:both-valves-told';

export function valveAnnouncements(g: Game, quiet: () => boolean, backInHall = () => false) {
  const canSpeak = () => !g.player.dead && !g.guide.frame.owns && quiet();
  let playing: string | undefined, cut = false;
  /** One line, counted as heard once it has finished. Dying through it earns it again: it is the way to go next. */
  const tell = ({ who, text }: { who: 'spark'; text: string }, heard: string, valid: () => boolean, onStart?: () => void) => g.say(who, text, {
    priority: 'story', key: heard, group: heard, valid: () => canSpeak() && valid(), onStart: () => { playing = heard; cut = false; onStart?.(); },
  });
  /** In the vault, not yet knowing where its top door goes: the pit's near ramp leads back to the gallery, the long way home. */
  const upIsNews = () => g.zone?.id === COIL_VAULT && !g.flags.has('zone:' + JACKET_LANE);
  return () => {
    if (playing) {
      cut ||= g.player.dead;
      if (g.dialogue.pending(playing)) return;
      if (!cut) g.emit(playing);
      playing = undefined;
    }
    if (!canSpeak() || g.flags.has(BOTH_VALVES_HEARD)) return;
    const { supplyShut, drainOpen, bothTurned } = ringValves(g.flags);
    const supplyDone = supplyShut && g.flags.has(PUMP_FIGHT_CLEAR);
    const drainDone = drainOpen && g.flags.has(COIL_FIGHT_CLEAR);
    if (bothTurned) {
      if (!supplyDone || !drainDone || backInHall()) return;
      const news = upIsNews();
      // Once he has started, going through that door mustn't cut him short.
      const valid = () => !backInHall() && (playing === BOTH_VALVES_HEARD || upIsNews() === news);
      const told = () => g.emit(BOTH_VALVES_TOLD);
      if (news) tell({ who: 'spark', text: "That's both. Don't go back, go up. Top door's a shortcut to the tower hall." }, BOTH_VALVES_HEARD, valid, told);
      else tell({ who: 'spark', text: "That's both. Back to the tower hall." }, BOTH_VALVES_HEARD, valid, told);
    } else if (!g.flags.has(FIRST_VALVE_HEARD) && (supplyDone || drainDone)) {
      const first = () => !ringValves(g.flags).bothTurned;
      if (supplyDone) tell({ who: 'spark', text: 'One down. Coil vault next.' }, FIRST_VALVE_HEARD, first);
      else tell({ who: 'spark', text: 'One down. Pump hall next.' }, FIRST_VALVE_HEARD, first);
    }
  };
}

/** The door out of each valve's room that leads straight to the Tower Hall. */
const WAY_BACK = new Map([
  [COIL_VAULT, new Vector3(...JACKET_ENTRY).setY(TENDING_DECK + 2.2)],
  [PUMP_HALL, new Vector3(...PUMP_ENTRY).setY(TENDING_DECK + 2.2)],
]);
const BEYOND = [JACKET_LANE, HEADER, TOWER_HALL];

/** From SPARK's word that both valves are turned, a marker on that door until you are through it. */
export function wayBackMarker(g: Game) {
  let shown: Vector3 | undefined, through = false;
  return {
    update() {
      const zone = g.zone?.id ?? '', told = g.flags.has(BOTH_VALVES_TOLD);
      through ||= told && BEYOND.includes(zone);
      const at = told && !through ? WAY_BACK.get(zone) : undefined;
      if (at === shown) return;
      shown = at;
      g.hud.objective(at ?? null, SPARK_GREEN, 'TOWER HALL');
    },
    dispose() { if (shown) g.hud.objective(null); },
  };
}

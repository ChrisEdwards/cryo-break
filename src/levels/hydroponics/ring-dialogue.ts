import { Vector3 } from 'three';
import type { Game } from '../../game/game';
import { COIL_FIGHT_CLEAR } from './coil-layout';
import { PIPE_X, PIPE_Z } from './tower-drum';
import { TENDING_DECK } from './tower-layout';
import { PUMP_FIGHT_CLEAR, ringValves } from './ring-valves';

const gardenLines = [
  { who: 'spark', text: "That pipe goes straight up to the Foundry. It's our way out." },
  { who: 'player', text: "It's full of water." },
  { who: 'spark', text: 'So we empty it. Shut the supply in the pump hall. Open the drain in the coil vault.' },
  { who: 'player', text: 'And this door?' },
  { who: 'spark', text: "The hatch is through there. It's warm inside, so I'm only opening it once." },
  { who: 'player', text: "What's in there?" },
  { who: 'spark', text: "…You'll see." },
] as const;

const PIPE = new Vector3(PIPE_X, TENDING_DECK + 4.25, PIPE_Z - 0.32);
const GARDEN = new Vector3(100, TENDING_DECK + 2, -83.7);

export function gardenBriefing(g: Game) {
  let briefed = false;
  return {
    atGarden() {
      if (briefed) return;
      briefed = true;
      let aim = PIPE;
      const lines = gardenLines.map((line, i) => {
        if (i === 3) return { ...line, onStart: () => { aim = GARDEN; } };
        return line;
      });
      g.guided(() => aim, lines, { id: 'garden-door-briefing', maxHold: 34, zoom: 0.04,
        onEnd: (reason) => { if (reason === 'died') briefed = false; } });
    },
    atExit() {
      if (briefed) return;
      briefed = true;
      for (const { who, text } of [gardenLines[0], gardenLines[2]]) g.say(who, text, { priority: 'story' });
    },
    pumpEntry(valid: () => boolean) {
      g.say('spark', "There's the supply valve. Middle of the ice.", { valid, maxWait: 14 });
    },
    pumpRattle() {
      g.say('spark', "That's not water. Something's in the pipes.", { priority: 'story' });
    },
  };
}

const FIRST_VALVE_HEARD = 'hydroponics:first-valve-heard';
const BOTH_VALVES_HEARD = 'hydroponics:both-valves-heard';

export function valveAnnouncements(g: Game, quiet: () => boolean, backInHall = () => false) {
  const canSpeak = () => !g.player.dead && !g.guide.frame.owns && quiet();
  let playing: string | undefined, cut = false;
  /** One line, counted as heard once it has finished. Dying through it earns it again: it is the way to go next. */
  const tell = ({ who, text }: { who: 'spark'; text: string }, heard: string, valid: () => boolean) => g.say(who, text, {
    priority: 'story', key: heard, group: heard, valid: () => canSpeak() && valid(), onStart: () => { playing = heard; cut = false; },
  });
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
      if (supplyDone && drainDone && !backInHall()) tell({ who: 'spark', text: "That's both. Back to the tower hall." }, BOTH_VALVES_HEARD, () => !backInHall());
    } else if (!g.flags.has(FIRST_VALVE_HEARD) && (supplyDone || drainDone)) {
      const first = () => !ringValves(g.flags).bothTurned;
      if (supplyDone) tell({ who: 'spark', text: 'One down. Coil vault next.' }, FIRST_VALVE_HEARD, first);
      else tell({ who: 'spark', text: 'One down. Pump hall next.' }, FIRST_VALVE_HEARD, first);
    }
  };
}

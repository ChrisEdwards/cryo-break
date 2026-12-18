export const SUPPLY_SHUT = 'hydroponics:supply-shut';
export const DRAIN_OPEN = 'hydroponics:drain-open';
export const PUMP_FIGHT_CLEAR = 'hydroponics:pump-fight-clear';

export function ringValves(flags: ReadonlySet<string>) {
  const supplyShut = flags.has(SUPPLY_SHUT);
  const drainOpen = flags.has(DRAIN_OPEN);
  return { supplyShut, drainOpen, bothTurned: supplyShut && drainOpen };
}

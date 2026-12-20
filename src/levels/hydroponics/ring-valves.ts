import { TOWER_RETURN_CLEAR } from './tower-layout';

export const SUPPLY_SHUT = 'hydroponics:supply-shut';
export const DRAIN_OPEN = 'hydroponics:drain-open';
export const PUMP_FIGHT_CLEAR = 'hydroponics:pump-fight-clear';

export function ringValves(flags: ReadonlySet<string>) {
  const supplyShut = flags.has(SUPPLY_SHUT);
  const drainOpen = flags.has(DRAIN_OPEN);
  return { supplyShut, drainOpen, bothTurned: supplyShut && drainOpen };
}

/**
 * What the drain line carries, from the Coil Vault through the Jacket Lane to the Tower Hall.
 * dry: the drain holds the water back. fed: the pumps refill the main as fast as it drains.
 * draining: the main empties under its own weight. empty: the return fight is won.
 */
export function drainLine(flags: ReadonlySet<string>): 'dry' | 'fed' | 'draining' | 'empty' {
  const { supplyShut, drainOpen } = ringValves(flags);
  if (!drainOpen) return 'dry';
  if (flags.has(TOWER_RETURN_CLEAR)) return 'empty';
  return supplyShut ? 'draining' : 'fed';
}

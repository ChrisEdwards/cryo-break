// The run across levels: which level you're on, what you carry, how each finished level went, and the save slot.
// Pure data and functions (no three.js, no DOM except the injected storage) so it can be unit-tested.
import { campaignId } from '../levels/ids';
import type { Difficulty } from '../tuning';
import type { HeatReadoutEntry, Loadout } from '../levels/types';

export interface LevelResult { grade: string; time: number; kills: number; cryo: number; secrets: number; deaths: number }

/** everything needed to (re)start a level exactly as you entered it */
export interface RunState {
  v: 1;
  difficulty: Difficulty;
  level: string;
  /** what you carried in when this level started (restart-level gives you this back) */
  loadout: Loadout;
  /** SPARK has issued the HULL ΔT HUD readout. Older v1 saves omit this. */
  heatReadout?: boolean;
  /** finished levels, by level id */
  results: Record<string, LevelResult>;
}

export const SAVE_KEY = 'cryo-break.save';

export function newRun(level: string, difficulty: Difficulty, loadout: Loadout): RunState {
  return { v: 1, difficulty, level, loadout: cloneLoadout(loadout), results: {} };
}

/** Resolve the level's readout state at entry, including legacy saves. A briefing level always plays its reveal: a save
 *  restarts the level, so its opening scene comes round again. */
export function heatReadoutOnEntry(run: RunState, entry?: HeatReadoutEntry) {
  if (entry === 'unlocked') return true;
  if (entry === 'off' || entry === 'briefing') return false;
  return run.heatReadout === true;
}

/** the run continuing into `next`, carrying `loadout` and the finished level's result */
export function advance(run: RunState, finished: string, result: LevelResult, next: string, loadout: Loadout): RunState {
  return { ...run, level: next, loadout: cloneLoadout(loadout), results: { ...run.results, [finished]: result } };
}

export function cloneLoadout(l: Loadout): Loadout {
  return { weapons: [...l.weapons], current: l.current, cells: l.cells, lanceAmmo: l.lanceAmmo, novaAmmo: l.novaAmmo, coolant: l.coolant, shield: l.shield };
}

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function saveRun(run: RunState, store: Store = localStorage) {
  try { store.setItem(SAVE_KEY, JSON.stringify(run)); } catch { /* private mode / quota: play on without a save */ }
}

/** the saved run, or null if there is none or it is unreadable / from an older format / names an unknown level */
export function loadRun(known: (id: string) => boolean, store: Store = localStorage): RunState | null {
  let raw: string | null = null;
  try { raw = store.getItem(SAVE_KEY); } catch { return null; }
  if (!raw) return null;
  try {
    const r = JSON.parse(raw) as RunState;
    if (r?.v !== 1 || typeof r.level !== 'string' || !r.loadout || !Array.isArray(r.loadout.weapons)) return null;
    const level = campaignId(r.level);
    if (!known(level)) return null;
    const results = r.results ?? {};
    if (results.foundry) {
      results[campaignId('foundry')] ??= results.foundry;
      delete results.foundry;
    }
    return { ...r, level, loadout: cloneLoadout(r.loadout), results };
  } catch { return null; }
}

export function clearRun(store: Store = localStorage) {
  try { store.removeItem(SAVE_KEY); } catch { /* ignore */ }
}

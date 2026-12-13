import type { HeatBand, HeatSource } from './heat';

/** each band's colour, status word and the directive on the screen (no AI's name on station hardware) */
export const BAND_LOOK: Record<HeatBand, { accent: string; status: string; directive: string }> = {
  cold: { accent: '#5fd0f0', status: 'NOMINAL', directive: 'HOLD THERMAL OUTPUT AT ZERO' },
  warm: { accent: '#ffc65a', status: 'ELEVATED', directive: 'THERMAL OUTPUT DETECTED · REDUCE' },
  hot: { accent: '#ff8a3a', status: 'HIGH', directive: 'CEASE ALL THERMAL ACTIVITY' },
  critical: { accent: '#ff3b3b', status: 'CRITICAL', directive: 'SIGNATURE CRITICAL · CEASE NOW' },
  over: { accent: '#ff83ab', status: 'OVER RANGE', directive: 'SENSOR OVER RANGE' },
};

/** what the station calls a heat source: the long name for the SOURCE line, the short tag for a plot marker */
export function sourceLabel(s: HeatSource): { long: string; tag: string } {
  switch (s) {
    case 'pulse': case 'scatter': return { long: 'SMALL-ARMS FIRE', tag: 'ARMS' };
    case 'lance': return { long: 'RAIL DISCHARGE', tag: 'RAIL' };
    case 'nova': case 'blast': case 'cookOff': return { long: 'DETONATION', tag: 'DET' };
    case 'vent': return { long: 'WEAPON VENT', tag: 'VENT' };
    case 'wreck': return { long: 'COMBUSTION', tag: 'BURN' };
    case 'strike': return { long: 'HULL IMPACT', tag: 'IMPACT' };
    case 'furnace': return { long: 'ARC FURNACE', tag: 'FURN' };
    case 'power': return { long: 'POWER PLANT', tag: 'PWR' };
    case 'fireball': return { long: 'PROPELLANT FIRE', tag: 'FIRE' };
    case 'cryo': return { long: 'CRYOGENIC', tag: 'CRYO' };
    case 'freeze': return { long: 'CRYOGENIC', tag: 'FRZ' };
    case 'coolant': return { long: 'COOLANT RELEASE', tag: 'COOL' };
    default: return { long: String(s).toUpperCase(), tag: String(s).slice(0, 5).toUpperCase() };
  }
}

/** a reading as the screen prints it: "+0.02 K" */
export const formatK = (k: number) => `${k < 0 ? '−' : '+'}${Math.abs(k).toFixed(2)} K`;

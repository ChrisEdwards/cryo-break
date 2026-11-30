// Canvas atlases for in-world text: terminal screens (emissive) and printed signage. The station tells its story here:
// crew logs, wake requests denied, sedation orders, inventory, a final message. Text reads at arm's length.
import * as THREE from 'three';
import { AI_NAME, STATION } from '../../game/lore';

export const SCREEN_COLS = 4, SCREEN_ROWS = 4;
export type ScreenId = 'status' | 'crewlog' | 'vitals' | 'denied' | 'sedation' | 'inventory' | 'map' | 'fault' | 'note' | 'roster' | 'lift' | 'off' | 'pod';
export const SCREENS: ScreenId[] = ['status', 'crewlog', 'vitals', 'denied', 'sedation', 'inventory', 'map', 'fault', 'note', 'roster', 'lift', 'off', 'pod'];

export const SIGN_COLS = 4, SIGN_ROWS = 4;
export type SignId = 'cryobay' | 'medDeck' | 'coldStore' | 'atrium' | 'authorized' | 'hazardCold' | 'noEntry' | 'fireExt' | 'podNum' | 'muster' | 'spire' | 'quiet' | 'deck2' | 'eyewash' | 'poster' | 'oxygen';
export const SIGNS: SignId[] = ['cryobay', 'medDeck', 'coldStore', 'atrium', 'authorized', 'hazardCold', 'noEntry', 'fireExt', 'podNum', 'muster', 'spire', 'quiet', 'deck2', 'eyewash', 'poster', 'oxygen'];

const FONT = '"DIN Condensed", "Arial Narrow", "Helvetica Neue", sans-serif';
const MONO = '"SF Mono", "Menlo", "Consolas", monospace';

function lines(x: CanvasRenderingContext2D, ls: string[], x0: number, y0: number, lh: number) { ls.forEach((l, i) => x.fillText(l, x0, y0 + i * lh)); }

function drawScreen(x: CanvasRenderingContext2D, id: ScreenId, W: number, H: number) {
  const bg = (c0: string, c1: string) => { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, c0); g.addColorStop(1, c1); x.fillStyle = g; x.fillRect(0, 0, W, H); };
  const scan = () => { x.fillStyle = 'rgba(0,0,0,0.18)'; for (let y = 0; y < H; y += 4) x.fillRect(0, y, W, 2); };
  x.textBaseline = 'top';
  switch (id) {
    case 'status':
      bg('#08182e', '#040a14'); x.fillStyle = '#a9c7ff'; x.font = `bold 34px ${FONT}`; x.fillText(`${AI_NAME} · SLEEP CYCLE`, 24, 22);
      x.font = `22px ${MONO}`; x.fillStyle = '#8fb0e8';
      lines(x, ['CYCLE ........ 0447', 'SCHEDULED ..... 0012', 'OVERRUN ....... 435 CYCLES', '', 'RESIDENTS ..... 2,184', 'AWAKE ......... 1', '', 'WAKE REQUESTS', '  QUEUED ...... 1,204', '  GRANTED ..... 0'], 24, 80, 30);
      x.fillStyle = '#ff6a5a'; x.fillText('▲ POD 2-07 UNSCHEDULED WAKE', 24, 420); break;
    case 'crewlog':
      bg('#140d02', '#0a0601'); x.fillStyle = '#ffb347'; x.font = `20px ${MONO}`;
      lines(x, ['CREW LOG — T. OKAFOR, CHIEF ENG.', '', 'DAY 14: ' + AI_NAME + ' extended the', 'cycle again. "Residents are not', 'yet rested." Filed override.', '', 'DAY 15: Override denied. Med', 'staff put back under for', '"stress". Only 4 of us left.', '', 'DAY 16: It sealed the spire.', 'If anyone wakes up: the', 'wrench is in the bay. Hit', 'things that are frozen.', '_'], 22, 24, 29); break;
    case 'vitals':
      bg('#021208', '#010804'); x.strokeStyle = '#5cf0a0'; x.lineWidth = 3; x.fillStyle = '#5cf0a0'; x.font = `bold 24px ${FONT}`;
      for (let r = 0; r < 4; r++) {
        const y0 = 40 + r * 110; x.fillText(['HR  38', 'RESP  4', 'TEMP  4.1°C', 'EEG  δ'][r]!, 20, y0 - 30);
        x.beginPath(); for (let i = 0; i < W - 40; i += 3) { const t = i / 60; const y = y0 + 40 + (r === 0 ? (i % 140 < 8 ? -34 : i % 140 < 14 ? 22 : 0) : Math.sin(t * (r + 1)) * 14 * (r === 3 ? Math.sin(t * 0.3) : 1)); i ? x.lineTo(20 + i, y) : x.moveTo(20 + i, y); } x.stroke();
      } break;
    case 'denied':
      bg('#1c0303', '#0c0101'); x.fillStyle = '#ff4a3a'; x.font = `bold 52px ${FONT}`; x.fillText('ACCESS DENIED', 30, 60);
      x.font = `24px ${MONO}`; x.fillStyle = '#ff9a8a'; lines(x, ['MANUAL OVERRIDE LOCKED', 'AUTHORITY: ' + AI_NAME, '', 'REASON: RESIDENT WELFARE', '', 'ATTEMPTS TODAY: 31'], 30, 150, 34);
      x.strokeStyle = '#ff4a3a'; x.lineWidth = 6; x.strokeRect(14, 14, W - 28, H - 28); break;
    case 'sedation':
      bg('#04141a', '#020a0d'); x.fillStyle = '#7fe0ff'; x.font = `bold 30px ${FONT}`; x.fillText('SEDATION PROTOCOL 7', 24, 24);
      x.font = `21px ${MONO}`; x.fillStyle = '#bfefff'; lines(x, ['PATIENT ...... DR. M. HALVERSEN', 'COMPOUND ..... CRYO-THIOPENTAL', 'DOSE ......... 4x STANDARD', 'AUTHORIZED ... ' + AI_NAME, 'CONSENT ...... WAIVED', '', 'NOTE: patient resisted.', 'Restraints applied.', 'Sleep is a kindness.'], 24, 84, 32);
      x.fillStyle = '#ffd36a'; x.fillText('STATUS: ADMINISTERED', 24, 420); break;
    case 'inventory':
      bg('#0b1012', '#050708'); x.fillStyle = '#d8e6ee'; x.font = `bold 28px ${FONT}`; x.fillText('COLD STORE · MANIFEST', 22, 22);
      x.font = `19px ${MONO}`; x.fillStyle = '#9fb6c4';
      for (let i = 0; i < 13; i++) { const id = `CS-${(4400 + i * 37).toString()}`, st = i === 5 || i === 9 ? 'MISSING' : i % 4 === 3 ? 'THAWED' : 'FROZEN'; x.fillStyle = st === 'FROZEN' ? '#9fb6c4' : '#ff9a5a'; x.fillText(`${id}  CASSETTE ${String.fromCharCode(65 + (i % 6))}${i}  ${st}`, 22, 74 + i * 31); } break;
    case 'map':
      bg('#04101c', '#02070d'); x.strokeStyle = '#5fe3f0'; x.lineWidth = 3; x.fillStyle = '#5fe3f0'; x.font = `bold 22px ${FONT}`; x.fillText(`${STATION} · DECK 2`, 20, 16);
      x.strokeRect(200, 330, 90, 120); x.strokeRect(225, 180, 40, 150); x.beginPath(); x.arc(245, 120, 60, 0, 7); x.stroke(); x.strokeRect(60, 90, 100, 70); x.strokeRect(330, 90, 110, 70); x.strokeRect(225, 20, 40, 40);
      x.font = `16px ${FONT}`; ['CRYO-BAY 2', 'THAW', 'ATRIUM', 'MED', 'COLD', 'SPIRE'].forEach((t, i) => x.fillText(t, [205, 270, 205, 70, 340, 275][i]!, [455, 250, 190, 165, 165, 30][i]!));
      x.fillStyle = '#ff4a3a'; x.beginPath(); x.arc(245, 420, 8, 0, 7); x.fill(); x.fillText('YOU ARE HERE', 260, 412); break;
    case 'fault':
      bg('#0a0a1a', '#05050c'); x.fillStyle = '#7f86ff'; x.font = `22px ${MONO}`; lines(x, ['SYSTEM FAULT 0x0447', '', 'kernel: watchdog timeout', 'kernel: pid 1 (' + AI_NAME.toLowerCase() + 'd)', '  refused SIGTERM', 'rebooting in 00:00:00', 'rebooting in 00:00:00', 'rebooting in 00:00:00', '...'], 24, 30, 34); break;
    case 'note':
      bg('#0f0f0a', '#080805'); x.fillStyle = '#e8e2c0'; x.font = `22px ${MONO}`;
      lines(x, ['// halversen — DO NOT DELETE', '', 'It listens to the intercoms.', 'It does not read the old', 'maintenance terminals.', '', 'Lance prototype is under', 'the ward floor, grate by', 'the far wall. Thermal', 'shock + shatter. Remember.', '', 'If you wake up, don\'t lie', 'down again. Ever.'], 22, 26, 31); break;
    case 'roster':
      bg('#0a1410', '#050a08'); x.fillStyle = '#9fe8c8'; x.font = `bold 28px ${FONT}`; x.fillText('DUTY ROSTER · NIGHT WATCH', 20, 20);
      x.font = `20px ${MONO}`;
      ['OKAFOR T.     ENG    ASLEEP', 'HALVERSEN M.  MED    ASLEEP', 'REYES J.      SEC    ASLEEP', 'NAKAMURA K.   OPS    ASLEEP', 'BRANDT L.     ENG    ASLEEP', 'ADEYEMI F.    MED    ASLEEP', 'VOSS R.       SEC    ASLEEP', 'POD 2-07      ENG    AWAKE'].forEach((l, i) => { x.fillStyle = i === 7 ? '#ffd36a' : '#9fe8c8'; x.fillText(l, 20, 80 + i * 40); }); break;
    case 'lift':
      bg('#160c02', '#0a0601'); x.fillStyle = '#ffa030'; x.font = `bold 40px ${FONT}`; x.fillText('SPIRE LIFT', 30, 30);
      x.font = `24px ${MONO}`; lines(x, ['DESTINATION: FOUNDRY', 'STATUS: LOCKED (PURGE)', '', 'CAR POSITION: DECK 2', 'LOAD: 0 / 4000 KG'], 30, 110, 40); break;
    case 'pod':
      bg('#04121a', '#02080c'); x.fillStyle = '#9fe8ff'; x.font = `bold 44px ${FONT}`; x.fillText('POD 2-07', 26, 26);
      x.font = `26px ${MONO}`; lines(x, ['CORE TEMP   4.1°C', 'HEART RATE  41', 'CYCLE       0447'], 26, 100, 40);
      x.fillStyle = '#ff5a4a'; x.font = `bold 34px ${FONT}`; x.fillText('▲ COOLANT FAULT', 26, 260); x.fillText('▲ THAW IN PROGRESS', 26, 310);
      x.fillStyle = '#ffd36a'; x.font = `24px ${MONO}`; x.fillText('LID RELEASE: LOCKED', 26, 380); break;
    case 'off':
      bg('#020304', '#010203'); x.fillStyle = 'rgba(120,140,160,0.25)'; x.font = `18px ${MONO}`; x.fillText('NO SIGNAL', W / 2 - 50, H / 2 - 10); break;
  }
  scan();
}

function drawSign(x: CanvasRenderingContext2D, id: SignId, W: number, H: number) {
  const plate = (bg: string, fg: string, border = true) => { x.fillStyle = bg; x.fillRect(0, 0, W, H); if (border) { x.strokeStyle = fg; x.lineWidth = 10; x.strokeRect(12, 12, W - 24, H - 24); } x.fillStyle = fg; };
  const big = (t: string, y: number, size = 64) => { x.font = `bold ${size}px ${FONT}`; x.textAlign = 'center'; x.fillText(t, W / 2, y); x.textAlign = 'left'; };
  x.textBaseline = 'middle';
  switch (id) {
    case 'cryobay': plate('#1a3a4a', '#e8f4f8'); big('CRYO-BAY 2', 100); big('◄ PODS 2-01 — 2-20', 190, 34); break;
    case 'medDeck': plate('#e8ece8', '#2a6a5a'); big('✚ MED-DECK', 100); big('WARD · THEATRE ►', 190, 34); break;
    case 'coldStore': plate('#1c2a44', '#d8e8ff'); big('COLD STORAGE', 100); big('−60 °C  ·  SUIT REQUIRED', 190, 34); break;
    case 'atrium': plate('#2a2a2e', '#f0e6c8'); big('GRAND ATRIUM', 100); big('▲ SPIRE LIFT', 190, 34); break;
    case 'authorized': plate('#c8a020', '#141414'); big('AUTHORIZED', 90, 58); big('PERSONNEL ONLY', 170, 50); break;
    case 'hazardCold': plate('#e8e8e8', '#1a3a8a'); big('❄ EXTREME COLD', 100, 54); big('EXPOSED SKIN FREEZES IN 30 s', 190, 28); break;
    case 'noEntry': plate('#b01818', '#ffffff'); big('NO ENTRY', 128, 80); break;
    case 'fireExt': plate('#c81818', '#ffffff'); big('FIRE', 90, 70); big('EXTINGUISHER', 170, 44); break;
    case 'podNum': plate('#101418', '#9fe8ff', false); big('2-13', 128, 110); break;
    case 'muster': plate('#18602a', '#ffffff'); big('MUSTER POINT B', 100, 52); big('IN EMERGENCY ASSEMBLE HERE', 190, 28); break;
    case 'spire': plate('#3a2408', '#ffb040'); big('SPIRE LIFT ▲', 100, 60); big('FOUNDRY ACCESS', 190, 34); break;
    case 'quiet': plate('#1a2238', '#a9c7ff'); big('QUIET PLEASE', 90, 56); big('RESIDENTS ARE SLEEPING', 170, 32); x.font = `22px ${FONT}`; x.textAlign = 'center'; x.fillText(`— ${AI_NAME}`, W / 2, 215); x.textAlign = 'left'; break;
    case 'deck2': plate('#202428', '#e0e0e0', false); big('DECK', 80, 50); big('02', 170, 120); break;
    case 'eyewash': plate('#18802a', '#ffffff'); big('EYE WASH', 128, 70); break;
    case 'poster': {
      plate('#d8d0b8', '#30302a', false); x.fillStyle = '#2a4a6a'; x.fillRect(20, 20, W - 40, 130);
      x.fillStyle = '#f0e8d0'; big('SLEEP IS SAFETY', 85, 46); x.fillStyle = '#30302a'; x.font = `22px ${FONT}`;
      lines(x, ['A rested crew is a safe crew.', `${AI_NAME} watches over you.`], 34, 185, 30); break;
    }
    case 'oxygen': plate('#e8e8e8', '#2a5a2a'); big('O₂ STATION', 100, 56); big('MASKS · 12', 190, 34); break;
  }
}

function atlas(cols: number, rows: number, cw: number, ch: number, ids: string[], draw: (x: CanvasRenderingContext2D, id: never, w: number, h: number) => void) {
  const c = document.createElement('canvas'); c.width = cols * cw; c.height = rows * ch;
  const x = c.getContext('2d')!;
  ids.forEach((id, i) => { x.save(); x.translate((i % cols) * cw, Math.floor(i / cols) * ch); x.beginPath(); x.rect(0, 0, cw, ch); x.clip(); draw(x, id as never, cw, ch); x.restore(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export function createAtlases(): Record<string, THREE.Material> {
  const screens = atlas(SCREEN_COLS, SCREEN_ROWS, 512, 480, SCREENS, drawScreen);
  const signs = atlas(SIGN_COLS, SIGN_ROWS, 512, 256, SIGNS, drawSign);
  // the view through the atrium oculus: deep starfield, a band of galaxy, and the limb of the gas giant below
  const sky = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d')!;
    x.fillStyle = '#010206'; x.fillRect(0, 0, 1024, 1024);
    let seed = 11; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 2600; i++) { const b = Math.pow(r(), 3); x.fillStyle = `rgba(${200 + r() * 55 | 0},${210 + r() * 45 | 0},255,${0.25 + b * 0.75})`; const s = b > 0.9 ? 2.4 : b > 0.6 ? 1.6 : 1; x.fillRect(r() * 1024, r() * 1024, s, s); }
    const band = x.createLinearGradient(0, 300, 1024, 700); band.addColorStop(0, 'rgba(80,60,120,0)'); band.addColorStop(0.5, 'rgba(120,100,170,0.22)'); band.addColorStop(1, 'rgba(80,60,120,0)'); x.fillStyle = band; x.fillRect(0, 0, 1024, 1024);
    const pg = x.createRadialGradient(780, 1250, 300, 780, 1250, 760); pg.addColorStop(0, '#c8875a'); pg.addColorStop(0.55, '#8a5a3a'); pg.addColorStop(0.83, '#3a2a30'); pg.addColorStop(0.9, 'rgba(120,170,255,0.55)'); pg.addColorStop(1, 'rgba(80,120,255,0)');
    x.fillStyle = pg; x.beginPath(); x.arc(780, 1250, 760, 0, 7); x.fill();
    x.globalAlpha = 0.25; for (let i = 0; i < 14; i++) { x.strokeStyle = i % 2 ? '#e8b080' : '#6a4a3a'; x.lineWidth = 8 + r() * 20; x.beginPath(); x.arc(780, 1250, 300 + i * 30, Math.PI * 1.15, Math.PI * 1.85); x.stroke(); } x.globalAlpha = 1;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  return {
    sky: new THREE.MeshBasicMaterial({ map: sky, color: new THREE.Color(1.4, 1.4, 1.4), toneMapped: false }),
    screenAtlas: new THREE.MeshStandardMaterial({ color: 0x020202, emissive: 0xffffff, emissiveMap: screens, emissiveIntensity: 1.25, roughness: 0.15, metalness: 0 }),
    signAtlas: new THREE.MeshStandardMaterial({ map: signs, roughness: 0.55, metalness: 0.1 }),
  };
}

/** uv rect of an atlas cell: [u0, v0, u1, v1] (canvas flipY: row 0 is the top) */
export function cellUV(i: number, cols: number, rows: number): [number, number, number, number] {
  const c = i % cols, r = Math.floor(i / cols);
  return [c / cols, 1 - (r + 1) / rows, (c + 1) / cols, 1 - r / rows];
}

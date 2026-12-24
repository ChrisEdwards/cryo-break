// The loading screen: the first load's and the one between levels. It shows what Progress counts, says so when something takes
// unusually long, and keeps the load report. No three.js here: it is up before the game has been downloaded.
import { wait } from './breathe';
import type { Tally } from './downloads';
import { counted, Progress, type Stage, type StageId } from './progress';
import { Recorder, loadsBefore, report, unfinished } from './recorder';
import type { Graphics } from './graphics';

const $ = (id: string) => document.getElementById(id)!;
const base = import.meta.env.BASE_URL;

/** Seconds without any movement before a stage says so, and what it says. */
const SLOW: Record<StageId, [after: number, text: string]> = {
  download: [10, 'Nothing has arrived for a while. Check the connection; it goes on by itself.'],
  engine: [10, 'The browser is slow to start the game’s code.'],
  level: [12, 'Building the deck is taking longer than it should on this machine.'],
  surfaces: [15, 'Painting is taking longer than it should on this machine.'],
  shaders: [10, 'The graphics driver is still translating shaders. On Windows the first visit can take a few minutes; after that they are kept.'],
  shadows: [10, 'The graphics driver is still translating shaders. What isn’t ready soon is finished while you play.'],
  frame: [10, 'The graphics card is taking long over its first pictures.'],
};
/** Seconds in one load before the safe start is offered. */
const OFFER_SAFE = 60;

export const params = new URLSearchParams(location.search);
export const safe = params.has('safe');
/** This page again, with the safe start or without. */
export function goSafe(on: boolean) { const p = new URLSearchParams(location.search); if (on) p.set('safe', ''); else p.delete('safe'); location.search = p.toString().replace(/=(?=&|$)/g, ''); }

export async function copyReport(button: HTMLElement) {
  const text = report(loadsBefore()), was = button.textContent;
  let done = false;
  try { await navigator.clipboard.writeText(text); done = true; } catch { /* no permission: the old way */ }
  if (!done) { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); done = document.execCommand('copy'); t.remove(); }
  button.textContent = done ? 'Copied: paste it in a message' : 'Copying was refused'; setTimeout(() => { button.textContent = was; }, 3000);
}

export interface Card { id: string; kicker: string; name: string; blurb: string }
interface Picture { img: HTMLImageElement; /** it has come, or won't, or takes too long to wait for */ here: Promise<void> }
const pictures = new Map<string, Picture>();
/** Have a level's picture ready before it is needed. */
export function preparePicture(id: string): Picture {
  let p = pictures.get(id);
  if (!p) {
    const img = new Image(); img.decoding = 'async'; img.fetchPriority = 'high'; img.src = `${base}loading/${id}.avif`;
    p = { img, here: Promise.race([new Promise<void>((r) => { img.onload = img.onerror = () => r(); }), wait(1500)]) }; pictures.set(id, p);
  }
  return p;
}

export class LoadingScreen {
  progress = new Progress([]);
  recorder: Recorder | null = null;
  private rows = new Map<Stage, HTMLElement[]>();
  private el = $('loading');
  private timer = 0; private beat = 0; private showing = ''; private warned = '';
  private percent = -1;
  constructor(private graphics: Graphics, private settings: string) {
    $('l-copy').onclick = (e) => void copyReport(e.currentTarget as HTMLElement);
    $('l-safe').onclick = () => goSafe(true); $('l-reload').onclick = () => location.reload();
    // A page that is closed is not a page that froze.
    addEventListener('pagehide', () => { if (this.up) this.recorder?.end('left'); else if (this.recorder?.record.after) this.recorder.follow(''); });
    addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
  }
  get up() { return !this.el.classList.contains('off'); }
  /** It has said that the game can't go on. */
  get failed() { return this.el.classList.contains('failed'); }

  /** A load begins. */
  begin(card: Card, stages: readonly StageId[]): Progress {
    const p = this.progress = new Progress(stages), put = (id: string, text: string) => { $(id).textContent = text; };
    put('l-kicker', card.kicker); put('l-name', card.name); put('l-blurb', card.blurb);
    this.el.classList.remove('off', 'failed'); this.el.style.display = '';
    this.percent = -1; this.warned = ''; this.tell(''); $('l-past').hidden = true; $('l-safe').hidden = safe || this.graphics.health !== 'software'; $('l-reload').hidden = true;
    this.rows.clear();
    $('l-stages').replaceChildren(...p.stages.map((s) => {
      const row = document.createElement('li'), name = document.createElement('span'), count = document.createElement('em');
      name.textContent = s.name; row.append(document.createElement('i'), name, count); this.rows.set(s, [row, count]); return row;
    }));
    const n = navigator as Navigator & { deviceMemory?: number };
    this.recorder = new Recorder(card.id, p, {
      address: location.href, browser: navigator.userAgent, gpu: this.graphics.name, settings: this.settings,
      machine: `${n.hardwareConcurrency || '?'} threads, ${n.deviceMemory ? `${n.deviceMemory} GB or more` : 'memory unknown'}`, screen: `${screen.width}x${screen.height} at ${devicePixelRatio}`,
    });
    this.recorder.write(true);
    void this.picture(card.id);
    p.onChange = () => { this.draw(); this.recorder!.write(); };
    this.draw(); clearInterval(this.timer); this.beat = performance.now();
    this.timer = window.setInterval(() => this.watch(), 250);
    return p;
  }
  /** Full size or nothing: it comes in once it has been decoded. */
  private async picture(id: string) {
    const box = $('l-shot'); if (this.showing === id) return;
    this.showing = id; box.classList.remove('on');
    const { img } = preparePicture(id);
    try { await img.decode(); } catch { return; }
    if (this.showing !== id) return;
    box.style.backgroundImage = `url("${img.src}")`; box.classList.add('on');
  }

  /** More of the download is here. (A file's name loses the build's mark.) */
  received = ({ done, total, file, cached }: Tally) => this.progress.count('download', done, total, cached ? 'from this browser’s cache' : file.split('/').pop()!.replace(/-[\w-]{8}\.js$/, '.js'));

  private draw() {
    const p = this.progress, percent = p.percent;
    if (percent !== this.percent) { this.percent = percent; $('l-percent').textContent = String(percent); $('l-bar').setAttribute('aria-valuenow', String(percent)); }
    $('l-fill').style.transform = `scaleX(${p.finished ? 1 : p.whole.toFixed(4)})`;
    for (const [s, [row, count]] of this.rows) {
      if (row!.className !== s.state) row!.className = s.state;
      const all = counted(s).split(' of ').pop()!;
      const text = s.state !== 'done' ? counted(s) : s.id === 'level' ? '' : s.id === 'download' && s.note.includes('cache') ? `${all}, ${s.note}` : all;
      if (count!.textContent !== text) count!.textContent = text;
    }
    const c = p.current; $('l-now').textContent = c ? c.name : 'Ready';
    $('l-note').textContent = c ? [counted(c), c.note].filter(Boolean).join(' · ') : '';
  }
  /** What stays on the screen while nothing is slow. */
  private get standing() { return this.graphics.health === 'software' ? `This browser is drawing without the graphics card: the game will be very slow. ${HOW_TO_ACCELERATE}` : ''; }
  private tell(text: string) { text ||= this.standing; if (this.warned === text) return; this.warned = text; $('l-warn').textContent = text; $('l-warn').hidden = !text; }
  /** Four times a second: did the page miss its turn, is a stage stuck? */
  private watch() {
    const now = performance.now(), late = now - this.beat - 250, r = this.recorder!.record; this.beat = now;
    if (late > r.longestHold && !document.hidden) r.longestHold = Math.round(late);
    if (this.failed) return;
    const p = this.progress, c = p.current, secs = (now - p.began) / 1000;
    this.recorder!.write();
    if (!c || document.hidden) return;
    const [after, text] = SLOW[c.id];
    // It stays until the next stage: coming and going, it would only worry.
    const slow = this.graphics.health === 'integrated' ? `${text} It is drawing on the processor’s built-in graphics (${this.graphics.name}). If this PC has a graphics card, Windows can give it to the browser: Settings, System, Display, Graphics.` : text;
    if (p.still > after * 1000 || (c.id === 'shaders' && now - c.began > 20_000)) this.tell(slow); else if (c.id !== 'shaders') this.tell('');
    if (secs > OFFER_SAFE && !safe) $('l-safe').hidden = false;
  }

  /** The load before this one never finished: say where it stopped. */
  recall() {
    const last = unfinished(loadsBefore().slice(1)); if (!last) return;
    $('l-past').hidden = false; $('l-safe').hidden = safe;
    $('l-past').textContent = `The game stopped last time after ${Math.round(last.seconds)} s (${last.after || last.doing}). ${safe ? 'This is the safe start: simpler lighting, fewer shaders.' : 'If it stops again, try the safe start, and send the load report.'}`;
  }
  /** Something for the load report. */
  note(text: string) { this.recorder?.note(text); }

  /** Down with it: the level is on the screen behind. */
  end() {
    if (this.failed) return;
    clearInterval(this.timer); this.recorder?.end('ready'); this.follow();
    this.el.classList.add('off');
    window.setTimeout(() => { if (!this.up) this.el.style.display = 'none'; }, 600);
  }
  /** What the game is at once loaded, and whether shaders are still being got ready. */
  after: (() => { what: string; busy: boolean }) | null = null;
  /** Keep the report going until some time after the last shader: a freeze can come behind the title too. */
  private follow() {
    let quiet = 0; const r = this.recorder; if (!r || !this.after) return;
    this.beat = performance.now();
    this.timer = window.setInterval(() => {
      const now = performance.now(), late = now - this.beat - 1000, { what, busy } = this.after!(); this.beat = now;
      if (late > r.record.longestHold && !document.hidden) r.record.longestHold = Math.round(late);
      quiet = busy ? 0 : quiet + 1; if (quiet > 15) clearInterval(this.timer);
      r.follow(quiet > 15 ? '' : what);
    }, 1000);
  }
  /** It can't go on. `why` is for the player, `what` for the report. */
  fail(why: string, what: string) {
    clearInterval(this.timer);
    this.el.classList.remove('off'); this.el.classList.add('failed'); this.el.style.display = '';
    this.recorder?.end(`failed: ${what}`);
    $('l-now').textContent = 'Stopped'; $('l-note').textContent = ''; this.tell(why); $('l-reload').hidden = false; $('l-safe').hidden = safe || !this.graphics.gl;
  }
}

/** What to do where the browser draws without the graphics card. */
export const HOW_TO_ACCELERATE = 'In Chrome or Edge: Settings, System, turn on "Use graphics acceleration when available", then restart the browser. In Opera: Settings, search for "hardware acceleration". Updating the graphics driver can help too.';

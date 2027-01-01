// Which shaders the graphics driver has finished. A program that is asked anything before then (its status, a uniform, a draw)
// holds the page, and on Windows the whole browser, until it is: seconds each there. So nothing here asks but `isReady`,
// which never waits, and nothing should be drawn before its program is ready.
import type * as THREE from 'three';
import { breathe, wait } from '../boot/breathe';

interface Program { id: number; name: string; type: string; program?: WebGLProgram; isReady(): boolean }
const label = (p: Program) => p.name && p.name !== p.type ? p.name : p.type;

/** On Linux the graphics driver links a shader on the one thread that also draws the browser, so every one asked for is a time in
 *  which nothing on the screen can change, this page's count included. Asked for all at once they were minutes of a dead browser. */
export const linksInLine = (agent: string) => /Linux|X11|CrOS/.test(agent) && !/Android/.test(agent);

export class ShaderWatch {
  /** Ask for one shader at a time, and let the browser draw between them. */
  readonly single = linksInLine(navigator.userAgent);
  private asked = 0; private drew = 0;
  /** After asking for some: let the page answer. Where they hold up the browser, wait for them, and for a frame. */
  async turn() {
    const made = (this.renderer.info.programs ?? []).length, more = made !== this.asked; this.asked = made;
    if (!this.single || !more) return breathe();
    const gl = this.renderer.getContext() as WebGL2RenderingContext, sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    // (a driver without the means to say when a shader is done calls it done at once: the fence comes after it in the queue)
    while (sync && !gl.isContextLost() && gl.getSyncParameter(sync, gl.SYNC_STATUS) !== gl.SIGNALED) await wait(3);
    gl.deleteSync(sync);
    for (this.look(); this.pending.size && !gl.isContextLost(); this.look()) await wait(3);
    if (performance.now() - this.drew < 50) return breathe();
    await Promise.race([new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))), wait(200)]); // (a hidden tab draws none)
    this.drew = performance.now();
  }
  private begun = new Map<Program, number>();
  private pending = new Set<Program>();
  /** Slowest first: seconds from asking to done, waiting for a free thread included. */
  readonly slowest: [name: string, seconds: number][] = [];
  constructor(private renderer: THREE.WebGLRenderer, private broken: (what: string) => void = () => {}) {}

  /** Take in what was made since the last look, and see what has been finished. */
  look() {
    const all = (this.renderer.info.programs ?? []) as unknown as Program[], now = performance.now();
    for (const p of all) if (!this.begun.has(p)) { this.begun.set(p, now); this.pending.add(p); }
    if (this.begun.size > all.length) { const live = new Set(all); for (const p of this.begun.keys()) if (!live.has(p)) { this.begun.delete(p); if (!this.pending.delete(p) && this.had) this.had--; } }
    for (const p of this.pending) if (p.isReady()) { this.pending.delete(p); this.finished(p, (performance.now() - this.begun.get(p)!) / 1000); }
  }
  private finished(p: Program, seconds: number) {
    // Now that it is done, asking costs nothing.
    const gl = this.renderer.getContext();
    if (p.program && !gl.getProgramParameter(p.program, gl.LINK_STATUS) && !gl.isContextLost()) this.broken(`${label(p)}: ${gl.getProgramInfoLog(p.program) || 'did not link'}`);
    if (seconds < 0.25) return;
    this.slowest.push([label(p), +seconds.toFixed(1)]); this.slowest.sort((a, b) => b[1] - a[1]); this.slowest.length = Math.min(this.slowest.length, 12);
  }
  private had = 0;
  /** Count from here: what is done already isn't part of this load. */
  begin() { this.look(); this.had = this.begun.size - this.pending.size; this.slowest.length = 0; }
  /** How many the driver still has to do. */
  get waiting() { return this.pending.size; }
  get total() { return Math.max(0, this.begun.size - this.had); }
  get done() { return Math.max(0, this.begun.size - this.had - this.pending.size); }
  /** One the driver is still at. */
  get on() { for (const p of this.pending) return label(p); return ''; }
  /** When all that are asked for are done. */
  async settle(tell: () => void = () => {}) { for (;;) { this.look(); tell(); if (!this.pending.size) return; await wait(6); } }
}

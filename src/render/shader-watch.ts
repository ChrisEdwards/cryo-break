// Which shaders the graphics driver has finished. A program that is asked anything before then (its status, a uniform, a draw)
// holds the page, and on Windows the whole browser, until it is: seconds each there. So nothing here asks but `isReady`,
// which never waits, and nothing should be drawn before its program is ready.
import type * as THREE from 'three';
import { wait } from '../boot/breathe';

interface Program { id: number; name: string; type: string; program?: WebGLProgram; isReady(): boolean }
const label = (p: Program) => p.name && p.name !== p.type ? p.name : p.type;

export class ShaderWatch {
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

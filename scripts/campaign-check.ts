// The campaign as a player gets it, with no ?level=: each report's Continue, the save across a reload, and level select.
//   node scripts/campaign-check.ts [out-dir]
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), out = process.argv[2] ?? join(ROOT, 'playtest-out');
mkdirSync(out, { recursive: true });
setTimeout(() => { console.error('FAIL: gave up after 180s'); process.exit(1); }, 180_000).unref();
const server = await createServer({ root: ROOT, logLevel: 'silent', cacheDir: join(ROOT, 'node_modules/.vite-campaign'), server: { port: 5400, hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] });
const check = (ok: unknown, what: string) => { if (!ok) throw new Error(what); console.log(`ok   ${what}`); };
let failed = false;
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) errors.push(`${r.status()} ${r.url()}`); });
  const open = async () => { await page.goto(`${server.resolvedUrls!.local[0]}?playtest`); await page.waitForFunction(() => (window as any).__cryo?.playtest, null, { timeout: 90_000 }); };
  const state = () => page.evaluate(() => { const s = (window as any).__cryo.state(); return { level: s.level as string, loadout: s.loadout, heat: !!JSON.parse(localStorage.getItem('cryo-break.save') ?? '{}').heatReadout, saved: JSON.parse(localStorage.getItem('cryo-break.save') ?? '{}') }; });
  const started = (id: string) => page.waitForFunction((l) => { const g = (window as any).__cryo.game; return g.def.id === l && g.started && !g.finished; }, id, { timeout: 90_000 });
  const click = (id: string) => page.evaluate((i) => document.getElementById(i)!.click(), id);
  const text = (id: string) => page.evaluate((i) => document.getElementById(i)!.textContent!, id);
  /** finish the level carrying a known loadout */
  const finish = (weapons: string[], cells: number) => page.evaluate(([w, n]) => { const c = (window as any).__cryo; for (const id of w) c.game.weapons.give(id); c.game.weapons.cells = n; c.finish(); }, [weapons, cells] as const);

  await open();
  await click('lvlBtn');
  const cards = await page.evaluate(() => [...document.querySelectorAll('.lcard')].map((c) => c.textContent!));
  check(cards.length === 3 && /^02.*HYDROPONICS/.test(cards[1]!) && /^03.*FOUNDRY/.test(cards[2]!), 'level select: Wake Cycle, 02 Hydroponics, 03 Foundry');
  await page.waitForTimeout(400); await page.screenshot({ path: join(out, 'campaign-levels.jpg'), type: 'jpeg', quality: 80 });
  await click('startBtn'); await started('wake-cycle');
  await finish(['wrench', 'pulse'], 73);
  check((await text('nextBtn')).includes('LEVEL 2 · HYDROPONICS'), `Level 1's report: "${await text('nextBtn')}"`);
  await page.waitForTimeout(400); await page.screenshot({ path: join(out, 'campaign-report.jpg'), type: 'jpeg', quality: 80 });

  await open(); // closed on the report
  check((await text('contBtn')).includes('Level 2 · Hydroponics'), 'a reload on the report offers Continue at Level 2');
  await click('contBtn'); await started('hydroponics');
  let s = await state();
  check(s.loadout.cells === 73 && s.loadout.weapons.join() === 'wrench,pulse', 'weapons and cells carried in exactly');
  check(!s.heat, 'the heat readout is off until SPARK turns it on');
  await finish(['scatter'], 41);
  check((await text('nextBtn')).includes('LEVEL 3 · FOUNDRY'), `Hydroponics' report: "${await text('nextBtn')}"`);
  await click('againBtn'); await started('hydroponics');
  s = await state();
  check(s.loadout.cells === 73 && !s.loadout.weapons.includes('scatter') && s.saved.level === 'hydroponics', 'Play Again restores what you came in with');
  await finish(['scatter'], 41);
  await click('nextBtn'); await started('foundry');
  s = await state();
  check(s.loadout.cells === 41 && s.loadout.weapons.join() === 'wrench,pulse,scatter' && s.heat, 'the Foundry starts with that loadout and the readout on');
  check(s.saved.results['wake-cycle'] && s.saved.results.hydroponics, 'both results are in the save');
  await open();
  check((await text('contBtn')).includes('Level 3 · Foundry'), 'an existing Foundry save continues at Level 3');
  await page.evaluate(() => (document.querySelectorAll('.lcard')[1] as HTMLElement).click()); await started('hydroponics');
  check((await state()).level === 'hydroponics', 'the level card starts Hydroponics');
  check(!errors.length, `no page errors ${errors.join(' | ')}`);
} catch (e) { failed = true; console.log(`FAIL ${(e as Error).message}`); }
await browser.close(); await server.close();
process.exit(failed ? 1 : 0);

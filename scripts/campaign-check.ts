// The campaign as a player gets it, with no ?level=: each report's Continue, the save across a reload, and level select.
//   npm run build && node scripts/campaign-check.ts [out-dir]
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { mkdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), out = process.argv[2] ?? join(ROOT, 'playtest-out');
mkdirSync(out, { recursive: true });
setTimeout(() => { console.error('FAIL: gave up after 420s'); process.exit(1); }, 420_000).unref();
const server = await preview({ root: ROOT, base: '/cryo-break/', logLevel: 'silent', preview: { port: 5400 } });
const { spots } = JSON.parse(readFileSync(join(ROOT, 'src/levels/foundry-refit/playtest.json'), 'utf8'));
const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] });
const check = (ok: unknown, what: string) => { if (!ok) throw new Error(what); console.log(`ok   ${what}`); };
let failed = false;
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) errors.push(`${r.status()} ${r.url()}`); });
  const open = async (suffix = '') => { await page.goto(`${server.resolvedUrls!.local[0]}?playtest${suffix}`); await page.waitForFunction(() => (window as any).__cryo?.playtest, null, { timeout: 90_000 }); };
  const state = () => page.evaluate(() => { const s = (window as any).__cryo.state(); return { level: s.level as string, loadout: s.loadout, heat: !!JSON.parse(localStorage.getItem('cryo-break.save') ?? '{}').heatReadout, saved: JSON.parse(localStorage.getItem('cryo-break.save') ?? '{}') }; });
  const started = (id: string) => page.waitForFunction((l) => { const g = (window as any).__cryo.game; return g.def.id === l && g.started && !g.finished; }, id, { timeout: 90_000 });
  const click = (id: string) => page.evaluate((i) => document.getElementById(i)!.click(), id);
  const text = (id: string) => page.evaluate((i) => document.getElementById(i)!.textContent!, id);
  /** finish the level carrying a known loadout */
  const finish = (weapons: string[], cells: number) => page.evaluate(([w, n]) => { const c = (window as any).__cryo; for (const id of w) c.game.weapons.give(id); c.game.weapons.cells = n; c.finish(); }, [weapons, cells] as const);

  const views = async (prefix: string) => {
    await page.evaluate(() => {
      const c = (window as any).__cryo;
      c.god(); c.playtest.step(4); c.playtest.unlock(); c.playtest.clearRobots();
      c.game.vmScene.visible = false;
      document.head.appendChild(document.createElement('style')).textContent = '#hud,#subtitle,#prompt{display:none!important}';
    });
    for (const name of ['qc2', 'cr2', 'ig3', 'cf6', 'rl3', 'lb2']) {
      await page.evaluate(({ from, at }) => {
        const p = (window as any).__cryo.playtest;
        p.pose(from, at); p.camera([from[0], from[1] + 1.62, from[2]], at);
        for (let i = 0; i < 12; i++) p.render();
        p.camera();
      }, spots[name]);
      await page.screenshot({ path: join(out, prefix + '-' + name + '.jpg'), quality: 90 });
    }
  };
  const titleClean = async () => check(await page.evaluate(() => !performance.getEntriesByType('resource').some(r => /foundry.*\.js$/.test(r.name))), 'no Foundry code on title');
  await open();
  check(new URL(page.url()).pathname === '/cryo-break/', 'served under the Pages project path');
  await titleClean();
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
  await click('nextBtn'); await started('foundry-refit');
  s = await state();
  check(s.loadout.cells === 41 && s.loadout.weapons.join() === 'wrench,pulse,scatter' && s.heat, 'the Foundry starts with that loadout and the readout on');
  check(s.saved.results['wake-cycle'] && s.saved.results.hydroponics, 'both results are in the save');
  check(await page.evaluate(() => !!(window as any).__cryo.game.crew && !performance.getEntriesByName('load:planes searched for').length), 'built bake accepted on arrival');
  await views('carried');
  await page.evaluate(() => {
    const c = (window as any).__cryo;
    c.game.flags.add('casting_clear'); c.emit('freight_open');
  });
  await click('quitBtn');
  await Promise.all([page.waitForEvent('load'), click('quitBtn')]);
  await page.waitForFunction(() => (window as any).__cryo?.playtest, null, { timeout: 90000 });
  await titleClean();
  check((await text('contBtn')).includes('Level 3 · Foundry'), 'quit and reload offer Level 3');
  await click('contBtn'); await started('foundry-refit');
  s = await state();
  check(s.loadout.cells === 41 && !s.loadout.weapons.includes('quench'), 'Continue keeps the arrival loadout');
  check(await page.evaluate(() => {
    const c = (window as any).__cryo, g = c.game;
    c.playtest.step(4);
    g.playerDied(); c.playtest.step(4);
    return !g.player.dead && g.stats.deaths === 1 && g.player.health > 0;
  }), 'death returns to a live checkpoint');
  await click('restartBtn'); await click('restartBtn');
  await page.waitForFunction(() => { const g = (window as any).__cryo.game; return g.started && g.stats.deaths === 0; }, null, { timeout: 90000 });
  await finish(['quench'], 17);
  check((await text('r-next')) === 'END OF THE CAMPAIGN SO FAR' && !!(await state()).saved.results['foundry-refit'] && /SECRETS\s*0 \/ 1/.test(await text('stats')), 'final report and saved result');
  await click('againBtn'); await started('foundry-refit');
  s = await state();
  check(s.loadout.cells === 41 && !s.loadout.weapons.includes('quench'), 'Foundry Play Again restores entry');
  // A normal page with its frame loop and no query string, including a migrated Continue.
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('cryo-break.save')!);
    save.level = 'foundry';
    localStorage.setItem('cryo-break.save', JSON.stringify(save));
  });
  await page.goto(server.resolvedUrls!.local[0]!);
  await page.waitForFunction(() => (window as any).__cryo && document.getElementById('loading')!.classList.contains('off'), null, { timeout: 90000 });
  check((await text('contBtn')).includes('Level 3 · Foundry'), 'legacy Continue on the normal title');
  await titleClean();
  await page.locator('#lvlBtn').click();
  await page.locator('.lcard').nth(2).click(); await started('foundry-refit');
  s = await state();
  check(s.loadout.weapons.join() === 'wrench,pulse,scatter,lance', 'Foundry card starts with the cold loadout');
  await page.evaluate(() => { document.exitPointerLock(); });
  await page.waitForTimeout(500);
  await page.evaluate(() => document.dispatchEvent(new Event('pointerlockchange')));
  check(/0\/1\s*Secrets/.test(await text('p-stats')) && (await text('p-stats')).includes('Robots'), 'the pause menu counts the secret');
  await open('&level=foundry'); await click('startBtn'); await started('foundry-refit');
  await views('fresh');
  check(!errors.length, `no page errors ${errors.join(' | ')}`);
} catch (e) { failed = true; console.log(`FAIL ${(e as Error).message}`); }
await browser.close(); server.httpServer.close();
process.exit(failed ? 1 : 0);

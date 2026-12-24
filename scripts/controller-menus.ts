// The menus from a (simulated) DualShock 4 in a normal boot: title, pause, settings, "SURE?", mouse knocks, unplugging.
//   node scripts/controller-menus.ts        about 20 s; pictures in playtest-out/controller-menus/
// The simulated pad is second in the list, behind one nobody touches, as on a machine with another device plugged in.
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..'), out = join(ROOT, 'playtest-out/controller-menus');
mkdirSync(out, { recursive: true });
setTimeout(() => { console.error('FAIL: gave up after 2 minutes'); process.exit(1); }, 120_000).unref();
const server = await createServer({ root: ROOT, logLevel: 'silent', cacheDir: join(ROOT, 'node_modules/.vite-pad'), server: { port: 5470, hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
let failed = 0;
const check = (ok: boolean, what: string, got: unknown) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${ok ? '' : `: ${JSON.stringify(got)}`}`); };
page.on('pageerror', (e) => check(false, 'page error', e.message));
await page.addInitScript(() => {
  const make = (index: number) => ({ connected: true, mapping: 'standard', index, axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })) });
  const w = window as any; w.__pads = [make(0), make(1)]; navigator.getGamepads = () => w.__pads;
});

const X = 0, O = 1, L1 = 4, R1 = 5, OPTIONS = 9, UP = 12, DOWN = 13, LEFT = 14, RIGHT = 15;
const press = async (b: number, ms = 60) => {
  const set = (on: boolean) => page.evaluate(([b, on]) => { Object.assign((window as any).__pads[1].buttons[b as number], { pressed: on, value: Number(on) }); }, [b, on] as const);
  await set(true); await page.waitForTimeout(ms); await set(false); await page.waitForTimeout(60);
};
const stick = async (axis: number, v: number, ms: number) => { const set = (v: number) => page.evaluate(([a, v]) => { (window as any).__pads[1].axes[a!] = v; }, [axis, v]); await set(v); await page.waitForTimeout(ms); await set(0); await page.waitForTimeout(60); };
const at = () => page.evaluate(() => {
  const f = document.querySelector<HTMLElement>('.pad-focus');
  return { screen: [...document.querySelectorAll('.screen.on')].map((e) => e.id).join(), focus: f?.dataset.nav ?? f?.id ?? '', pad: document.body.classList.contains('controller'), tab: document.querySelector('.set-tab.on')?.textContent, armed: !!document.querySelector('.armed'), hints: document.getElementById('padhints')!.textContent, seen: getComputedStyle(document.getElementById('padhints')!).display };
});
const is = async (what: string, want: Partial<Awaited<ReturnType<typeof at>>>) => { const got = await at(); check(Object.entries(want).every(([k, v]) => got[k as keyof typeof got] === v), what, got); };
const saved = (id: string) => page.evaluate((id) => JSON.parse(localStorage.getItem('cb.settings.v1') ?? '{}')[id], id);
const shot = (name: string) => page.screenshot({ path: join(out, `${name}.jpg`), type: 'jpeg', quality: 75 });

await page.goto(`${server.resolvedUrls!.local[0]}?q=low`);
await page.waitForFunction(() => (window as any).__cryo && document.getElementById('loading')!.classList.contains('off'), null, { timeout: 60_000 });
await press(DOWN); await is('title: the first press shows where you are', { screen: 'title', focus: 'startBtn', pad: true });
await press(RIGHT); await is('title: right goes to Levels', { focus: 'lvlBtn' });
await press(X); check((await page.evaluate(() => document.querySelector('.pad-focus')?.classList.contains('lcard'))) === true, 'title: Levels opens on its first card', await at());
await shot('title');
await press(O); await is('title: back closes the levels', { focus: 'lvlBtn' });
await press(LEFT); await press(X);
await page.waitForFunction(() => (window as any).__cryo.game.started, null, { timeout: 60_000 });
await page.waitForTimeout(700); await is('playing', { screen: '' });

await press(OPTIONS); await is('Options pauses, on Resume', { screen: 'pause', focus: 'resumeBtn', seen: 'flex' });
const clock = () => page.evaluate(() => (window as any).__cryo.game.time.now as number), t = await clock();
await page.waitForTimeout(150); check((await clock()) === t, 'the game stands still', [t, await clock()]);
await shot('pause');
await press(OPTIONS); await is('Options resumes', { screen: '' });
await press(OPTIONS); await press(O); await is('back resumes', { screen: '' });
await press(OPTIONS); await press(DOWN); await shot('pause-moved'); await press(UP); await press(UP); await is('up from the top comes round to the bottom', { focus: 'quitBtn' });
await press(X); await is('Quit asks first', { screen: 'pause', focus: 'quitBtn', armed: true }); await shot('sure');
await press(O); await is('back only takes the question away', { screen: 'pause', focus: 'quitBtn', armed: false });
await press(X); await press(UP); await is('so does moving off it', { focus: 'restartBtn', armed: false });
await press(DOWN); await press(DOWN); await stick(1, 1, 60); await is('the stick moves too', { focus: 'setBtn2' });

await press(X); await is('settings open on the first row', { screen: 'settings', focus: 'sens' });
await press(RIGHT); check(Math.abs((await saved('sens')) - 1.01) < 1e-6, 'a press moves a slider one step', await saved('sens'));
await press(RIGHT, 1700); check((await saved('sens')) > 1.8, 'holding it goes fast', await saved('sens'));
await press(DOWN); await press(RIGHT); check((await saved('dpi')) === '1600', 'right picks the next choice', await saved('dpi'));
await press(DOWN); await press(X); check((await saved('raw')) === false, 'select flips a switch', await saved('raw'));
await shot('settings');
await press(R1); await is('R1 turns the tab', { tab: 'VIDEO', focus: 'fov' });
await stick(3, 1, 500); check((await page.evaluate(() => document.querySelector('.set-list')!.scrollTop)) > 50, 'the right stick scrolls', 0); await shot('settings-video');
await press(L1); await press(L1); await is('L1 goes back, round the end', { tab: 'GAMEPLAY', focus: 'shake' });
await press(R1); await press(UP); await is('up from the first setting comes round to Back', { focus: 'back' });
await press(UP); await is('and up again is the last setting', { focus: 'doorAssist' }); await press(DOWN); await press(LEFT); await is('the foot of the panel is reachable', { focus: 'reset' });
await press(X); await is('Reset keeps your place', { focus: 'reset' }); check((await saved('sens')) === 1, 'and resets the tab', await saved('sens'));
await press(O); await is('back returns to Settings in the pause menu', { screen: 'pause', focus: 'setBtn2' });

await page.mouse.move(600, 300); await page.waitForTimeout(400); await press(DOWN); await is('(on the next one)', { focus: 'cpBtn' });
await page.mouse.move(604, 303); await page.waitForTimeout(60); await is('a knocked mouse changes nothing', { pad: true, focus: 'cpBtn' });
await page.mouse.move(700, 400); await page.waitForTimeout(60); await is('a moved one takes over', { pad: false, focus: '' });
await press(DOWN); await is('and the controller picks up where it was', { pad: true, focus: 'cpBtn' });
await press(OPTIONS); await is('Options resumes from anywhere in it', { screen: '' });

await page.evaluate(() => { (window as any).__pads[1] = null; }); await page.waitForTimeout(100);
check(await page.evaluate(() => document.getElementById('pause')!.classList.contains('on') && !document.getElementById('padlost')!.hidden), 'unplugging pauses and says so', await at());
await shot('unplugged');
await page.evaluate(() => { const p = (window as any).__pads; p[1] = structuredClone(p[0]); p[1].index = 1; }); await press(OPTIONS); await is('plugged in again, Options resumes', { screen: '' });
await page.evaluate(() => { (window as any).__cryo.finish(); }); await page.waitForTimeout(100);
await press(X); await is('a press from the fight does not answer the report', { screen: 'report' });
console.log(failed ? `${failed} FAILED` : 'all ok');
await browser.close(); await server.close(); process.exit(failed ? 1 : 0);

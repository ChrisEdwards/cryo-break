// Bundles the rough model of Aegis-9 and photographs it: node scripts/station/shot.mjs [folder, default docs/img/station]
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright-core';

const root = path.resolve(import.meta.dirname, '../..'), out = process.argv[2] ?? path.join(root, 'docs/img/station');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'station-')), bundle = path.join(tmp, 'bundle.js');
fs.mkdirSync(out, { recursive: true });
execFileSync(path.join(root, 'node_modules/.bin/rolldown'), [path.join(root, 'scripts/station/model.js'), '--file', bundle, '--format', 'iife'], { cwd: root });
const VIEWS = [ // name, width, height, eye, target, field of view
  ['side', 1000, 1200, [0, 138, 1500], [0, 138, 0], 23],
  ['above', 1100, 1200, [-560, 590, 840], [0, 140, 0], 31],
  ['below', 1100, 1200, [-430, -250, 620], [0, 118, 0], 42],
];
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] });
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('ERROR', e.message));
  await page.setContent('<body></body>');
  await page.addScriptTag({ content: fs.readFileSync(bundle, 'utf8') });
  for (const [name, w, h, ...view] of VIEWS) {
    await page.setViewportSize({ width: w, height: h });
    await page.evaluate((q) => window.shot(...q), [w, h, ...view]);
    await page.screenshot({ path: path.join(out, `${name}.jpg`), quality: 88 });
  }
} finally { await browser.close(); fs.rmSync(tmp, { recursive: true, force: true }); }

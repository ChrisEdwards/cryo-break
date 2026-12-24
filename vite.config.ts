import { configDefaults, defineConfig } from 'vitest/config';
import { levelBake } from './scripts/level-bake.ts';
import { loadFiles } from './scripts/load-files.ts';

// Relative base: the same build runs at the domain root (npm run dev / preview) and under a subpath
// (GitHub Pages serves this repo at /cryo-break/). Runtime audio paths use import.meta.env.BASE_URL.
export default defineConfig({
  base: './',
  plugins: [levelBake(), loadFiles()],
  // a test may be the first to look at a whole level's shapes, which is when they are made (src/render/later.ts)
  test: { exclude: [...configDefaults.exclude, '.claude/worktrees/**', 'playtest-out/**'], testTimeout: 300_000, hookTimeout: 300_000 }, // one limit for all: a shared CI runner takes up to 9 times as long as a desk machine, and a failed test stops the deploy
  // one bundle: three.js + the Rapier physics WASM inlined
  build: { chunkSizeWarningLimit: 6500 },
});

import { defineConfig } from 'vitest/config';
import { levelBake } from './scripts/level-bake.ts';

// Relative base: the same build runs at the domain root (npm run dev / preview) and under a subpath
// (GitHub Pages serves this repo at /cryo-break/). Runtime audio paths use import.meta.env.BASE_URL.
export default defineConfig({
  base: './',
  plugins: [levelBake()],
  // a test may be the first to look at a whole level's shapes, which is when they are made (src/render/later.ts)
  test: { testTimeout: 120000, hookTimeout: 120000 }, // building a whole level takes a shared CI runner up to 36 s, and a failed test stops the deploy
  // one bundle: three.js + the Rapier physics WASM inlined
  build: { chunkSizeWarningLimit: 6500 },
});

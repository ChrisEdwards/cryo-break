import { defineConfig } from 'vite';

// Relative base: the same build runs at the domain root (npm run dev / preview) and under a subpath
// (GitHub Pages serves this repo at /cryo-break/). Runtime audio paths use import.meta.env.BASE_URL.
export default defineConfig({
  base: './',
  // one bundle: three.js + the Rapier physics WASM inlined
  build: { chunkSizeWarningLimit: 6500 },
});

// Vite's part in src/boot/downloads.ts: the built page carries a list of what the engine and each level fetch, with its sizes,
// so that the loading screen knows the megabytes from the first moment. (GitHub Pages sends text packed with gzip.)
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import type { Plugin } from 'vite';
import { LEVEL_FILES } from '../src/levels/files.ts';
import type { FileList } from '../src/boot/downloads.ts';

const packed = (name: string, body: Uint8Array): [number, number] => [/\.(js|json|css)$/.test(name) ? gzipSync(body).length : body.length, body.length];

export function loadFiles(): Plugin {
  const root = resolve(import.meta.dirname, '..');
  return {
    name: 'load-files', apply: 'build', enforce: 'post',
    generateBundle(_, bundle) {
      const list: FileList = { files: {}, engine: [], levels: {} }, page = bundle['index.html'];
      const add = (name: string, body: string | Uint8Array) => { list.files[name] = packed(name, typeof body === 'string' ? Buffer.from(body) : body); return name; };
      for (const [name, made] of Object.entries(bundle)) {
        const body = made.type === 'chunk' ? made.code : made.source;
        if (/^assets\/(main|paint\.worker)-[^/]*\.js$/.test(name)) list.engine.push(add(name, body));
        if (name.startsWith('assets/level.worker-')) {
          const file = add(name, body);
          for (const id of ['wake-cycle', 'hydroponics']) (list.levels[id] ??= []).push(file);
        }
        if (name.startsWith('assets/foundry.worker-')) (list.levels['foundry-refit'] ??= []).push(add(name, body));
        if (name.startsWith('assets/habitation.worker-')) (list.levels.habitation ??= []).push(add(name, body));
        const level = name.match(/^baked\/(.+)\.json$/)?.[1]; if (level) (list.levels[level] ??= []).push(add(name, body));
      }
      for (const [level, files] of Object.entries(LEVEL_FILES)) for (const f of files) (list.levels[level] ??= []).push(add(f, readFileSync(resolve(root, 'public', f))));
      if (page?.type !== 'asset' || list.engine.length !== 2) throw new Error(`load-files: no page, or the engine is not two files but ${list.engine.join(', ') || 'none'}`);
      page.source = String(page.source).replace('</body>', `<script type="application/json" id="files">${JSON.stringify(list)}</script>\n</body>`);
    },
  };
}

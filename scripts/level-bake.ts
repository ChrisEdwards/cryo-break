// Vite's part in src/game/coplanar-bake.ts. A build works out each level's moves and ships them as baked/<level>.json:
// they are never committed, so they can't go stale or conflict. While developing, the first load of a changed level
// searches as it always did and leaves its answer here for the next one.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { runnerImport, type Plugin } from 'vite';

export function levelBake(): Plugin {
  const root = resolve(import.meta.dirname, '..'), kept = (id: string) => resolve(root, 'node_modules/.cache/cryo-bake', `${id}.json`);
  return {
    name: 'level-bake',
    async generateBundle() {
      const { module } = await runnerImport<typeof import('../src/dev/bake')>(resolve(root, 'src/dev/bake.ts'), { root, logLevel: 'error' });
      for (const [id, source] of Object.entries(await module.bakeLevels())) this.emitFile({ type: 'asset', fileName: `baked/${id}.json`, source });
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const id = req.url?.match(/^\/baked\/([\w-]+)\.json/)?.[1]; if (!id) return next();
        res.setHeader('content-type', 'application/json');
        if (req.method !== 'POST') { try { res.end(readFileSync(kept(id))); } catch { res.end('null'); } return; }
        const parts: Buffer[] = []; req.on('data', (d: Buffer) => parts.push(d));
        req.on('end', () => { mkdirSync(dirname(kept(id)), { recursive: true }); writeFileSync(kept(id), Buffer.concat(parts)); res.end('null'); });
      });
    },
  };
}

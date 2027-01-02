// Turns what scripts/playtests/habitation-map.js measured into the map page's pictures and data.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const { images, faults, ...data } = JSON.parse(readFileSync(process.argv[2]!, 'utf8')) as { images: string[]; faults: string[] };
if (faults.length) { console.error(`The route breaks:\n${faults.join('\n')}`); process.exit(1); }
mkdirSync('public/level-4-map', { recursive: true });
images.forEach((url, i) => writeFileSync(`public/level-4-map/deck-${i}.png`, Buffer.from(url.split(',')[1]!, 'base64')));
const short = JSON.stringify(data, (_, v) => typeof v === 'number' ? Math.round(v * 100) / 100 : v);
writeFileSync('public/level-4-map/data.js', `// Made by scripts/level-4-map.ts from the built level.\nconst BUILT = ${short};\n`);
console.log(`${images.length} decks, ${short.length} characters`);

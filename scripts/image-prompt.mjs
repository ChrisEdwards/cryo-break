// Puts a picture's text together with the shared blocks of docs/prompts/<level>-images.md.
//   node scripts/image-prompt.mjs foundry CF1            print one, ready to paste
//   node scripts/image-prompt.mjs foundry --all <dir>    one file for each
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const [level, code, dir] = process.argv.slice(2);
const doc = readFileSync(new URL(`../docs/prompts/${level}-images.md`, import.meta.url), 'utf8');
const text = {};
for (const m of doc.matchAll(/^### ([A-Z]+\d*)\b[^\n]*\n([\s\S]*?)(?=^##|^---|$(?![\s\S]))/gm)) {
  const body = /```text\n([\s\S]*?)\n```/.exec(m[2])?.[1];
  if (body) text[m[1]] ??= body; // a later correction under the same code stays in the doc only
}
const scene = Object.keys(text).filter((k) => /\d$/.test(k));
const full = (k) => {
  const parts = /^FS/.test(k) ? [text[k], text.SURFACE] : /^FM/.test(k) ? [text[k], text.SHEET] : /^ST\d/.test(k) ? [text[k], text.STATION] : /^SD/.test(k) ? [text[k], text.DETAIL] : /^PN/.test(k) ? [text[k]] : /^SP/.test(k) ? [text[k], text.FACE, text.BODY, text.SHEET] : [text[k], text.PLATE, text.SETTING, text.LOOK, text.TRUE, text.STYLE];
  // the master has no master to follow
  return parts.map((t) => (k === 'CF1' ? t.replace(/ The attached master picture shows[^\n]*/, ' The other two attached pictures are from this game’s finished levels: match their realism, density and polish, but none of their colours, materials or shapes.') : t)).join('\n\n');
};
if (code === '--all') {
  mkdirSync(dir, { recursive: true });
  for (const k of scene) writeFileSync(`${dir}/${k}.txt`, full(k) + '\n');
  console.log(`${scene.length} prompts in ${dir}: ${scene.join(' ')}`);
} else if (text[code]) console.log(full(code));
else { console.error(`No ${code}. There are: ${scene.join(' ')}`); process.exit(1); }

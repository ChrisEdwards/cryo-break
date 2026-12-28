// A checkout of your own, ready to run: branch, node_modules and the local keys. Node 22.18+ runs this directly.
//
//   npm run worktree -- <name> [from]    .claude/worktrees/<name> on a new branch <name>, from a branch or commit (default main)
//
// Remove it with `git worktree remove .claude/worktrees/<name>`.
import { execFileSync } from 'node:child_process';
import { existsSync, symlinkSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const [name, from = 'main'] = process.argv.slice(2);
if (!name || !/^[\w.-]+$/.test(name)) { console.error('usage: npm run worktree -- <name> [from]'); process.exit(1); }
const run = (cmd: string, ...args: string[]) => execFileSync(cmd, args, { cwd: main, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim();
let main = import.meta.dirname;
main = dirname(resolve(main, run('git', 'rev-parse', '--git-common-dir')));
const at = join(main, '.claude/worktrees', name);
if (existsSync(at)) { console.error(`${at} is already there`); process.exit(1); }
run('git', 'worktree', 'add', '-q', '-b', name, at, from);
// a clone, not a link: playtests keep a cache in node_modules, and two checkouts must not share it. Copy-on-write, so it's free
run('cp', process.platform === 'darwin' ? '-Rc' : '-R', join(main, 'node_modules'), join(at, 'node_modules'));
for (const cache of ['.vite', '.vite-playtest', '.vite-temp']) rmSync(join(at, 'node_modules', cache), { recursive: true, force: true });
for (const key of ['.env', '.env.local']) if (existsSync(join(main, key))) symlinkSync(join(main, key), join(at, key));
console.log(`${at}\non branch ${name}, from ${run('git', 'rev-parse', '--short', from)}`);

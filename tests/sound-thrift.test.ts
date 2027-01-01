import { expect, it } from 'vitest';
import { staffing } from '../src/staff';
import { latencyFor } from '../src/audio/thrift';

const sources = import.meta.glob<string>('../src/levels/*/*.ts', { query: '?raw', import: 'default', eager: true });

it('asks for a longer buffer in seconds on Linux, where the named hints give none, and nowhere else', () => {
  expect(latencyFor('Mozilla/5.0 (X11; Linux x86_64) Chrome/159.0.0.0')).toBeTypeOf('number');
  for (const agent of ['Macintosh; Intel Mac OS X 10_15_7', 'Windows NT 10.0; Win64; x64', 'Linux; Android 15; Pixel 9']) expect(latencyFor(agent)).toBe('interactive');
});

/** A track the level never named is fetched at the moment it is wanted: 8 s of no music on a slow connection */
it.each(['wake-cycle', 'hydroponics', 'foundry-refit'])('%s names every track it plays', (level) => {
  const code = Object.entries(sources).filter(([path]) => path.includes(`/${level}/`)).map(([, text]) => text).join('\n');
  const quoted = (text: string) => [...text.matchAll(/'([a-z_0-9]+)'/g)].map((m) => m[1]!);
  const named = quoted(/\btracks(?:: readonly CueId\[\] =|:) \[([^\]]*)\]/.exec(code)![1]!);
  const played = [...code.matchAll(/setMusicCue\('([a-z_0-9]+)'\)/g)].map((m) => m[1]!);
  const zones = /ZONE_MUSIC: Record<string, CueId> = \{([^}]*)\}/.exec(code), cue = /musicCue\((?:zone)?\)(?:: CueId)? \{([\s\S]*?)\n/.exec(code);
  if (zones) played.push(...quoted(zones[1]!)); else if (level === 'foundry-refit') played.push(...quoted(cue![1]!).filter((x) => x !== 'titan_dead'));
  expect(played.length).toBeGreaterThan(1);
  expect(named).toEqual(expect.arrayContaining(played));
});

it('keeps the crew small unless the machine has memory to spare', () => {
  expect(staffing({ hardwareConcurrency: 12, deviceMemory: 16 })).toEqual({ builders: 2, painters: 3 });
  expect(staffing({ hardwareConcurrency: 12 })).toEqual({ builders: 2, painters: 3 });
  expect(staffing({ hardwareConcurrency: 16, deviceMemory: 32 })).toEqual({ builders: 5, painters: 6 });
  expect(staffing({ hardwareConcurrency: 2, deviceMemory: 4 })).toEqual({ builders: 2, painters: 1 });
});

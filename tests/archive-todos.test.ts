// Chris's own list is what this moves about: nothing may be lost, and the headings have to stay.
import { expect, it } from 'vitest';
import { archive, content } from '../scripts/todo-lists';

const TODO = `# General
- [x] a
  - part of a

  more of a
- [ ] b

# Level 1
## Room: Atrium
- [x] c
- [x] half
  - [ ] still open

## Room: Dock
- [x] d

# Level 2
## Room: Atrium
- [x] e
`;
const OLD = `- [x] from before there were headings

# General
- [x] z

# Level 2
## Room: Pool
- [x] y
`;

it('moves finished items under the same headings, in the same order, and keeps every heading', () => {
  const r = archive(TODO, OLD);
  expect(r.todo).toBe(`# General
- [ ] b

# Level 1
- [ ] 

## Room: Atrium
- [x] half
  - [ ] still open

## Room: Dock
- [ ] 

# Level 2
- [ ] 

## Room: Atrium
- [ ] 
`);
  expect(r.archive).toBe(`- [x] from before there were headings

# General
- [x] z
- [x] a
  - part of a

  more of a

# Level 1
## Room: Atrium
- [x] c

## Room: Dock
- [x] d

# Level 2
## Room: Atrium
- [x] e

## Room: Pool
- [x] y
`);
  expect(r.moved).toBe(4); expect(r.held).toEqual(['- [x] half']);
  expect(content(r.todo, r.archive)).toEqual(content(TODO, OLD));
});

it('changes nothing the second time', () => {
  const once = archive(TODO, OLD), twice = archive(once.todo, once.archive);
  expect(twice).toMatchObject({ todo: once.todo, archive: once.archive, moved: 0 });
});

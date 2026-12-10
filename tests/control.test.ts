import { describe, it, expect } from 'vitest';
import { Restraint } from '../src/game/control';

describe('restraints', () => {
  it('everything is allowed until someone holds it back', () => {
    const r = new Restraint();
    expect(r.allows('move') && r.allows('look') && r.allows('act')).toBe(true);
    r.hold('guide');
    expect(r.allows('move') || r.allows('look') || r.allows('act')).toBe(false);
    r.release('guide');
    expect(r.allows('move')).toBe(true);
  });
  it('look but don\'t move: the camera stays yours', () => {
    const r = new Restraint();
    r.hold('thaw', ['move', 'act']);
    expect(r.allows('look')).toBe(true); expect(r.allows('move')).toBe(false); expect(r.allows('act')).toBe(false);
  });
  it('owners stack: an ability comes back only when every owner has let go', () => {
    const r = new Restraint();
    r.hold('thaw', ['move', 'act']); r.hold('guide');
    r.release('guide');
    expect(r.allows('look')).toBe(true); expect(r.allows('move')).toBe(false);
    expect(r.who('move')).toEqual(['thaw']);
    r.release('thaw');
    expect(r.allows('move')).toBe(true); expect(r.who()).toEqual([]);
  });
  it('holding again replaces what that owner held', () => {
    const r = new Restraint();
    r.hold('lift'); r.hold('lift', ['move']);
    expect(r.allows('look')).toBe(true); expect(r.allows('move')).toBe(false); expect(r.holding('lift')).toBe(true);
  });
});

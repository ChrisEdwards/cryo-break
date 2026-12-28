import { expect, it } from 'vitest';
import { nextMark } from '../src/audio/recorded';

it('brings a parked track back at a section you have not just heard', () => {
  const marks = [0, 40, 85, 115, 150, 185];
  expect(nextMark(marks, 0.2)).toBe(40);
  expect(nextMark(marks, 52)).toBe(85);
  expect(nextMark(marks, 200)).toBe(0); // past the last section it goes round
  expect(nextMark([], 73)).toBe(73); // no sections: carry on where it left off
});

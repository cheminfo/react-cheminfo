import { expect, test } from 'vitest';

import { CLOCKWISE_KEY, SHIFT_CAP, isBenchKey } from '../keys.ts';

test('a key of the bench answers to what KeyboardEvent.key reads, in any case', () => {
  const remove = { keys: ['delete', 'backspace'], caps: ['⌫'] };

  expect(isBenchKey(remove, 'Delete')).toBe(true);
  expect(isBenchKey(remove, 'backspace')).toBe(true);
  expect(isBenchKey(remove, 'x')).toBe(false);
});

test('the keys that turn say which one turns clockwise, and Shift has one cap', () => {
  expect(CLOCKWISE_KEY).toBe('arrowright');
  expect(SHIFT_CAP).toBe('⇧');
});

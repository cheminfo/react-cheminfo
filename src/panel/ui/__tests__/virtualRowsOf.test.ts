import { expect, test } from 'vitest';

import { virtualRowsOf } from '../useVirtualRows.ts';

function measure(): void {
  // A drawn row reports its height here; nothing is drawn in these tests.
}

test('the rows a virtualiser lays out, counted from what scrolls them, are drawn from the top of the list itself', () => {
  const items = [
    { index: 20, start: 1320, end: 1350 },
    { index: 21, start: 1350, end: 1380 },
    { index: 22, start: 1380, end: 1410 },
  ];

  expect(virtualRowsOf(items, 30_000, measure, 720)).toStrictEqual({
    indices: [20, 21, 22],
    before: 600,
    after: 29_310,
    measure,
  });
});

test('a virtualiser that lays out no row yet leaves the whole list below', () => {
  expect(virtualRowsOf([], 30_000, measure, 720)).toStrictEqual({
    indices: [],
    before: 0,
    after: 30_000,
    measure,
  });
});

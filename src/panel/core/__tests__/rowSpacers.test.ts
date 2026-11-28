import { expect, test } from 'vitest';

import { drawnRows, rowSpacers } from '../rowSpacers.ts';

test('the spacers carry the rows that were not drawn, above and below', () => {
  const drawn = [
    { start: 360, end: 378 },
    { start: 378, end: 396 },
    { start: 396, end: 414 },
  ];

  expect(rowSpacers(drawn, 9000)).toStrictEqual({ before: 360, after: 8586 });
});

test('the list is one spacer tall before a single row has been drawn', () => {
  expect(rowSpacers([], 9000)).toStrictEqual({ before: 0, after: 9000 });
});

test('a table showing its first rows leaves nothing above them', () => {
  const drawn = [
    { start: 0, end: 18 },
    { start: 18, end: 36 },
  ];

  expect(rowSpacers(drawn, 36)).toStrictEqual({ before: 0, after: 0 });
});

test('rows measured taller than the list was reckoned to be leave no gap under it', () => {
  const drawn = [{ start: 0, end: 40 }];

  expect(rowSpacers(drawn, 36)).toStrictEqual({ before: 0, after: 0 });
});

test('an empty table asks for no room at all', () => {
  expect(rowSpacers([], 0)).toStrictEqual({ before: 0, after: 0 });
});

test('a list starting under a header leaves the header out of its spacers', () => {
  const drawn = [
    { start: 30, end: 66 },
    { start: 66, end: 102 },
  ];

  expect(rowSpacers(drawn, 4896, 30)).toStrictEqual({ before: 0, after: 4824 });
});

test('the rows a virtualiser lays out, counted from what scrolls them, are drawn from the top of the list itself', () => {
  const items = [
    { index: 20, start: 1320, end: 1350 },
    { index: 21, start: 1350, end: 1380 },
    { index: 22, start: 1380, end: 1410 },
  ];

  expect(drawnRows(items, 30_000, 720)).toStrictEqual({
    indices: [20, 21, 22],
    before: 600,
    after: 29_310,
  });
});

test('a virtualiser that lays out no row yet leaves the whole list below', () => {
  expect(drawnRows([], 30_000, 720)).toStrictEqual({
    indices: [],
    before: 0,
    after: 30_000,
  });
});

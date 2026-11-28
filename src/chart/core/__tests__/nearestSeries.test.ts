import { expect, test } from 'vitest';

import { nearestSeries } from '../nearestSeries.ts';

// Value 0 at pixel 200, 10 pixels a unit upwards.
const Y = { offset: 200, factor: -10 };

const SERIES = [
  { id: 'a', values: [1, 5, Number.NaN] },
  { id: 'b', values: [4, 5, Number.NaN] },
];

test('the series drawn nearest the pointer at a slot is the one pointed at; the first on a tie; none without a value', () => {
  expect([
    nearestSeries(SERIES, 0, 192, Y),
    nearestSeries(SERIES, 0, 168, Y),
    nearestSeries(SERIES, 1, 100, Y),
    nearestSeries(SERIES, 2, 150, Y),
    nearestSeries([], 0, 150, Y),
  ]).toStrictEqual(['a', 'b', 'a', null, null]);
});

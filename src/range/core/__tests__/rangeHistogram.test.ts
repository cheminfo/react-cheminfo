import { expect, test } from 'vitest';

import {
  DEFAULT_HISTOGRAM_BINS,
  rangeHistogramCounts,
  rangeHistogramPath,
} from '../rangeHistogram.ts';

test('the outline steps through each bin, scaled to the tallest', () => {
  expect(rangeHistogramPath([2, 4, 0, 1])).toBe(
    'M0 1V0.5H0.25V0H0.5V1H0.75V0.75H1V1Z',
  );
});

test('typed counts are read in place, and coordinates keep five decimals', () => {
  expect(rangeHistogramPath(Float64Array.from([1, 3, 3]))).toBe(
    'M0 1V0.66667H0.33333V0H0.66667V0H1V1Z',
  );
});

test('a histogram with nothing counted draws nothing', () => {
  expect(rangeHistogramPath([0, 0, 0])).toBe('');
  expect(rangeHistogramPath([])).toBe('');
});

test('values are counted in equal bins, the high end in the last one', () => {
  const values = [0, 1, 2.5, 5, 9.99, 10];

  expect(rangeHistogramCounts(values, [0, 10], { bins: 4 })).toStrictEqual(
    Uint32Array.from([2, 1, 1, 2]),
  );
});

test('values off the track or not finite are skipped, not piled at an end', () => {
  const values = Float64Array.from([
    -1,
    3,
    11,
    Number.NaN,
    Infinity,
    -Infinity,
  ]);

  expect(rangeHistogramCounts(values, [0, 10], { bins: 2 })).toStrictEqual(
    Uint32Array.from([1, 0]),
  );
});

test('log bins are equal in decades, and skip what is at or below zero', () => {
  const values = [1, 5, 10, 99, 100, 1e4, 0, -5, 0.5, 2e4, Number.NaN];

  expect(
    rangeHistogramCounts(values, [1, 1e4], { bins: 4, scale: 'log' }),
  ).toStrictEqual(Uint32Array.from([2, 2, 1, 1]));
});

test('the bins default to fifty, and a count that is not whole falls back', () => {
  expect(rangeHistogramCounts([], [0, 1])).toHaveLength(DEFAULT_HISTOGRAM_BINS);
  expect(rangeHistogramCounts([0.5], [0, 1], { bins: 2.5 })).toHaveLength(50);
  expect(rangeHistogramCounts([0.5], [0, 1], { bins: 0 })).toHaveLength(50);
});

test('a domain no track can be drawn along counts nothing', () => {
  expect(rangeHistogramCounts([0, 1, 2], [0, 0], { bins: 3 })).toStrictEqual(
    new Uint32Array(3),
  );
  expect(
    rangeHistogramCounts([1, 2], [0, 10], { bins: 2, scale: 'log' }),
  ).toStrictEqual(new Uint32Array(2));
});

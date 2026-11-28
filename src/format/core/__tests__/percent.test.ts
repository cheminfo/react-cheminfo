import { expect, test } from 'vitest';

import { fromPercent, toPercent } from '../percent.ts';

test('the percentage of a share is left unrounded, for whoever writes it to round', () => {
  expect([
    toPercent(0.742),
    toPercent(0.25),
    toPercent(0.4237),
    toPercent(1),
    toPercent(0),
  ]).toStrictEqual([74.2, 25, 42.370000000000005, 100, 0]);
});

test('a percentage typed is kept as the share it is, the inverse of the percentage written', () => {
  expect([
    fromPercent(25),
    fromPercent(42.5),
    fromPercent(100),
    fromPercent(0),
    fromPercent(toPercent(0.375)),
  ]).toStrictEqual([0.25, 0.425, 1, 0, 0.375]);
});

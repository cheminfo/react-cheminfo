import { expect, test } from 'vitest';

import { rowRevealShift } from '../rowReveal.ts';

/** A region whose rows are read from 125 (under a 25 px header) to 400. */
const VIEW = { top: 125, bottom: 400 };

test('a row wholly where rows are read stays where it is, a pixel of slack on each side', () => {
  const shown = { top: 0, bottom: 900 };

  expect([
    rowRevealShift({ row: { top: 125, bottom: 161 }, view: VIEW, shown }),
    rowRevealShift({ row: { top: 364, bottom: 400 }, view: VIEW, shown }),
    rowRevealShift({ row: { top: 124.5, bottom: 160.5 }, view: VIEW, shown }),
    rowRevealShift({ row: { top: 364.6, bottom: 400.6 }, view: VIEW, shown }),
  ]).toStrictEqual([0, 0, 0, 0]);
});

test('a row under the header, past the bottom, or far away is scrolled to the middle of the rows’ view', () => {
  const shown = { top: 0, bottom: 900 };

  expect([
    rowRevealShift({ row: { top: 107, bottom: 143 }, view: VIEW, shown }),
    rowRevealShift({ row: { top: 380, bottom: 416 }, view: VIEW, shown }),
    rowRevealShift({ row: { top: 3437, bottom: 3473 }, view: VIEW, shown }),
  ]).toStrictEqual([-137.5, 135.5, 3192.5]);
});

test('a row inside the region but outside a box around it — a panel sharing the column clips it — is brought in too', () => {
  expect(
    rowRevealShift({
      row: { top: 300, bottom: 336 },
      view: VIEW,
      shown: { top: 0, bottom: 320 },
    }),
  ).toBe(55.5);
});

test('the Objects table’s rows under its sticky header: wholly shown or not, as it read them by hand', () => {
  const view = { top: 130, bottom: 400 };
  const shown = { top: 0, bottom: 900 };
  const shift = (top: number) =>
    rowRevealShift({ row: { top, bottom: top + 36 }, view, shown });

  expect([
    shift(130),
    shift(364),
    shift(112),
    shift(380),
    shift(2700),
  ]).toStrictEqual([0, 0, -135, 133, 2453]);
});

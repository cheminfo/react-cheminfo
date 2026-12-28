import { expect, test } from 'vitest';

import { moveItems, scaledValues, transformCaptions } from '../transform.ts';
import type { Bench, Catalog, Piece } from '../types.ts';

type Kind = 'rail';

const CATALOG: Catalog<Kind> = {
  rail: {
    name: 'rail',
    hint: 'A rail.',
    parameters: [
      {
        key: 'length',
        label: 'Length',
        unit: 'm',
        initial: 4,
        min: 1.5,
        max: 8,
        step: 0.5,
        scaled: true,
      },
      {
        key: 'mass',
        label: 'Mass',
        unit: 'kg',
        initial: 2,
        min: 0.1,
        max: 20,
        step: 0.5,
      },
    ],
  },
};

const BENCH: Bench<Kind> = {
  pieces: [
    {
      id: 'rail1',
      kind: 'rail',
      x: 100,
      y: 300,
      angle: 0,
      values: { length: 4, mass: 2 },
    },
    {
      id: 'rail2',
      kind: 'rail',
      x: 300,
      y: 300,
      angle: 350,
      values: { length: 6, mass: 3 },
    },
  ],
  texts: [{ type: 'text', id: 't1', x: 200, y: 250, text: 'μ' }],
};

test('several items move together, by the same shift, and the others stay', () => {
  const moved = moveItems(BENCH, ['rail1', 't1'], { x: 10.12, y: -5 });

  expect(moved.pieces).toStrictEqual([
    { ...BENCH.pieces[0], x: 110.12, y: 295 },
    BENCH.pieces[1],
  ]);
  expect(moved.texts).toStrictEqual([
    { type: 'text', id: 't1', x: 210.12, y: 245, text: 'μ' },
  ]);
});

test('a scale takes the lengths of a piece alone, within their bounds', () => {
  const short = BENCH.pieces[0] as Piece<Kind>;
  const long = BENCH.pieces[1] as Piece<Kind>;

  expect(scaledValues(short, CATALOG, 1.5)).toStrictEqual({
    length: 6,
    mass: 2,
  });
  // 6 m × 1.5 is past the longest a rail is.
  expect(scaledValues(long, CATALOG, 1.5)).toStrictEqual({
    length: 8,
    mass: 3,
  });
  expect(scaledValues(short, CATALOG, 0.123)).toStrictEqual({
    length: 1.5,
    mass: 2,
  });
  expect(scaledValues(short, CATALOG, 1)).toBe(short.values);
});

test('a caption scales and turns with the selection, the pieces stay', () => {
  const turned = transformCaptions(
    BENCH,
    ['rail1', 't1'],
    { pivot: { x: 200, y: 300 }, scale: 2, rotation: 90 },
    15,
  );

  expect(turned.pieces).toBe(BENCH.pieces);
  expect(turned.texts).toStrictEqual([
    {
      type: 'text',
      id: 't1',
      x: 300,
      y: 300,
      text: 'μ',
      size: 30,
      rotation: 90,
    },
  ]);
});

import { expect, test } from 'vitest';

import { moveItems, transformItems } from '../transform.ts';
import type { Bench, Catalog } from '../types.ts';

type Kind = 'lens';

const CATALOG: Catalog<Kind> = {
  lens: {
    name: 'lens',
    hint: 'A lens.',
    parameters: [
      {
        key: 'focalLength',
        label: 'Focal length',
        unit: 'mm',
        initial: 100,
        min: -500,
        max: 500,
        step: 10,
        scaled: true,
      },
      {
        key: 'tilt',
        label: 'Tilt',
        unit: '°',
        initial: 0,
        min: -90,
        max: 90,
        step: 1,
      },
    ],
  },
};

const BENCH: Bench<Kind> = {
  pieces: [
    {
      id: 'lens1',
      kind: 'lens',
      x: 100,
      y: 300,
      angle: 0,
      values: { focalLength: 100, tilt: 10 },
    },
    {
      id: 'lens2',
      kind: 'lens',
      x: 300,
      y: 300,
      angle: 350,
      values: { focalLength: -300, tilt: 0 },
    },
    {
      id: 'lens3',
      kind: 'lens',
      x: 600,
      y: 300,
      angle: 0,
      values: { focalLength: 50, tilt: 0 },
    },
  ],
  texts: [{ type: 'text', id: 't1', x: 200, y: 250, text: 'f' }],
};

test('several items move together, the others stay', () => {
  const moved = moveItems(BENCH, ['lens1', 't1'], { x: 10.123, y: -5 });

  expect(moved.pieces.map(({ x, y }) => ({ x, y }))).toStrictEqual([
    { x: 110.12, y: 295 },
    { x: 300, y: 300 },
    { x: 600, y: 300 },
  ]);
  expect(moved.texts?.[0]).toMatchObject({ x: 210.12, y: 245 });
});

test('a scale moves the pieces about the pivot and scales their lengths alone', () => {
  const scaled = transformItems(
    BENCH,
    CATALOG,
    ['lens1', 'lens2'],
    { pivot: { x: 100, y: 300 }, scale: 2, rotation: 0 },
    15,
  );

  expect(scaled.pieces[0]).toStrictEqual({
    ...BENCH.pieces[0],
    values: { focalLength: 200, tilt: 10 },
  });
  // Moved twice as far from the pivot; the focal length is held at its bound.
  expect(scaled.pieces[1]).toStrictEqual({
    ...BENCH.pieces[1],
    x: 500,
    values: { focalLength: -500, tilt: 0 },
  });
  expect(scaled.pieces[2]).toBe(BENCH.pieces[2]);
});

test('a turn turns the pieces about the pivot and adds to their own turn', () => {
  const turned = transformItems(
    BENCH,
    CATALOG,
    ['lens1', 'lens2', 't1'],
    { pivot: { x: 200, y: 300 }, scale: 1, rotation: 90 },
    15,
  );

  expect(
    turned.pieces.map(({ x, y, angle, values }) => ({ x, y, angle, values })),
  ).toStrictEqual([
    { x: 200, y: 200, angle: 90, values: { focalLength: 100, tilt: 10 } },
    { x: 200, y: 400, angle: 80, values: { focalLength: -300, tilt: 0 } },
    { x: 600, y: 300, angle: 0, values: { focalLength: 50, tilt: 0 } },
  ]);
  expect(turned.texts?.[0]).toMatchObject({ x: 250, y: 300, rotation: 90 });
});

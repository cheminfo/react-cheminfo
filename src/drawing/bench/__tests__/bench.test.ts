import { expect, test } from 'vitest';

import {
  EMPTY_BENCH,
  addPiece,
  freeId,
  isEmptyBench,
  keptValue,
  movePiece,
  normalizeBenchAngle,
  pieceById,
  removePiece,
  setPieceValue,
  turnPiece,
} from '../bench.ts';
import { readBench } from '../readBench.ts';
import type { Catalog, ParameterSpec } from '../types.ts';

type Kind = 'weight' | 'switch';

const CATALOG: Catalog<Kind> = {
  weight: {
    name: 'weight',
    hint: 'A weight.',
    parameters: [
      {
        key: 'mass',
        label: 'Mass',
        unit: 'kg',
        initial: 2,
        min: 0.1,
        max: 50,
        step: 0.1,
      },
    ],
  },
  switch: {
    name: 'switch',
    hint: 'A switch.',
    parameters: [
      {
        key: 'closed',
        label: 'Closed',
        initial: 1,
        min: 0,
        max: 1,
        step: 1,
        toggle: true,
      },
    ],
  },
};

test('a piece is put down with the values its kind starts from, under a free name', () => {
  const first = addPiece(EMPTY_BENCH, 'weight', CATALOG.weight, {
    x: 10.004,
    y: 20,
    angle: -90,
  });
  const second = addPiece(first.bench, 'weight', CATALOG.weight, {
    x: 0,
    y: 0,
  });

  expect(isEmptyBench(EMPTY_BENCH)).toBe(true);
  expect(first.id).toBe('weight1');
  expect(second.id).toBe('weight2');
  expect(pieceById(second.bench, 'weight1')).toStrictEqual({
    id: 'weight1',
    kind: 'weight',
    x: 10,
    y: 20,
    angle: 270,
    values: { mass: 2 },
  });
});

test('a piece is moved, turned and set, each a change only when something moves', () => {
  const { bench, id } = addPiece(EMPTY_BENCH, 'weight', CATALOG.weight, {
    x: 0,
    y: 0,
  });
  const moved = movePiece(bench, id, { x: 5, y: 6 });

  expect(movePiece(moved, id, { x: 5, y: 6 })).toBe(moved);
  expect(turnPiece(moved, id, 450).pieces[0]?.angle).toBe(90);
  expect(
    setPieceValue(moved, CATALOG, id, 'mass', 80).pieces[0]?.values,
  ).toStrictEqual({ mass: 50 });
  expect(setPieceValue(moved, CATALOG, id, 'colour', 3)).toBe(moved);
  expect(setPieceValue(moved, CATALOG, id, 'mass', Number.NaN)).toBe(moved);
  expect(removePiece(moved, id)).toStrictEqual(EMPTY_BENCH);
  expect(removePiece(moved, 'nothing')).toBe(moved);
});

test('names and angles are kept tidy', () => {
  expect(freeId({ pieces: [] }, 'switch')).toBe('switch1');
  expect(normalizeBenchAngle(-0.04)).toBe(0);
  expect(normalizeBenchAngle(359.97)).toBe(0);
  expect(normalizeBenchAngle(-45)).toBe(315);
});

test('a bench read back keeps what fits the catalog and clamps what overflows', () => {
  const read = readBench(
    {
      pieces: [
        {
          id: 'w1',
          kind: 'weight',
          x: 1,
          y: 2,
          angle: 720,
          values: { mass: 999 },
        },
        { id: 'w1', kind: 'weight', x: 3, y: 4 },
        { id: 's1', kind: 'switch', x: 5, y: 6, values: { closed: 'yes' } },
        { id: 'x1', kind: 'unknown', x: 0, y: 0 },
        { id: 'w2', kind: 'weight', x: 'a', y: 0 },
        'garbage',
      ],
    },
    CATALOG,
  );

  expect(read).toStrictEqual({
    pieces: [
      { id: 'w1', kind: 'weight', x: 1, y: 2, angle: 0, values: { mass: 50 } },
      { id: 's1', kind: 'switch', x: 5, y: 6, angle: 0, values: { closed: 1 } },
    ],
  });
  expect(readBench({ pieces: 'none' }, CATALOG)).toBeUndefined();
  expect(readBench(null, CATALOG)).toBeUndefined();
});

test('a whole-number setting is rounded, and every setting kept within its bounds', () => {
  const count = {
    key: 'rays',
    label: 'Rays',
    initial: 5,
    min: 1,
    max: 21,
    step: 1,
    integer: true,
  };
  const mass = CATALOG.weight.parameters[0] as ParameterSpec;

  expect(keptValue(count, 7.5)).toBe(8);
  expect(keptValue(count, 40)).toBe(21);
  expect(keptValue(mass, 0.25)).toBe(0.25);
  expect(keptValue(mass, -3)).toBe(0.1);
});

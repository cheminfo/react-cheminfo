import { expect, test } from 'vitest';

import { moveItems, turnItems } from '../transform.ts';
import type { Bench } from '../types.ts';

type Kind = 'block';

const BENCH: Bench<Kind> = {
  pieces: [
    {
      id: 'block1',
      kind: 'block',
      x: 120,
      y: 80,
      angle: 0,
      values: { size: 2 },
    },
    {
      id: 'block2',
      kind: 'block',
      x: 200,
      y: 80,
      angle: 90,
      values: { size: 1 },
    },
    {
      id: 'block3',
      kind: 'block',
      x: 400,
      y: 400,
      angle: 0,
      values: { size: 1 },
    },
  ],
  texts: [{ type: 'text', id: 'text1', x: 160, y: 40, text: 'R' }],
};

test('several items move together, the others stay', () => {
  const moved = moveItems(BENCH, ['block1', 'text1'], { x: 40.123, y: -40 });

  expect(moved.pieces[0]).toStrictEqual({
    ...BENCH.pieces[0],
    x: 160.12,
    y: 40,
  });
  expect(moved.pieces[1]).toBe(BENCH.pieces[1]);
  expect(moved.pieces[2]).toBe(BENCH.pieces[2]);
  expect(moved.texts).toStrictEqual([
    { type: 'text', id: 'text1', x: 200.12, y: 0, text: 'R' },
  ]);
  expect(moveItems(BENCH, ['block1'], { x: 0, y: 0 })).toBe(BENCH);
});

test('a quarter turn carries the items about the pivot, adds to the parts’ own turn and keeps text upright', () => {
  const turned = turnItems(BENCH, ['block1', 'block2', 'text1'], {
    pivot: { x: 160, y: 80 },
    rotation: 90,
  });

  expect(turned.pieces).toStrictEqual([
    { ...BENCH.pieces[0], x: 160, y: 40, angle: 90 },
    { ...BENCH.pieces[1], x: 160, y: 120, angle: 180 },
    BENCH.pieces[2],
  ]);
  expect(turned.pieces[2]).toBe(BENCH.pieces[2]);
  // The words turn with their anchor.
  expect(turned.texts).toStrictEqual([
    { type: 'text', id: 'text1', x: 200, y: 80, text: 'R' },
  ]);
});

test('three quarters turn the other way, and a whole turn changes nothing', () => {
  const turned = turnItems(BENCH, ['block1', 'text1'], {
    pivot: { x: 160, y: 80 },
    rotation: 270,
  });

  expect(turned.pieces[0]).toStrictEqual({
    ...BENCH.pieces[0],
    x: 160,
    y: 120,
    angle: 270,
  });
  expect(turned.texts).toStrictEqual([
    { type: 'text', id: 'text1', x: 120, y: 80, text: 'R' },
  ]);
  expect(
    turnItems(BENCH, ['block1'], { pivot: { x: 0, y: 0 }, rotation: 360 }),
  ).toBe(BENCH);
});

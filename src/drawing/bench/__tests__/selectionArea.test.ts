import { expect, test } from 'vitest';

import type { DrawText } from '../../core/captions.ts';
import type { BenchGeometry } from '../selectionArea.ts';
import {
  captionGeometry,
  itemsBox,
  itemsInBox,
  itemsInLoop,
} from '../selectionArea.ts';
import type { Bench, Piece } from '../types.ts';

const HALF = 10;

const GEOMETRY: BenchGeometry = {
  pieceBox: (piece) => ({
    x: piece.x - HALF,
    y: piece.y - HALF,
    width: 2 * HALF,
    height: 2 * HALF,
  }),
  pieceOutline: (piece) => [
    { x: piece.x - HALF, y: piece.y - HALF },
    { x: piece.x + HALF, y: piece.y - HALF },
    { x: piece.x + HALF, y: piece.y + HALF },
    { x: piece.x - HALF, y: piece.y + HALF },
  ],
  ...captionGeometry({
    bondLength: 30,
    lineWidth: 1.4,
    fontFamily: 'Arial',
    captionSize: 15,
    captionFamily: 'Arial',
    color: '#000000',
  }),
};

function piece(id: string, x: number, y: number): Piece {
  return { id, kind: 'block', x, y, angle: 0, values: {} };
}

// Two blocks side by side, a third below the first, and a caption under the
// second.
const BENCH: Bench = {
  pieces: [piece('a', 100, 100), piece('b', 300, 100), piece('c', 100, 300)],
  texts: [{ type: 'text', id: 't1', x: 300, y: 200, text: 'A' }],
};

test('a box selects what it wholly encloses, pieces first and captions last', () => {
  expect(
    itemsInBox(BENCH, { x: 80, y: 80, width: 40, height: 40 }, GEOMETRY),
  ).toStrictEqual(['a']);
  expect(
    itemsInBox(BENCH, { x: 80, y: 80, width: 260, height: 60 }, GEOMETRY),
  ).toStrictEqual(['a', 'b']);
  expect(
    itemsInBox(BENCH, { x: 0, y: 0, width: 400, height: 400 }, GEOMETRY),
  ).toStrictEqual(['a', 'b', 'c', 't1']);
  expect(
    itemsInBox(BENCH, { x: 250, y: 150, width: 100, height: 100 }, GEOMETRY),
  ).toStrictEqual(['t1']);
});

test('a box that takes only a part of an item selects nothing of it', () => {
  expect(
    itemsInBox(BENCH, { x: 80, y: 80, width: 15, height: 15 }, GEOMETRY),
  ).toStrictEqual([]);
});

test('a loop selects what it wholly encloses, by the same rules as a box', () => {
  const loop = [
    { x: 80, y: 280 },
    { x: 120, y: 280 },
    { x: 120, y: 320 },
    { x: 80, y: 320 },
  ];

  expect(itemsInLoop(BENCH, loop, GEOMETRY)).toStrictEqual(['c']);
  expect(itemsInLoop(BENCH, loop.slice(0, 2), GEOMETRY)).toStrictEqual([]);
});

test('the box of what some items draw', () => {
  expect(itemsBox(BENCH, ['nothing'], GEOMETRY)).toBeUndefined();
  expect(itemsBox(BENCH, ['a'], GEOMETRY)).toStrictEqual({
    x: 90,
    y: 90,
    width: 20,
    height: 20,
  });
  expect(itemsBox(BENCH, ['a', 'c'], GEOMETRY)).toStrictEqual({
    x: 90,
    y: 90,
    width: 20,
    height: 220,
  });

  const caption = BENCH.texts?.[0] as DrawText;

  expect(itemsBox(BENCH, ['t1'], GEOMETRY)).toStrictEqual(
    GEOMETRY.captionBox(caption),
  );
});

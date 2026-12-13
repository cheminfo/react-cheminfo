import { expect, test } from 'vitest';

import { newGraphic } from '../graphicEdits.ts';
import { clickedGraphic, draggedGraphic } from '../graphicTools.ts';
import type { NewGraphic } from '../graphics.ts';

const L = 14.4;
const SHAPE = { type: 'graphic', id: 'd1', kind: 'shape' } as const;

// A shape as a drawing adds it, rounded and given the first identifier.
function added(graphic: NewGraphic | undefined) {
  return graphic ? newGraphic(graphic, 'd1') : undefined;
}

test('a click places a shape at its own height, as wide as its proportions, centred', () => {
  expect(
    added(clickedGraphic({ shape: 'star' }, { x: 10, y: 20 }, L)),
  ).toStrictEqual({
    ...SHAPE,
    shape: 'star',
    x: -5.14,
    y: 5.6,
    width: 30.28,
    height: 28.8,
  });
  expect(
    added(clickedGraphic({ shape: 'triangle' }, { x: 10, y: 20 }, L)),
  ).toStrictEqual({
    ...SHAPE,
    shape: 'triangle',
    x: -4.4,
    y: 7.53,
    width: 28.8,
    height: 24.94,
  });
});

test('a drag spans a shape from corner to corner, and Shift keeps its proportions', () => {
  const start = { x: 0, y: 0 };
  const end = { x: 40, y: 10 };
  const triangle = { ...SHAPE, shape: 'triangle', x: 0, y: 0, width: 40 };

  expect(
    added(
      draggedGraphic({ shape: 'triangle' }, start, end, {
        unit: L,
        even: false,
      }),
    ),
  ).toStrictEqual({ ...triangle, height: 10 });
  expect(
    added(
      draggedGraphic({ shape: 'triangle' }, start, end, {
        unit: L,
        even: true,
      }),
    ),
  ).toStrictEqual({ ...triangle, height: 34.64 });
  // Up and to the left, a six-pointed star as narrow as a hexagon.
  expect(
    added(
      draggedGraphic(
        { shape: 'star', params: { points: 6 } },
        start,
        { x: -20, y: -40 },
        { unit: L, even: true },
      ),
    ),
  ).toStrictEqual({
    ...SHAPE,
    shape: 'star',
    params: { points: 6 },
    x: -34.64,
    y: -40,
    width: 34.64,
    height: 40,
  });
  expect(
    draggedGraphic(
      { shape: 'star' },
      start,
      { x: 2, y: 2 },
      {
        unit: L,
        even: false,
      },
    ),
  ).toBeUndefined();
});

test('a shape in hand places only the values that differ from its defaults', () => {
  expect(
    added(
      clickedGraphic(
        { shape: 'star', params: { points: 5, inner: 0.5 } },
        { x: 0, y: 0 },
        L,
      ),
    ),
  ).toStrictEqual({
    ...SHAPE,
    shape: 'star',
    params: { inner: 0.5 },
    x: -15.14,
    y: -14.4,
    width: 30.28,
    height: 28.8,
  });
  expect(
    added(
      clickedGraphic(
        { shape: 'block-arrow', params: { head: 0.5 } },
        { x: 0, y: 0 },
        L,
      ),
    ),
  ).toStrictEqual({
    ...SHAPE,
    shape: 'block-arrow',
    x: -21.6,
    y: -10.8,
    width: 43.2,
    height: 21.6,
  });
});

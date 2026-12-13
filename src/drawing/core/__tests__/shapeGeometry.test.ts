import { expect, test } from 'vitest';

import { patchedGraphic } from '../graphicEdits.ts';
import type { DrawShapeGraphic } from '../graphics.ts';
import { placedShape } from '../shapeGeometry.ts';

import { vertices, xy } from './shapeTesting.ts';

const TRIANGLE: DrawShapeGraphic = {
  type: 'graphic',
  id: 'd1',
  kind: 'shape',
  shape: 'triangle',
  x: 10,
  y: 20,
  width: 100,
  height: 60,
};

test('a shape is moved to its box and turned about the middle of it', () => {
  const placed = placedShape(TRIANGLE);

  expect(placed.contours).toHaveLength(1);
  expect(vertices(placed.contours[0])).toStrictEqual(
    xy('60 20, 110 80, 10 80'),
  );
  expect(placed.holes).toStrictEqual([]);

  // A quarter turn clockwise about (50, 30): the apex points right.
  const turned = placedShape({ ...TRIANGLE, x: 0, y: 0, rotation: 90 });

  expect(vertices(turned.contours[0])).toStrictEqual(
    xy('80 30, 20 80, 20 -20'),
  );
  expect(turned.chains).toHaveLength(1);
  expect(turned.chains[0]).toHaveLength(4);
});

test('a head too long for its box is drawn shorter and stored as it was set', () => {
  const arrow: DrawShapeGraphic = {
    ...TRIANGLE,
    shape: 'block-arrow',
    width: 600,
    params: { head: 5 },
  };
  const squashed = patchedGraphic(arrow, { width: 100 });

  expect(squashed).toStrictEqual({ ...arrow, width: 100 });
  expect(placedShape(arrow).values).toStrictEqual({ shaft: 0.5, head: 5 });
  expect(placedShape(squashed as DrawShapeGraphic).values).toStrictEqual({
    shaft: 0.5,
    head: 100 / 60,
  });
  // Stretched back, the arrow is the arrow it was.
  expect(patchedGraphic(squashed, { width: 600 })).toStrictEqual(arrow);
});

test('a shape is placed once per graphic, and again once it is a new one', () => {
  const placed = placedShape(TRIANGLE);
  const copy = { ...TRIANGLE };

  expect(placedShape(TRIANGLE)).toBe(placed);
  expect(placedShape(copy)).not.toBe(placed);
  expect(placedShape(copy)).toStrictEqual(placed);
});

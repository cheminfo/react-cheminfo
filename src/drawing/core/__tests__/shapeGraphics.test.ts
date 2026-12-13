import { expect, test } from 'vitest';

import {
  patchedGraphic,
  scaleGraphic,
  transformGraphic,
} from '../graphicEdits.ts';
import { distanceToGraphic } from '../graphicOutline.ts';
import type { DrawGraphic, DrawShapeGraphic } from '../graphics.ts';
import { graphicCorners, isBoxGraphic, isClosedGraphic } from '../graphics.ts';
import { parseGraphic } from '../parseGraphic.ts';

import { roundedPoints, xy } from './shapeTesting.ts';

const STAR: DrawShapeGraphic = {
  type: 'graphic',
  id: 'd1',
  kind: 'shape',
  shape: 'star',
  x: 0,
  y: 0,
  width: 100,
  height: 60,
};
const FILL = '#56b4e9';

test('a shape is a box with an outline that closes', () => {
  expect(isBoxGraphic(STAR)).toBe(true);
  expect(isClosedGraphic(STAR)).toBe(true);
});

test('a shape is read back only when the catalogue knows it, with only the values it declares', () => {
  expect(
    parseGraphic({
      ...STAR,
      params: { points: 6.4, inner: 0.5, slant: 2 },
      radius: 3,
      rotation: 450,
      fill: '#e69f00',
    }),
  ).toStrictEqual({
    ...STAR,
    params: { points: 6, inner: 0.5 },
    rotation: 90,
    fill: '#e69f00',
  });
  expect(parseGraphic({ ...STAR, params: { points: 5 } })).toStrictEqual(STAR);
  expect(parseGraphic({ ...STAR, shape: 'hexagram' })).toBeUndefined();
  expect(parseGraphic({ ...STAR, shape: undefined })).toBeUndefined();
  expect(parseGraphic({ ...STAR, height: 0 })).toBeUndefined();
});

test('a patch keeps a shape to the values that differ from its defaults, and gives a plain box none', () => {
  const six = patchedGraphic(STAR, { params: { points: 6 } });

  expect(six).toStrictEqual({ ...STAR, params: { points: 6 } });
  expect(patchedGraphic(six, { params: { points: 5 } })).toStrictEqual(STAR);
  // Another shape keeps none of the values the first one declared.
  expect(patchedGraphic(six, { shape: 'diamond' })).toStrictEqual({
    ...STAR,
    shape: 'diamond',
  });
  expect(patchedGraphic(STAR, { radius: 4, kind: 'polygon' })).toStrictEqual(
    STAR,
  );

  const box: DrawGraphic = {
    type: 'graphic',
    id: 'd2',
    kind: 'rectangle',
    x: 0,
    y: 0,
    width: 20,
    height: 10,
  };

  expect(
    patchedGraphic(box, { shape: 'star', params: { points: 6 } }),
  ).toStrictEqual(box);
});

test('a shape keeps its values when it is scaled and turned', () => {
  const six: DrawShapeGraphic = { ...STAR, params: { points: 6 } };

  expect(scaleGraphic(six, { x: 0, y: 0 }, 2)).toStrictEqual({
    ...six,
    width: 200,
    height: 120,
  });
  expect(
    transformGraphic(six, { pivot: { x: 0, y: 0 }, scale: 1, rotation: 90 }),
  ).toStrictEqual({ ...six, x: -80, y: 20, rotation: 90 });
});

test('a shape holds the points of its outline, its tail included', () => {
  expect(
    roundedPoints(graphicCorners({ ...STAR, shape: 'rectangle-callout' })),
  ).toStrictEqual(
    xy('0 0, 100 0, 100 60, 41.667 60, 29.167 67.5, 16.667 60, 0 60, 0 0'),
  );
});

test('a filled shape is reached inside its outlines and outside its holes', () => {
  const plus: DrawShapeGraphic = { ...STAR, shape: 'plus' };

  expect(distanceToGraphic(plus, { x: 50, y: 30 })).toBeCloseTo(
    10 * Math.SQRT2,
    10,
  );
  expect(distanceToGraphic({ ...plus, fill: FILL }, { x: 50, y: 30 })).toBe(0);
  // Between two arms, a filled plus is no nearer than an empty one.
  expect(
    distanceToGraphic({ ...plus, fill: FILL }, { x: 10, y: 10 }),
  ).toBeCloseTo(10, 10);

  const donut: DrawShapeGraphic = { ...STAR, shape: 'donut', fill: FILL };

  expect(distanceToGraphic(donut, { x: 7.5, y: 30 })).toBe(0);
  expect(distanceToGraphic(donut, { x: 50, y: 30 })).toBeCloseTo(15, 1);

  // A cylinder is reached on its top as well as on its body.
  const cylinder: DrawShapeGraphic = { ...STAR, shape: 'cylinder' };

  expect(distanceToGraphic(cylinder, { x: 50, y: 7.5 })).toBeCloseTo(7.5, 1);
  expect(
    distanceToGraphic({ ...cylinder, fill: FILL }, { x: 50, y: 7.5 }),
  ).toBe(0);
});

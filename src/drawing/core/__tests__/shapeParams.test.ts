import { expect, test } from 'vitest';

import { SHAPES } from '../shapeCatalog.ts';
import {
  parseShapeParams,
  resolveShapeValues,
  shapeParamsWith,
} from '../shapeParams.ts';
import { innerRadius } from '../shapeStars.ts';

const BOX = { width: 100, height: 60 };

test('only the values a shape declares are kept, each within its range, never a default', () => {
  expect(
    parseShapeParams('star', { points: 6.4, inner: 0.5, slant: 2 }),
  ).toStrictEqual({ points: 6, inner: 0.5 });
  expect(parseShapeParams('star', { points: 100, inner: -1 })).toStrictEqual({
    points: 24,
    inner: 0.05,
  });
  expect(
    parseShapeParams('block-arrow', { head: 20, shaft: 0.5 }),
  ).toStrictEqual({ head: 10 });
  expect(parseShapeParams('parallelogram', { slant: -0.5 })).toStrictEqual({
    slant: -0.5,
  });
  expect(parseShapeParams('star', { points: 5 })).toBeUndefined();
  expect(
    parseShapeParams('star', { points: '6', inner: Number.NaN }),
  ).toBeUndefined();
  expect(parseShapeParams('star', null)).toBeUndefined();
  expect(parseShapeParams('star', 6)).toBeUndefined();
  expect(parseShapeParams('diamond', { points: 6 })).toBeUndefined();
});

test('a star keeps its sides straight across two points until its inner radius is set', () => {
  expect(innerRadius(5)).toBeCloseTo(0.381966, 6);
  expect(innerRadius(6)).toBeCloseTo(1 / Math.sqrt(3), 12);
  // Fewer than five points have no straight line to follow, many stay spiky.
  expect(innerRadius(3)).toBe(0.38);
  expect(innerRadius(24)).toBe(0.75);

  expect(resolveShapeValues(SHAPES.star, undefined, BOX)).toStrictEqual({
    points: 5,
    inner: innerRadius(5),
  });
  expect(resolveShapeValues(SHAPES.star, { points: 6 }, BOX)).toStrictEqual({
    points: 6,
    inner: innerRadius(6),
  });
  expect(
    resolveShapeValues(SHAPES.star, { points: 8, inner: 0.5 }, BOX),
  ).toStrictEqual({ points: 8, inner: 0.5 });
  // Set to what its points give it, it is not kept, and goes on following them.
  expect(
    parseShapeParams('star', { points: 6, inner: innerRadius(6) }),
  ).toStrictEqual({ points: 6 });
});

test('what a box allows is applied when a shape is drawn, never when it is stored', () => {
  const stored = { head: 5 };

  expect(resolveShapeValues(SHAPES['block-arrow'], stored, BOX)).toStrictEqual({
    shaft: 0.5,
    head: 100 / 60,
  });
  expect(
    resolveShapeValues(SHAPES['block-arrow'], stored, {
      width: 600,
      height: 60,
    }),
  ).toStrictEqual({ shaft: 0.5, head: 5 });
  expect(
    resolveShapeValues(SHAPES.parallelogram, { slant: -5 }, BOX),
  ).toStrictEqual({ slant: -100 / 60 });
  expect(stored).toStrictEqual({ head: 5 });
});

test('an edit changes some values, and a value given back its default is not kept', () => {
  const star = { shape: 'star', params: { points: 6, inner: 0.5 } } as const;

  expect(shapeParamsWith(star, { inner: undefined })).toStrictEqual({
    points: 6,
  });
  expect(shapeParamsWith(star, { points: 7 })).toStrictEqual({
    points: 7,
    inner: 0.5,
  });
  expect(
    shapeParamsWith(star, { points: 5, inner: undefined }),
  ).toBeUndefined();
  expect(shapeParamsWith({ shape: 'star' }, { points: 3 })).toStrictEqual({
    points: 3,
  });
});

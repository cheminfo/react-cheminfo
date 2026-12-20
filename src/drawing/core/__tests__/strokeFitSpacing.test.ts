/**
 * A stroke is fitted alike whatever the spacing of the samples its device
 * reports: a pen or a mouse reporting a sample every few pixels keeps every
 * corner the hand drew within the tolerance, as one reporting every half
 * pixel does, and a small loop closes.
 */

import { expect, test } from 'vitest';

import { fitStroke } from '../strokeFit.ts';

import type { DrawnShape } from './strokeShapes.ts';
import {
  closedOutline,
  deviceSamples,
  distanceToCurve,
  nearlyClosedOutline,
  smallO,
  taperingScribble,
  zigzag,
} from './strokeShapes.ts';

const TOLERANCE = 1.5;

/** How far apart a device reports samples, in pixels. */
const SPACINGS = [0.5, 1, 2, 3, 4];

/** A fit, at one spacing: whether it closed, and the marks it strays from. */
interface Reading {
  spacing: number;
  closed: boolean | undefined;
  /** Each mark the curve passes too far from, and how far, to a hundredth. */
  strays: Array<[number, number]>;
}

// The fit of a shape at every spacing.
function readings(shape: DrawnShape): Reading[] {
  const result: Reading[] = [];
  for (let which = 0; which < SPACINGS.length; which++) {
    const spacing = SPACINGS[which] as number;
    const fitted = fitStroke(deviceSamples(shape, spacing), {
      tolerance: TOLERANCE,
    });
    const strays: Array<[number, number]> = [];
    for (let index = 0; index < shape.marks.length; index++) {
      const mark = shape.marks[index] as (typeof shape.marks)[number];
      const away = fitted ? distanceToCurve(mark, fitted) : Infinity;
      if (away >= TOLERANCE) strays.push([index, Math.round(away * 100) / 100]);
    }
    result.push({ spacing, closed: fitted?.closed, strays });
  }
  return result;
}

// What every spacing must give: the shape closed or not, no mark strayed from.
function expected(shape: DrawnShape): Reading[] {
  const result: Reading[] = [];
  for (let which = 0; which < SPACINGS.length; which++) {
    result.push({
      spacing: SPACINGS[which] as number,
      closed: shape.closed,
      strays: [],
    });
  }
  return result;
}

test('a closed outline keeps its three corners, whatever the spacing of the samples', () => {
  const shape = closedOutline();

  expect(readings(shape)).toStrictEqual(expected(shape));
});

test('an outline stopping short of where it started closes on its three corners, whatever the spacing', () => {
  const shape = nearlyClosedOutline();

  expect(readings(shape)).toStrictEqual(expected(shape));
});

test('a scribble keeps its ends and every turn between passes four tolerances long, whatever the spacing', () => {
  const shape = taperingScribble();

  expect(readings(shape)).toStrictEqual(expected(shape));
});

test('a zigzag keeps every turn, whatever the spacing', () => {
  const shape = zigzag();

  expect(readings(shape)).toStrictEqual(expected(shape));
});

test('a small O closes round its circle, whatever the spacing', () => {
  const shape = smallO();

  expect(readings(shape)).toStrictEqual(expected(shape));
});

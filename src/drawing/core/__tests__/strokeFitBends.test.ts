/**
 * A gentle bend a chemist draws is kept as a corner of the curve, whatever
 * the spacing of the samples: the 60 degrees of a ring of six and of a zigzag
 * chain, the 51 of a ring of seven. Easing the samples pulls a corner in and
 * rounds the turn measured through it by a few degrees, so a bend is measured
 * along its two sides, where easing left them.
 */

import { expect, test } from 'vitest';

import { distance } from '../geometry.ts';
import type { FittedStroke } from '../strokeFit.ts';
import { fitStroke } from '../strokeFit.ts';
import type { Point } from '../types.ts';

import { drawnChain, drawnRing } from './strokeBendShapes.ts';
import type { DrawnShape } from './strokeShapes.ts';
import { deviceSamples } from './strokeShapes.ts';

const TOLERANCE = 1.5;

/** How far apart a device reports samples, in pixels. */
const SPACINGS = [0.5, 1, 2, 3, 4];

/** A fit, at one spacing: whether it closed, and the bends it rounded off. */
interface Reading {
  spacing: number;
  closed: boolean | undefined;
  /** Each mark no vertex of the curve turns at by half the bend at least. */
  rounded: number[];
}

// The fit of a shape at every spacing, each of its marks a bend of so many
// degrees.
function readings(shape: DrawnShape, bend: number): Reading[] {
  const result: Reading[] = [];
  for (let which = 0; which < SPACINGS.length; which++) {
    const spacing = SPACINGS[which] as number;
    const fitted = fitStroke(deviceSamples(shape, spacing), {
      tolerance: TOLERANCE,
    });
    const rounded: number[] = [];
    for (let index = 0; index < shape.marks.length; index++) {
      const mark = shape.marks[index] as Point;
      if (!fitted || turnNear(fitted, mark) < bend / 2) rounded.push(index);
    }
    result.push({ spacing, closed: fitted?.closed, rounded });
  }
  return result;
}

// What every spacing must give: the shape closed or not, no bend rounded off.
function expected(shape: DrawnShape): Reading[] {
  const result: Reading[] = [];
  for (let which = 0; which < SPACINGS.length; which++) {
    result.push({
      spacing: SPACINGS[which] as number,
      closed: shape.closed,
      rounded: [],
    });
  }
  return result;
}

// How far the curve turns, in degrees, at its vertex nearest a point within
// the tolerance of it, between the control points either side; 0 with none.
function turnNear(fitted: FittedStroke, point: Point): number {
  let nearest = -1;
  let nearestDistance = TOLERANCE;
  for (let index = 0; index < fitted.points.length; index++) {
    const away = distance(fitted.points[index] as Point, point);
    if (away < nearestDistance) {
      nearest = index;
      nearestDistance = away;
    }
  }
  const vertex = fitted.points[nearest];
  const controls = fitted.controls[nearest];
  if (!vertex || !controls) return 0;
  const inX = vertex.x - controls.before.x;
  const inY = vertex.y - controls.before.y;
  const outX = controls.after.x - vertex.x;
  const outY = controls.after.y - vertex.y;
  const turn = Math.atan2(inX * outY - inY * outX, inX * outX + inY * outY);
  return Math.abs((turn * 180) / Math.PI);
}

test('a ring of six drawn in one stroke keeps its six corners, whatever the spacing', () => {
  const shape = drawnRing(6);

  expect(readings(shape, 60)).toStrictEqual(expected(shape));
});

test('a ring of seven drawn in one stroke keeps its seven corners, whatever the spacing', () => {
  const shape = drawnRing(7);

  expect(readings(shape, 360 / 7)).toStrictEqual(expected(shape));
});

test('a zigzag chain keeps the bend at each of its atoms, whatever the spacing', () => {
  const shape = drawnChain();

  expect(readings(shape, 60)).toStrictEqual(expected(shape));
});

/**
 * A stroke drawn by hand is kept as the curve it stands for: a few vertices
 * and their control points, every sample within the tolerance of it, a
 * corner where the hand turned sharply, and a loop closed when the stroke
 * came back to its start.
 *
 * Strokes are sampled as a pointer reports them, a sample every pixel or so,
 * with a tremor of up to a third of a pixel from a seeded generator.
 */

import { XSadd } from 'ml-xsadd';
import { expect, test } from 'vitest';

import { curveOutline } from '../curves.ts';
import { distance, distanceToSegment } from '../geometry.ts';
import type { FittedStroke } from '../strokeFit.ts';
import { fitStroke, freehandGraphic } from '../strokeFit.ts';
import type { Point } from '../types.ts';

const TOLERANCE = 1.5;

// Points along a path given by a function of 0 to 1, every pixel or so.
function sampled(
  length: number,
  at: (share: number) => Point,
  seed = 20261216,
): Point[] {
  const random = new XSadd(seed);
  const count = Math.ceil(length);
  const samples: Point[] = [];
  for (let index = 0; index <= count; index++) {
    const point = at(index / count);
    samples.push({
      x: point.x + (random.getFloat() - 0.5) * 0.66,
      y: point.y + (random.getFloat() - 0.5) * 0.66,
    });
  }
  return samples;
}

// Points along straight sides joining corners.
function polyline(corners: readonly Point[]): Point[] {
  const samples: Point[] = [];
  for (let side = 1; side < corners.length; side++) {
    const from = corners[side - 1] as Point;
    const to = corners[side] as Point;
    const part = sampled(distance(from, to), (share) => ({
      x: from.x + (to.x - from.x) * share,
      y: from.y + (to.y - from.y) * share,
    }));
    if (side > 1) part.shift();
    for (const point of part) samples.push(point);
  }
  return samples;
}

// The farthest a sample lies from the fitted curve.
function largestStray(samples: readonly Point[], fitted: FittedStroke): number {
  const outline = curveOutline(fitted.points, fitted.closed, fitted.controls);
  let largest = 0;
  for (const sample of samples) {
    let nearest = Infinity;
    for (let index = 1; index < outline.length; index++) {
      nearest = Math.min(
        nearest,
        distanceToSegment(
          sample,
          outline[index - 1] as Point,
          outline[index] as Point,
        ),
      );
    }
    largest = Math.max(largest, nearest);
  }
  return largest;
}

function circle(turns: number): Point[] {
  return sampled(2 * Math.PI * 60 * turns, (share) => ({
    x: 100 + 60 * Math.cos(2 * Math.PI * turns * share),
    y: 100 + 60 * Math.sin(2 * Math.PI * turns * share),
  }));
}

test('a straight stroke is one piece between its two ends', () => {
  const samples = polyline([
    { x: 10, y: 10 },
    { x: 130, y: 70 },
  ]);
  const fitted = fitStroke(samples, { tolerance: TOLERANCE });

  expect(fitted?.closed).toBe(false);
  expect(fitted?.points).toHaveLength(2);
  expect(distance(fitted?.points[0] as Point, { x: 10, y: 10 })).toBeLessThan(
    0.5,
  );
  expect(distance(fitted?.points[1] as Point, { x: 130, y: 70 })).toBeLessThan(
    0.5,
  );
  expect(largestStray(samples, fitted as FittedStroke)).toBeLessThan(TOLERANCE);
});

test('a circle drawn by hand closes into a smooth loop', () => {
  const samples = circle(1);
  const fitted = fitStroke(samples, { tolerance: TOLERANCE });

  expect(fitted?.closed).toBe(true);
  expect(fitted?.points.length).toBeGreaterThanOrEqual(3);
  expect(fitted?.points.length).toBeLessThanOrEqual(8);
  expect(largestStray(samples, fitted as FittedStroke)).toBeLessThan(
    TOLERANCE * 1.2,
  );

  // Smooth everywhere: each vertex's two control points are in line with it.
  for (let index = 0; index < (fitted?.points.length ?? 0); index++) {
    const vertex = fitted?.points[index] as Point;
    const { before, after } = fitted?.controls[index] ?? {
      before: vertex,
      after: vertex,
    };
    const cross =
      (before.x - vertex.x) * (after.y - vertex.y) -
      (before.y - vertex.y) * (after.x - vertex.x);

    expect(
      Math.abs(cross) / (distance(before, vertex) * distance(after, vertex)),
    ).toBeLessThan(0.05);
  }
});

test('a circle that overshoots its start still closes', () => {
  const fitted = fitStroke(circle(1.12), { tolerance: TOLERANCE });

  expect(fitted?.closed).toBe(true);
});

test('three quarters of a circle stay open', () => {
  const fitted = fitStroke(circle(0.75), { tolerance: TOLERANCE });

  expect(fitted?.closed).toBe(false);
});

test('a square drawn from a corner keeps its four corners', () => {
  const corners = [
    { x: 0, y: 0 },
    { x: 80, y: 0 },
    { x: 80, y: 80 },
    { x: 0, y: 80 },
    { x: 0, y: 0 },
  ];
  const samples = polyline(corners);
  const fitted = fitStroke(samples, { tolerance: TOLERANCE });

  expect(fitted?.closed).toBe(true);
  expect(fitted?.points).toHaveLength(4);

  for (const corner of corners.slice(0, 4)) {
    let nearest = Infinity;
    for (const vertex of fitted?.points ?? []) {
      nearest = Math.min(nearest, distance(vertex, corner));
    }

    expect(nearest).toBeLessThan(2);
  }

  expect(largestStray(samples, fitted as FittedStroke)).toBeLessThan(
    TOLERANCE * 1.2,
  );
});

test('a V keeps its point as a vertex', () => {
  const samples = polyline([
    { x: 0, y: 0 },
    { x: 40, y: 90 },
    { x: 80, y: 0 },
  ]);
  const fitted = fitStroke(samples, { tolerance: TOLERANCE });

  expect(fitted?.closed).toBe(false);
  expect(fitted?.points).toHaveLength(3);
  expect(distance(fitted?.points[1] as Point, { x: 40, y: 90 })).toBeLessThan(
    2,
  );
});

test('a tap is no stroke at all', () => {
  const samples = sampled(3, (share) => ({ x: 5 + share, y: 5 }));

  expect(fitStroke(samples, { tolerance: TOLERANCE })).toBeUndefined();
  expect(fitStroke([], { tolerance: TOLERANCE })).toBeUndefined();
});

test('a stroke becomes a smooth polyline, a loop a smooth polygon', () => {
  const line = freehandGraphic(
    polyline([
      { x: 0, y: 0 },
      { x: 50, y: 0 },
    ]),
    { tolerance: TOLERANCE },
  );
  const loop = freehandGraphic(circle(1), { tolerance: TOLERANCE });

  expect(line).toMatchObject({ kind: 'polyline', smooth: true });
  expect(loop).toMatchObject({ kind: 'polygon', smooth: true });

  // Kept to a hundredth of a point, as a file stores it.
  for (const point of loop && 'points' in loop ? loop.points : []) {
    expect(Math.round(point.x * 100) / 100).toBe(point.x);
  }
});

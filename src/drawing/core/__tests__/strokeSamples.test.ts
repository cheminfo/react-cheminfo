/**
 * The samples of a stroke drawn by hand, read before the fit: the tip of a
 * hairpin kept through the thinning, samples far apart filled in so the
 * easing moves a corner alike whatever the device, and a stroke that comes
 * back to its start closed, however small.
 */

import { expect, test } from 'vitest';

import {
  closedRun,
  densifiedSamples,
  thinnedSamples,
} from '../strokeSamples.ts';
import type { Point } from '../types.ts';

// Points along an arc of a circle of radius 4, every three quarters of a pixel.
function arc(degrees: number): Point[] {
  const length = (2 * Math.PI * 4 * degrees) / 360;
  const count = Math.ceil(length / 0.75);
  const points: Point[] = [];
  for (let index = 0; index <= count; index++) {
    const angle = (((degrees * index) / count) * Math.PI) / 180;
    points.push({ x: 4 * Math.sin(angle), y: -4 * Math.cos(angle) });
  }
  return points;
}

test('a hairpin reported densely keeps its tip, a straight stroke only a sample a step', () => {
  // Two arms six pixels long, half a pixel apart at their open end, sampled
  // every three tenths of a pixel.
  const tip = { x: 0, y: 0 };
  const hairpin: Point[] = [];
  for (let index = 20; index > 0; index--) {
    hairpin.push({ x: -0.025 * index, y: 0.3 * index });
  }
  hairpin.push(tip);
  for (let index = 1; index <= 20; index++) {
    hairpin.push({ x: 0.025 * index, y: 0.3 * index });
  }
  const straight: Point[] = [];
  for (let index = 0; index <= 20; index++) {
    straight.push({ x: 0, y: 0.3 * index });
  }

  expect(thinnedSamples(hairpin, 0.75)).toContainEqual(tip);
  expect(thinnedSamples(straight, 0.75)).toStrictEqual([
    straight[0],
    straight[3],
    straight[6],
    straight[9],
    straight[12],
    straight[15],
    straight[20],
  ]);
});

test('samples far apart are filled in evenly, those near one another are left as they are', () => {
  const samples = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 4, y: 0 },
    { x: 4, y: 0.75 },
  ];

  expect(densifiedSamples(samples, 0.75)).toStrictEqual([
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1.75, y: 0 },
    { x: 2.5, y: 0 },
    { x: 3.25, y: 0 },
    { x: 4, y: 0 },
    { x: 4, y: 0.75 },
  ]);
  expect(densifiedSamples([], 0.75)).toStrictEqual([]);
});

test('a stroke too long to fill in at the step is filled in more sparsely, and one out of range not at all', () => {
  const long = densifiedSamples(
    [
      { x: 0, y: 0 },
      { x: 1e6, y: 0 },
    ],
    0.75,
  );
  const huge = densifiedSamples(
    [
      { x: 0, y: 0 },
      { x: 1e300, y: 0 },
      { x: 2e300, y: 1e300 },
    ],
    0.75,
  );
  const endless = densifiedSamples(
    [
      { x: 0, y: 0 },
      { x: Infinity, y: 0 },
    ],
    0.75,
  );

  expect([long.length, long[1], huge.length, endless.length]).toStrictEqual([
    4097,
    { x: 244.140625, y: 0 },
    4097,
    2,
  ]);
});

test('a small loop that comes back to its start closes there', () => {
  const loop = arc(360);
  const run = closedRun(loop, 1.5);

  expect(run?.length).toBe(loop.length);
  expect(run?.at(-1)).toStrictEqual(loop[0]);
});

test('a short stroke that does not come back to its start stays open', () => {
  const short: Point[] = [];
  for (let index = 0; index <= 10; index++) short.push({ x: index, y: 0 });
  // A V opened by 45 degrees, its arms 8.6 pixels long.
  const vee: Point[] = [];
  for (let index = 0; index <= 10; index++) {
    vee.push({ x: -3.06 + 0.306 * index, y: 0.8 * index });
  }
  for (let index = 1; index <= 10; index++) {
    vee.push({ x: 0.306 * index, y: 8 - 0.8 * index });
  }

  expect([
    closedRun(short, 1.5),
    closedRun(vee, 1.5),
    closedRun(arc(300), 1.5),
  ]).toStrictEqual([undefined, undefined, undefined]);
});

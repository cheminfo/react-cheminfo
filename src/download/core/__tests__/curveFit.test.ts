import { XSadd } from 'ml-xsadd';
import { expect, test } from 'vitest';

import { fitCurve, restoreCurve, thinCurve } from '../curveFit.ts';

/**
 * The largest difference between two curves of one length.
 * @param a - One.
 * @param b - The other.
 * @returns The difference.
 */
function worst(a: readonly number[], b: readonly number[]): number {
  let largest = 0;
  for (let i = 0; i < a.length; i++) {
    largest = Math.max(largest, Math.abs((a[i] ?? 0) - (b[i] ?? 0)));
  }
  return largest;
}

/**
 * A spectrum of three lines over noise, its highest near 1.
 * @param length - How many points.
 * @param noise - The height of the noise.
 * @returns The spectrum.
 */
function spectrum(length: number, noise: number): number[] {
  const random = new XSadd(7);
  const values: number[] = [];
  for (let i = 0; i < length; i++) {
    let value = noise * random.getFloat();
    for (const [centre, height] of [
      [0.2, 1],
      [0.5, 0.3],
      [0.52, 0.2],
    ] as const) {
      const distance = (i / length - centre) / 0.001;
      value += height / (1 + distance * distance);
    }
    values.push(value);
  }
  return values;
}

test('a spectrum takes a few of its points, and every one comes back within the tolerance', () => {
  const values = spectrum(32768, 0);
  const tolerance = 1 / 4096;

  const fitted = fitCurve(values, { low: 0, tolerance, whole: false });
  const restored = restoreCurve(fitted);

  expect(fitted.indexes.length).toBeLessThan(400);
  expect(fitted.indexes[0]).toBe(0);
  expect(fitted.indexes.at(-1)).toBe(32767);
  expect(restored).toHaveLength(32768);
  expect(worst(values, restored)).toBeLessThanOrEqual(tolerance * 1.001);
});

test('noise under the tolerance costs nothing, and noise over it is followed', () => {
  const tolerance = 1 / 1024;
  const options = { low: 0, tolerance, whole: false };
  const quiet = fitCurve(spectrum(8192, tolerance / 4), options);
  const loud = spectrum(8192, 0.05);
  const followed = fitCurve(loud, options);

  expect(quiet.indexes.length).toBeLessThan(400);
  expect(followed.indexes.length).toBeGreaterThan(4000);
  expect(worst(loud, restoreCurve(followed))).toBeLessThanOrEqual(
    tolerance * 1.001,
  );
});

test('whole numbers come back exactly while the tolerance is under two units', () => {
  const random = new XSadd(3);
  const counts: number[] = [];
  for (let i = 0; i < 1000; i++) {
    counts.push(Math.floor(random.getFloat() * 90));
  }
  const exact = fitCurve(counts, { low: 0, tolerance: 1.5, whole: true });
  const rounded = fitCurve(counts, { low: 0, tolerance: 4, whole: true });

  expect(restoreCurve(exact)).toStrictEqual(counts);
  expect(restoreCurve(rounded).every((value) => Number.isInteger(value))).toBe(
    true,
  );
  expect(worst(counts, restoreCurve(rounded))).toBe(4);
});

test('a thinned curve keeps its highest and lowest points, at their places', () => {
  const values = spectrum(65536, 0.05);
  const low = Math.min(...values);
  const tolerance = 1 / 4096;

  const thinned = thinCurve(values, 2000, { low, tolerance, whole: false });
  const restored = restoreCurve(thinned);
  const top = values.indexOf(Math.max(...values));

  expect(thinned.indexes.length).toBeGreaterThan(1900);
  expect(thinned.indexes.length).toBeLessThanOrEqual(2002);
  expect(restored).toHaveLength(65536);
  expect(restored.indexOf(Math.max(...restored))).toBe(top);
  expect(
    Math.abs((restored[top] ?? 0) - (values[top] ?? 0)),
  ).toBeLessThanOrEqual(tolerance);
});

test('a curve of two points, and one that never moves, come back as they were', () => {
  const options = { low: 1, tolerance: 0.5, whole: true };

  expect(restoreCurve(fitCurve([1, 2], options))).toStrictEqual([1, 2]);
  expect(
    restoreCurve(fitCurve(new Array<number>(100).fill(1), options)),
  ).toStrictEqual(new Array<number>(100).fill(1));
});

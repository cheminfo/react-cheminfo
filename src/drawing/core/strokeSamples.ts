/**
 * The samples of a stroke drawn by hand, read before it is fitted: the
 * jitter of a pointer that barely moved dropped, samples reported far apart
 * filled in, and a stroke that came back to where it started closed there.
 */

import { distance } from './geometry.ts';
import type { Point } from './types.ts';

/**
 * The most samples a stroke is filled in to, so a stroke of any length is
 * fitted in a time that does not grow with it.
 */
const MAX_SAMPLES = 4096;

/**
 * The samples with those closer than a step to the last one kept dropped:
 * the jitter of a pointer that barely moved. Where the stroke turned back
 * within the step, as at the tip of a hairpin, the sample it turned back at
 * is kept, so a pointer reporting densely keeps the tip that one reporting
 * sparsely does.
 * @param samples - Where the pointer went, in order.
 * @param step - The least distance between two samples kept.
 * @returns The samples kept, the last one always among them.
 */
export function thinnedSamples(
  samples: readonly Point[],
  step: number,
): Point[] {
  const kept: Point[] = [];
  // Within a step of the last sample kept: the farthest the stroke went from
  // it before it came back toward it, if it did.
  let tip: Point | undefined;
  let tipAway = 0;
  let turnedBack = false;
  for (let index = 0; index < samples.length; index++) {
    const sample = samples[index] as Point;
    const previous = kept.at(-1);
    const away = previous === undefined ? Infinity : distance(previous, sample);
    if (away >= step) {
      // Leaving the step farther from the tip than from the last sample kept,
      // the stroke went back the way it came.
      if (
        tip !== undefined &&
        turnedBack &&
        tipAway >= step / 2 &&
        distance(tip, sample) > away
      ) {
        kept.push(tip);
      }
      kept.push(sample);
      tip = undefined;
      tipAway = 0;
      turnedBack = false;
    } else if (index === samples.length - 1 && kept.length > 1) {
      kept[kept.length - 1] = sample;
    } else if (!turnedBack) {
      if (away >= tipAway) {
        tip = sample;
        tipAway = away;
      } else {
        turnedBack = true;
      }
    }
  }
  return kept;
}

/**
 * The samples with those far apart filled in, evenly, so that two consecutive
 * samples lie about a step apart whatever the device reported: easing then
 * moves a corner by as little for a pen or a mouse reporting every few pixels
 * as for one reporting every pixel. Samples less than a step and a half apart
 * are left as they are. A stroke too long to fill in at the step is filled in
 * more sparsely, to {@link MAX_SAMPLES} samples; one whose length is not a
 * finite number is left as it is.
 * @param samples - The samples, in order.
 * @param step - The distance aimed at between two consecutive samples.
 * @returns The samples, those given among them, in order.
 */
export function densifiedSamples(
  samples: readonly Point[],
  step: number,
): Point[] {
  const length = runLength(samples);
  if (!Number.isFinite(length) || !(step > 0)) return [...samples];
  const spacing = Math.max(step, length / MAX_SAMPLES);
  const filled: Point[] = [];
  for (let index = 0; index < samples.length; index++) {
    const sample = samples[index] as Point;
    const previous = samples[index - 1];
    if (previous !== undefined) {
      const parts = Math.round(distance(previous, sample) / spacing);
      for (let part = 1; part < parts; part++) {
        filled.push({
          x: previous.x + ((sample.x - previous.x) * part) / parts,
          y: previous.y + ((sample.y - previous.y) * part) / parts,
        });
      }
    }
    filled.push(sample);
  }
  return filled;
}

/**
 * The samples with the tremor of the hand eased: each one between its ends
 * moved toward its neighbours, twice, by a quarter of the way to each.
 * @param samples - The samples, in order.
 * @returns As many samples, the two ends where they were.
 */
export function smoothedSamples(samples: readonly Point[]): Point[] {
  let points: Point[] = [...samples];
  for (let pass = 0; pass < 2; pass++) {
    const next: Point[] = [...points];
    for (let index = 1; index < points.length - 1; index++) {
      const before = points[index - 1] as Point;
      const at = points[index] as Point;
      const after = points[index + 1] as Point;
      next[index] = {
        x: (before.x + 2 * at.x + after.x) / 4,
        y: (before.y + 2 * at.y + after.y) / 4,
      };
    }
    points = next;
  }
  return points;
}

/**
 * How far a stroke reaches from where it started.
 * @param points - The samples, in order.
 * @returns The largest distance from the first sample to another.
 */
export function sampleSpan(points: readonly Point[]): number {
  const first = points[0] as Point;
  let span = 0;
  for (let index = 1; index < points.length; index++) {
    span = Math.max(span, distance(first, points[index] as Point));
  }
  return span;
}

/**
 * How long a stroke is, along it, or a part of it.
 * @param points - The samples, in order.
 * @param first - Where the part starts.
 * @param last - Where it ends.
 * @returns The sum of the distances between consecutive samples.
 */
export function runLength(
  points: readonly Point[],
  first = 0,
  last = points.length - 1,
): number {
  let length = 0;
  for (let index = first + 1; index <= last; index++) {
    length += distance(points[index - 1] as Point, points[index] as Point);
  }
  return length;
}

/**
 * Where the samples near one of a stroke's samples lie on average, walking
 * from it one way: the samples within a reach, the next one at least.
 * @param points - The samples, in order.
 * @param from - The sample to walk from.
 * @param step - Which way: 1 ahead, −1 behind.
 * @param reach - How far from it the samples counted lie.
 * @param stop - The last index the walk may count, in the direction walked.
 * @param wrap - The length a closed run wraps around at; 0 for none.
 * @returns The mean of the samples counted.
 */
export function meanNear(
  points: readonly Point[],
  from: number,
  step: 1 | -1,
  reach: number,
  stop: number,
  wrap = 0,
): Point {
  const at = points[from] as Point;
  let x = 0;
  let y = 0;
  let count = 0;
  for (let walked = 1; ; walked++) {
    let index = from + step * walked;
    if (wrap > 0) index = (index + wrap) % wrap;
    const point = points[index];
    if (point === undefined) break;
    if (count > 0 && distance(at, point) > reach) break;
    x += point.x;
    y += point.y;
    count++;
    if (index === stop || walked >= points.length) break;
  }
  return count === 0 ? at : { x: x / count, y: y / count };
}

/**
 * A stroke that ends back near its start, overshooting it or not, closed
 * there: it runs up to its sample nearest the start, then ends on the start.
 * It must end within four tolerances of its start, a sixth of its length on a
 * stroke too short for that, as a small loop is, and a share of its length
 * on a long one.
 * @param points - The samples, in order.
 * @param tolerance - How far the fitted curve may stray from a sample.
 * @returns The closed run, its last sample its first; undefined for a stroke
 * that does not come back to its start.
 */
export function closedRun(
  points: readonly Point[],
  tolerance: number,
): Point[] | undefined {
  if (points.length < 6) return undefined;
  const length = runLength(points);
  const reach = Math.max(Math.min(4 * tolerance, length / 6), 0.08 * length);
  const start = points[0] as Point;
  let nearest = -1;
  let nearestDistance = Infinity;
  for (
    let index = Math.floor((points.length * 2) / 3);
    index < points.length;
    index++
  ) {
    const gap = distance(start, points[index] as Point);
    if (gap < nearestDistance) {
      nearestDistance = gap;
      nearest = index;
    }
  }
  if (nearestDistance > reach) return undefined;
  const run = points.slice(0, nearest);
  run.push(start);
  return run;
}

/**
 * Where a stroke drawn by hand turns sharply: the samples kept as corners
 * when it is fitted, rather than smoothed into bends.
 */

import { distance } from './geometry.ts';
import type { Point } from './types.ts';
import { unit } from './vectors.ts';

/**
 * The corners of a stroke: the samples where the hand turned by at least an
 * angle within a window on each side, the turn gathered at one sample rather
 * than spread along a bend, as it turns hardly more over twice the window.
 * Of two corners closer than the window, the sharper stands for both.
 * @param points - The samples, in order; a loop's last one repeats its first.
 * @param window - How far on each side the turn is measured.
 * @param angle - The least turn kept as a corner, in degrees.
 * @param closed - Whether the stroke is a loop.
 * @returns The corners' indices, in order.
 */
export function strokeCorners(
  points: readonly Point[],
  window: number,
  angle: number,
  closed: boolean,
): number[] {
  const count = closed ? points.length - 1 : points.length;
  const threshold = (angle * Math.PI) / 180;
  const corners: Array<{ index: number; turn: number }> = [];
  for (let index = 0; index < count; index++) {
    const turn = turnAt(points, index, window, closed);
    if (turn < threshold) continue;
    if (turnAt(points, index, 2 * window, closed) >= 1.5 * turn) continue;
    const previous = corners.at(-1);
    if (
      previous &&
      distance(points[previous.index] as Point, points[index] as Point) < window
    ) {
      if (turn > previous.turn) corners[corners.length - 1] = { index, turn };
    } else {
      corners.push({ index, turn });
    }
  }
  // A loop's first and last corners may be one, either side of where it closes.
  const first = corners[0];
  const last = corners.at(-1);
  if (
    closed &&
    first &&
    last &&
    first !== last &&
    distance(points[first.index] as Point, points[last.index] as Point) < window
  ) {
    if (last.turn > first.turn) corners.shift();
    else corners.pop();
  }
  const indices: number[] = [];
  for (const corner of corners) indices.push(corner.index);
  return indices;
}

// How far the stroke turns at a sample, between a window behind it and one
// ahead; 0 where an open stroke has no window left on one side.
function turnAt(
  points: readonly Point[],
  index: number,
  window: number,
  closed: boolean,
): number {
  const count = closed ? points.length - 1 : points.length;
  const at = points[index] as Point;
  const behind = walk(points, index, -1, window, closed, count);
  const ahead = walk(points, index, 1, window, closed, count);
  if (behind === undefined || ahead === undefined) return 0;
  const inward = unit(behind, at);
  const outward = unit(at, ahead);
  const dot = inward.x * outward.x + inward.y * outward.y;
  return Math.acos(Math.min(1, Math.max(-1, dot)));
}

function walk(
  points: readonly Point[],
  index: number,
  direction: 1 | -1,
  window: number,
  closed: boolean,
  count: number,
): Point | undefined {
  const at = points[index] as Point;
  for (let step = 1; step < count; step++) {
    let next = index + direction * step;
    if (closed) next = (next + count) % count;
    else if (next < 0 || next >= count) return undefined;
    const point = points[next] as Point;
    if (distance(at, point) >= window) return point;
  }
  return undefined;
}

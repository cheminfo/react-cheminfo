/**
 * Where a stroke drawn by hand turns sharply: the samples kept as corners
 * when it is fitted, rather than smoothed into bends.
 */

import { distance } from './geometry.ts';
import type { Point } from './types.ts';
import { unit } from './vectors.ts';

/**
 * The corners of a stroke: the samples where the hand turned by at least an
 * angle, the turn gathered at one sample rather than spread along a bend, as
 * it turns nearly as much within half the window. The angle is measured
 * between the stroke's two sides, each from a third of the window out to the
 * window: easing pulls a corner in, so the turn through the corner itself is
 * a few degrees short of the one drawn, and leaves the sides as they were.
 * Measured within the window, a corner is told from a bend however near the
 * next corner is, and on a loop however small. Of two corners less than the
 * window apart along the stroke, the sharper stands for both.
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
  // How far along the stroke each sample lies: easing pulls two corners of a
  // zigzag toward each other, not along it.
  const along = [0];
  for (let index = 1; index < points.length; index++) {
    along.push(
      (along[index - 1] as number) +
        distance(points[index - 1] as Point, points[index] as Point),
    );
  }
  const corners: Array<{ index: number; turn: number }> = [];
  for (let index = 0; index < count; index++) {
    const sides = sidesAt(points, index, window, closed);
    if (sides === undefined) continue;
    const { behind, behindNear, aheadNear, ahead } = sides;
    if (turnBetween(behind, behindNear, aheadNear, ahead) < threshold) continue;
    const at = points[index] as Point;
    const turn = turnBetween(behind, at, at, ahead);
    if (1.5 * turnAt(points, index, window / 2, closed) < turn) continue;
    const previous = corners.at(-1);
    if (
      previous &&
      (along[index] as number) - (along[previous.index] as number) < window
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
    (along.at(-1) as number) -
      (along[last.index] as number) +
      (along[first.index] as number) <
      window
  ) {
    if (last.turn > first.turn) corners.shift();
    else corners.pop();
  }
  const indices: number[] = [];
  for (const corner of corners) indices.push(corner.index);
  return indices;
}

// How far the stroke turns at a sample, between the points a window behind
// it and ahead of it; 0 where an open stroke has no window left on one side.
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
  return turnBetween(behind, at, at, ahead);
}

// The two sides of the stroke round a sample: where it crosses a third of
// the window and the window, behind it and ahead of it; undefined where an
// open stroke has no window left on one side.
function sidesAt(
  points: readonly Point[],
  index: number,
  window: number,
  closed: boolean,
):
  | { behind: Point; behindNear: Point; aheadNear: Point; ahead: Point }
  | undefined {
  const count = closed ? points.length - 1 : points.length;
  const behind = walk(points, index, -1, window, closed, count);
  const ahead = walk(points, index, 1, window, closed, count);
  if (behind === undefined || ahead === undefined) return undefined;
  const behindNear = walk(points, index, -1, window / 3, closed, count);
  const aheadNear = walk(points, index, 1, window / 3, closed, count);
  if (behindNear === undefined || aheadNear === undefined) return undefined;
  return { behind, behindNear, aheadNear, ahead };
}

// The angle between the direction from one point to a second and the one
// from a third to a fourth, in radians.
function turnBetween(from: Point, to: Point, next: Point, last: Point): number {
  const inward = unit(from, to);
  const outward = unit(next, last);
  const dot = inward.x * outward.x + inward.y * outward.y;
  return Math.acos(Math.min(1, Math.max(-1, dot)));
}

// Where the stroke first leaves the window round a sample, walking one way:
// on the side that crosses it, so the turn does not hang on the spacing of
// the samples.
function walk(
  points: readonly Point[],
  index: number,
  direction: 1 | -1,
  window: number,
  closed: boolean,
  count: number,
): Point | undefined {
  const at = points[index] as Point;
  let inside = at;
  for (let step = 1; step < count; step++) {
    let next = index + direction * step;
    if (closed) next = (next + count) % count;
    else if (next < 0 || next >= count) return undefined;
    const point = points[next] as Point;
    if (distance(at, point) >= window) {
      return crossing(at, inside, point, window);
    }
    inside = point;
  }
  return undefined;
}

// Where the segment from a point within a circle to one outside it crosses
// the circle.
function crossing(
  centre: Point,
  inside: Point,
  outside: Point,
  radius: number,
): Point {
  const fromX = inside.x - centre.x;
  const fromY = inside.y - centre.y;
  const stepX = outside.x - inside.x;
  const stepY = outside.y - inside.y;
  const a = stepX * stepX + stepY * stepY;
  const b = fromX * stepX + fromY * stepY;
  const c = fromX * fromX + fromY * fromY - radius * radius;
  const share = a === 0 ? 1 : (-b + Math.sqrt(Math.max(0, b * b - a * c))) / a;
  return { x: inside.x + share * stepX, y: inside.y + share * stepY };
}

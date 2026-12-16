/**
 * Cubic Bézier pieces fitted to a run of points, after Schneider's "An
 * algorithm for automatically fitting digitized curves" (Graphics Gems,
 * 1990). One piece is fitted by least squares, given the directions it
 * leaves its first point in and reaches its last one from. Where it strays
 * too far, the points are placed along it again by Newton's method; failing
 * that, the run is split where it strays most and each half is fitted in
 * turn, the two meeting smoothly.
 */

import { placedAgain } from './cubicPieces.ts';
import type { CubicPiece } from './curves.ts';
import { cubicPoint } from './curves.ts';
import { distance } from './geometry.ts';
import { meanNear } from './strokeSamples.ts';
import type { Point } from './types.ts';
import { along } from './vectors.ts';

/** How many times the points are placed again before the run is split. */
const MAX_ITERATIONS = 4;

/**
 * Fit cubic pieces to a run of points, end to end.
 * @param points - The points; the run is a slice of them.
 * @param first - Where the run starts in `points`.
 * @param last - Where it ends, after `first`.
 * @param start - The unit direction the curve leaves its first point in.
 * @param end - The unit direction from its last point back along the curve.
 * @param tolerance - How far a point may lie from the curve.
 * @returns The pieces, in order; the first starts at the run's first point
 * and the last ends at its last one.
 */
export function fitCubicPieces(
  points: readonly Point[],
  first: number,
  last: number,
  start: Point,
  end: Point,
  tolerance: number,
): CubicPiece[] {
  const pieces: CubicPiece[] = [];
  if (last <= first) return pieces;
  fitRange(points, first, last, start, end, tolerance, pieces);
  return pieces;
}

function fitRange(
  points: readonly Point[],
  first: number,
  last: number,
  start: Point,
  end: Point,
  tolerance: number,
  pieces: CubicPiece[],
): void {
  const squaredTolerance = tolerance * tolerance;
  const from = points[first] as Point;
  const to = points[last] as Point;
  const span = distance(from, to);
  if (last - first === 1) {
    pieces.push({
      from,
      control1: along(from, start, span / 3),
      control2: along(to, end, span / 3),
      to,
    });
    return;
  }
  let parameters = chordParameters(points, first, last);
  let piece = leastSquaresPiece(points, first, last, parameters, start, end);
  let { error, split } = largestError(points, first, last, piece, parameters);
  if (error < squaredTolerance) {
    pieces.push(piece);
    return;
  }
  if (error < squaredTolerance * 16) {
    for (let iteration = 0; iteration < MAX_ITERATIONS; iteration++) {
      parameters = placedAgain(points, first, piece, parameters);
      piece = leastSquaresPiece(points, first, last, parameters, start, end);
      ({ error, split } = largestError(points, first, last, piece, parameters));
      if (error < squaredTolerance) {
        pieces.push(piece);
        return;
      }
    }
  }
  // The direction at the split, from the samples either side of it, so that
  // the tremor of the hand averages out.
  const before = meanNear(points, split, -1, 2 * tolerance, first);
  const after = meanNear(points, split, 1, 2 * tolerance, last);
  const length = distance(before, after);
  // Back along the curve from the split, so the first half reaches it from
  // there and the second half leaves it the other way.
  const back =
    length === 0
      ? { x: -start.x, y: -start.y }
      : { x: (before.x - after.x) / length, y: (before.y - after.y) / length };
  fitRange(points, first, split, start, back, tolerance, pieces);
  const forth = { x: -back.x, y: -back.y };
  fitRange(points, split, last, forth, end, tolerance, pieces);
}

// How far along the run each point is, by the lengths between them: 0 at the
// first point, 1 at the last.
function chordParameters(
  points: readonly Point[],
  first: number,
  last: number,
): Float64Array {
  const parameters = new Float64Array(last - first + 1);
  for (let index = first + 1; index <= last; index++) {
    const step = distance(points[index - 1] as Point, points[index] as Point);
    parameters[index - first] =
      (parameters[index - first - 1] as number) + step;
  }
  const total = parameters[last - first] as number;
  for (let index = 1; index < parameters.length; index++) {
    parameters[index] =
      total === 0
        ? index / (parameters.length - 1)
        : (parameters[index] as number) / total;
  }
  return parameters;
}

// The piece nearest the points, in least squares, with its two ends and the
// directions of its arms fixed: only the arms' lengths are free.
function leastSquaresPiece(
  points: readonly Point[],
  first: number,
  last: number,
  parameters: Float64Array,
  start: Point,
  end: Point,
): CubicPiece {
  const from = points[first] as Point;
  const to = points[last] as Point;
  let c00 = 0;
  let c01 = 0;
  let c11 = 0;
  let x0 = 0;
  let x1 = 0;
  for (let index = 0; index < parameters.length; index++) {
    const t = parameters[index] as number;
    const u = 1 - t;
    const b0 = u * u * u;
    const b1 = 3 * u * u * t;
    const b2 = 3 * u * t * t;
    const b3 = t * t * t;
    const a0x = start.x * b1;
    const a0y = start.y * b1;
    const a1x = end.x * b2;
    const a1y = end.y * b2;
    c00 += a0x * a0x + a0y * a0y;
    c01 += a0x * a1x + a0y * a1y;
    c11 += a1x * a1x + a1y * a1y;
    const point = points[first + index] as Point;
    const restX = point.x - (from.x * (b0 + b1) + to.x * (b2 + b3));
    const restY = point.y - (from.y * (b0 + b1) + to.y * (b2 + b3));
    x0 += a0x * restX + a0y * restY;
    x1 += a1x * restX + a1y * restY;
  }
  const determinant = c00 * c11 - c01 * c01;
  let startArm = determinant === 0 ? 0 : (x0 * c11 - x1 * c01) / determinant;
  let endArm = determinant === 0 ? 0 : (c00 * x1 - c01 * x0) / determinant;
  const span = distance(from, to);
  const floor = 1e-6 * span;
  // A negative or vanishing arm would loop or flatten the piece: Schneider's
  // fallback is a third of the span on both sides.
  if (startArm < floor || endArm < floor) {
    startArm = span / 3;
    endArm = span / 3;
  }
  return {
    from,
    control1: along(from, start, startArm),
    control2: along(to, end, endArm),
    to,
  };
}

// The farthest point from the piece, squared, and where to split the run
// there: never at one of its ends.
function largestError(
  points: readonly Point[],
  first: number,
  last: number,
  piece: CubicPiece,
  parameters: Float64Array,
): { error: number; split: number } {
  let error = 0;
  let split = Math.floor((first + last) / 2);
  for (let index = first + 1; index < last; index++) {
    const point = points[index] as Point;
    const on = cubicPoint(
      piece.from,
      piece.control1,
      piece.control2,
      piece.to,
      parameters[index - first] as number,
    );
    const dx = on.x - point.x;
    const dy = on.y - point.y;
    const squared = dx * dx + dy * dy;
    if (squared >= error) {
      error = squared;
      split = index;
    }
  }
  return { error, split };
}

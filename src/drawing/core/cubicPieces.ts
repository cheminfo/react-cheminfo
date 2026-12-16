/**
 * What is worked out on one cubic Bézier piece while a curve is fitted: the
 * piece cut in two halves, and the points along it placed again where it
 * passes nearest them.
 */

import type { CubicPiece } from './curves.ts';
import { cubicPoint } from './curves.ts';
import type { Point } from './types.ts';

/**
 * A cubic piece cut in two halves where it is half done, each the same curve
 * as the half of the piece it stands for.
 * @param piece - The piece.
 * @returns The two halves, in order.
 */
export function halvedPiece(piece: CubicPiece): [CubicPiece, CubicPiece] {
  const { from, control1, control2, to } = piece;
  const a = middle(from, control1);
  const b = middle(control1, control2);
  const c = middle(control2, to);
  const d = middle(a, b);
  const e = middle(b, c);
  const split = middle(d, e);
  return [
    { from, control1: a, control2: d, to: split },
    { from: split, control1: e, control2: c, to },
  ];
}

/**
 * Each point of a run placed again where a piece passes nearest it, one
 * Newton step from where it was: the root of (Q(t) − P)·Q′(t).
 * @param points - The points; the run is a slice of them.
 * @param first - Where the run starts in `points`.
 * @param piece - The piece.
 * @param parameters - Where each point of the run is along the piece now,
 * from 0 to 1.
 * @returns Where each one is placed, from 0 to 1.
 */
export function placedAgain(
  points: readonly Point[],
  first: number,
  piece: CubicPiece,
  parameters: Float64Array,
): Float64Array {
  const { from, control1, control2, to } = piece;
  const placed = new Float64Array(parameters.length);
  for (let index = 0; index < parameters.length; index++) {
    const t = parameters[index] as number;
    const point = points[first + index] as Point;
    const on = cubicPoint(from, control1, control2, to, t);
    const u = 1 - t;
    const d1x =
      3 *
      (u * u * (control1.x - from.x) +
        2 * u * t * (control2.x - control1.x) +
        t * t * (to.x - control2.x));
    const d1y =
      3 *
      (u * u * (control1.y - from.y) +
        2 * u * t * (control2.y - control1.y) +
        t * t * (to.y - control2.y));
    const d2x =
      6 *
      (u * (control2.x - 2 * control1.x + from.x) +
        t * (to.x - 2 * control2.x + control1.x));
    const d2y =
      6 *
      (u * (control2.y - 2 * control1.y + from.y) +
        t * (to.y - 2 * control2.y + control1.y));
    const dx = on.x - point.x;
    const dy = on.y - point.y;
    const numerator = dx * d1x + dy * d1y;
    const denominator = d1x * d1x + d1y * d1y + dx * d2x + dy * d2y;
    const next = denominator === 0 ? t : t - numerator / denominator;
    placed[index] = Number.isFinite(next) ? Math.min(1, Math.max(0, next)) : t;
  }
  return placed;
}

function middle(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

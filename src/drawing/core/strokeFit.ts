/**
 * A stroke drawn by hand, kept as the curve it stands for. The samples the
 * pointer reported are fitted by cubic Bézier pieces, a corner kept wherever
 * the hand turned sharply, so the stroke is stored as a few vertices and the
 * control points between them rather than as hundreds of samples, and is
 * edited like any curve. A stroke that comes back to where it started is
 * closed, so a circle drawn by hand can be filled.
 */

import { fitCubicPieces } from './bezierFit.ts';
import { halvedPiece } from './cubicPieces.ts';
import type { CubicPiece, CurveControl } from './curves.ts';
import { roundCoordinate } from './geometry.ts';
import type { NewGraphic } from './graphics.ts';
import { strokeCorners } from './strokeCorners.ts';
import {
  closedRun,
  densifiedSamples,
  meanNear,
  runLength,
  sampleSpan,
  smoothedSamples,
  thinnedSamples,
} from './strokeSamples.ts';
import type { Point } from './types.ts';
import { unit } from './vectors.ts';

/** How a stroke is fitted. */
export interface StrokeFitOptions {
  /**
   * How far the curve may stray from a sample, in the samples' units: a
   * pixel and a half of the screen it was drawn on reads well.
   * @default 1
   */
  tolerance?: number;
  /**
   * The least turn kept as a corner rather than smoothed into a bend, in
   * degrees: each corner of a ring of seven drawn by hand turns by 51, and a
   * zigzag chain by 60 at each atom.
   * @default 45
   */
  cornerAngle?: number;
}

/** A stroke fitted by a curve. */
export interface FittedStroke {
  /** The vertices of the curve, in order. */
  points: Point[];
  /** The control points of every vertex. */
  controls: CurveControl[];
  /** Whether the stroke came back to its start: its last vertex joins its first. */
  closed: boolean;
}

/**
 * The curve a stroke drawn by hand stands for.
 * @param samples - Where the pointer went, in order.
 * @param options - See {@link StrokeFitOptions}.
 * @returns The curve; undefined for a tap, whose samples all lie within the
 * tolerance of one another.
 */
export function fitStroke(
  samples: readonly Point[],
  options: StrokeFitOptions = {},
): FittedStroke | undefined {
  const { tolerance = 1, cornerAngle = 45 } = options;
  // Eased once they lie evenly, half a tolerance apart, so a corner is moved
  // alike whatever the spacing of the samples the device reported.
  const step = tolerance / 2;
  const kept = smoothedSamples(
    densifiedSamples(thinnedSamples(samples, step), step),
  );
  if (kept.length < 2 || sampleSpan(kept) < 2 * tolerance) return undefined;
  const loop = closedRun(kept, tolerance);
  const run = loop ?? kept;
  const window = Math.max(3 * tolerance, runLength(run) / 40);
  const corners = strokeCorners(run, window, cornerAngle, loop !== undefined);
  if (loop === undefined) {
    return pathOf(
      fitBetween(run, [0, ...corners, run.length - 1], window, tolerance),
      false,
    );
  }
  if (corners.length === 0) {
    // A loop with no corner is smooth where it closes too.
    const reach = Math.max(window, 6 * tolerance);
    const last = run.length - 1;
    const seam = unit(
      meanNear(run, last, -1, reach, 0),
      meanNear(run, 0, 1, reach, last),
    );
    const back = { x: -seam.x, y: -seam.y };
    const pieces = fitCubicPieces(
      run,
      0,
      run.length - 1,
      seam,
      back,
      tolerance,
    );
    return pathOf(pieces, true);
  }
  // A loop with corners starts at one, so it closes on a corner as well.
  const shift = corners[0] as number;
  const rotated: Point[] = [];
  for (let index = 0; index < run.length - 1; index++) {
    rotated.push(run[(index + shift) % (run.length - 1)] as Point);
  }
  rotated.push(rotated[0] as Point);
  const breaks = [0];
  for (const corner of corners) {
    if (corner !== shift) breaks.push(corner - shift);
  }
  breaks.push(rotated.length - 1);
  return pathOf(fitBetween(rotated, breaks, window, tolerance), true);
}

/**
 * The graphic a stroke drawn by hand makes: a smooth polyline along the
 * curve fitted to it, or a smooth polygon when the stroke closed.
 * @param samples - Where the pointer went, in points, in order.
 * @param options - See {@link StrokeFitOptions}.
 * @returns The graphic; undefined for a tap.
 */
export function freehandGraphic(
  samples: readonly Point[],
  options?: StrokeFitOptions,
): NewGraphic | undefined {
  const fitted = fitStroke(samples, options);
  if (fitted === undefined) return undefined;
  return {
    kind: fitted.closed ? 'polygon' : 'polyline',
    points: fitted.points,
    smooth: true,
    controls: fitted.controls,
  };
}

// The pieces of a run fitted between its breaks, each part leaving and
// reaching its ends in the directions the samples near them take.
function fitBetween(
  points: readonly Point[],
  breaks: readonly number[],
  window: number,
  tolerance: number,
): CubicPiece[] {
  const pieces: CubicPiece[] = [];
  for (let part = 1; part < breaks.length; part++) {
    const first = breaks[part - 1] as number;
    const last = breaks[part] as number;
    if (last <= first) continue;
    // The directions at its ends, from the samples near them: enough of them
    // that the tremor of the hand averages out, few enough to stay on the end.
    const reach = Math.min(
      runLength(points, first, last) / 4,
      Math.max(window, 6 * tolerance),
    );
    const start = unit(
      points[first] as Point,
      meanNear(points, first, 1, reach, last),
    );
    const end = unit(
      points[last] as Point,
      meanNear(points, last, -1, reach, first),
    );
    const fitted = fitCubicPieces(points, first, last, start, end, tolerance);
    for (const piece of fitted) pieces.push(piece);
  }
  return pieces;
}

// The vertices and control points of a chain of pieces; a closed chain gets
// at least three vertices, as a polygon needs.
function pathOf(
  chain: CubicPiece[],
  closed: boolean,
): FittedStroke | undefined {
  let pieces = chain;
  if (closed) {
    while (pieces.length > 0 && pieces.length < 3) {
      const halved: CubicPiece[] = [];
      for (const piece of pieces) halved.push(...halvedPiece(piece));
      pieces = halved;
    }
  }
  const first = pieces[0];
  const last = pieces.at(-1);
  if (first === undefined || last === undefined) return undefined;
  const points: Point[] = [];
  const controls: CurveControl[] = [];
  for (let index = 0; index < pieces.length; index++) {
    const piece = pieces[index] as CubicPiece;
    const previous =
      index > 0 ? (pieces[index - 1] as CubicPiece) : closed ? last : undefined;
    points.push(rounded(piece.from));
    controls.push({
      before: rounded(
        previous ? previous.control2 : mirrored(piece.control1, piece.from),
      ),
      after: rounded(piece.control1),
    });
  }
  if (!closed) {
    points.push(rounded(last.to));
    controls.push({
      before: rounded(last.control2),
      after: rounded(mirrored(last.control2, last.to)),
    });
  }
  return { points, controls, closed };
}

function mirrored(control: Point, about: Point): Point {
  return { x: 2 * about.x - control.x, y: 2 * about.y - control.y };
}

function rounded(point: Point): Point {
  return { x: roundCoordinate(point.x), y: roundCoordinate(point.y) };
}

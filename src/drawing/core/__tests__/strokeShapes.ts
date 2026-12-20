/**
 * Shapes drawn by hand whose corners are known, as a device reports them: a
 * sample at every corner, where the hand slows down, and samples evenly along
 * each side, or along a round shape, no farther apart than the device's
 * spacing, each moved by the tremor of the hand. In pixels, like the
 * tolerance of the fit.
 */

import { XSadd } from 'ml-xsadd';

import { curveOutline } from '../curves.ts';
import { distance, distanceToSegment } from '../geometry.ts';
import type { FittedStroke } from '../strokeFit.ts';
import type { Point } from '../types.ts';

/** How far the tremor of the hand moves a sample, at most, along each axis. */
const TREMOR = 0.25;

/** The narrow end of a wedge, where its stereocentre is. */
const NARROW: Point = { x: 26, y: 15 };

/** The corners of the wide end of a wedge 30 pixels long and 9 wide. */
const LEFT: Point = { x: 21.5, y: 45 };
const RIGHT: Point = { x: 30.5, y: 45 };

/**
 * The shortest pass of a scribble whose turns a fit at a tolerance of a pixel
 * and a half keeps: three tolerances, the window a corner's turn is measured
 * over, and one more, as easing pulls each end of a pass in by about half a
 * tolerance.
 */
const KEPT_PASS = 6;

/** A shape drawn in one stroke, and the points its fit must pass near. */
export interface DrawnShape {
  /** What it is. */
  name: string;
  /** Where the pen turned, in order: the stroke runs along them. */
  path: Point[];
  /** The points the fitted curve must pass within the tolerance of. */
  marks: Point[];
  /** Whether the fit must close it. */
  closed: boolean;
  /**
   * Whether the hand slows down at every point of the path, so a sample lands
   * on each; false for a round shape, sampled evenly along its length.
   */
  turns: boolean;
}

/**
 * A wedge's outline drawn from its narrow end, back to it.
 * @returns The shape.
 */
export function closedOutline(): DrawnShape {
  return {
    name: 'closed outline',
    path: [NARROW, LEFT, RIGHT, NARROW],
    marks: [NARROW, LEFT, RIGHT],
    closed: true,
    turns: true,
  };
}

/**
 * A wedge's outline drawn from a corner of its wide end, stopping short of
 * it by fifteen hundredths of a side.
 * @returns The shape.
 */
export function nearlyClosedOutline(): DrawnShape {
  const end = {
    x: NARROW.x + 0.85 * (LEFT.x - NARROW.x),
    y: NARROW.y + 0.85 * (LEFT.y - NARROW.y),
  };
  return {
    name: 'nearly closed outline',
    path: [LEFT, RIGHT, NARROW, end],
    marks: [LEFT, RIGHT, NARROW],
    closed: true,
    turns: true,
  };
}

/**
 * A wedge filled by a scribble from its narrow end: twenty passes from side
 * to side, wider and wider. Its marks are its two ends and every turn between
 * two passes long enough to keep; the turns between the shorter passes near
 * the narrow end are eased like the tremor of the hand.
 * @returns The shape.
 */
export function taperingScribble(): DrawnShape {
  const path: Point[] = [];
  const passes = 20;
  for (let index = 0; index <= passes; index++) {
    const share = index / passes;
    const side = (index % 2 === 0 ? 1 : -1) * share * 4.5;
    path.push({ x: NARROW.x + side, y: NARROW.y + share * 30 });
  }
  const marks: Point[] = [path[0] as Point];
  for (let index = 1; index < passes; index++) {
    const at = path[index] as Point;
    if (
      distance(path[index - 1] as Point, at) >= KEPT_PASS &&
      distance(at, path[index + 1] as Point) >= KEPT_PASS
    ) {
      marks.push(at);
    }
  }
  marks.push(path[passes] as Point);
  return { name: 'tapering scribble', path, marks, closed: false, turns: true };
}

/**
 * A zigzag of six strokes, five pixels apart and ten high.
 * @returns The shape.
 */
export function zigzag(): DrawnShape {
  const path: Point[] = [];
  for (let index = 0; index <= 6; index++) {
    path.push({ x: 10 + 5 * index, y: index % 2 === 0 ? 50 : 40 });
  }
  return { name: 'zigzag', path, marks: path, closed: false, turns: true };
}

/**
 * A small O, eight pixels across, drawn once round from its top: an O of a
 * label written small.
 * @returns The shape, its path a polygon of 32 sides along the circle.
 */
export function smallO(): DrawnShape {
  const path: Point[] = [];
  for (let index = 0; index <= 32; index++) {
    const angle = (2 * Math.PI * index) / 32;
    path.push({ x: 20 + 4 * Math.sin(angle), y: 40 - 4 * Math.cos(angle) });
  }
  const marks: Point[] = [];
  for (let index = 0; index < 32; index += 4) marks.push(path[index] as Point);
  return { name: 'small O', path, marks, closed: true, turns: false };
}

/**
 * Where a device reports a pen drawing a shape: every point of its path where
 * the hand turns, and points evenly along each side, or along the whole of a
 * round shape, no farther apart than the spacing.
 * @param shape - The shape.
 * @param spacing - The largest distance between two samples, in pixels.
 * @param seed - The seed of the tremor.
 * @returns The samples.
 */
export function deviceSamples(
  shape: DrawnShape,
  spacing: number,
  seed = 20261217,
): Point[] {
  const random = new XSadd(seed);
  const along = shape.turns
    ? alongSides(shape.path, spacing)
    : alongLength(shape.path, spacing);
  const samples: Point[] = [];
  for (const point of along) {
    samples.push({
      x: point.x + (random.getFloat() - 0.5) * 2 * TREMOR,
      y: point.y + (random.getFloat() - 0.5) * 2 * TREMOR,
    });
  }
  return samples;
}

/**
 * How far a point lies from a fitted curve.
 * @param point - The point.
 * @param fitted - The curve.
 * @returns The distance, in the curve's units.
 */
export function distanceToCurve(point: Point, fitted: FittedStroke): number {
  const outline = curveOutline(fitted.points, fitted.closed, fitted.controls);
  let nearest = distance(point, outline[0] as Point);
  for (let index = 1; index < outline.length; index++) {
    nearest = Math.min(
      nearest,
      distanceToSegment(
        point,
        outline[index - 1] as Point,
        outline[index] as Point,
      ),
    );
  }
  return nearest;
}

// Every point of a path, and points evenly along each of its sides.
function alongSides(path: readonly Point[], spacing: number): Point[] {
  const points: Point[] = [path[0] as Point];
  for (let side = 1; side < path.length; side++) {
    const from = path[side - 1] as Point;
    const to = path[side] as Point;
    const steps = Math.max(1, Math.ceil(distance(from, to) / spacing));
    for (let step = 1; step <= steps; step++) {
      points.push(between(from, to, step / steps));
    }
  }
  return points;
}

// Points evenly along the whole of a path, its two ends among them.
function alongLength(path: readonly Point[], spacing: number): Point[] {
  let length = 0;
  for (let side = 1; side < path.length; side++) {
    length += distance(path[side - 1] as Point, path[side] as Point);
  }
  const steps = Math.max(1, Math.ceil(length / spacing));
  const points: Point[] = [];
  let side = 1;
  let before = 0;
  for (let step = 0; step <= steps; step++) {
    const position = (length * step) / steps;
    let sideLength = distance(path[side - 1] as Point, path[side] as Point);
    while (side < path.length - 1 && before + sideLength < position) {
      before += sideLength;
      side++;
      sideLength = distance(path[side - 1] as Point, path[side] as Point);
    }
    const share =
      sideLength === 0 ? 0 : Math.min(1, (position - before) / sideLength);
    points.push(between(path[side - 1] as Point, path[side] as Point, share));
  }
  return points;
}

function between(from: Point, to: Point, share: number): Point {
  return {
    x: from.x + (to.x - from.x) * share,
    y: from.y + (to.y - from.y) * share,
  };
}

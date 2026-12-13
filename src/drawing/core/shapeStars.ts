/**
 * The regular polygon and the star. Their corners stand on a circle, the
 * first at 12 o'clock, and the circle is stretched to the box by the outer
 * corners alone, so they touch its four sides, as PowerPoint and Keynote draw
 * them: a box of their own aspect holds a regular one. A star's inner radius
 * then moves its inner corners and never its box.
 */

import { clamp } from '../../format/core/clamp.ts';

import { Pen } from './pen.ts';
import type {
  ShapeDefinition,
  ShapeGeometry,
  ShapeSize,
} from './shapeCatalog.ts';
import type { Point } from './types.ts';

/** The fewest corners a polygon or points a star has. */
const FEWEST = 3;
/** The most corners a polygon or points a star has. */
const MOST = 24;

const regularPolygon = {
  id: 'regular-polygon',
  size: { width: 2, height: 2 },
  params: [
    { name: 'sides', kind: 'count', min: FEWEST, max: MOST, default: 5 },
  ],
  handles: [],
  aspect: ({ sides }) => outerAspect(sides),
  outline: (size, { sides }) => {
    const first = fittedCorner(sides, size, 0, -1);
    const pen = new Pen(first.x, first.y);
    for (let index = 1; index < sides; index++) {
      const angle = cornerAngle(index, sides);
      const { x, y } = fittedCorner(
        sides,
        size,
        Math.cos(angle),
        Math.sin(angle),
      );
      pen.line(x, y);
    }
    return { contours: [pen.close()] };
  },
} as const satisfies ShapeDefinition<'sides'>;

const star = {
  id: 'star',
  size: { width: 2, height: 2 },
  params: [
    { name: 'points', kind: 'count', min: FEWEST, max: MOST, default: 5 },
    {
      name: 'inner',
      kind: 'ratio',
      reference: 'outer radius',
      min: 0.05,
      max: 1,
      default: innerRadius(5),
      follows: ({ points }) => innerRadius(points),
    },
  ],
  handles: [
    {
      axis: 'ray',
      at: (size, { points, inner }) => {
        const angle = cornerAngle(0.5, points);
        return fittedCorner(
          points,
          size,
          inner * Math.cos(angle),
          inner * Math.sin(angle),
        );
      },
      drag: (size, { points }, local) => {
        const angle = cornerAngle(0.5, points);
        const centre = fittedCorner(points, size, 0, 0);
        const unit = fittedCorner(
          points,
          size,
          Math.cos(angle),
          Math.sin(angle),
        );
        const along = { x: unit.x - centre.x, y: unit.y - centre.y };
        const length = along.x * along.x + along.y * along.y;
        const reach =
          ((local.x - centre.x) * along.x + (local.y - centre.y) * along.y) /
          length;
        return { inner: clamp(reach, 0.05, 1) };
      },
    },
  ],
  aspect: ({ points }) => outerAspect(points),
  outline: (size, { points, inner }) => starOutline(size, points, inner),
} as const satisfies ShapeDefinition<'points' | 'inner'>;

/** The regular polygon and the star, by name. */
export const STAR_SHAPES = { 'regular-polygon': regularPolygon, star };

/**
 * The inner radius a star of so many points takes until one is set: its
 * sides straight across two points from five points up, as a pentagram's
 * are, and no thinner than three quarters, so a star of many points stays
 * spiky.
 * @param points - Its points.
 * @returns The inner radius, a ratio of the outer one.
 */
export function innerRadius(points: number): number {
  if (points < 5) return 0.38;
  const straight =
    Math.cos((2 * Math.PI) / points) / Math.cos(Math.PI / points);
  return Math.min(straight, 0.75);
}

function starOutline(
  size: ShapeSize,
  points: number,
  inner: number,
): ShapeGeometry {
  const first = fittedCorner(points, size, 0, -1);
  const pen = new Pen(first.x, first.y);
  for (let index = 1; index < 2 * points; index++) {
    const angle = cornerAngle(index / 2, points);
    const radius = index % 2 === 0 ? 1 : inner;
    const { x, y } = fittedCorner(
      points,
      size,
      radius * Math.cos(angle),
      radius * Math.sin(angle),
    );
    pen.line(x, y);
  }
  return { contours: [pen.close()] };
}

// The angle of a corner, the first at 12 o'clock, clockwise.
function cornerAngle(index: number, count: number): number {
  return -Math.PI / 2 + (index * 2 * Math.PI) / count;
}

// The bounds of the outer corners of a polygon on the unit circle, kept per
// count: what the circle is stretched to the box by.
const OUTER_BOUNDS = new Map<number, Bounds>();

interface Bounds {
  left: number;
  top: number;
  width: number;
  height: number;
}

function outerBounds(count: number): Bounds {
  const kept = OUTER_BOUNDS.get(count);
  if (kept) return kept;
  let left = Infinity;
  let right = -Infinity;
  let top = Infinity;
  let bottom = -Infinity;
  for (let index = 0; index < count; index++) {
    const angle = cornerAngle(index, count);
    const x = Math.cos(angle);
    const y = Math.sin(angle);
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  const bounds = { left, top, width: right - left, height: bottom - top };
  OUTER_BOUNDS.set(count, bounds);
  return bounds;
}

function outerAspect(count: number): number {
  const { width, height } = outerBounds(count);
  return width / height;
}

// A point of the unit circle's plane, in the box.
function fittedCorner(
  count: number,
  { width, height }: ShapeSize,
  x: number,
  y: number,
): Point {
  const bounds = outerBounds(count);
  return {
    x: ((x - bounds.left) / bounds.width) * width,
    y: ((y - bounds.top) / bounds.height) * height,
  };
}

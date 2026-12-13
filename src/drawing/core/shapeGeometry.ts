/**
 * A shape graphic laid on the page: its values resolved in its box, its
 * contours moved and turned with it, and the points they pass through, which
 * its hit test, its bounds and the selection read. It is worked out once per
 * graphic: every edit makes a new graphic, so what is kept is never stale.
 */

import type { Contour } from './contour.ts';
import { sampleContour } from './contour.ts';
import type { DrawShapeGraphic } from './graphics.ts';
import { mapContour } from './outlines.ts';
import type {
  ShapeGeometry,
  ShapeId,
  ShapeParams,
  ShapeSize,
  ShapeValues,
} from './shapeCatalog.ts';
import { SHAPES } from './shapeCatalog.ts';
import { resolveShapeValues } from './shapeParams.ts';
import type { Point } from './types.ts';
import { turnAbout } from './vectors.ts';

/** A shape graphic on the page. */
export interface PlacedShape {
  /** Its values, resolved and held within its box. */
  readonly values: ShapeValues;
  /** What is filled and stroked, in page coordinates. */
  readonly contours: readonly Contour[];
  /** Its holes, in page coordinates. */
  readonly holes: readonly Contour[];
  /** The contours walked as points, each ending where it starts. */
  readonly chains: ReadonlyArray<readonly Point[]>;
  /** The holes walked the same way. */
  readonly holeChains: ReadonlyArray<readonly Point[]>;
  /**
   * Every point of the contours: what a box must hold for the shape to be
   * inside it. Shared by every reader, so never changed.
   */
  readonly corners: Point[];
}

const PLACED = new WeakMap<DrawShapeGraphic, PlacedShape>();

/**
 * A shape graphic on the page: its outline in its box, turned about the
 * middle of the box.
 * @param graphic - The graphic.
 * @returns Its outline and the points it passes through.
 */
export function placedShape(graphic: DrawShapeGraphic): PlacedShape {
  const kept = PLACED.get(graphic);
  if (kept) return kept;
  const { x, y, width, height, rotation = 0, shape, params } = graphic;
  const size = { width, height };
  const definition = SHAPES[shape];
  const values = resolveShapeValues(definition, params, size);
  const geometry = definition.outline(size, values);
  const turn = turnAbout({ x: x + width / 2, y: y + height / 2 }, rotation);
  const toPage = (point: Point) => turn({ x: x + point.x, y: y + point.y });
  const contours = moved(geometry.contours, toPage);
  const holes = moved(geometry.holes ?? [], toPage);
  const chains = walked(contours);
  const holeChains = walked(holes);
  const corners: Point[] = [];
  for (const chain of chains) {
    for (const point of chain) corners.push(point);
  }
  const placed = { values, contours, holes, chains, holeChains, corners };
  PLACED.set(graphic, placed);
  return placed;
}

/**
 * A shape's outline in a box of its own, its top-left corner the origin: what
 * a menu tile draws.
 * @param shape - The shape.
 * @param size - The box.
 * @param params - Its stored values.
 * @returns Its contours and its holes.
 */
export function shapeOutline(
  shape: ShapeId,
  size: ShapeSize,
  params?: ShapeParams,
): ShapeGeometry {
  const definition = SHAPES[shape];
  return definition.outline(size, resolveShapeValues(definition, params, size));
}

function moved(
  contours: readonly Contour[],
  toPage: (point: Point) => Point,
): Contour[] {
  const result: Contour[] = new Array(contours.length);
  for (let index = 0; index < contours.length; index++) {
    result[index] = mapContour(contours[index] as Contour, toPage);
  }
  return result;
}

function walked(contours: readonly Contour[]): Point[][] {
  const chains: Point[][] = new Array(contours.length);
  for (let index = 0; index < contours.length; index++) {
    const contour = contours[index] as Contour;
    const points = sampleContour(contour);
    points.push(contour.start);
    chains[index] = points;
  }
  return chains;
}

/**
 * What a selection takes in, and the box it is framed by: the items a box or
 * a loop drawn with the lasso wholly encloses — a piece with every point it is
 * drawn through inside, a caption with its four corners inside — and the box
 * of what some items draw, measured on the model rather than on the page.
 * Where a piece stands and how far it reaches is the site's model's: the
 * geometry is handed in.
 */

import type { DrawText } from '../core/captions.ts';
import { boundsOf, boxContains, polygonContains } from '../core/geometry.ts';
import type { Box, Point } from '../core/types.ts';
import { captionCorners, captionPrimitive } from '../render/captions.ts';
import { enclosingBox } from '../render/pageGrid.ts';
import type { DrawingStyle } from '../render/style.ts';

import type { Bench, Piece } from './types.ts';

/** What a bench's model says about the room its items take. */
export interface BenchGeometry<K extends string = string> {
  /** The box a piece draws, in points. */
  pieceBox: (piece: Piece<K>) => Box;
  /** Every point a piece is drawn through: its place and its ends. */
  pieceOutline: (piece: Piece<K>) => readonly Point[];
  /** The box a caption draws, in points. */
  captionBox: (caption: DrawText) => Box;
  /** The four corners of a caption, as its words are set. */
  captionOutline: (caption: DrawText) => readonly Point[];
}

/**
 * How much room a caption takes, written in a drawing style.
 * @param style - The drawing style of the bench's captions.
 * @returns The caption half of a bench's geometry.
 */
export function captionGeometry(
  style: DrawingStyle,
): Pick<BenchGeometry, 'captionBox' | 'captionOutline'> {
  return {
    captionBox: (caption) =>
      boundsOf(captionCorners(captionPrimitive(caption, style))),
    captionOutline: (caption) =>
      captionCorners(captionPrimitive(caption, style)),
  };
}

/**
 * The items wholly inside a box.
 * @param bench - The bench.
 * @param box - The box, in points.
 * @param geometry - What the bench's model says about the room its items take.
 * @returns Their names, pieces first and captions last.
 */
export function itemsInBox<K extends string>(
  bench: Bench<K>,
  box: Box,
  geometry: BenchGeometry<K>,
): string[] {
  return itemsWithin(bench, geometry, (point) => boxContains(box, point));
}

/**
 * The items wholly inside a loop drawn with the lasso, by the same rules as a
 * box.
 * @param bench - The bench.
 * @param loop - The loop's vertices, the last joined to the first.
 * @param geometry - What the bench's model says about the room its items take.
 * @returns Their names, pieces first and captions last.
 */
export function itemsInLoop<K extends string>(
  bench: Bench<K>,
  loop: readonly Point[],
  geometry: BenchGeometry<K>,
): string[] {
  if (loop.length < 3) return [];
  const bounds = boundsOf(loop);
  return itemsWithin(
    bench,
    geometry,
    (point) => boxContains(bounds, point) && polygonContains(loop, point),
  );
}

/**
 * The box of what some items draw.
 * @param bench - The bench.
 * @param ids - The items.
 * @param geometry - What the bench's model says about the room its items take.
 * @returns The box, in points, or undefined when none of them is on the bench.
 */
export function itemsBox<K extends string>(
  bench: Bench<K>,
  ids: readonly string[],
  geometry: BenchGeometry<K>,
): Box | undefined {
  const wanted = new Set(ids);
  const boxes: Box[] = [];
  for (const piece of bench.pieces) {
    if (wanted.has(piece.id)) boxes.push(geometry.pieceBox(piece));
  }
  for (const caption of bench.texts ?? []) {
    if (wanted.has(caption.id)) boxes.push(geometry.captionBox(caption));
  }
  return boxes.length === 0 ? undefined : enclosingBox(boxes);
}

function itemsWithin<K extends string>(
  bench: Bench<K>,
  geometry: BenchGeometry<K>,
  inside: (point: Point) => boolean,
): string[] {
  const ids: string[] = [];
  for (const piece of bench.pieces) {
    if (allInside(geometry.pieceOutline(piece), inside)) ids.push(piece.id);
  }
  for (const caption of bench.texts ?? []) {
    if (allInside(geometry.captionOutline(caption), inside)) {
      ids.push(caption.id);
    }
  }
  return ids;
}

function allInside(
  points: readonly Point[],
  inside: (point: Point) => boolean,
): boolean {
  for (const point of points) {
    if (!inside(point)) return false;
  }
  return true;
}

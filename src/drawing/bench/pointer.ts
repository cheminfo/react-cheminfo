/**
 * Where the pointer is on the canvas, in points, whatever the zoom; where a
 * point of the canvas is in the box the canvas is drawn in, to lay an editor
 * over it; and what the drawing marks under the pointer, as the Hints panel
 * names it.
 */

import { svgPointAt } from '../../chart/core/svgPoint.ts';
import type { Point } from '../core/types.ts';

import { pieceById } from './bench.ts';
import type { Bench, Piece } from './types.ts';

/** What the drawing marks under the pointer. */
export type BenchTarget =
  { kind: 'piece'; id: string } | { kind: 'caption' } | { kind: 'bench' };

/** What the pointer is on, where the site names a place for a piece. */
export type BenchPlace<Place extends string> = 'empty' | 'caption' | Place;

/**
 * A point of the screen, in the canvas's points.
 * @param svg - The canvas.
 * @param clientX - Its x, in client pixels.
 * @param clientY - Its y, in client pixels.
 * @returns The point on the canvas; the client point where the canvas has no
 * screen matrix.
 */
export function canvasPoint(
  svg: SVGSVGElement,
  clientX: number,
  clientY: number,
): Point {
  return svgPointAt(svg, clientX, clientY) ?? { x: clientX, y: clientY };
}

/**
 * A point of the canvas, in pixels from the corner of the box the canvas is
 * drawn in, where an editor laid over it is placed.
 * @param svg - The canvas.
 * @param point - The point, in points.
 * @returns Where it is in the box, and how many pixels a point covers.
 */
export function boxPoint(
  svg: SVGSVGElement,
  point: Point,
): { left: number; top: number; zoom: number } {
  const matrix = svg.getScreenCTM();
  const box = svg.parentElement?.getBoundingClientRect();
  if (matrix === null || box === undefined) {
    return { left: point.x, top: point.y, zoom: 1 };
  }
  const x = matrix.a * point.x + matrix.c * point.y + matrix.e;
  const y = matrix.b * point.x + matrix.d * point.y + matrix.f;
  return { left: x - box.left, top: y - box.top, zoom: matrix.a };
}

/**
 * What the pointer is on.
 * @param bench - The bench as it is drawn.
 * @param target - What the drawing marks under the pointer, or null off it.
 * @param placeOf - The place the site names for a piece.
 * @returns The place, or null off the bench.
 */
export function placeAt<K extends string, Place extends string>(
  bench: Bench<K>,
  target: BenchTarget | null,
  placeOf: (piece: Piece<K>) => Place,
): BenchPlace<Place> | null {
  if (target === null) return null;
  if (target.kind === 'caption') return 'caption';
  if (target.kind === 'bench') return 'empty';
  const piece = pieceById(bench, target.id);
  return piece === undefined ? 'empty' : placeOf(piece);
}

/** How a drawing marks its pieces and its captions. */
export interface TargetUnderOptions {
  /**
   * The `data-testid` a caption is drawn with.
   * @default 'caption'
   */
  captionTestId?: string;
  /**
   * The `data-` attributes, one word each, that also mark a piece and name it
   * beside `data-id`: the front of a piece, the end of a cable.
   * @default [] — only `data-id` names a piece
   */
  pieceMarks?: readonly string[];
}

/**
 * What the drawing marks under the pointer: a piece, a caption, or the bench
 * itself; nothing over a card or a box laid over the bench.
 * @param target - The element under the pointer.
 * @param options - How the drawing marks its pieces and its captions.
 * @default options {} — a caption is `caption`, a piece is named by `data-id`
 * @returns What it marks, or null.
 */
export function targetUnder(
  target: EventTarget | null,
  options: TargetUnderOptions = {},
): BenchTarget | null {
  if (!(target instanceof Element)) return null;
  const { captionTestId = 'caption', pieceMarks = [] } = options;
  let marks = '[data-testid="piece"]';
  for (const mark of pieceMarks) marks += `, [data-${mark}]`;
  const piece = target.closest<SVGElement>(marks);
  if (piece !== null) {
    const id = pieceNamed(piece, pieceMarks);
    return id === undefined ? null : { kind: 'piece', id };
  }
  if (target.closest(`[data-testid="${CSS.escape(captionTestId)}"]`) !== null) {
    return { kind: 'caption' };
  }
  if (target.closest('.bench-frame, .empty-guide') !== null) {
    return { kind: 'bench' };
  }
  return null;
}

function pieceNamed(
  element: SVGElement,
  marks: readonly string[],
): string | undefined {
  const { id } = element.dataset;
  if (id !== undefined) return id;
  for (const mark of marks) {
    const named = element.dataset[mark];
    if (named !== undefined) return named;
  }
  return undefined;
}

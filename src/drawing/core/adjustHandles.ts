/**
 * The adjust handles of a box graphic: the diamonds that change what a shape
 * is made of — a star's inner radius, an arrow's head, a callout's tip — and
 * the corner radius of a rounded rectangle. A handle sits where its value puts
 * it and turns with the box. One lying on an edge is drawn inside the box,
 * clear of that edge's stretch handle; it reads only the coordinate along the
 * edge, so where it is drawn never changes the value.
 */

import { clamp } from '../../format/core/clamp.ts';

import type { DrawBoxGraphic, GraphicPatch } from './graphics.ts';
import { HANDLE_REACH } from './pictureHandles.ts';
import { drawingToPicture, pictureToDrawing } from './pictures.ts';
import type { AdjustHandleDefinition, ShapeSize } from './shapeCatalog.ts';
import { SHAPES } from './shapeCatalog.ts';
import { resolveShapeValues, shapeParamsWith } from './shapeParams.ts';
import type { Point } from './types.ts';

/**
 * An adjust handle of a box graphic: an index into its shape's handles, or the
 * corner radius of a rectangle.
 */
export type AdjustHandle = number | 'radius';

/**
 * How far inside the box a handle lying on an edge is drawn, in screen
 * pixels: twice the reach of a handle, so it is never taken for the stretch
 * handle in the middle of that edge.
 */
export const ADJUST_INSET = 2 * HANDLE_REACH;

/** How close a coordinate must be to an edge to lie on it, in points. */
const ON_EDGE = 1e-9;

/**
 * Where the adjust handles of a box graphic are drawn: a shape's own, or the
 * corner radius of a rounded rectangle. A count has none.
 * @param graphic - The box graphic.
 * @param pixel - Points per screen pixel.
 * @returns Each handle and its centre, in points.
 */
export function adjustHandles(
  graphic: DrawBoxGraphic,
  pixel: number,
): Array<{ handle: AdjustHandle; point: Point }> {
  const size = { width: graphic.width, height: graphic.height };
  const inset = ADJUST_INSET * pixel;
  const result: Array<{ handle: AdjustHandle; point: Point }> = [];
  if (graphic.kind === 'shape') {
    const definition = SHAPES[graphic.shape];
    const values = resolveShapeValues(definition, graphic.params, size);
    for (let index = 0; index < definition.handles.length; index++) {
      const handle = definition.handles[index] as AdjustHandleDefinition;
      const at = insetFromEdge(
        handle.axis,
        handle.at(size, values),
        size,
        inset,
      );
      result.push({ handle: index, point: toDrawing(graphic, at) });
    }
  } else if (graphic.kind === 'rectangle' && graphic.radius) {
    const radius = Math.min(graphic.radius, size.width / 2, size.height / 2);
    const at = insetFromEdge('x', { x: radius, y: 0 }, size, inset);
    result.push({ handle: 'radius', point: toDrawing(graphic, at) });
  }
  return result;
}

/**
 * The adjust handle of a box graphic under the pointer, if any. It is looked
 * for before the stretch handles, so where the two meet, it wins.
 * @param graphic - The box graphic.
 * @param point - The pointer, in points.
 * @param pixel - Points per screen pixel.
 * @returns The closest handle within reach, or undefined.
 */
export function adjustHandleAt(
  graphic: DrawBoxGraphic,
  point: Point,
  pixel: number,
): AdjustHandle | undefined {
  let best: AdjustHandle | undefined;
  let bestDistance = HANDLE_REACH * pixel;
  for (const { handle, point: centre } of adjustHandles(graphic, pixel)) {
    const value = Math.hypot(point.x - centre.x, point.y - centre.y);
    if (value <= bestDistance) {
      best = handle;
      bestDistance = value;
    }
  }
  return best;
}

/**
 * What dragging an adjust handle to a point changes: the values it sets,
 * within every limit, or the corner radius. A value dragged back to its
 * default is no longer kept.
 * @param graphic - The box graphic as it was when the drag began.
 * @param handle - The handle dragged.
 * @param pointer - Where the pointer is, in points.
 * @returns The patch; empty for a handle the graphic does not have.
 */
export function dragAdjustHandle(
  graphic: DrawBoxGraphic,
  handle: AdjustHandle,
  pointer: Point,
): GraphicPatch {
  const size = { width: graphic.width, height: graphic.height };
  const local = drawingToPicture(graphic, pointer);
  const at = { x: local.x + size.width / 2, y: local.y + size.height / 2 };
  if (handle === 'radius') {
    if (graphic.kind !== 'rectangle') return {};
    const radius = clamp(at.x, 0, Math.min(size.width, size.height) / 2);
    return { radius: radius > 0 ? radius : undefined };
  }
  if (graphic.kind !== 'shape') return {};
  const definition = SHAPES[graphic.shape];
  const dragged = definition.handles[handle];
  if (!dragged) return {};
  const values = resolveShapeValues(definition, graphic.params, size);
  return { params: shapeParamsWith(graphic, dragged.drag(size, values, at)) };
}

/**
 * What a double click on an adjust handle changes: the values it sets go back
 * to their defaults, and a rectangle's corners back to square.
 * @param graphic - The box graphic.
 * @param handle - The handle.
 * @returns The patch; empty for a handle the graphic does not have.
 */
export function resetAdjustHandle(
  graphic: DrawBoxGraphic,
  handle: AdjustHandle,
): GraphicPatch {
  if (handle === 'radius') {
    return graphic.kind === 'rectangle' ? { radius: undefined } : {};
  }
  if (graphic.kind !== 'shape') return {};
  const definition = SHAPES[graphic.shape];
  const reset = definition.handles[handle];
  if (!reset) return {};
  const size = { width: graphic.width, height: graphic.height };
  const values = resolveShapeValues(definition, graphic.params, size);
  // The keys a handle sets are those its drag returns, wherever it is dragged.
  const changes: Record<string, undefined> = {};
  for (const name of Object.keys(
    reset.drag(size, values, reset.at(size, values)),
  )) {
    changes[name] = undefined;
  }
  return { params: shapeParamsWith(graphic, changes) };
}

// A handle lying on an edge, moved inside the box across that edge; never
// past the middle of a box too small for the inset.
function insetFromEdge(
  axis: AdjustHandleDefinition['axis'],
  at: Point,
  { width, height }: ShapeSize,
  inset: number,
): Point {
  if (axis === 'x') {
    const across = Math.min(inset, height / 2);
    if (Math.abs(at.y) < ON_EDGE) return { x: at.x, y: across };
    if (Math.abs(at.y - height) < ON_EDGE) {
      return { x: at.x, y: height - across };
    }
  } else if (axis === 'y') {
    const across = Math.min(inset, width / 2);
    if (Math.abs(at.x) < ON_EDGE) return { x: across, y: at.y };
    if (Math.abs(at.x - width) < ON_EDGE) return { x: width - across, y: at.y };
  }
  return at;
}

// A point of the box, its top-left corner the origin, on the page.
function toDrawing(graphic: DrawBoxGraphic, at: Point): Point {
  return pictureToDrawing(graphic, {
    x: at.x - graphic.width / 2,
    y: at.y - graphic.height / 2,
  });
}

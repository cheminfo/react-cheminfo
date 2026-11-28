/**
 * How much two rectangles share, and where a rectangle goes to stay inside
 * another: what a placement weighs when every place it could take covers
 * something — a card beside a node, a button among cards — beside the
 * yes-or-no of `edgesOverlap`.
 */

import type { Edges } from './types.ts';

/** A rectangle's top-left corner. */
export interface Corner {
  /** Its left edge. */
  left: number;
  /** Its top edge. */
  top: number;
}

/** A width and a height. */
export interface RectSize {
  /** The width. */
  width: number;
  /** The height. */
  height: number;
}

/**
 * The area two rectangles share: 0 when they are apart or only touch along
 * a side, as `edgesOverlap` then says they do not overlap.
 * @param one - A rectangle.
 * @param other - Another rectangle.
 * @returns The area of their intersection.
 */
export function edgesOverlapArea(one: Edges, other: Edges): number {
  const width =
    Math.min(one.right, other.right) - Math.max(one.left, other.left);
  const height =
    Math.min(one.bottom, other.bottom) - Math.max(one.top, other.top);
  return width > 0 && height > 0 ? width * height : 0;
}

/**
 * Where a rectangle goes to lie inside a room, `margin` from its sides:
 * moved as little as it takes. One wider or taller than the room keeps its
 * left or top side at the margin, so what reads first stays in view.
 * @param corner - Where its top-left corner would go.
 * @param size - Its size.
 * @param room - The room's size, from (0, 0).
 * @param margin - The room kept to the room's sides.
 * @default 0
 * @returns Where its top-left corner goes.
 */
export function keepInside(
  corner: Corner,
  size: RectSize,
  room: RectSize,
  margin = 0,
): Corner {
  return {
    left: Math.max(
      margin,
      Math.min(corner.left, room.width - size.width - margin),
    ),
    top: Math.max(
      margin,
      Math.min(corner.top, room.height - size.height - margin),
    ),
  };
}

/**
 * The box of a caption laid out round its lines, and written as SVG: a
 * rectangle drawn before the text, its corners rounded, its border dashed as
 * a shape's line is.
 */

import { grownBox } from '../core/boxes.ts';
import type { CaptionBox } from '../core/captionBoxes.ts';
import { captionPadding } from '../core/captionBoxes.ts';
import type { Box } from '../core/types.ts';

import { strokeDash } from './dashes.ts';
import { colorAttributes, dashAttributes, number } from './markup.ts';
import type { CaptionBoxPrimitive } from './primitives.ts';

/**
 * The box of a caption, laid out round its lines.
 * @param box - The box.
 * @param lines - The box the lines take, before the caption is turned.
 * @param size - The caption's size, in points, which its default padding
 * follows.
 * @param lineWidth - The drawing's line width, which its border falls back on.
 * @returns The box, laid out.
 */
export function layoutCaptionBox(
  box: CaptionBox,
  lines: Box,
  size: number,
  lineWidth: number,
): CaptionBoxPrimitive {
  const { top, right, bottom, left } = captionPadding(box, size);
  const rect = {
    x: lines.x - left,
    y: lines.y - top,
    width: lines.width + left + right,
    height: lines.height + top + bottom,
  };
  const radius = Math.min(box.radius ?? 0, rect.width / 2, rect.height / 2);
  const laid: CaptionBoxPrimitive = { rect, radius, lineWidth: 0 };
  if (box.fill) laid.fill = box.fill;
  if (!box.border) return laid;
  laid.stroke = box.border;
  laid.lineWidth = box.borderWidth ?? lineWidth;
  const dash = strokeDash(box.dashed, laid.lineWidth);
  if (dash) {
    laid.dash = dash.dash;
    if (dash.round) laid.cap = 'round';
  }
  return laid;
}

/**
 * How far a caption's box reaches: the rectangle, and half its border beyond.
 * @param box - The box, laid out.
 * @returns The box it takes, before the caption is turned.
 */
export function captionBoxReach(box: CaptionBoxPrimitive): Box {
  return grownBox(box.rect, box.lineWidth / 2);
}

/**
 * A caption's box as SVG: a rectangle, its colours written with their
 * opacity apart, never as `#rrggbbaa`, which Illustrator, Office and older
 * Inkscape ignore.
 * @param box - The box, laid out.
 * @returns The `<rect>`.
 */
export function captionBoxMarkup(box: CaptionBoxPrimitive): string {
  const { x, y, width, height } = box.rect;
  const corners =
    box.radius > 0
      ? ` rx="${number(box.radius)}" ry="${number(box.radius)}"`
      : '';
  return `<rect x="${number(x)}" y="${number(y)}" width="${number(width)}" height="${number(height)}"${corners}${paintMarkup(box)}/>`;
}

// The fill and the border, each a colour and its opacity.
function paintMarkup(box: CaptionBoxPrimitive): string {
  const fill = box.fill ? colorAttributes('fill', box.fill) : ' fill="none"';
  if (!box.stroke) return `${fill} stroke="none"`;
  return `${fill}${colorAttributes('stroke', box.stroke)} stroke-width="${number(box.lineWidth)}"${dashAttributes(box)}`;
}

/**
 * The box of a caption laid out round its lines, and written as SVG: a
 * rectangle drawn before the text, its corners rounded, its border dashed as
 * a shape's line is.
 */

import type { CaptionBox } from '../core/captionBoxes.ts';
import { captionPadding } from '../core/captionBoxes.ts';
import { splitColor } from '../core/palette.ts';
import type { Box } from '../core/types.ts';

import { dashCap, strokeDash } from './dashes.ts';
import { number } from './markup.ts';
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
  const half = box.lineWidth / 2;
  const { x, y, width, height } = box.rect;
  return {
    x: x - half,
    y: y - half,
    width: width + 2 * half,
    height: height + 2 * half,
  };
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
  let paint = '';
  if (box.fill) {
    const { hex, opacity } = splitColor(box.fill);
    paint += ` fill="${hex}"`;
    if (opacity < 1) paint += ` fill-opacity="${number(opacity)}"`;
  } else {
    paint += ' fill="none"';
  }
  if (!box.stroke) return `${paint} stroke="none"`;
  const { hex, opacity } = splitColor(box.stroke);
  paint += ` stroke="${hex}" stroke-width="${number(box.lineWidth)}"`;
  if (opacity < 1) paint += ` stroke-opacity="${number(opacity)}"`;
  if (box.dash) {
    paint += ` stroke-dasharray="${box.dash.map((value) => number(value)).join(' ')}" stroke-linecap="${dashCap(box)}"`;
  }
  return paint;
}

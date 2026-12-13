/**
 * Writing SVG: numbers, paths, and text and attributes escaped for XML.
 */

import type { Contour } from '../core/contour.ts';
import { isCubic } from '../core/contour.ts';
import { roundCoordinate } from '../core/geometry.ts';
import { splitColor } from '../core/palette.ts';
import type { Point } from '../core/types.ts';

import { dashCap } from './dashes.ts';

export { unescapeXml } from '../../share/core/escape.ts';

/**
 * The characters XML 1.0 forbids: the C0 controls but tab, line feed and
 * carriage return, U+FFFE, U+FFFF, and a half of a surrogate pair alone.
 */
const NOT_XML = /[^\P{Cc}\t\n\r\u007F-\u009F]|[￾￿\uD800-\uDFFF]/gu;

/**
 * A number as SVG writes it: at most two decimals, no trailing zeros.
 * @param value - The number.
 * @returns Its text.
 */
export function number(value: number): string {
  return String(roundCoordinate(value));
}

/**
 * A colour as SVG attributes: the `#rrggbb` colour, then its opacity apart,
 * never `#rrggbbaa`, which Illustrator, Office and older Inkscape ignore.
 * @param name - What it paints: `fill` or `stroke`.
 * @param color - `#rrggbb` or `#rrggbbaa`.
 * @returns The attributes, each after a space.
 */
export function colorAttributes(
  name: 'fill' | 'stroke',
  color: string,
): string {
  const { hex, opacity } = splitColor(color);
  const alpha = opacity < 1 ? ` ${name}-opacity="${number(opacity)}"` : '';
  return ` ${name}="${hex}"${alpha}`;
}

/**
 * A dashed line as SVG attributes: its dashes and gaps, and how they end.
 * @param line - The line: its dashes, none for a solid line, and its cap.
 * @param line.dash - Its dashes and gaps, in points.
 * @param line.cap - How a dash ends.
 * @returns The attributes, each after a space; nothing for a solid line.
 */
export function dashAttributes(line: {
  dash?: readonly number[];
  cap?: 'round';
}): string {
  if (!line.dash) return '';
  let pattern = '';
  for (const length of line.dash) {
    pattern += `${pattern ? ' ' : ''}${number(length)}`;
  }
  return ` stroke-dasharray="${pattern}" stroke-linecap="${dashCap(line)}"`;
}

/**
 * A point as SVG path data writes it: its two coordinates, a space between.
 * @param point - The point, in points.
 * @returns Its text.
 */
export function pointText(point: Point): string {
  return `${number(point.x)} ${number(point.y)}`;
}

/**
 * SVG path data of an outline.
 * @param contour - The outline.
 * @returns The path data, two decimals at most.
 */
export function pathData(contour: Contour): string {
  let d = `M${pointText(contour.start)}`;
  for (const segment of contour.segments) {
    d += isCubic(segment)
      ? `C${pointText(segment.c1)} ${pointText(segment.c2)} ${pointText(segment.to)}`
      : `L${pointText(segment.to)}`;
  }
  return contour.closed ? `${d}Z` : d;
}

/**
 * The SVG path data of an ellipse, as two half turns between the ends of one
 * of its axes.
 * @param left - One end of the axis.
 * @param right - The other end.
 * @param radiusX - The radius along that axis, in points.
 * @param radiusY - The radius across it, in points.
 * @param rotation - How far the axis is turned, in degrees.
 * @returns The path data.
 */
export function ellipsePath(
  left: Point,
  right: Point,
  radiusX: number,
  radiusY: number,
  rotation = 0,
): string {
  const arc = `A${number(radiusX)} ${number(radiusY)} ${number(rotation)} 1 0`;
  return `M${pointText(left)}${arc} ${pointText(right)}${arc} ${pointText(left)}Z`;
}

/**
 * Text made safe inside an XML element: `&`, `<` and `>` escaped, and the
 * characters XML 1.0 forbids dropped.
 * @param text - Any text.
 * @returns The escaped text.
 */
export function escapeText(text: string): string {
  return text
    .replaceAll(NOT_XML, '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

/**
 * Text made safe inside a double-quoted XML attribute: escaped as element
 * text is, its quotes too, and its line ends and tabs written as character
 * references, which an XML reader would otherwise read as spaces.
 * @param text - Any text.
 * @returns The escaped text.
 */
export function escapeAttribute(text: string): string {
  return escapeText(text)
    .replaceAll('"', '&quot;')
    .replaceAll('\n', '&#10;')
    .replaceAll('\r', '&#13;')
    .replaceAll('\t', '&#9;');
}

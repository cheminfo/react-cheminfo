/**
 * What the shape tests compare: points to a thousandth, and outlines written
 * as the ends of their pieces.
 */

import type { Contour } from '../contour.ts';
import { isCubic } from '../contour.ts';
import type { Point } from '../types.ts';

/**
 * Points written as SVG writes them: `x y`, one pair after the other.
 * @param text - The pairs, separated by commas.
 * @returns The points.
 */
export function xy(text: string): Point[] {
  const pairs = text.split(',');
  const result: Point[] = new Array(pairs.length);
  for (let index = 0; index < pairs.length; index++) {
    const [x, y] = (pairs[index] as string).trim().split(/\s+/);
    result[index] = { x: Number(x), y: Number(y) };
  }
  return result;
}

/**
 * Points to a thousandth, never a negative zero.
 * @param list - The points.
 * @returns The points, rounded.
 */
export function roundedPoints(list: readonly Point[]): Point[] {
  const result: Point[] = new Array(list.length);
  for (let index = 0; index < list.length; index++) {
    result[index] = rounded(list[index] as Point);
  }
  return result;
}

/**
 * The corners of an outline of straight sides, to a thousandth.
 * @param contour - The outline.
 * @returns Its start, then the end of each side.
 */
export function vertices(contour: Contour | undefined): Point[] {
  if (!contour) throw new Error('Expected an outline');
  const result = [rounded(contour.start)];
  for (const segment of contour.segments) {
    if (isCubic(segment)) throw new Error('Expected straight sides');
    result.push(rounded(segment.to));
  }
  return result;
}

/**
 * An outline as where it starts and where each piece ends, `L` for a side
 * and `C` for a curve, to a thousandth.
 * @param contour - The outline.
 * @returns The text.
 */
export function ends(contour: Contour | undefined): string {
  if (!contour) throw new Error('Expected an outline');
  const start = rounded(contour.start);
  let text = `M${start.x} ${start.y}`;
  for (const segment of contour.segments) {
    const end = rounded(segment.to);
    text += ` ${isCubic(segment) ? 'C' : 'L'}${end.x} ${end.y}`;
  }
  return text;
}

function rounded({ x, y }: Point): Point {
  return { x: thousandth(x), y: thousandth(y) };
}

function thousandth(value: number): number {
  return Math.round(value * 1000) / 1000 + 0;
}

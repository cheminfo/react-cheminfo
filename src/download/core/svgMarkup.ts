/**
 * What an SVG document says about itself, read from its text without a
 * browser: the size it asks to be drawn at, and the attributes of its root.
 */

import { roundTo } from '../../format/core/roundTo.ts';
import { unescapeXml } from '../../share/core/escape.ts';

import type { SvgBox } from './svgBounds.ts';

/** A width and a height, in points. */
export interface SvgSize {
  /** Width, in points. */
  width: number;
  /** Height, in points. */
  height: number;
}

/** Points in a CSS pixel, the unit of a length written without one. */
const PIXEL = 0.75;

/** The size a browser gives an SVG that states none, in CSS pixels. */
const DEFAULT_SIZE = { width: 300, height: 150 };

/** Points in one unit of each length an SVG may state its size in. */
const POINTS_PER_UNIT: Readonly<Record<string, number>> = {
  '': PIXEL,
  px: PIXEL,
  pt: 1,
  pc: 12,
  in: 72,
  cm: 72 / 2.54,
  mm: 72 / 25.4,
  q: 72 / 101.6,
  em: 12,
  ex: 6,
};

/**
 * The size an SVG asks to be drawn at: its width and height, completed from
 * its view box when one of them is missing, or a browser's 300 × 150 pixels.
 * @param svg - The SVG document.
 * @returns Its size, in points.
 */
export function svgSizeInPoints(svg: string): SvgSize {
  const root = svgRootTag(svg);
  const width = lengthInPoints(svgAttribute(root, 'width'));
  const height = lengthInPoints(svgAttribute(root, 'height'));
  const box = svgViewBox(svgAttribute(root, 'viewBox'));
  if (width && height) return { width, height };
  if (box) {
    if (width) return { width, height: (width * box.height) / box.width };
    if (height) return { width: (height * box.width) / box.height, height };
    return { width: box.width * PIXEL, height: box.height * PIXEL };
  }
  return {
    width: width ?? DEFAULT_SIZE.width * PIXEL,
    height: height ?? DEFAULT_SIZE.height * PIXEL,
  };
}

/**
 * The opening tag of an SVG's root element.
 * @param svg - The SVG document.
 * @returns The tag, or an empty string when there is none.
 */
export function svgRootTag(svg: string): string {
  return /<svg\b[^>]*>/i.exec(svg)?.[0] ?? '';
}

/**
 * The opening tag of the first element of a name written with an id: the
 * text `/<name\b[^>]*\bid="id"[^>]*>/` matches, found by searching forward.
 * Each `<name` that no letter, digit or underscore follows opens a tag that
 * runs to its first `>`, and the tag is the one when `id="id"` stands in it
 * after a character that is none of those, so `data-id="id"` counts too.
 * Matching the pattern would run to the end of a tag and back to the id:
 * twice the length of a picture the tag embeds, millions of characters.
 * @param svg - The SVG document.
 * @param name - The element's name, e.g. `image`.
 * @param id - Its id, as written between the double quotes. A tag ends at
 *   its first `>`, so an id holding one is never found.
 * @returns The tag, or `undefined` when the document writes no such element.
 */
export function svgTagById(
  svg: string,
  name: string,
  id: string,
): string | undefined {
  const open = `<${name}`;
  const attribute = `id="${id}"`;
  // The first `>` at or after the current name, and the first place the id
  // is written there or later: neither search goes back over the text.
  let end = -1;
  let at = -1;
  for (
    let start = svg.indexOf(open);
    start !== -1;
    start = svg.indexOf(open, start + 1)
  ) {
    const after = start + open.length;
    if (!isWordBoundary(svg, after)) continue;
    if (end < after) end = svg.indexOf('>', after);
    if (end === -1) return undefined;
    if (at < after) at = svg.indexOf(attribute, after);
    while (
      at !== -1 &&
      at + attribute.length <= end &&
      !isWordBoundary(svg, at)
    ) {
      at = svg.indexOf(attribute, at + 1);
    }
    if (at === -1) return undefined;
    if (at + attribute.length <= end) return svg.slice(start, end + 1);
  }
  return undefined;
}

/**
 * The value of an attribute written in a tag, in double or single quotes,
 * its entities replaced by the characters they stand for (`unescapeXml`).
 * @param tag - The tag.
 * @param name - The attribute.
 * @returns Its value, or `undefined` when the tag does not write it.
 */
export function svgAttribute(tag: string, name: string): string | undefined {
  const pattern = new RegExp(
    String.raw`\s${name}\s*=\s*(?:"(?<double>[^"]*)"|'(?<single>[^']*)')`,
  );
  const groups = pattern.exec(tag)?.groups;
  const value = groups?.double ?? groups?.single;
  return value === undefined ? undefined : unescapeXml(value);
}

/**
 * A `viewBox` attribute read as a rectangle.
 * @param value - The attribute's value.
 * @returns The rectangle, or `undefined` when it is missing or draws nothing.
 */
export function svgViewBox(value: string | undefined): SvgBox | undefined {
  if (value === undefined) return undefined;
  const parts = value
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  const [x, y, width, height] = parts;
  if (parts.length !== 4 || x === undefined || y === undefined) {
    return undefined;
  }
  if (!Number.isFinite(x) || !Number.isFinite(y)) return undefined;
  if (!width || !height || !(width > 0) || !(height > 0)) return undefined;
  return { x, y, width, height };
}

/** An ASCII letter, a digit or an underscore: a character `\w` matches. */
const WORD_CHARACTER = /\w/;

// Where `\b` holds: between a word character and anything else, the ends of
// the text counting as anything else.
function isWordBoundary(text: string, index: number): boolean {
  return (
    WORD_CHARACTER.test(text.charAt(index - 1)) !==
    WORD_CHARACTER.test(text.charAt(index))
  );
}

function lengthInPoints(value: string | undefined): number | undefined {
  if (value === undefined) return undefined;
  const match =
    /^\s*(?<amount>[+]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*(?<unit>[a-z]*)\s*$/i.exec(
      value,
    );
  if (!match?.groups) return undefined;
  const factor = POINTS_PER_UNIT[match.groups.unit?.toLowerCase() ?? ''];
  const amount = Number(match.groups.amount);
  if (factor === undefined || !(amount > 0)) return undefined;
  return amount * factor;
}

/**
 * A number as an SVG attribute writes it: at most two decimals, `0` for a
 * measurement that is not a number at all, and never `-0`.
 * @param value - The number.
 * @returns The number to write.
 */
export function svgNumber(value: number): number {
  return Number.isFinite(value) ? roundTo(value) + 0 : 0;
}

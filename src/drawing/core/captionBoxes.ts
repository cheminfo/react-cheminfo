/**
 * The box a caption is set in, as a text box is on a slide or in a word
 * processor: a fill behind the words, a border round them, rounded corners,
 * and how far the box stands off the text on each side. ChemDraw keeps no box
 * on a text: a file written for it draws the box as a rectangle grouped with
 * the text, and reads such a group back as a boxed caption.
 */

import { clamp } from '../../format/core/clamp.ts';
import { isFiniteNumber, isRecord } from '../../values/core/values.ts';

import type { LineDash } from './dashes.ts';
import { isLineDash } from './dashes.ts';
import { roundCoordinate } from './geometry.ts';
import { isColor } from './palette.ts';

/** How far a box stands off its text on each side, in points. */
export interface BoxPadding {
  /** Above the first line. */
  top: number;
  /** After the end of the longest line. */
  right: number;
  /** Below the last line. */
  bottom: number;
  /** Before the start of the longest line. */
  left: number;
}

/** The box a caption is set in. A box with neither fill nor border is none. */
export interface CaptionBox {
  /**
   * What fills the box, `#rrggbb` or `#rrggbbaa`.
   * @default undefined — not filled
   */
  fill?: string;
  /**
   * The ink of its border, `#rrggbb` or `#rrggbbaa`.
   * @default undefined — no border
   */
  border?: string;
  /**
   * The width of the border, in points.
   * @default the drawing's line width
   */
  borderWidth?: number;
  /**
   * Whether and how the border is dashed.
   * @default false
   */
  dashed?: LineDash;
  /**
   * The radius of its corners, in points.
   * @default 0
   */
  radius?: number;
  /**
   * How far it stands off the text, in points.
   * @default 0.3 of the caption's size on the sides, 0.15 above and below
   */
  padding?: BoxPadding;
}

/** The range each length of a box is kept within, in points. */
export const CAPTION_BOX_LIMITS = {
  borderWidth: { min: 0.1, max: 8 },
  radius: { min: 0, max: 100 },
  padding: { min: 0, max: 100 },
} as const;

/**
 * The padding of a box that has none of its own, in ems of its caption: twice
 * as much on the sides as above and below, as on a slide, since the lines
 * already reach above the capitals and below the baseline.
 */
const DEFAULT_PADDING = { side: 0.3, end: 0.15 } as const;

/**
 * How far a box stands off its text.
 * @param box - The box.
 * @param size - The caption's size, in points.
 * @returns Its own padding, or the default for that size.
 */
export function captionPadding(box: CaptionBox, size: number): BoxPadding {
  if (box.padding) return box.padding;
  const side = roundCoordinate(size * DEFAULT_PADDING.side);
  const end = roundCoordinate(size * DEFAULT_PADDING.end);
  return { top: end, right: side, bottom: end, left: side };
}

/**
 * A box with what it changes, in the form a caption keeps: a setting given as
 * undefined is gone, a default is not written, every length is kept within
 * {@link CAPTION_BOX_LIMITS}, and a box left with neither fill nor border is
 * no box at all.
 * @param box - The box, if the caption has one.
 * @param change - What changes; undefined takes a setting away.
 * @returns The box, or undefined for none.
 */
export function changedCaptionBox(
  box: CaptionBox | undefined,
  change: Partial<CaptionBox>,
): CaptionBox | undefined {
  const merged: CaptionBox = { ...box, ...change };
  const next: CaptionBox = {};
  if (isColor(merged.fill)) next.fill = merged.fill;
  if (isColor(merged.border)) next.border = merged.border;
  if (!next.fill && !next.border) return undefined;
  if (isFiniteNumber(merged.borderWidth)) {
    next.borderWidth = within(merged.borderWidth, 'borderWidth');
  }
  if (merged.dashed && isLineDash(merged.dashed)) next.dashed = merged.dashed;
  if (isFiniteNumber(merged.radius) && merged.radius > 0) {
    next.radius = within(merged.radius, 'radius');
  }
  const padding = paddingOf(merged.padding);
  if (padding) next.padding = padding;
  return next;
}

/**
 * A box scaled with its caption: its corners and its padding grow as the text
 * does, its border keeps its width, as a shape's line does.
 * @param box - The box.
 * @param scale - How much larger the caption is drawn.
 * @returns The box, scaled.
 */
export function scaleCaptionBox(box: CaptionBox, scale: number): CaptionBox {
  const scaled: Partial<CaptionBox> = {};
  if (box.radius) scaled.radius = box.radius * scale;
  if (box.padding) {
    const { top, right, bottom, left } = box.padding;
    scaled.padding = {
      top: top * scale,
      right: right * scale,
      bottom: bottom * scale,
      left: left * scale,
    };
  }
  return changedCaptionBox(box, scaled) ?? box;
}

/**
 * A caption's box from parsed JSON.
 * @param value - The `box` of a caption, as a file holds it.
 * @returns The box, or undefined when there is none or it draws nothing.
 */
export function parseCaptionBox(value: unknown): CaptionBox | undefined {
  if (!isRecord(value)) return undefined;
  const { fill, border, borderWidth, dashed, radius, padding } = value;
  return changedCaptionBox(undefined, {
    fill: typeof fill === 'string' ? fill : undefined,
    border: typeof border === 'string' ? border : undefined,
    borderWidth: isFiniteNumber(borderWidth) ? borderWidth : undefined,
    dashed: isLineDash(dashed) ? dashed : undefined,
    radius: isFiniteNumber(radius) ? radius : undefined,
    padding: paddingOf(padding),
  });
}

// Four finite sides, each kept within the limits, or nothing.
function paddingOf(value: unknown): BoxPadding | undefined {
  if (!isRecord(value)) return undefined;
  const { top, right, bottom, left } = value;
  if (
    !isFiniteNumber(top) ||
    !isFiniteNumber(right) ||
    !isFiniteNumber(bottom) ||
    !isFiniteNumber(left)
  ) {
    return undefined;
  }
  return {
    top: within(top, 'padding'),
    right: within(right, 'padding'),
    bottom: within(bottom, 'padding'),
    left: within(left, 'padding'),
  };
}

function within(value: number, key: keyof typeof CAPTION_BOX_LIMITS): number {
  const { min, max } = CAPTION_BOX_LIMITS[key];
  return roundCoordinate(clamp(value, min, max));
}

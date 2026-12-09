/**
 * Where the box a caption is typed in is laid on screen: on its anchor as
 * the caption is drawn, by its first baseline or by the top, the middle or
 * the bottom of its lines, and turned about the anchor with the caption.
 */

import type { CSSProperties } from 'react';

import type { BoxPadding, CaptionBox } from '../core/captionBoxes.ts';
import { captionPadding } from '../core/captionBoxes.ts';
import type { TextAlign } from '../core/captions.ts';

/** How the box of a caption sits on its anchor. */
export type CaptionVerticalAlign = 'baseline' | 'top' | 'middle' | 'bottom';

/** What the box of a caption is laid from. */
export interface CaptionBoxInput {
  /** The anchor, in pixels from the positioned parent's left. */
  left: number;
  /** The anchor, in pixels from the positioned parent's top. */
  top: number;
  /** Pixels per point. */
  zoom: number;
  /** The base size of the caption, in points. */
  size: number;
  /** How the lines line up on the anchor. */
  align: TextAlign;
  /** How the box sits on the anchor. */
  verticalAlign: CaptionVerticalAlign;
  /** How far the caption is turned, in degrees clockwise. */
  rotation: number;
  /** How far the anchor has moved along the caption's line, in points. */
  shift: number;
  /**
   * How far the box of a boxed caption reaches past its text, in pixels, as
   * {@link captionBoxInset} gives it.
   * @default undefined — no box
   */
  inset?: BoxPadding;
}

/** Where the box of a caption is laid. */
export interface CaptionBoxPlacement {
  /** The left of the box, in pixels, before its transform. */
  left: number;
  /** The top of the box, in pixels, before its transform. */
  top: number;
  /** What sets the box on its anchor once it has its size. */
  transform: string;
  /** Where the text turns about, inside the box: on the anchor. */
  transformOrigin: string;
}

/** Where the anchor stands across the box, for each alignment. */
const ALIGN_SHARE: Record<TextAlign, number> = {
  left: 0,
  center: 0.5,
  right: 1,
};

/**
 * Where the box of a caption being typed is laid.
 * @param input - The anchor, the caption's size and how it is set.
 * @returns The box's place, its transform and the origin it turns about.
 */
export function captionBoxPlacement(
  input: CaptionBoxInput,
): CaptionBoxPlacement {
  const {
    left,
    top,
    zoom,
    size,
    align,
    verticalAlign,
    rotation,
    shift,
    inset,
  } = input;
  const pixels = size * zoom;
  const turn = (rotation * Math.PI) / 180;
  const moved = shift * zoom;
  const share = ALIGN_SHARE[align];
  // The box sits on the anchor as the caption does: by its first baseline,
  // or by its top, middle or bottom, growing away from it line by line.
  const lift = verticalAlign === 'baseline' ? 0.95 : 0.05;
  const rise =
    verticalAlign === 'bottom'
      ? ' translateY(-100%)'
      : verticalAlign === 'middle'
        ? ' translateY(-50%)'
        : '';
  return {
    left: left + moved * Math.cos(turn),
    top: top + moved * Math.sin(turn) - pixels * lift,
    transform: `translateX(${-share * 100}%)${rise}`,
    transformOrigin: captionTurnOrigin(align, pixels, inset),
  };
}

/**
 * Where the box a caption is typed in turns about: on the anchor, at the
 * caption's first baseline, inside the box it is set in when it has one.
 * @param align - How the lines line up on the anchor.
 * @param pixels - The caption's base size, in pixels.
 * @param inset - How far its box reaches past the text, in pixels.
 * @returns A CSS `transform-origin`.
 */
export function captionTurnOrigin(
  align: TextAlign,
  pixels: number,
  inset?: BoxPadding,
): string {
  const share = ALIGN_SHARE[align];
  if (!inset) return `${share * 100}% ${pixels * 0.95}px`;
  const across = (1 - share) * inset.left - share * inset.right;
  const x =
    across === 0 ? `${share * 100}%` : `calc(${share * 100}% + ${across}px)`;
  return `${x} ${inset.top + pixels * 0.95}px`;
}

/**
 * How far the anchor moves along a caption's line when its alignment changes,
 * so the box stays where it is on screen.
 * @param from - The alignment it had.
 * @param to - The alignment it takes.
 * @param width - The width of the box, in pixels.
 * @param zoom - Pixels per point.
 * @returns The move, in points: positive towards the end of the line.
 */
export function realignedShift(
  from: TextAlign,
  to: TextAlign,
  width: number,
  zoom: number,
): number {
  return ((ALIGN_SHARE[to] - ALIGN_SHARE[from]) * width) / zoom;
}

/** The style of the box a boxed caption is typed in, and how far it reaches. */
export type CaptionBoxStyle = CSSProperties &
  Record<'--caption-box-top' | '--caption-box-bottom', string>;

/**
 * How the box a caption is typed in shows the box it is set in: its fill, its
 * border and its corners, its padding round the text, and a margin as wide
 * the other way, so the text stays where the drawing sets it. How far it
 * reaches above and below is given to the toolbar, which stands clear of it.
 * @param box - The caption's box.
 * @param size - The caption's size, in points.
 * @param lineWidth - The drawing's line width, in points.
 * @param zoom - Pixels per point.
 * @returns The style of the typing box.
 */
export function captionBoxStyle(
  box: CaptionBox,
  size: number,
  lineWidth: number,
  zoom: number,
): CaptionBoxStyle {
  const { top, right, bottom, left } = captionPadding(box, size);
  const border = box.border ? (box.borderWidth ?? lineWidth) * zoom : 0;
  const inset = captionBoxInset(box, size, lineWidth, zoom);
  return {
    background: box.fill ?? 'transparent',
    border: box.border
      ? `${border}px ${borderStyle(box)} ${box.border}`
      : 'none',
    borderRadius: (box.radius ?? 0) * zoom,
    padding: `${top * zoom}px ${right * zoom}px ${bottom * zoom}px ${left * zoom}px`,
    margin: `${-inset.top}px ${-inset.right}px ${-inset.bottom}px ${-inset.left}px`,
    // The box being typed in still says so, outside the caption's own.
    outline: '1px solid var(--accent)',
    outlineOffset: 2,
    '--caption-box-top': `${inset.top}px`,
    '--caption-box-bottom': `${inset.bottom}px`,
  };
}

/**
 * How far the box a caption is set in reaches past its text on screen: its
 * padding and its border.
 * @param box - The caption's box.
 * @param size - The caption's size, in points.
 * @param lineWidth - The drawing's line width, in points.
 * @param zoom - Pixels per point.
 * @returns The reach on each side, in pixels.
 */
export function captionBoxInset(
  box: CaptionBox,
  size: number,
  lineWidth: number,
  zoom: number,
): BoxPadding {
  const padding = captionPadding(box, size);
  const border = box.border ? (box.borderWidth ?? lineWidth) * zoom : 0;
  return {
    top: padding.top * zoom + border,
    right: padding.right * zoom + border,
    bottom: padding.bottom * zoom + border,
    left: padding.left * zoom + border,
  };
}

// The closest a stylesheet comes to the border's dashes.
function borderStyle(box: CaptionBox): 'solid' | 'dashed' | 'dotted' {
  if (!box.dashed) return 'solid';
  return box.dashed === 'dotted' ? 'dotted' : 'dashed';
}

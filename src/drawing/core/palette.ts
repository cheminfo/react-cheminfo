/**
 * The colours a drawing is coloured with: the eight of Okabe and Ito, which
 * stay apart for every common colour vision and in a greyscale print, and
 * any other with its opacity.
 *
 * A colour is written `#rrggbb`, or `#rrggbbaa` with its alpha.
 */

import { OKABE_ITO } from '../../color/core/okabeIto.ts';

/** A colour of the palette, with the name a menu gives it. */
interface PaletteColor {
  /** Its name. */
  name: string;
  /** Its value. */
  value: string;
}

/** Okabe–Ito (2008), `OKABE_ITO`: black first, the ink of every structure. */
export const PALETTE: readonly PaletteColor[] = OKABE_ITO;

/**
 * Whether a text is a colour a drawing can carry.
 * @param value - Any text.
 * @returns True for `#rrggbb` or `#rrggbbaa`.
 */
export function isColor(value: unknown): value is string {
  return (
    typeof value === 'string' && /^#[\da-f]{6}(?:[\da-f]{2})?$/i.test(value)
  );
}

/**
 * A colour split into what SVG writes: the hex colour and its opacity.
 * @param color - `#rrggbb` or `#rrggbbaa`.
 * @returns The `#rrggbb` part and the opacity between 0 and 1.
 */
export function splitColor(color: string): { hex: string; opacity: number } {
  const hex = color.slice(0, 7).toLowerCase();
  if (color.length !== 9) return { hex, opacity: 1 };
  const alpha = Number.parseInt(color.slice(7, 9), 16) / 255;
  return { hex, opacity: Math.round(alpha * 100) / 100 };
}

/**
 * A colour from its parts.
 * @param hex - The `#rrggbb` part.
 * @param opacity - The opacity, from 0 to 1.
 * @returns `#rrggbb` when opaque, `#rrggbbaa` otherwise.
 */
export function joinColor(hex: string, opacity: number): string {
  const base = hex.slice(0, 7).toLowerCase();
  if (opacity >= 1) return base;
  const alpha = Math.round(Math.max(0, opacity) * 255);
  return `${base}${alpha.toString(16).padStart(2, '0')}`;
}

/**
 * Whether two colours are the same colour, whatever their opacities.
 * @param first - `#rrggbb` or `#rrggbbaa`.
 * @param second - `#rrggbb` or `#rrggbbaa`.
 * @returns True when their `#rrggbb` parts agree, in any case.
 */
export function sameHex(first: string, second: string): boolean {
  return first.slice(0, 7).toLowerCase() === second.slice(0, 7).toLowerCase();
}

/** What a colour picker hands back: its hex, its alpha, and what was moved. */
export interface PickedColor {
  /** `#rrggbb`, or `#rrggbbaa` when translucent. */
  hex: string;
  /** Its channels; only the alpha is read. */
  rgb: { a?: number };
  /** `hex` for a preset swatch or typed digits, else the slider moved. */
  source?: string;
}

/**
 * The colour a picker chose, keeping the opacity in use when what was picked
 * says nothing of it: a preset swatch, or six hex digits typed.
 * @param change - What the picker handed back.
 * @param current - The colour before, `#rrggbb` or `#rrggbbaa`.
 * @returns `#rrggbb` when opaque, `#rrggbbaa` otherwise.
 */
export function pickedColor(change: PickedColor, current: string): string {
  const alpha = change.rgb.a ?? 1;
  const keep = change.source === 'hex' && alpha >= 1;
  return joinColor(change.hex, keep ? splitColor(current).opacity : alpha);
}

/**
 * The colour a fill first blends into: the fill in shadow, half as bright,
 * or white for a fill already too dark to shade.
 * @param fill - The fill, `#rrggbb` or `#rrggbbaa`.
 * @returns The colour, with the fill's opacity.
 */
export function shadeOf(fill: string): string {
  const { hex, opacity } = splitColor(fill);
  const channels = [1, 3, 5].map((start) =>
    Number.parseInt(hex.slice(start, start + 2), 16),
  );
  const brightest = Math.max(...channels);
  if (brightest < 64) return joinColor('#ffffff', opacity);
  const shaded = channels
    .map((channel) =>
      Math.round(channel / 2)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
  return joinColor(`#${shaded}`, opacity);
}

/**
 * A colour lightened towards white.
 * @param color - The colour, `#rrggbb`.
 * @param white - How much white goes in, from 0 (the colour) to 1 (white).
 * @returns The lighter colour, `#rrggbb`.
 */
export function tintOf(color: string, white: number): string {
  let tinted = '#';
  for (let start = 1; start < 7; start += 2) {
    const channel = Number.parseInt(color.slice(start, start + 2), 16);
    const mixed = Math.round(channel + (255 - channel) * white);
    tinted += mixed.toString(16).padStart(2, '0');
  }
  return tinted;
}

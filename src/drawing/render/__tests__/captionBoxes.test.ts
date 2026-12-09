/**
 * The box of a caption as it is drawn: laid out round its lines, measured,
 * hit and outlined with them, and written as a rectangle before the text.
 */

import { expect, test } from 'vitest';

import type { DrawText } from '../../core/captions.ts';
import { primitivesBounds } from '../bounds.ts';
import { captionMarkup } from '../captionMarkup.ts';
import {
  captionContains,
  captionCorners,
  captionPrimitive,
  labelPrimitive,
} from '../captions.ts';
import { number } from '../markup.ts';
import type { CaptionBoxPrimitive, CaptionPrimitive } from '../primitives.ts';

import { STYLE } from './drawingStyle.ts';

const BOXED: DrawText = {
  type: 'text',
  id: 't1',
  x: 0,
  y: 0,
  text: 'ab',
  align: 'left',
  size: 10,
  box: { fill: '#f0e44280', border: '#0072b2', dashed: true },
};

test('a box stands its padding off the lines, its border in the drawing line', () => {
  const caption = captionPrimitive(BOXED, STYLE);
  const width = caption.widths[0] as number;
  const { rect, ...paint } = boxOf(caption);

  // The lines reach 0.9 of the size above the baseline and 0.3 below it; the
  // box stands 3 pt off the sides and 1.5 pt off the lines.
  expect(rect.x).toBe(-3);
  expect(rect.y).toBe(-10.5);
  expect(rect.width).toBeCloseTo(width + 6, 10);
  expect(rect.height).toBeCloseTo(15, 10);
  expect(paint).toStrictEqual({
    radius: 0,
    fill: '#f0e44280',
    stroke: '#0072b2',
    lineWidth: 0.6,
    dash: [3, 1.8],
  });
});

test('a caption is measured, framed and hit by its box and half its border', () => {
  const caption = captionPrimitive(BOXED, STYLE);
  const plain = captionPrimitive({ ...BOXED, box: undefined }, STYLE);
  const width = caption.widths[0] as number;
  const bounds = primitivesBounds([caption]);

  expect(bounds?.x).toBeCloseTo(-3.3, 10);
  expect(bounds?.y).toBeCloseTo(-10.8, 10);
  expect(bounds?.width).toBeCloseTo(width + 6.6, 10);
  expect(bounds?.height).toBeCloseTo(15.6, 10);

  const [corner] = captionCorners(caption, 2);

  expect(corner?.x).toBeCloseTo(-5.3, 10);
  expect(corner?.y).toBeCloseTo(-12.8, 10);

  // A point in the padding, left of the first letter, picks the caption up.
  const padding = { x: -2, y: -5 };

  expect(captionContains(caption, padding, 0)).toBe(true);
  expect(captionContains(plain, padding, 0)).toBe(false);
});

test('a box is a rectangle written before the lines, its colours and opacities apart', () => {
  const caption = captionPrimitive(BOXED, STYLE);
  const width = number(boxOf(caption).rect.width);
  const markup = captionMarkup(caption, '#000000');

  expect(markup).toMatch(/<\/text>$/);
  expect(markup.slice(0, markup.indexOf('<text '))).toBe(
    `<rect x="-3" y="-10.5" width="${width}" height="15" fill="#f0e442" fill-opacity="0.5" stroke="#0072b2" stroke-width="0.6" stroke-dasharray="3 1.8" stroke-linecap="butt"/>`,
  );

  const unfilled = captionMarkup(
    captionPrimitive(
      { ...BOXED, box: { border: '#d55e0080', borderWidth: 1, radius: 2 } },
      STYLE,
    ),
    '#000000',
  );

  expect(unfilled).toContain(
    ' rx="2" ry="2" fill="none" stroke="#d55e00" stroke-opacity="0.5" stroke-width="1"/>',
  );
});

test('a box turns with its caption, and its corners never round past half a side', () => {
  const turned = captionPrimitive(
    { ...BOXED, rotation: 90, box: { fill: '#ffffff', radius: 50 } },
    STYLE,
  );

  expect(boxOf(turned).radius).toBeCloseTo(7.5, 10);
  expect(captionMarkup(turned, '#000000')).toMatch(
    /^<g transform="rotate\(90 0 0\)"><rect [^>]* rx="7\.5" ry="7\.5" fill="#ffffff" stroke="none"\/><text /,
  );
});

test('a compound number takes the box of its caption', () => {
  const label = labelPrimitive(
    { ...BOXED, text: '12', box: { border: '#000000' } },
    { key: 'm1' },
    STYLE,
  );

  expect(captionMarkup(label, '#000000')).toMatch(
    /^<rect [^>]*stroke="#000000" stroke-width="0\.6"\/><text [^>]*font-weight="bold"[^>]*>12<\/text>$/,
  );
});

function boxOf(caption: CaptionPrimitive): CaptionBoxPrimitive {
  if (!caption.box) throw new Error('The caption has no box');
  return caption.box;
}

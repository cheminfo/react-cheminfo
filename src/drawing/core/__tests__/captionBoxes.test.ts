/**
 * The box a caption is set in: its padding, kept in the form a caption keeps,
 * read from a file, carried through a change and scaled with its text.
 */

import { expect, test } from 'vitest';

import {
  captionPadding,
  changedCaptionBox,
  parseCaptionBox,
  scaleCaptionBox,
} from '../captionBoxes.ts';
import type { DrawText } from '../captions.ts';
import { parseText, updateText } from '../captions.ts';
import { transformCaption } from '../transform.ts';

const BOXED: DrawText = {
  type: 'text',
  id: 't1',
  x: 10,
  y: 20,
  text: 'Pd(OAc)2',
  box: { fill: '#f0e44280', border: '#0072b2', radius: 2 },
};

test('a box with no padding of its own stands twice as far off the sides as off the lines', () => {
  expect(captionPadding({ fill: '#ffffff' }, 10)).toStrictEqual({
    top: 1.5,
    right: 3,
    bottom: 1.5,
    left: 3,
  });
  expect(captionPadding({ fill: '#ffffff' }, 7)).toStrictEqual({
    top: 1.05,
    right: 2.1,
    bottom: 1.05,
    left: 2.1,
  });

  const padding = { top: 1, right: 2, bottom: 3, left: 4 };

  expect(captionPadding({ border: '#000000', padding }, 10)).toBe(padding);
});

test('a change writes no default, keeps every length in range, and a box drawing nothing is none', () => {
  expect(
    changedCaptionBox(undefined, {
      border: '#000000',
      borderWidth: 20,
      dashed: false,
      radius: 0,
      padding: { top: -1, right: 200, bottom: 2.346, left: 2 },
    }),
  ).toStrictEqual({
    border: '#000000',
    borderWidth: 8,
    padding: { top: 0, right: 100, bottom: 2.35, left: 2 },
  });
  expect(changedCaptionBox(BOXED.box, { border: undefined })).toStrictEqual({
    fill: '#f0e44280',
    radius: 2,
  });
  expect(
    changedCaptionBox(BOXED.box, { fill: undefined, border: undefined }),
  ).toBeUndefined();
  expect(changedCaptionBox(undefined, { fill: 'yellow' })).toBeUndefined();
});

test('a box read from a file keeps what it can draw and drops the rest', () => {
  expect(
    parseCaptionBox({
      fill: '#ffcc00',
      border: 12,
      borderWidth: '1',
      dashed: 'zigzag',
      radius: 3,
      padding: { top: 1, right: 1 },
    }),
  ).toStrictEqual({ fill: '#ffcc00', radius: 3 });
  expect(
    parseCaptionBox({ border: '#d55e00', dashed: 'dotted', borderWidth: 1.2 }),
  ).toStrictEqual({ border: '#d55e00', dashed: 'dotted', borderWidth: 1.2 });
  expect(parseCaptionBox({ radius: 3 })).toBeUndefined();
  expect(parseCaptionBox('#ffffff')).toBeUndefined();
  expect(parseCaptionBox(undefined)).toBeUndefined();
});

test('a caption keeps its box through a file and loses it once it draws nothing', () => {
  const { type: _type, ...json } = BOXED;

  expect(
    parseText({ ...json, box: { ...BOXED.box, padding: 4 } }),
  ).toStrictEqual(BOXED);

  const document = { objects: [BOXED] };
  const unboxed = updateText(document, 't1', {
    box: changedCaptionBox(BOXED.box, { fill: undefined, border: undefined }),
  });

  expect(unboxed.objects).toStrictEqual([
    { type: 'text', id: 't1', x: 10, y: 20, text: 'Pd(OAc)2' },
  ]);

  const moved = updateText(document, 't1', { x: 12 });

  expect(moved.objects).toStrictEqual([{ ...BOXED, x: 12 }]);
});

test('a scaled caption scales the corners and the padding of its box, not its border', () => {
  const box = {
    border: '#000000',
    borderWidth: 1,
    radius: 2,
    padding: { top: 1, right: 2, bottom: 1, left: 2 },
  };

  expect(scaleCaptionBox(box, 1.5)).toStrictEqual({
    border: '#000000',
    borderWidth: 1,
    radius: 3,
    padding: { top: 1.5, right: 3, bottom: 1.5, left: 3 },
  });
  expect(
    transformCaption(
      { ...BOXED, size: 10, box },
      { pivot: { x: 10, y: 20 }, scale: 2, rotation: 0 },
      10,
    ),
  ).toStrictEqual({
    ...BOXED,
    size: 20,
    box: {
      border: '#000000',
      borderWidth: 1,
      radius: 4,
      padding: { top: 2, right: 4, bottom: 2, left: 4 },
    },
  });
});

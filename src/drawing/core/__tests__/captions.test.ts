import { expect, test } from 'vitest';

import type { DrawText } from '../captions.ts';
import {
  CAPTION_SIZE_LIMITS,
  MAX_TEXT,
  addText,
  clampCaptionSize,
  parseText,
  updateText,
} from '../captions.ts';

type Item = DrawText | { type: 'mark'; id: string };

function drawing(): { objects: Item[]; page: { width: number } } {
  return { objects: [{ type: 'mark', id: 't4' }], page: { width: 100 } };
}

test('a caption is written with an identifier nothing else carries', () => {
  const next = addText(drawing(), { x: 1.004, y: 2 }, 'H2O', {
    align: 'left',
    chemical: false,
  });

  expect(next.page).toStrictEqual({ width: 100 });
  expect(next.objects[1]).toStrictEqual({
    type: 'text',
    id: 't5',
    x: 1,
    y: 2,
    text: 'H2O',
    align: 'left',
    chemical: false,
  });
  expect(addText(drawing(), { x: 0, y: 0 }, '  ')).toStrictEqual(drawing());
  expect(
    addText(drawing(), { x: 0, y: 0 }, 'x'.repeat(MAX_TEXT + 1)),
  ).toStrictEqual(drawing());
});

test('a caption is written in the box it was typed in, an empty one dropped', () => {
  const boxed = addText(drawing(), { x: 0, y: 0 }, 'reflux', {
    box: {
      fill: '#f0e44280',
      padding: { top: 2, right: 4, bottom: 2, left: 4 },
      radius: 0,
    },
  });
  const empty = addText(drawing(), { x: 0, y: 0 }, 'reflux', { box: {} });

  expect(boxed.objects[1]).toStrictEqual({
    type: 'text',
    id: 't5',
    x: 0,
    y: 0,
    text: 'reflux',
    box: {
      fill: '#f0e44280',
      padding: { top: 2, right: 4, bottom: 2, left: 4 },
    },
  });
  expect(empty.objects[1]).toStrictEqual({
    type: 'text',
    id: 't5',
    x: 0,
    y: 0,
    text: 'reflux',
  });
});

test('a caption changed keeps only what differs from the defaults', () => {
  const written = addText(drawing(), { x: 0, y: 0 }, 'NaCl');
  const changed = updateText(written, 't5', {
    align: 'center',
    size: 500,
    rotation: 360,
  });

  expect(changed.objects[1]).toStrictEqual({
    type: 'text',
    id: 't5',
    x: 0,
    y: 0,
    text: 'NaCl',
    size: CAPTION_SIZE_LIMITS.max,
  });
  expect(updateText(written, 't5', { text: ' ' }).objects).toHaveLength(1);
  expect(clampCaptionSize(0)).toBe(CAPTION_SIZE_LIMITS.min);
});

test('a caption read from a file keeps what it may carry', () => {
  expect(
    parseText({
      id: 't1',
      x: 1,
      y: 2,
      text: 'K2CO3',
      align: 'right',
      size: 12,
      family: 'Unknown',
      rotation: 450,
      color: '#ff0000',
    }),
  ).toStrictEqual({
    type: 'text',
    id: 't1',
    x: 1,
    y: 2,
    text: 'K2CO3',
    align: 'right',
    size: 12,
    rotation: 90,
    color: '#ff0000',
  });
  expect(parseText({ id: 't1', x: 1, y: 2, text: '' })).toBeUndefined();
  expect(parseText([])).toBeUndefined();
});

test('a caption keeps how it sits on its anchor, and drops the baseline it means by default', () => {
  const base = { type: 'text', id: 't5', x: 0, y: 0, text: 'Δ' } as const;
  const written = addText(drawing(), { x: 0, y: 0 }, 'Δ', {
    verticalAlign: 'bottom',
  });

  expect(written.objects[1]).toStrictEqual({
    ...base,
    verticalAlign: 'bottom',
  });
  expect(
    updateText(written, 't5', { verticalAlign: 'baseline' }).objects[1],
  ).toStrictEqual(base);
  expect(parseText({ ...base, verticalAlign: 'top' })).toStrictEqual({
    ...base,
    verticalAlign: 'top',
  });
  expect(parseText({ ...base, verticalAlign: 'middle' })).toStrictEqual(base);
  expect(parseText({ ...base, verticalAlign: 'baseline' })).toStrictEqual(base);
});

test('a compound number keeps the compound it names, read only when its key fits', () => {
  const base = { type: 'text', id: 't1', x: 0, y: 0, text: '3' } as const;

  expect(
    parseText({ ...base, referent: { key: 'c_1-a', molecule: 'm2' } }),
  ).toStrictEqual({ ...base, referent: { key: 'c_1-a', molecule: 'm2' } });
  expect(
    parseText({ ...base, referent: { key: 'c1', molecule: '' } }),
  ).toStrictEqual({ ...base, referent: { key: 'c1' } });
  expect(parseText({ ...base, referent: { key: 'a key' } })).toStrictEqual(
    base,
  );
  expect(parseText({ ...base, referent: 'c1' })).toStrictEqual(base);
});

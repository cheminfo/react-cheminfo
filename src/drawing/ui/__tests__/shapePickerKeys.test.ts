import { expect, test } from 'vitest';

import { SHAPE_SECTIONS } from '../../core/shapeCatalog.ts';
import { pickerFocusMove, pickerRows } from '../shapePickerKeys.ts';

const ROWS = pickerRows(SHAPE_SECTIONS);

test('the tiles are drawn five to a row, each section starting a row', () => {
  expect(ROWS).toStrictEqual([
    ['line', 'polyline', 'curve', 'polygon'],
    ['rectangle', 'rounded-rectangle', 'ellipse', 'circle', 'triangle'],
    [
      'right-triangle',
      'diamond',
      'parallelogram',
      'trapezoid',
      'regular-polygon',
    ],
    ['star', 'plus', 'donut', 'cylinder', 'cube'],
    ['block-arrow', 'double-arrow', 'chevron', 'pentagon-arrow'],
    ['rectangle-callout', 'rounded-callout', 'oval-callout'],
  ]);
  expect(pickerRows([{ entries: ['a', 'b', 'c'] }], 2)).toStrictEqual([
    ['a', 'b'],
    ['c'],
  ]);
});

test('up and down keep the column, or reach the last tile of a shorter row', () => {
  expect(pickerFocusMove(ROWS, 'line', 'ArrowDown')).toBe('rectangle');
  expect(pickerFocusMove(ROWS, 'cube', 'ArrowDown')).toBe('pentagon-arrow');
  expect(pickerFocusMove(ROWS, 'pentagon-arrow', 'ArrowDown')).toBe(
    'oval-callout',
  );
  expect(pickerFocusMove(ROWS, 'triangle', 'ArrowUp')).toBe('polygon');
  expect(pickerFocusMove(ROWS, 'line', 'ArrowUp')).toBeUndefined();
  expect(pickerFocusMove(ROWS, 'oval-callout', 'ArrowDown')).toBeUndefined();
});

test('left and right run on across rows, Home and End reach the ends', () => {
  expect(pickerFocusMove(ROWS, 'polygon', 'ArrowRight')).toBe('rectangle');
  expect(pickerFocusMove(ROWS, 'rectangle', 'ArrowLeft')).toBe('polygon');
  expect(pickerFocusMove(ROWS, 'star', 'ArrowRight')).toBe('plus');
  expect(pickerFocusMove(ROWS, 'line', 'ArrowLeft')).toBeUndefined();
  expect(pickerFocusMove(ROWS, 'oval-callout', 'ArrowRight')).toBeUndefined();
  expect(pickerFocusMove(ROWS, 'cube', 'Home')).toBe('line');
  expect(pickerFocusMove(ROWS, 'line', 'End')).toBe('oval-callout');
});

test('another key, or a tile not on show, moves nothing', () => {
  expect(pickerFocusMove(ROWS, 'star', 'Enter')).toBeUndefined();
  expect(pickerFocusMove(ROWS, 'hexagram', 'ArrowDown')).toBeUndefined();
  expect(pickerFocusMove([], 'star', 'Home')).toBeUndefined();
});

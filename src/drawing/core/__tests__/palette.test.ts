/**
 * The colours a drawing carries: the Okabe–Ito palette, and any colour split
 * into the hex and the opacity SVG writes, and joined back.
 */

import { expect, test } from 'vitest';

import {
  PALETTE,
  isColor,
  joinColor,
  pickedColor,
  shadeOf,
  splitColor,
  tintOf,
} from '../palette.ts';

test('the palette is the eight of Okabe and Ito, black first', () => {
  expect(PALETTE.map((color) => color.value)).toStrictEqual([
    '#000000',
    '#e69f00',
    '#56b4e9',
    '#009e73',
    '#f0e442',
    '#0072b2',
    '#d55e00',
    '#cc79a7',
  ]);
  expect(PALETTE[0]?.name).toBe('Black');
});

test('a colour is six or eight hex digits after a hash', () => {
  expect(isColor('#0072b2')).toBe(true);
  expect(isColor('#0072B2cc')).toBe(true);
  expect(isColor('#07b')).toBe(false);
  expect(isColor('#0072b2c')).toBe(false);
  expect(isColor('0072b2')).toBe(false);
  expect(isColor('red')).toBe(false);
  expect(isColor(0x0072b2)).toBe(false);
});

test('a colour splits into a lowercase hex and an opacity to a hundredth', () => {
  expect(splitColor('#E69F00')).toStrictEqual({ hex: '#e69f00', opacity: 1 });
  expect(splitColor('#e69f0080')).toStrictEqual({
    hex: '#e69f00',
    opacity: 0.5,
  });
  expect(splitColor('#e69f0000')).toStrictEqual({ hex: '#e69f00', opacity: 0 });
  expect(splitColor('#e69f00ff')).toStrictEqual({ hex: '#e69f00', opacity: 1 });
});

test('a colour joined is opaque at full opacity, and carries its alpha below it', () => {
  expect(joinColor('#FF0000', 1)).toBe('#ff0000');
  expect(joinColor('#ff0000aa', 1.5)).toBe('#ff0000');
  expect(joinColor('#FF0000', 0.5)).toBe('#ff000080');
  expect(joinColor('#123456', 0.02)).toBe('#12345605');
  expect(joinColor('#123456', -1)).toBe('#12345600');
  expect(splitColor(joinColor('#0072b2', 0.25))).toStrictEqual({
    hex: '#0072b2',
    opacity: 0.25,
  });
});

test('a picked colour keeps the opacity in use unless the alpha was moved', () => {
  const preset = { hex: '#56b4e9', rgb: { a: 1 }, source: 'hex' };

  expect(pickedColor(preset, '#0072b266')).toBe('#56b4e966');
  expect(pickedColor(preset, '#0072b2')).toBe('#56b4e9');
  expect(
    pickedColor(
      { hex: '#56b4e980', rgb: { a: 0.5 }, source: 'hex' },
      '#0072b266',
    ),
  ).toBe('#56b4e980');
  expect(
    pickedColor({ hex: '#0072b2', rgb: { a: 1 }, source: 'rgb' }, '#0072b266'),
  ).toBe('#0072b2');
  expect(
    pickedColor(
      { hex: '#0072b259', rgb: { a: 0.35 }, source: 'rgb' },
      '#0072b2',
    ),
  ).toBe('#0072b259');
});

test('a fill shades into itself half as bright, a dark one into white', () => {
  expect(shadeOf('#56b4e9')).toBe('#2b5a75');
  expect(shadeOf('#56b4e980')).toBe('#2b5a7580');
  expect(shadeOf('#202020')).toBe('#ffffff');
  expect(shadeOf('#20202080')).toBe('#ffffff80');
});

test('a colour is lightened towards white by the share of white that goes in', () => {
  expect(tintOf('#e69f00', 0)).toBe('#e69f00');
  expect(tintOf('#e69f00', 1)).toBe('#ffffff');
  expect(tintOf('#0072b2', 0.5)).toBe('#80b9d9');
  // diagram's block fills: 22 % of the colour kept, so 78 % white.
  expect(tintOf('#e69f00', 1 - 0.22)).toBe('#faeac7');
});

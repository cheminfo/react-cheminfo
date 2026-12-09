import { expect, test } from 'vitest';

import { formatDecimal, formatInteger } from '../../../format/core/numbers.ts';
import {
  isPartialNumber,
  numberText,
  readNumber,
  snapToStep,
  stepNumber,
} from '../numberText.ts';

test('text reads as the number it spells, decimal comma included', () => {
  expect(readNumber('0.2')).toBe(0.2);
  expect(readNumber('0,2')).toBe(0.2);
  expect(readNumber(' -1.5e-3 ')).toBe(-0.0015);
  expect(readNumber('.5')).toBe(0.5);
  expect(readNumber('+7')).toBe(7);
});

test('thousands set apart are read, whatever sets them apart', () => {
  for (const text of [
    '1 234 567,5',
    '1\u{A0}234\u{A0}567,5',
    '1\u{202F}234\u{202F}567,5',
    "1'234'567.5",
    '1’234’567.5',
    '1,234,567.5',
    '1.234.567,5',
  ]) {
    expect(readNumber(text)).toBe(1_234_567.5);
  }

  expect(readNumber('1,000,000')).toBe(1_000_000);
  expect(readNumber('1.000.000', true)).toBe(1_000_000);
  expect(readNumber('1,000.5')).toBe(1000.5);
  expect(readNumber('-1.000,5')).toBe(-1000.5);
  expect(readNumber('12 345')).toBe(12_345);
  expect(readNumber('1,234.5e3')).toBe(1_234_500);
});

test('one comma and three digits are a thousand on an English page only', () => {
  expect(readNumber('1,000', false, 'en')).toBe(1000);
  expect(readNumber('-12,345', true, 'en')).toBe(-12_345);
  expect(readNumber('1,000e3', false, 'en')).toBe(1_000_000);

  for (const language of ['fr', 'de', 'es', 'it', undefined] as const) {
    expect(readNumber('1,000', false, language)).toBe(1);
    expect(readNumber('400,123', false, language)).toBe(400.123);
  }
});

test('what cannot be a thousand stays a decimal on an English page', () => {
  expect(readNumber('0,200', false, 'en')).toBe(0.2);
  expect(readNumber('1,0', false, 'en')).toBe(1);
  expect(readNumber('1,2345', false, 'en')).toBe(1.2345);
  expect(readNumber('1234,567', false, 'en')).toBe(1234.567);
  expect(readNumber(',125', false, 'en')).toBe(0.125);
});

test('one point is a decimal point in every language', () => {
  for (const language of ['en', 'fr', 'de', 'es', 'it'] as const) {
    expect(readNumber('1.234', false, language)).toBe(1.234);
  }
});

test('a number the page wrote is the number the box reads', () => {
  for (const language of ['en', 'fr', 'de', 'es', 'it'] as const) {
    for (const value of [12_345_678, 1234.5, -98_765.25]) {
      const decimals = Number.isInteger(value) ? 0 : 2;

      expect(
        readNumber(formatDecimal(value, decimals, language), false, language),
      ).toBe(value);
    }
  }

  expect(readNumber(formatInteger(1234), true, 'en')).toBe(1234);
  expect(readNumber(formatInteger(1234, 'fr'), true, 'fr')).toBe(1234);
});

test('groups of the wrong length, or of two kinds, are no number', () => {
  for (const text of [
    '1,23,456',
    '1 23',
    '1,234 567',
    '1.234.56',
    '0,123,456',
  ]) {
    expect(readNumber(text, false, 'en')).toBeUndefined();
  }
});

test('text that is not a number yet reads as nothing', () => {
  expect(readNumber('')).toBeUndefined();
  expect(readNumber('-')).toBeUndefined();
  expect(readNumber('1e')).toBeUndefined();
  expect(readNumber('0.2x')).toBeUndefined();
  expect(readNumber('Infinity')).toBeUndefined();
});

test('a half-typed decimal reads as the number it already spells', () => {
  expect(readNumber('0.')).toBe(0);
  expect(readNumber('0.0')).toBe(0);
});

test('a whole-number box refuses a decimal rather than rounding it', () => {
  expect(readNumber('3', true)).toBe(3);
  expect(readNumber('3.5', true)).toBeUndefined();
});

test('what can still become a number is not reported as a mistake', () => {
  for (const text of ['', '-', '+', '0.', '.', '1e', '1e-', '12', '0,']) {
    expect(isPartialNumber(text)).toBe(true);
  }
  for (const text of ['1,234,', '1,234,5', '1 234 56', '1,234.', '1.234,5e']) {
    expect(isPartialNumber(text)).toBe(true);
  }
  for (const text of ['0.2x', 'e', 'abc', '1..2', '--1', '1,23,4']) {
    expect(isPartialNumber(text)).toBe(false);
  }
});

test('a number is shown as itself, and nothing as an empty box', () => {
  expect(numberText(0.2)).toBe('0.2');
  expect(numberText(0)).toBe('0');
  expect(numberText(undefined)).toBe('');
  expect(numberText(Number.NaN)).toBe('');
});

test('stepping keeps the decimals the operands carry', () => {
  expect(stepNumber(0.1, 0.2)).toBe(0.3);
  expect(stepNumber(0.3, -0.1)).toBe(0.2);
  expect(stepNumber(1, 0.001)).toBe(1.001);
  expect(stepNumber(25, 1)).toBe(26);
  expect(stepNumber(1e-9, 1e-9)).toBe(2e-9);
});

test('snapping lands on the grid laid from the origin, in its decimals', () => {
  expect(snapToStep(0.30000000000000004, 0.1)).toBe(0.3);
  expect(snapToStep(7.26, 0.5)).toBe(7.5);
  expect(snapToStep(7.24, 0.5)).toBe(7);
  expect(snapToStep(1987.4, 1, 1970)).toBe(1987);
  expect(snapToStep(1.3, 0.5, 0.25)).toBe(1.25);
  expect(snapToStep(-0.74, 0.25, -1)).toBe(-0.75);
});

test('a step that is not above zero leaves the number alone', () => {
  expect(snapToStep(3.14159, 0)).toBe(3.14159);
  expect(snapToStep(3.14159, -1)).toBe(3.14159);
  expect(snapToStep(Number.NaN, 1)).toBeNaN();
});

test('a step written in exponent form keeps its decimals', () => {
  expect(snapToStep(3.4e-7, 1e-7)).toBe(3e-7);
  expect(stepNumber(0.5, 1e-7)).toBe(0.5000001);
  expect(stepNumber(1e-20, 1e-20)).toBe(2e-20);
});

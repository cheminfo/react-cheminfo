import { expect, test } from 'vitest';

import {
  formatCompact,
  formatDecimal,
  formatInteger,
  formatPercent,
  formatTrimmed,
} from '../numbers.ts';

test('a precision in significant digits counts from the first digit that is not zero', () => {
  expect(formatTrimmed(0.000_123_45, { significant: 3 })).toBe('0.000123');
  expect(formatTrimmed(1234.5678, { significant: 4 })).toBe('1235');
  expect(formatTrimmed(123_456, { significant: 3 })).toBe('123000');
  expect(formatTrimmed(2.5, { significant: 4 })).toBe('2.5');
  expect(formatTrimmed(-0.012_345, { significant: 2 })).toBe('-0.012');
  expect(formatTrimmed(1.234e-7, { significant: 3 })).toBe('1.23e-7');
});

test('a significant-digit count out of range is clamped, and one that is not a number falls back to two', () => {
  expect(formatTrimmed(0.456, { significant: 0 })).toBe('0.5');
  expect(formatTrimmed(1 / 3, { significant: 99 })).toBe('0.3333333333333333');
  expect(formatTrimmed(0.456, { significant: Number.NaN })).toBe('0.46');
  expect(formatTrimmed(Number.NaN, { significant: 3 })).toBe('–');
});

test('a share is written as a percentage with its unit, to one decimal unless asked', () => {
  expect(formatPercent(0.742)).toBe('74.2\u00A0%');
  expect(formatPercent(0.729_6, 2)).toBe('72.96\u00A0%');
  expect(formatPercent(1)).toBe('100.0\u00A0%');
  expect(formatPercent(0.003, 0)).toBe('0\u00A0%');
  expect(formatPercent(12.5)).toBe('1,250.0\u00A0%');
  expect(formatPercent(0.5, Number.NaN)).toBe('50.0\u00A0%');
  expect(formatPercent(Number.NaN)).toBe('–');
});

test('a whole number is grouped in thousands', () => {
  expect(formatInteger(0)).toBe('0');
  expect(formatInteger(1234)).toBe('1,234');
  expect(formatInteger(1_234_567)).toBe('1,234,567');
  expect(formatInteger(-9876)).toBe('-9,876');
});

test('an integer rounds away whatever follows the decimal point', () => {
  expect(formatInteger(1234.4)).toBe('1,234');
  expect(formatInteger(1234.6)).toBe('1,235');
});

test('a number that is not finite reads as the missing marker', () => {
  expect(formatInteger(Number.NaN)).toBe('–');
  expect(formatInteger(Number.POSITIVE_INFINITY)).toBe('–');
  expect(formatDecimal(Number.NaN, 2)).toBe('–');
  expect(formatTrimmed(Number.NaN, 2)).toBe('–');
  expect(formatCompact(Number.NaN)).toBe('–');
});

test('a decimal keeps its digits, zeros included, and groups its thousands', () => {
  expect(formatDecimal(1234.5, 2)).toBe('1,234.50');
  expect(formatDecimal(2, 3)).toBe('2.000');
  expect(formatDecimal(2)).toBe('2.00');
  expect(formatDecimal(0.125, 0)).toBe('0');
});

test('a digit count outside what Intl accepts is clamped into it', () => {
  expect(formatDecimal(1.23456, -3)).toBe('1');
  expect(formatDecimal(0.5, 99)).toBe('0.50000000000000000000');
  expect(formatTrimmed(1.23456, -3)).toBe('1');
});

test('a digit count that is not a number falls back to two', () => {
  expect(formatDecimal(1.23456, Number.NaN)).toBe('1.23');
  expect(formatTrimmed(1.23456, Number.NaN)).toBe('1.23');
  expect(formatDecimal(1.23456, Number.POSITIVE_INFINITY)).toBe('1.23');
});

test('a trimmed number drops its trailing zeros and never groups', () => {
  expect(formatTrimmed(1.5, 3)).toBe('1.5');
  expect(formatTrimmed(2, 2)).toBe('2');
  expect(formatTrimmed(1234.5678, 2)).toBe('1234.57');
  expect(formatTrimmed(0.125, 3)).toBe('0.125');
  expect(formatTrimmed(0.000_4, 2)).toBe('0');
});

test('a compact number is shortened once it reaches a thousand', () => {
  expect(formatCompact(999)).toBe('999');
  expect(formatCompact(1000)).toBe('1K');
  expect(formatCompact(1234)).toBe('1.2K');
  expect(formatCompact(3_400_000)).toBe('3.4M');
  expect(formatCompact(-1500)).toBe('-1.5K');
});

test('a number that rounds to zero is written without a sign, a negative one keeps it', () => {
  expect([
    formatDecimal(-0.04, 1),
    formatDecimal(-0.06, 1),
    formatInteger(-0.4),
    formatInteger(-1.4),
    formatCompact(-0.04),
    formatPercent(-0.0004),
  ]).toStrictEqual(['0.0', '-0.1', '0', '-1', '0', '0.0\u00A0%']);
});

test('a number follows the language of the page, English when none is named', () => {
  // French groups with a narrow no-break space, U+202F.
  expect(formatInteger(1_234_567, 'fr')).toBe('1 234 567');
  expect(formatInteger(1_234_567, 'de')).toBe('1.234.567');
  expect(formatInteger(-9876, 'de')).toBe('-9.876');
  expect(formatInteger(1_234_567, 'en')).toBe('1,234,567');
  expect(formatDecimal(1.1, 2, 'fr')).toBe('1,10');
  expect(formatDecimal(12_345.678, 2, 'es')).toBe('12.345,68');
  expect(formatDecimal(12_345.678, 1, 'it')).toBe('12.345,7');
  expect(formatDecimal(1.1, 2)).toBe('1.10');
  expect(formatTrimmed(1.5, 3, 'fr')).toBe('1,5');
  expect(formatTrimmed(1234.5678, 2, 'de')).toBe('1234,57');
  expect(formatTrimmed(2, 2, 'it')).toBe('2');
  expect(formatTrimmed(1.234e-7, { significant: 3 }, 'fr')).toBe('1,23e-7');
  expect(formatPercent(0.742, 1, 'fr')).toBe('74,2\u00A0%');
  expect(formatPercent(0.742, 1, 'en')).toBe('74.2\u00A0%');
});

test('a language asked for twice is written the same way both times', () => {
  expect(formatDecimal(0.5, 3, 'de')).toBe('0,500');
  expect(formatDecimal(0.5, 3, 'en')).toBe('0.500');
  expect(formatDecimal(0.5, 3, 'de')).toBe('0,500');
  expect(formatInteger(Number.NaN, 'fr')).toBe('–');
  expect(formatTrimmed(Number.NaN, 2, 'fr')).toBe('–');
});

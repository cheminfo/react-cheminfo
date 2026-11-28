import { expect, test } from 'vitest';

import { formatBytes, formatDuration } from '../units.ts';

test('the spaced style writes each unit out, for a sentence', () => {
  expect(formatDuration(45_000, { style: 'spaced' })).toBe('45\u00A0s');
  expect(formatDuration(200_000, { style: 'spaced' })).toBe(
    '3\u00A0min 20\u00A0s',
  );
  expect(formatDuration(7_500_000, { style: 'spaced' })).toBe(
    '2\u00A0h 05\u00A0min',
  );
});

test('a sub-second duration is written in milliseconds, and under a minute with a tenth', () => {
  expect(formatDuration(450, { subSecond: true })).toBe('450ms');
  expect(formatDuration(450.4, { subSecond: true, style: 'spaced' })).toBe(
    '450\u00A0ms',
  );
  expect(formatDuration(999.6, { subSecond: true })).toBe('1.0s');
  expect(formatDuration(2345, { subSecond: true, style: 'spaced' })).toBe(
    '2.3\u00A0s',
  );
  expect(formatDuration(59_960, { subSecond: true })).toBe('1m 00s');
  expect(formatDuration(200_000, { subSecond: true })).toBe('3m 20s');
  expect(formatDuration(-1, { subSecond: true })).toBe('–');
});

test('the tenth of a short duration takes the decimal separator of the page', () => {
  expect(
    formatDuration(12_345, { subSecond: true, style: 'spaced' }, 'fr'),
  ).toBe('12,3\u00A0s');
  expect(formatDuration(999.6, { subSecond: true }, 'de')).toBe('1,0s');
  expect(formatDuration(200_000, { subSecond: true }, 'fr')).toBe('3m 20s');
  expect(formatDuration(2345, { subSecond: true }, 'en')).toBe('2.3s');
});

test('a size is written in the largest unit that keeps it under a thousand', () => {
  expect(formatBytes(0)).toBe('0\u00A0B');
  expect(formatBytes(512)).toBe('512\u00A0B');
  expect(formatBytes(1024)).toBe('1.0\u00A0kB');
  expect(formatBytes(1536)).toBe('1.5\u00A0kB');
  expect(formatBytes(1024 * 1024)).toBe('1.0\u00A0MB');
  expect(formatBytes(157_286_400)).toBe('150\u00A0MB');
  expect(formatBytes(1024 ** 5)).toBe('1.0\u00A0PB');
});

test('bytes stay whole, and the decimal is dropped once the number reaches a hundred', () => {
  expect(formatBytes(999)).toBe('999\u00A0B');
  expect(formatBytes(1024 * 99.5)).toBe('99.5\u00A0kB');
  expect(formatBytes(1024 * 100)).toBe('100\u00A0kB');
});

test('a size counted in thousands, as a download page writes it', () => {
  expect(formatBytes(999, 'en', { base: 1000 })).toBe('999\u00A0B');
  expect(formatBytes(1000, 'en', { base: 1000 })).toBe('1.0\u00A0kB');
  expect(formatBytes(59_400_000, 'en', { base: 1000 })).toBe('59.4\u00A0MB');
  expect(formatBytes(59_400_000)).toBe('56.6\u00A0MB');
  expect(formatBytes(150_000_000, 'en', { base: 1000 })).toBe('150\u00A0MB');
});

test('a size that is missing, negative or not a number reads as the missing marker', () => {
  expect(formatBytes(undefined)).toBe('–');
  expect(formatBytes(-1)).toBe('–');
  expect(formatBytes(Number.NaN)).toBe('–');
});

test('a duration is written with its two largest units', () => {
  expect(formatDuration(0)).toBe('0s');
  expect(formatDuration(1500)).toBe('2s');
  expect(formatDuration(59_000)).toBe('59s');
  expect(formatDuration(60_000)).toBe('1m 00s');
  expect(formatDuration(200_000)).toBe('3m 20s');
  expect(formatDuration(3_600_000)).toBe('1h 00m');
  expect(formatDuration(7_500_000)).toBe('2h 05m');
});

test('a duration that is missing, negative or not a number reads as the missing marker', () => {
  expect(formatDuration(undefined)).toBe('–');
  expect(formatDuration(-5)).toBe('–');
  expect(formatDuration(Number.POSITIVE_INFINITY)).toBe('–');
});

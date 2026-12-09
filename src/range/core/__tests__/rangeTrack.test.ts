import { expect, test } from 'vitest';

import type { RangeDomain } from '../rangeBounds.ts';
import { OPEN_RANGE, isRangeDomain } from '../rangeBounds.ts';
import type { RangeTrack, RangeTrackOptions } from '../rangeTrack.ts';
import {
  LOG_TRACK_STOPS,
  movedTrackRange,
  rangeTrack,
  settleTrackHandles,
  trackHandles,
} from '../rangeTrack.ts';

/**
 * A track that must be laid.
 * @param domain - Its two ends.
 * @param options - How it is laid.
 * @returns The track.
 */
function laid(
  domain: RangeDomain,
  options: RangeTrackOptions = {},
): RangeTrack {
  const track = rangeTrack(domain, options);
  if (track === null) throw new Error('no track');
  return track;
}

/**
 * Resistances from 0.1 Ω to 10 MΩ: eight decades, 25 stops each.
 * @returns The track.
 */
function ohms(): RangeTrack {
  return laid([0.1, 1e7], { scale: 'log' });
}

test('a linear track is the values themselves, stepped as asked', () => {
  const track = rangeTrack([1970, 2026], { step: 2 });

  expect(track?.ends).toStrictEqual([1970, 2026]);
  expect(track?.step).toBe(2);
  expect(track?.position(1990.5)).toBe(1990.5);
  expect(track?.value(1990.5)).toBe(1990.5);
  expect(rangeTrack([0, 1], { step: 0 })?.step).toBe(1);
});

test('a log track lays its stops evenly over the decades', () => {
  const track = ohms();

  expect(track.ends).toStrictEqual([0, LOG_TRACK_STOPS]);
  expect(track.step).toBe(1);
  expect(track.position(0.1)).toBe(0);
  expect(track.position(1000)).toBe(100);
  expect(track.position(1e7)).toBe(200);
});

test('a value read off a log track keeps three significant figures', () => {
  const track = ohms();

  expect(track.value(1)).toBe(0.11);
  expect(track.value(47)).toBe(7.59);
  expect(track.value(100)).toBe(1000);
  expect(track.value(117)).toBe(4790);
  expect(track.value(199)).toBe(9_120_000);
});

test('an integer log track rounds what three figures leave', () => {
  const track = rangeTrack([1, 100], { scale: 'log', integer: true });

  expect(track?.value(37)).toBe(2);
  expect(track?.value(100)).toBe(10);
});

test('a value at or below zero stands before the start of a log track', () => {
  const track = ohms();

  expect(track.position(0)).toBe(Number.NEGATIVE_INFINITY);
  expect(track.position(-4)).toBe(Number.NEGATIVE_INFINITY);
  expect(trackHandles({ min: 0, max: null }, track)).toStrictEqual([0, 200]);
  expect(trackHandles({ min: null, max: -1 }, track)).toStrictEqual([0, 0]);
});

test('no log track is laid along a domain reaching zero', () => {
  expect(rangeTrack([0, 1e7], { scale: 'log' })).toBeNull();
  expect(rangeTrack([-1, 1e7], { scale: 'log' })).toBeNull();
  expect(rangeTrack([5, 5], { scale: 'log' })).toBeNull();
  expect(rangeTrack([0, 0])).toBeNull();
  expect(isRangeDomain([0, 1e7])).toBe(true);
  expect(isRangeDomain([0, 1e7], 'log')).toBe(false);
  expect(isRangeDomain([1e-12, 1e-3], 'log')).toBe(true);
});

test('the handles of a range stand on its logarithms, open sides at the ends', () => {
  const track = ohms();

  expect(trackHandles(OPEN_RANGE, track)).toStrictEqual([0, 200]);
  expect(trackHandles({ min: 1000, max: null }, track)).toStrictEqual([
    100, 200,
  ]);
  expect(trackHandles({ min: 0.01, max: 1e9 }, track)).toStrictEqual([0, 200]);
});

test('a dragged handle settles on a stop, the other where it stood', () => {
  const track = ohms();
  const from = { min: 4725, max: null };
  const before = trackHandles(from, track);

  expect(settleTrackHandles([before[0], 150.4], from, track)).toStrictEqual([
    before[0],
    150,
  ]);
  expect(settleTrackHandles([117.3, 200], from, track)).toStrictEqual([
    117, 200,
  ]);
});

test('a moved handle is read in real units, the untouched side exactly', () => {
  const track = ohms();
  const from = { min: 4725, max: null };
  const before = trackHandles(from, track);

  expect(movedTrackRange(from, [before[0], 150], track)).toStrictEqual({
    min: 4725,
    max: 100_000,
  });
  expect(movedTrackRange(from, [117, 200], track)).toStrictEqual({
    min: 4790,
    max: null,
  });
});

test('a handle taken to an end of a log track opens its side', () => {
  const track = ohms();
  const from = { min: 1000, max: 1e5 };

  expect(movedTrackRange(from, [0, 150], track)).toStrictEqual({
    min: null,
    max: 1e5,
  });
  expect(movedTrackRange(from, [100, 200], track)).toStrictEqual({
    min: 1000,
    max: null,
  });
});

test('a bound below a log track survives a drag of the other handle', () => {
  const track = ohms();
  const from = { min: 0, max: null };

  expect(movedTrackRange(from, [0, 150], track)).toStrictEqual({
    min: 0,
    max: 100_000,
  });
});

test('on a linear track the range moves exactly as the handles do', () => {
  const track = laid([1970, 2026]);
  const from = { min: 1990, max: null };

  expect(movedTrackRange(from, [1995, 2026], track)).toStrictEqual({
    min: 1995,
    max: null,
  });
  expect(movedTrackRange(from, [1990, 2010], track)).toStrictEqual({
    min: 1990,
    max: 2010,
  });
});

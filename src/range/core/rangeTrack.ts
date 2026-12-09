/**
 * The track a range slider's handles run along, and the value each position
 * on it stands for.
 *
 * A linear track is the values themselves. A log track lays a fixed number of
 * stops evenly over the decades of the domain, so a resistance from 0.1 Ω to
 * 10 MΩ gives every decade the same length instead of crowding seven of them
 * into the first pixels. The handles run along the stops; the range a page
 * reads, and the values a reader types, stay in real units.
 */

import type {
  RangeBounds,
  RangeDomain,
  RangeHandles,
  RangeScale,
} from './rangeBounds.ts';
import {
  isRangeDomain,
  movedRange,
  rangeHandles,
  settleHandles,
} from './rangeBounds.ts';

/** How many stops a log track lays from one end to the other. */
export const LOG_TRACK_STOPS = 200;

/** The significant figures a value read off a log track is rounded to. */
const LOG_TRACK_FIGURES = 3;

/** A track the handles run along, and how its positions map to values. */
export interface RangeTrack {
  /** The two ends of the track, as handle positions. */
  readonly ends: RangeDomain;
  /** The spacing the handles move by. */
  readonly step: number;
  /** Where a value stands on the track; past an end for a value off it. */
  readonly position: (value: number) => number;
  /** The value a position stands for. */
  readonly value: (position: number) => number;
}

/** How {@link rangeTrack} lays a track. */
export interface RangeTrackOptions {
  /**
   * How values are laid along the track.
   * @default 'linear'
   */
  scale?: RangeScale;
  /**
   * The spacing a linear track's handles move by. A log track moves by its
   * stops instead, a {@link LOG_TRACK_STOPS}th of the span.
   * @default 1
   */
  step?: number;
  /**
   * Whether a value read off a log track is rounded to a whole number, after
   * its three significant figures.
   * @default false
   */
  integer?: boolean;
}

/**
 * The track for a domain.
 * @param domain - The two ends, in real units.
 * @param options - The scale, and how a linear track is stepped.
 * @returns The track, or `null` when none can be drawn along the domain.
 */
export function rangeTrack(
  domain: RangeDomain,
  options: RangeTrackOptions = {},
): RangeTrack | null {
  const { scale = 'linear', step = 1, integer = false } = options;
  if (!isRangeDomain(domain, scale)) return null;
  if (scale === 'linear') {
    return {
      ends: domain,
      step: step > 0 ? step : 1,
      position: same,
      value: same,
    };
  }
  const low = Math.log10(domain[0]);
  const span = Math.log10(domain[1]) - low;
  return {
    ends: [0, LOG_TRACK_STOPS],
    step: 1,
    position: (value) =>
      value > 0
        ? ((Math.log10(value) - low) / span) * LOG_TRACK_STOPS
        : Number.NEGATIVE_INFINITY,
    value: (position) => {
      const exact = 10 ** (low + (position / LOG_TRACK_STOPS) * span);
      const rounded = Number(exact.toPrecision(LOG_TRACK_FIGURES));
      return integer ? Math.round(rounded) : rounded;
    },
  };
}

/**
 * Where the handles stand for a range: an open side at the end of the track,
 * and a bound off the track held at its end.
 * @param range - The range, in real units.
 * @param track - The track.
 * @returns The two handle positions, low first.
 */
export function trackHandles(
  range: RangeBounds,
  track: RangeTrack,
): RangeHandles {
  return rangeHandles(onTrack(range, track), track.ends);
}

/**
 * Where handles settle while they are dragged: a moved handle onto the track's
 * steps, an untouched one where it stood.
 * @param next - Where the slider reports the handles.
 * @param from - The range before the drag started, in real units.
 * @param track - The track.
 * @returns The handle positions to draw and to report.
 */
export function settleTrackHandles(
  next: RangeHandles,
  from: RangeBounds,
  track: RangeTrack,
): RangeHandles {
  return settleHandles(next, onTrack(from, track), track.step, track.ends);
}

/**
 * The range two handles stand for once they have moved, in real units.
 *
 * A side whose handle did not move keeps its value exactly as it was, so a
 * bound the reader typed is never rounded by a drag of the other handle.
 * @param from - The range before the handles moved, in real units.
 * @param handles - Where the handles are now.
 * @param track - The track.
 * @returns The range the reader asked for.
 */
export function movedTrackRange(
  from: RangeBounds,
  handles: RangeHandles,
  track: RangeTrack,
): RangeBounds {
  const before = onTrack(from, track);
  const moved = movedRange(before, handles, track.ends);
  return {
    min: Object.is(moved.min, before.min)
      ? from.min
      : offTrack(moved.min, track),
    max: Object.is(moved.max, before.max)
      ? from.max
      : offTrack(moved.max, track),
  };
}

/**
 * A range as positions on the track, an open side staying open.
 * @param range - The range, in real units.
 * @param track - The track.
 * @returns The range in track positions.
 */
function onTrack(range: RangeBounds, track: RangeTrack): RangeBounds {
  return {
    min: range.min === null ? null : track.position(range.min),
    max: range.max === null ? null : track.position(range.max),
  };
}

/**
 * One side read back off the track.
 * @param position - The side's position, or `null` when it is open.
 * @param track - The track.
 * @returns The side in real units.
 */
function offTrack(position: number | null, track: RangeTrack): number | null {
  return position === null ? null : track.value(position);
}

/**
 * The position of a value on a linear track, and the value of a position.
 * @param value - The value or the position.
 * @returns It, unchanged.
 */
function same(value: number): number {
  return value;
}

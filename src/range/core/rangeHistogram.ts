import { chartBinCounts } from '../../chart/core/chartBins.ts';
import { columnMatrix, mappedMatrix } from '../../chart/core/matrix.ts';

import type { RangeDomain, RangeScale } from './rangeBounds.ts';
import { isRangeDomain } from './rangeBounds.ts';

/** How many bins {@link rangeHistogramCounts} splits a track into by default. */
export const DEFAULT_HISTOGRAM_BINS = 50;

/** How {@link rangeHistogramCounts} counts. */
export interface RangeHistogramCountsOptions {
  /**
   * How many bins split the track; a count that is not a whole number above
   * zero falls back to the default.
   * @default 50
   */
  bins?: number;
  /**
   * Whether the bins are equal widths of the values, or of their logarithms —
   * the scale of the slider the histogram is drawn over.
   * @default 'linear'
   */
  scale?: RangeScale;
}

/**
 * How many values fall in each bin of a track: the histogram a `RangeSlider`
 * draws over its track, ready to pass as its `histogram`.
 *
 * Values off the track are skipped rather than piled into the end bins, which
 * would draw a spike at an end that is not in the data; so are values that are
 * not finite and, on a log track, values at or below zero.
 * @param values - The values, read in place.
 * @param domain - The two ends of the track, low first.
 * @param options - The bin count, and the scale the bins are equal on.
 * @returns One count per bin, from the low end; all zero when no track can be
 * drawn along the domain.
 */
export function rangeHistogramCounts(
  values: ArrayLike<number>,
  domain: RangeDomain,
  options: RangeHistogramCountsOptions = {},
): Uint32Array {
  const { bins = DEFAULT_HISTOGRAM_BINS, scale = 'linear' } = options;
  const slots =
    Number.isInteger(bins) && bins > 0 ? bins : DEFAULT_HISTOGRAM_BINS;
  if (!isRangeDomain(domain, scale)) return new Uint32Array(slots);
  const [low, high] = domain;
  const column = columnMatrix([values]);
  if (scale === 'linear') {
    const range = { min: low, max: high };
    return chartBinCounts(column, 0, range, slots, null, 1).counts;
  }
  const range = { min: Math.log10(low), max: Math.log10(high) };
  const logs = mappedMatrix(column, logOf);
  return chartBinCounts(logs, 0, range, slots, null, 1).counts;
}

/**
 * The outline of a histogram whose bins split the track into equal widths, as
 * SVG path data in a box one unit wide and one unit tall.
 *
 * One stepped outline rather than a rectangle per bin: adjacent rectangles
 * leave a hairline seam between them wherever their shared edge falls between
 * two pixels, and a thousand bins would be two thousand elements.
 * @param counts - One count per bin, from the low end of the track.
 * @returns The path data, the tallest bin reaching the top; empty when nothing
 * was counted.
 */
export function rangeHistogramPath(counts: ArrayLike<number>): string {
  const bins = counts.length;
  let tallest = 0;
  for (let index = 0; index < bins; index++) {
    const count = counts[index] as number;
    if (count > tallest) tallest = count;
  }
  if (tallest <= 0) return '';

  let path = 'M0 1';
  for (let index = 0; index < bins; index++) {
    const count = counts[index] as number;
    const height = count > 0 ? count / tallest : 0;
    path += `V${trim(1 - height)}H${trim((index + 1) / bins)}`;
  }
  return `${path}V1Z`;
}

/**
 * A coordinate written with the five decimals a box of a few hundred pixels
 * can use.
 * @param value - The coordinate.
 * @returns Its text.
 */
function trim(value: number): string {
  return String(Math.round(value * 1e5) / 1e5);
}

/**
 * The logarithm a log track bins a value by.
 * @param value - The value.
 * @returns Its decimal logarithm, or `NaN` for a value at or below zero, which
 * the binning then leaves out.
 */
function logOf(value: number): number {
  return value > 0 ? Math.log10(value) : Number.NaN;
}

/**
 * The slots a band chart names along its axis: every one while their names
 * fit side by side, else every nth, so names never overlap; the ticks stay.
 */

import type { ChartAxisScale } from '../core/chartAxisScale.ts';
import type { ChartBand } from '../core/chartBand.ts';

/**
 * The named slots of a band, as an axis scale.
 * @param categories - One name per slot.
 * @param band - The slots.
 * @param maxLabels - The most names written.
 * @returns The scale: the named slots' middles and their names.
 */
export function slotTicks(
  categories: readonly string[],
  band: ChartBand,
  maxLabels: number,
): ChartAxisScale {
  let longest = 1;
  for (const text of categories) longest = Math.max(longest, text.length);
  const room = Math.max(1, band.step);
  const wide = Math.ceil((longest * LABEL_ROOM + LABEL_GAP) / room);
  const many = Math.ceil(categories.length / Math.max(1, maxLabels));
  const stride = Math.max(1, wide, many);
  const values: number[] = [];
  const labels: string[] = [];
  for (let index = 0; index < categories.length; index += stride) {
    values.push(index + 0.5);
    labels.push(categories[index] ?? '');
  }
  const domain = [0, Math.max(1, band.count)] as const;
  return { domain, values, labels, step: stride, decimals: 0, exponent: 0 };
}

/** The room one character of a name takes, pixels. */
const LABEL_ROOM = 6.5;
/** The room between two names, pixels. */
const LABEL_GAP = 10;

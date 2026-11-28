/**
 * Which line of a chart the pointer points at: among the series with a value
 * at the slot under it, the one whose value is drawn nearest the pointer,
 * vertically. What lets a chart of many lines say which one is read — light
 * its object elsewhere on the page, name it in a readout — rather than only
 * the slot.
 */

import type { ChartScale } from './chartScale.ts';

/** A series as far as finding the nearest goes: its id and its values. */
export interface NearestCandidate {
  /** Its id. */
  id: string;
  /** One value per slot. */
  values: ArrayLike<number>;
}

/**
 * The series whose value at a slot is drawn nearest a vertical position;
 * the first of them on a tie.
 * @param series - The series drawn, in drawing order.
 * @param slot - The slot, from 0.
 * @param pointer - The pointer's vertical position, in the chart's pixels.
 * @param y - Data to pixels, vertically.
 * @returns The series' id, or `null` when none has a finite value at the slot.
 */
export function nearestSeries(
  series: readonly NearestCandidate[],
  slot: number,
  pointer: number,
  y: ChartScale,
): string | null {
  let nearest: string | null = null;
  let distance = Number.POSITIVE_INFINITY;
  for (const item of series) {
    const value = item.values[slot];
    if (value === undefined || !Number.isFinite(value)) continue;
    const gap = Math.abs(y.offset + value * y.factor - pointer);
    if (gap < distance) {
      distance = gap;
      nearest = item.id;
    }
  }
  return nearest;
}

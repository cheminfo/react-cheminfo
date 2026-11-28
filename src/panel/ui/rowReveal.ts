/**
 * Whether a row of a scrolled list stands where rows are read, and how far
 * its region scrolls when it does not: the rule a table follows when what it
 * lists is chosen elsewhere — a point on a chart, an object on an image.
 */

import type { ScreenExtent } from '../../hooks/ui/revealInScrollers.ts';
import { revealShift } from '../../hooks/ui/revealInScrollers.ts';

/** A row of a scrolled list, and where its region shows rows, on screen. */
export interface RowPlace {
  /** The row, drawn or not: where its region lays it out. */
  row: ScreenExtent;
  /** The rows' view: the region's, under a header sticking to its top. */
  view: ScreenExtent;
  /** The part of the screen every box around the region shows. */
  shown: ScreenExtent;
}

/**
 * How far a list's region scrolls to bring a row in: nothing when the row is
 * wholly where rows are read — in the rows' view and inside every box around
 * the region —, else the shift that brings its middle to the middle of the
 * rows' view. A pixel of slack on each side keeps a row laid out at a
 * fractional offset counted as shown.
 * @param place - See {@link RowPlace}.
 * @returns The scroll, CSS pixels: 0 for none, negative upwards.
 */
export function rowRevealShift(place: RowPlace): number {
  const { row, view, shown } = place;
  const top = Math.max(view.top, shown.top);
  const bottom = Math.min(view.bottom, shown.bottom);
  if (row.top >= top - SLACK && row.bottom <= bottom + SLACK) return 0;
  return revealShift(view, row, 'center');
}

/** The CSS pixels a row may stand past where rows are read and still count as shown. */
const SLACK = 1;

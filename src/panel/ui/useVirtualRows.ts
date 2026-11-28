import { useVirtualizer } from '@tanstack/react-virtual';
import type { RefObject } from 'react';

import {
  revealInScrollers,
  shownExtent,
} from '../../hooks/ui/revealInScrollers.ts';
import { useContainerSize } from '../../hooks/ui/useContainerSize.ts';
import type { RowPlacement, RowSpacers } from '../core/rowSpacers.ts';
import { rowSpacers } from '../core/rowSpacers.ts';

import { rowRevealShift } from './rowReveal.ts';

/** Which rows a virtualised list draws, and the empty room around them. */
export interface VirtualRows extends RowSpacers {
  /** The indices of the rows to draw, in the order they are listed. */
  indices: number[];
  /**
   * What a drawn row reports its height through, as its `ref`. A row also has
   * to carry `data-index`, which is how the measurement finds its way back to
   * the row it was taken from.
   *
   * Any element, not a `<tr>`: a peak table's rows are table rows, while a
   * fragment list's are `<div>`s carrying a drawing, and both are measured the
   * same way.
   */
  measure: (node: HTMLElement | null) => void;
}

/** The rows of a table scrolled in a region of its own, and how one is brought into view. */
export interface ScrolledRows extends VirtualRows {
  /**
   * Bring a row into view, as a list follows what is chosen elsewhere: when
   * any part of it is hidden — under the header, past the region's edge,
   * outside a box around the region, or not drawn yet —, the region scrolls
   * its middle to the middle of the rows' view, then every box around the
   * region that scrolls shows it (`revealInScrollers`).
   * @param index - The row, in the list's order.
   * @param options - See {@link RevealRowOptions}.
   */
  reveal: (index: number, options?: RevealRowOptions) => void;
}

/** How {@link ScrolledRows.reveal} brings a row in. */
export interface RevealRowOptions {
  /**
   * Leave still every box around the region the pointer is over: a category
   * clicked in the panel holding the table stays under the pointer.
   * @default false
   */
  keepHovered?: boolean;
}

/** What the rows sit under in their region. */
export interface VirtualRowsOptions {
  /**
   * The header that sticks to the top of the region while the rows scroll
   * under it: the rows start one header lower, and a row under it is not in
   * view. Its height is measured as it changes.
   * @default none — the rows start at the region's top
   */
  head?: RefObject<HTMLElement | null>;
}

/**
 * Draw only the rows the scroll region is showing, however long the list is.
 *
 * A peak table is a few hundred rows at rest and several thousand once the
 * window is opened onto the whole spectrum, and every one of those rows is four
 * cells the browser lays out, styles and keeps — a cost paid on the sort, on the
 * filter, and on every zoom, for rows nobody is looking at. Drawing the twenty
 * or so in view and standing two empty rows in for the rest makes that cost the
 * size of the panel rather than the size of the spectrum.
 *
 * The rows are measured rather than assumed: a row is a line of text, so its
 * height follows the font the page is rendered at and a hard-coded one would
 * put the end of a five thousand row list several screens away from the bottom
 * of the scrollbar. `estimatedRowHeight` is only what the list is worth before
 * a single row has been drawn.
 *
 * A table whose header scrolls inside the same region and is not part of the
 * list may leave the header unmeasured: its rows then really sit one header
 * lower than this reckons, which the overscan absorbs on the way to the same
 * picture. A table that brings rows into view (`reveal`) hands its header
 * over (`head`), so the rows are placed under it exactly.
 * @param scrollRef - The region the rows scroll in.
 * @param count - How many rows the list holds.
 * @param estimatedRowHeight - What one row is worth until one has been drawn.
 * @param options - See {@link VirtualRowsOptions}.
 * @returns The rows to draw, the spacers standing in for the others, and how
 * a row is brought into view.
 */
export function useVirtualRows(
  scrollRef: RefObject<HTMLDivElement | null>,
  count: number,
  estimatedRowHeight: number,
  options: VirtualRowsOptions = {},
): ScrolledRows {
  const head = useContainerSize(options.head ?? NO_HEAD, {
    box: 'border-box',
  }).height;
  const virtualizer = useVirtualizer({
    count,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => estimatedRowHeight,
    overscan: OVERSCAN,
    scrollMargin: head,
  });

  function reveal(index: number, revealOptions: RevealRowOptions = {}): void {
    const region = scrollRef.current;
    const item = virtualizer.measurementsCache[index];
    if (region === null || item === undefined) return;
    const top = region.getBoundingClientRect().top + region.clientTop;
    const shift = rowRevealShift({
      row: {
        top: top + item.start - region.scrollTop,
        bottom: top + item.end - region.scrollTop,
      },
      view: { top: top + head, bottom: top + region.clientHeight },
      shown: shownExtent(region),
    });
    if (shift === 0) return;
    virtualizer.scrollToOffset(region.scrollTop + shift);
    const scrolled = region.scrollTop - region.clientTop;
    revealInScrollers(region, {
      band: { top: item.start - scrolled, bottom: item.end - scrolled },
      keepHovered: revealOptions.keepHovered ?? false,
    });
  }

  return {
    ...virtualRowsOf(
      virtualizer.getVirtualItems(),
      virtualizer.getTotalSize(),
      virtualizer.measureElement,
      head,
    ),
    reveal,
  };
}

/**
 * The rows a virtualiser drew, as the table draws them: their indices and the
 * spacers standing in for the others.
 * @param drawn - The rows the virtualiser drew, in order.
 * @param total - How tall the whole list is, in pixels.
 * @param measure - What a drawn row reports its height through.
 * @param margin - How far below the top of what scrolls it the list starts:
 *   the header it scrolls under, or how far down the page it begins for rows
 *   placed from the top of the document (`rowSpacers`). Defaults to `0`.
 * @returns See {@link VirtualRows}.
 */
export function virtualRowsOf(
  drawn: ReadonlyArray<RowPlacement & { index: number }>,
  total: number,
  measure: (node: HTMLElement | null) => void,
  margin = 0,
): VirtualRows {
  const indices = new Array<number>(drawn.length);
  for (let position = 0; position < drawn.length; position++) {
    indices[position] = (drawn[position] as { index: number }).index;
  }
  return { indices, ...rowSpacers(drawn, total, margin), measure };
}

/** What a list with no header measures: nothing. */
const NO_HEAD: RefObject<HTMLElement | null> = { current: null };

/**
 * How many rows are drawn beyond each end of the region.
 *
 * Enough that a wheel gesture or a drag of the scrollbar never reaches the edge
 * of what was drawn before the next render has run, and enough to cover the
 * header the list is offset by.
 */
export const OVERSCAN = 12;

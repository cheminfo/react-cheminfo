/**
 * What a chart of series over shared slots draws and tells: a series, and
 * what stands under the pointer — the slot, every series' value there, the
 * series nearest it — and what the card following the pointer says.
 */

import type { OverlayReadoutRow } from '../../overlay/ui/OverlayReadout.tsx';

/** Whether a series is drawn as a line or as bars from the zero line. */
export type ChartSeriesKind = 'line' | 'bar';

/** One line or one set of bars. */
export interface ChartSeries {
  /** A stable id, used as the React key and named in the tracking callback. */
  id: string;
  /** What the legend calls it, e.g. `PC1`. */
  label: string;
  /** One value per slot, in the slots' order. */
  values: ArrayLike<number>;
  /** Its colour, normally from `chartSeriesColor`. */
  color: string;
  /**
   * Whether it is drawn as a line or as bars.
   * @default 'line'
   */
  kind?: ChartSeriesKind;
  /**
   * Whether it is drawn at all — what a legend entry switches.
   * @default true
   */
  visible?: boolean;
  /**
   * Whether it is drawn faintly behind the rest, which is what the average
   * sample is in every loadings panel.
   * @default false
   */
  muted?: boolean;
  /**
   * Whether it stands back while another series is being read — the one a
   * highlight elsewhere on the page names.
   * @default false
   */
  dimmed?: boolean;
}

/** Where the pointer is, and what stands under it. */
export interface ChartTrackEvent {
  /** Which slot, from 0. */
  index: number;
  /** What that slot is called. */
  label: string;
  /** The middle of the slot, in pixels from the wrapper's left. */
  x: number;
  /** The pointer's own vertical position, in pixels from the wrapper's top. */
  y: number;
  /**
   * The visible series whose value at the slot is drawn nearest the pointer
   * — the line the reader points at —, or `null` when none has a value there.
   */
  nearest: string | null;
  /** Every visible series' value there, in the order they are drawn. */
  values: ReadonlyArray<{
    /** The series' id. */
    id: string;
    /** What it is called. */
    label: string;
    /** Its value at this slot. */
    value: number;
    /** Its colour. */
    color: string;
  }>;
}

/** What the card of the slot under the pointer says. */
export interface SlotReadout {
  /** Its title: the slot, as the reader names it. */
  title: string;
  /** Its rows: a value per series, in its colour, and anything else the host knows of the slot. */
  rows: readonly OverlayReadoutRow[];
}

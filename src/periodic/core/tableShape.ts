/**
 * What the shape of the table is described with: its cells, its blocks, its
 * labels, and where the f block was lifted out of. The shapes themselves are in
 * `geometry.ts`.
 */

import type { ElementBlock } from './elements.ts';

/** How many columns the table is drawn in. */
export type TableColumns = 18 | 32;

/**
 * How an 18-column table says where the two rows underneath come from.
 *
 * - `rail`: lutetium and lawrencium stand in group 3, under yttrium, and the
 *   two rows hold the fourteen elements of the f block each. One bold line in
 *   the gutter between groups 2 and 3 runs down to them.
 * - `band`: group 3 of periods 6 and 7 holds the atomic numbers of the series,
 *   `57–71` and `89–103`, and the two rows hold all fifteen lanthanoids and
 *   actinoids. One band runs down group 3 from those numbers to the rows.
 */
export type FBlockForm = 'rail' | 'band';

/** A cell of the grid, one-based as CSS grid lines are. */
export interface GridCell {
  /** Grid column, one-based. */
  column: number;
  /** Grid row, one-based. */
  row: number;
}

/** A rectangle of cells. */
export interface GridBlock {
  /** Leftmost column of the block, one-based. */
  column: number;
  /** Topmost row of the block, one-based. */
  row: number;
  /** How many columns it spans. */
  columnSpan: number;
  /** How many rows it spans. */
  rowSpan: number;
}

/**
 * Where the f block goes back into the main block of an 18-column table, and
 * the rows it was lifted out onto.
 */
export interface InnerTransitionInsertion {
  /** How the place is marked. */
  form: FBlockForm;
  /**
   * Group 3's column. The rail runs down its left edge, between barium and
   * lutetium, to the rows that start in the same column; the band fills it, and
   * the rows start in the next one.
   */
  column: number;
  /** First row of the main block it goes into: period 6. */
  row: number;
  /** How many rows it goes into: periods 6 and 7. */
  rowSpan: number;
  /** First of the rows the series are drawn on. */
  seriesRow: number;
}

/** Where one block is named, in cells no element occupies. */
export interface BlockLabel {
  /** The block. */
  block: ElementBlock;
  /** The first cell of the label. */
  cell: GridCell;
  /** How many columns the label runs along. */
  columnSpan: number;
  /** How many rows it runs down; more than one stands it on its side. */
  rowSpan: number;
}

/** A row of the grid that is not a period, and the period it belongs to. */
export interface InnerTransitionRow {
  /** Row of the grid. */
  row: number;
  /** Period its elements belong to, for its row label. */
  period: number;
}

/** Everything that differs between the forms of the table. */
export interface TableGeometry {
  /** How many columns the table is drawn in. */
  columns: TableColumns;
  /** Rows of the grid, the blank spacer between the blocks included. */
  rows: number;
  /** The column each group stands in, group 1 first. */
  groupColumns: readonly number[];
  /** Row lanthanum is drawn on; actinium is drawn on the next one. */
  innerTransitionRow: number;
  /** Column lanthanum and actinium are drawn in; each series runs right. */
  innerTransitionColumn: number;
  /**
   * How many elements of each series are drawn there: the fourteen of the f
   * block, or fifteen when lutetium and lawrencium close the rows.
   */
  innerTransitionLength: number;
  /**
   * The block of cells the table leaves empty, where no element belongs, in
   * the middle of its top edge: the one place a tool can write without
   * covering an element.
   */
  emptyBlock: GridBlock;
  /**
   * Where the f block was lifted out of, and onto; `null` when it stands in
   * its periods.
   */
  insertion: InnerTransitionInsertion | null;
  /** The rows that hold the two series; none when they are in their periods. */
  innerTransitionRows: readonly InnerTransitionRow[];
  /**
   * Where each block is named. The labels follow the columns, and an element
   * its electrons: helium is an s element standing over the p block.
   */
  blockLabels: readonly BlockLabel[];
}

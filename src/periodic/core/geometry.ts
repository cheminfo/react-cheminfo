/**
 * The shape of the table, in its two forms.
 *
 * Eighteen columns lifts the f block out of periods 6 and 7 onto two rows
 * underneath, so the main block fits a page. The grid is then 18 columns by 10
 * rows — seven periods, a blank spacer, and the two inner-transition rows. It
 * says where the two rows go back in one of two ways, {@link FBlockForm}.
 *
 * Thirty-two columns sets the two series back in their periods, between groups
 * 2 and 3, so every period reads in atomic-number order and the f block stands
 * where its electrons are filled. The grid is 32 columns by 7 rows, and a cell
 * of the same height makes it almost twice as wide. Lutetium and lawrencium
 * close the d block in group 3, as their `block` says, so they stand under
 * yttrium and the f block is fourteen wide.
 *
 * Cells are *logical*: column 1 is group 1 and row 1 is period 1. A table drawn
 * with the group and period header strips offsets them by one; nothing in this
 * module needs to know that.
 */

import type {
  BlockLabel,
  FBlockForm,
  GridBlock,
  InnerTransitionInsertion,
  InnerTransitionRow,
  TableColumns,
  TableGeometry,
} from './tableShape.ts';

export type {
  BlockLabel,
  FBlockForm,
  GridBlock,
  GridCell,
  InnerTransitionInsertion,
  InnerTransitionRow,
  TableColumns,
  TableGeometry,
} from './tableShape.ts';

/** Columns of the 18-column table. */
export const COLUMN_COUNT = 18;

/** Rows of the 18-column table, the blank spacer between the blocks included. */
export const ROW_COUNT = 10;

/**
 * The block of cells the 18-column table leaves empty: columns 3 to 12 of the
 * first three periods.
 *
 * It is a tenth of the drawing, in the middle of the top edge, and the one
 * place a tool can write without covering an element — which is why a table
 * printed on a wall puts its title or its key there.
 */
export const EMPTY_BLOCK: GridBlock = {
  column: 3,
  row: 1,
  columnSpan: 10,
  rowSpan: 3,
};

/**
 * Where the f block of the 18-column table goes back in, marked by the rail: at
 * the left edge of group 3 in periods 6 and 7, and drawn from the same column
 * on rows 9 and 10.
 *
 * Without it the two rows underneath belong nowhere, and a reader takes
 * barium and lutetium for neighbours.
 */
export const INNER_TRANSITION_INSERTION: InnerTransitionInsertion = {
  form: 'rail',
  column: 3,
  row: 6,
  rowSpan: 2,
  seriesRow: 9,
};

/**
 * Where each block of the 18-column table is named: s, d and p along the
 * spacer under period 7, each under the columns it holds, and f in the two
 * cells left of the inner-transition rows.
 */
export const BLOCK_LABELS: readonly BlockLabel[] = [
  { block: 's', cell: { column: 1, row: 8 }, columnSpan: 2, rowSpan: 1 },
  { block: 'd', cell: { column: 3, row: 8 }, columnSpan: 10, rowSpan: 1 },
  { block: 'p', cell: { column: 13, row: 8 }, columnSpan: 6, rowSpan: 1 },
  { block: 'f', cell: { column: 1, row: 9 }, columnSpan: 2, rowSpan: 2 },
];

/** The period each inner-transition row of the 18-column table belongs to. */
export const INNER_TRANSITION_ROWS: readonly InnerTransitionRow[] = [
  { row: 9, period: 6 },
  { row: 10, period: 7 },
];

/** Atomic number the lanthanoids and the actinoids start at. */
export const INNER_TRANSITION_STARTS = [57, 89] as const;

/** How many groups the table has, whatever its width. */
const GROUP_COUNT = 18;

/**
 * How many elements of each series the f block holds, La to Yb and Ac to No,
 * and so how many columns it adds to a 32-column table.
 */
const F_BLOCK_WIDTH = 14;

const STANDARD: TableGeometry = {
  columns: 18,
  rows: ROW_COUNT,
  groupColumns: groupColumns(0),
  innerTransitionRow: 9,
  innerTransitionColumn: 3,
  innerTransitionLength: F_BLOCK_WIDTH,
  emptyBlock: EMPTY_BLOCK,
  insertion: INNER_TRANSITION_INSERTION,
  innerTransitionRows: INNER_TRANSITION_ROWS,
  blockLabels: BLOCK_LABELS,
};

// The band fills group 3 from period 6 down, the spacer included, so the d
// label starts at the column after it.
const BANDED: TableGeometry = {
  ...STANDARD,
  innerTransitionColumn: 4,
  innerTransitionLength: 15,
  insertion: { ...INNER_TRANSITION_INSERTION, form: 'band' },
  blockLabels: [
    { block: 's', cell: { column: 1, row: 8 }, columnSpan: 2, rowSpan: 1 },
    { block: 'd', cell: { column: 4, row: 8 }, columnSpan: 9, rowSpan: 1 },
    { block: 'p', cell: { column: 13, row: 8 }, columnSpan: 6, rowSpan: 1 },
    { block: 'f', cell: { column: 1, row: 9 }, columnSpan: 2, rowSpan: 2 },
  ],
};

// The block labels stand on an eighth row, under period 7, which the grid only
// draws when it names the blocks.
const WIDE: TableGeometry = {
  columns: 32,
  rows: 7,
  groupColumns: groupColumns(F_BLOCK_WIDTH),
  innerTransitionRow: 6,
  innerTransitionColumn: 3,
  innerTransitionLength: F_BLOCK_WIDTH,
  emptyBlock: { column: 3, row: 1, columnSpan: 24, rowSpan: 3 },
  insertion: null,
  innerTransitionRows: [],
  blockLabels: [
    { block: 's', cell: { column: 1, row: 8 }, columnSpan: 2, rowSpan: 1 },
    { block: 'f', cell: { column: 3, row: 8 }, columnSpan: 14, rowSpan: 1 },
    { block: 'd', cell: { column: 17, row: 8 }, columnSpan: 10, rowSpan: 1 },
    { block: 'p', cell: { column: 27, row: 8 }, columnSpan: 6, rowSpan: 1 },
  ],
};

/**
 * The shape of the table in one of its forms.
 * @param columns - How many columns the table is drawn in.
 * @param fBlock - How an 18-column table says where its two rows underneath
 * come from; a 32-column one has none, and ignores it.
 * @returns Where its groups, its series, its empty block and its block labels
 * stand.
 * @default columns 18
 * @default fBlock 'rail'
 */
export function tableGeometry(
  columns: TableColumns = 18,
  fBlock: FBlockForm = 'rail',
): TableGeometry {
  if (columns === 32) return WIDE;
  return fBlock === 'band' ? BANDED : STANDARD;
}

function groupColumns(fBlockWidth: number): number[] {
  const columns: number[] = [];
  for (let group = 1; group <= GROUP_COUNT; group++) {
    columns.push(group <= 2 ? group : group + fBlockWidth);
  }
  return columns;
}

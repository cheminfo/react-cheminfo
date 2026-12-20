/**
 * Where every element is drawn.
 *
 * The group and the period place the main block, but not the fourteen
 * lanthanoids and fourteen actinoids of the f block: those have no group. An
 * 18-column table draws them on the two rows underneath; a 32-column one sets
 * them back in periods 6 and 7, between groups 2 and 3. Lutetium and
 * lawrencium stand in group 3, except in the banded table, whose rows
 * underneath they close. The shape of each form is in `geometry.ts`.
 *
 * The cells here are the *logical* ones, so column 1 is group 1 and row 1 is
 * period 1. A table drawn with the group and period header strips offsets them
 * by one; nothing in this module needs to know that.
 */

import type { PeriodicElement } from './elements.ts';
import { PERIODIC_ELEMENTS, elementBySymbol } from './elements.ts';
import type {
  FBlockForm,
  GridCell,
  TableColumns,
  TableGeometry,
} from './geometry.ts';
import { INNER_TRANSITION_STARTS, tableGeometry } from './geometry.ts';

export type {
  BlockRange,
  ElementPick,
  ElementRange,
  NumberedRange,
} from './elementPick.ts';
export type {
  BlockLabel,
  FBlockForm,
  GridBlock,
  GridCell,
  InnerTransitionInsertion,
  InnerTransitionRow,
  TableColumns,
  TableGeometry,
} from './geometry.ts';
export {
  BLOCK_LABELS,
  COLUMN_COUNT,
  EMPTY_BLOCK,
  INNER_TRANSITION_INSERTION,
  INNER_TRANSITION_ROWS,
  ROW_COUNT,
  tableGeometry,
} from './geometry.ts';

/**
 * The cell an element occupies.
 * @param element - Element to place.
 * @param columns - How many columns the table is drawn in.
 * @param fBlock - See {@link FBlockForm}.
 * @returns Its column and row, both one-based.
 * @default columns 18
 * @default fBlock 'rail'
 */
export function cellOf(
  element: PeriodicElement,
  columns: TableColumns = 18,
  fBlock: FBlockForm = 'rail',
): GridCell {
  return cellIn(element, tableGeometry(columns, fBlock));
}

function cellIn(element: PeriodicElement, geometry: TableGeometry): GridCell {
  const inner = innerTransitionCell(element, geometry);
  if (inner !== null) return inner;
  const group = element.group ?? 1;
  return {
    column: geometry.groupColumns[group - 1] ?? group,
    row: element.period,
  };
}

/** An element and the cell it occupies. */
export interface PlacedElement {
  /** The element. */
  element: PeriodicElement;
  /** Its cell. */
  cell: GridCell;
}

/**
 * Every element with the cell it occupies, in reading order.
 * @param columns - How many columns the table is drawn in.
 * @param fBlock - See {@link FBlockForm}.
 * @returns One entry per element, ordered by row then column, so a keyboard
 * walk over the list moves the way the eye does. In 32 columns that is the
 * order of the atomic numbers.
 * @default columns 18
 * @default fBlock 'rail'
 */
export function placedElements(
  columns: TableColumns = 18,
  fBlock: FBlockForm = 'rail',
): readonly PlacedElement[] {
  return placedIn(tableGeometry(columns, fBlock));
}

function placedIn(geometry: TableGeometry): readonly PlacedElement[] {
  let placed = placedCache.get(geometry);
  if (placed === undefined) {
    placed = PERIODIC_ELEMENTS.map((element) => ({
      element,
      cell: cellIn(element, geometry),
    })).toSorted((first, second) =>
      first.cell.row === second.cell.row
        ? first.cell.column - second.cell.column
        : first.cell.row - second.cell.row,
    );
    placedCache.set(geometry, placed);
  }
  return placed;
}

// `tableGeometry` hands out one object per form, so the form is the key.
const placedCache = new Map<TableGeometry, readonly PlacedElement[]>();

/**
 * The element an arrow key walks to.
 *
 * The walk follows the grid, not the atomic number: down from carbon is
 * silicon, the cell underneath it, and a step of 18 protons would instead be
 * chromium because period 2 holds only eight elements. Left and right follow
 * reading order, so the end of a period continues at the start of the next one
 * and, in 18 columns, the two inner-transition rows come after the main block.
 * @param key - The pressed key, as `KeyboardEvent.key` reports it.
 * @param from - Symbol the walk starts at; any arrow lands on hydrogen when it names no element.
 * @param columns - How many columns the table is drawn in.
 * @param fBlock - See {@link FBlockForm}.
 * @returns The element to move to, or `null` when the key is not an arrow or the table has no cell that way.
 * @default columns 18
 * @default fBlock 'rail'
 */
export function elementByArrowKey(
  key: string,
  from: string | undefined,
  columns: TableColumns = 18,
  fBlock: FBlockForm = 'rail',
): PeriodicElement | null {
  const direction = ARROW_DIRECTIONS[key];
  if (direction === undefined) return null;

  const geometry = tableGeometry(columns, fBlock);
  const placed = placedIn(geometry);
  const start = from === undefined ? undefined : elementBySymbol(from);
  if (start === undefined) return placed[0]?.element ?? null;

  if (direction.column !== 0) {
    const index = readingOrderIndex(geometry).get(start.symbol);
    if (index === undefined) return null;
    return placed[index + direction.column]?.element ?? null;
  }

  const cell = cellIn(start, geometry);
  return (
    byCell(geometry).get(cellKey(cell.column, cell.row + direction.row)) ?? null
  );
}

/** Which way each arrow key moves, in grid cells. */
const ARROW_DIRECTIONS: Record<string, { column: number; row: number }> = {
  ArrowRight: { column: 1, row: 0 },
  ArrowLeft: { column: -1, row: 0 },
  ArrowDown: { column: 0, row: 1 },
  ArrowUp: { column: 0, row: -1 },
};

function readingOrderIndex(geometry: TableGeometry): Map<string, number> {
  let index = readingOrderCache.get(geometry);
  if (index === undefined) {
    index = new Map(
      placedIn(geometry).map(({ element }, position) => [
        element.symbol,
        position,
      ]),
    );
    readingOrderCache.set(geometry, index);
  }
  return index;
}

const readingOrderCache = new Map<TableGeometry, Map<string, number>>();

function byCell(geometry: TableGeometry): Map<string, PeriodicElement> {
  let index = cellIndexCache.get(geometry);
  if (index === undefined) {
    index = new Map(
      placedIn(geometry).map(({ element, cell }) => [
        cellKey(cell.column, cell.row),
        element,
      ]),
    );
    cellIndexCache.set(geometry, index);
  }
  return index;
}

const cellIndexCache = new Map<TableGeometry, Map<string, PeriodicElement>>();

function cellKey(column: number, row: number): string {
  return `${String(column)}:${String(row)}`;
}

function innerTransitionCell(
  element: PeriodicElement,
  geometry: TableGeometry,
): GridCell | null {
  for (const [index, start] of INNER_TRANSITION_STARTS.entries()) {
    const offset = element.atomicNumber - start;
    if (offset >= 0 && offset < geometry.innerTransitionLength) {
      return {
        column: geometry.innerTransitionColumn + offset,
        row: geometry.innerTransitionRow + index,
      };
    }
  }
  return null;
}

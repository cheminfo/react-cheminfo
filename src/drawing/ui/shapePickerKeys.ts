/**
 * How the arrows, Home and End move the focus between the tiles of the shape
 * menu, row by row as they are drawn: each section starts a row of its own,
 * and wraps after five tiles.
 */

/** How many tiles a row of the shape menu holds. */
export const SHAPE_PICKER_COLUMNS = 5;

/**
 * The tiles of the shape menu, row by row as they are drawn.
 * @param sections - The sections on show, each with its tiles in order.
 * @param columns - How many tiles a row holds.
 * @returns The rows: each section starts one, and wraps after `columns`.
 */
export function pickerRows<T>(
  sections: ReadonlyArray<{ readonly entries: readonly T[] }>,
  columns = SHAPE_PICKER_COLUMNS,
): T[][] {
  const rows: T[][] = [];
  for (const { entries } of sections) {
    for (let start = 0; start < entries.length; start += columns) {
      rows.push(entries.slice(start, start + columns));
    }
  }
  return rows;
}

/**
 * The tile the focus moves to when a key is pressed on another.
 *
 * - Left and Right go to the previous and next tile, across rows.
 * - Up and Down go to the same column of the row above or below, or to that
 *   row's last tile when it is shorter.
 * - Home and End go to the first and last tile.
 * @param rows - The tiles on show, row by row, as {@link pickerRows} gives them.
 * @param from - The tile with the focus.
 * @param key - The key pressed, as `event.key`.
 * @returns The tile to focus; undefined for another key, past an edge, or
 * from a tile not on show.
 */
export function pickerFocusMove<T extends string>(
  rows: ReadonlyArray<readonly T[]>,
  from: string,
  key: string,
): T | undefined {
  const { row, column } = placeOf(rows, from);
  const tiles = rows[row];
  if (!tiles) return undefined;
  switch (key) {
    case 'ArrowLeft':
      return column > 0 ? tiles[column - 1] : rows[row - 1]?.at(-1);
    case 'ArrowRight':
      return column < tiles.length - 1 ? tiles[column + 1] : rows[row + 1]?.[0];
    case 'ArrowUp':
      return sameColumn(rows[row - 1], column);
    case 'ArrowDown':
      return sameColumn(rows[row + 1], column);
    case 'Home':
      return rows[0]?.[0];
    case 'End':
      return rows.at(-1)?.at(-1);
    default:
      return undefined;
  }
}

function placeOf(
  rows: ReadonlyArray<readonly string[]>,
  tile: string,
): { row: number; column: number } {
  for (let row = 0; row < rows.length; row++) {
    const tiles = rows[row] as readonly string[];
    for (let column = 0; column < tiles.length; column++) {
      if (tiles[column] === tile) return { row, column };
    }
  }
  return { row: -1, column: -1 };
}

function sameColumn<T>(
  tiles: readonly T[] | undefined,
  column: number,
): T | undefined {
  if (!tiles || tiles.length === 0) return undefined;
  return tiles[Math.min(column, tiles.length - 1)];
}

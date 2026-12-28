import type { TextData } from 'cheminfo-types';
import { ensureString } from 'ensure-string';

import {
  detectDelimiter,
  readDelimitedRows,
} from '../../delimited/core/index.ts';

import { moleculeTableLayout } from './moleculeTableLayout.ts';
import { looksLikeSdf, sdfMoleculeTable } from './moleculeTableSdf.ts';
import type {
  MoleculeTable,
  MoleculeTableFormat,
  MoleculeTableRow,
  ReadMoleculeTableOptions,
} from './moleculeTableTypes.ts';
import { MOLECULE_TABLE_DELIMITERS } from './moleculeTableTypes.ts';
import { looksLikeMolfile } from './molfile.ts';

/**
 * Reads molecules written as text into a table.
 *
 * - Bytes are decoded as UTF-16 when a byte-order mark says so, as UTF-8, or as
 *   latin1 when they are not valid UTF-8.
 * - An SDF or a molfile is read with `sdf-parser` (see `sdfMoleculeTable`).
 * - A table separated by tabs, commas, semicolons or pipes is read cell by
 *   cell, with quoting honoured.
 * - Anything else is one structure per line, then a name after a blank, as in
 *   a Daylight `.smi` file.
 * - Blank lines and lines starting with `#` are skipped.
 * - The structure column, the label column and the header are guessed (see
 *   `moleculeTableLayout`).
 * @param input - The file, as text or as the bytes it was read in.
 * @param options - See {@link ReadMoleculeTableOptions}.
 * @returns The table.
 */
export function readMoleculeTable(
  input: TextData,
  options: ReadMoleculeTableOptions = {},
): MoleculeTable {
  const text = ensureString(input);
  if (looksLikeSdf(text) || looksLikeMolfile(text)) {
    return sdfMoleculeTable(text);
  }

  const delimiter =
    options.delimiter ??
    detectDelimiter(
      withoutComments(text),
      options.delimiters ?? MOLECULE_TABLE_DELIMITERS,
    );
  const rows = readDelimitedRows(text, { delimiter });
  if (options.delimiter !== undefined || isColumned(rows)) {
    return moleculeTableFromRows(rows, 'delimited', {
      header: options.header,
      delimiter,
    });
  }
  return moleculeTableFromRows(lineRows(text), 'lines', {
    header: options.header,
  });
}

/** How rows already cut into cells become a table. */
export interface MoleculeTableFromRowsOptions {
  /**
   * Whether the first row names the columns.
   * @default undefined — guessed from the content
   */
  header?: boolean;
  /**
   * What separated the columns, reported on the table.
   * @default undefined
   */
  delimiter?: string;
}

/**
 * Turns rows already cut into cells into a table of molecules.
 *
 * - Cells are trimmed, except molfiles, and every row gets one cell per
 *   column.
 * - Empty rows and rows whose first cell starts with `#` are skipped.
 * - Columns are named by the header row, or `Column 1`, `Column 2`…
 * - Use it for rows read by another reader, such as a spreadsheet's.
 * @param rows - The rows and the line each starts on.
 * @param format - How the rows were written.
 * @param options - See {@link MoleculeTableFromRowsOptions}.
 * @returns The table.
 */
export function moleculeTableFromRows(
  rows: readonly MoleculeTableRow[],
  format: MoleculeTableFormat,
  options: MoleculeTableFromRowsOptions = {},
): MoleculeTable {
  const kept: MoleculeTableRow[] = [];
  const cells: string[][] = [];
  let width = 0;
  for (const row of rows) {
    const trimmed = trimCells(row.cells);
    if (isEmpty(trimmed) || isComment(trimmed)) continue;
    kept.push({ line: row.line, cells: trimmed });
    cells.push(trimmed);
    width = Math.max(width, trimmed.length);
  }
  for (const row of kept) {
    while (row.cells.length < width) row.cells.push('');
  }

  const layout = moleculeTableLayout(cells, { header: options.header });
  const names = layout.header ? kept[0]?.cells : undefined;
  const columns = new Array<string>(width);
  for (let column = 0; column < width; column++) {
    columns[column] = names?.[column] || `Column ${column + 1}`;
  }

  return {
    format,
    ...(options.delimiter === undefined
      ? {}
      : { delimiter: options.delimiter }),
    columns,
    header: layout.header,
    ...(layout.structureColumn === undefined
      ? {}
      : { structureColumn: layout.structureColumn }),
    ...(layout.labelColumn === undefined
      ? {}
      : { labelColumn: layout.labelColumn }),
    rows: layout.header ? kept.slice(1) : kept,
  };
}

/**
 * Whether the separator actually cut the rows into columns. A `.smi` file
 * holding one comma in one name is read as comma-separated, with every other
 * row a single cell.
 * @param rows - The rows, as the separator cut them.
 * @returns True when more than half the rows have several cells.
 */
function isColumned(rows: readonly MoleculeTableRow[]): boolean {
  let counted = 0;
  let columned = 0;
  for (const row of rows) {
    if (isComment(row.cells)) continue;
    counted++;
    if (row.cells.length > 1) columned++;
  }
  return counted > 0 && columned * 2 > counted;
}

function isComment(cells: readonly string[]): boolean {
  return (cells[0] ?? '').trimStart().startsWith('#');
}

/** How many lines are looked through to find those the separator is guessed from. */
const GUESSED_FROM_LINES = 200;

/**
 * The head of the text without its comment lines: a note such as
 * `# exported on 2026-01-02, by me` says nothing about the columns.
 * @param text - The file, as text.
 * @returns The first lines that are not comments.
 */
function withoutComments(text: string): string {
  const lines = text.split('\n', GUESSED_FROM_LINES);
  const kept: string[] = [];
  for (const line of lines) {
    if (!line.trimStart().startsWith('#')) kept.push(line);
  }
  return kept.join('\n');
}

/**
 * Cuts each line at its first blank: the structure, then the rest as a name.
 * @param text - The file, as text.
 * @returns One row of at most two cells per line.
 */
function lineRows(text: string): MoleculeTableRow[] {
  const lines = text.split('\n');
  const rows: MoleculeTableRow[] = [];
  for (let index = 0; index < lines.length; index++) {
    const line = (lines[index] ?? '').trim();
    const blank = line.search(/\s/);
    rows.push({
      line: index + 1,
      cells:
        blank === -1
          ? [line]
          : [line.slice(0, blank), line.slice(blank).replace(/^[\s,;]+/, '')],
    });
  }
  return rows;
}

/**
 * Trims each cell, except a molfile: its title line is often blank, and
 * trimming it away shifts every line up.
 * @param cells - The cells of one row.
 * @returns The trimmed cells.
 */
function trimCells(cells: readonly string[]): string[] {
  const trimmed = new Array<string>(cells.length);
  for (let index = 0; index < cells.length; index++) {
    const cell = cells[index] ?? '';
    trimmed[index] =
      cell.includes('\n') && looksLikeMolfile(cell) ? cell : cell.trim();
  }
  return trimmed;
}

function isEmpty(cells: readonly string[]): boolean {
  for (const cell of cells) {
    if (cell) return false;
  }
  return true;
}

import { Molecule } from 'openchemlib';

import {
  SAMPLE,
  moleculeLabelColumn,
  namesMolecule,
} from './moleculeTableLabel.ts';
import { looksLikeMolfile } from './molfile.ts';
import { looksLikeSmarts } from './readStructure.ts';

/** What the columns of a table of molecules turned out to be. */
export interface MoleculeTableLayout {
  /** Whether the first row names the columns. */
  header: boolean;
  /**
   * The column holding the structures: the one that parses, else the one a
   * header calls `SMILES`, else the first.
   * @default undefined — the table has no column at all
   */
  structureColumn?: number;
  /**
   * The column naming the molecules.
   * @default undefined — no other column holds anything
   */
  labelColumn?: number;
}

/** How the layout is worked out. */
export interface MoleculeTableLayoutOptions {
  /**
   * Whether the first row names the columns.
   * @default undefined — guessed from the content
   */
  header?: boolean;
}

/**
 * Finds which column holds the structures, which one names them, and whether
 * the first row names the columns.
 *
 * - The structure column is found by parsing the cells, not by trusting a
 *   header: a sample of rows is read as SMILES, SMARTS or molfiles, and the
 *   column with the most structures wins. A header breaks a tie, so `SMILES`
 *   wins over `Formula`.
 * - The first row is a header when it holds words and no structure, and either
 *   names a structure or label column or sits above rows of structures.
 * - When nothing parses and no header names one, the first column is the
 *   structure column: its cells are structures that could not be read, which
 *   the caller reports row by row.
 * - The label column is the one a header calls `Name`, `Title`, `ID`, `CAS`…,
 *   or else the first other column holding anything.
 * @param rows - The rows, each an array of trimmed cells, the first row
 *   included.
 * @param options - See {@link MoleculeTableLayoutOptions}.
 * @returns See {@link MoleculeTableLayout}.
 */
export function moleculeTableLayout(
  rows: ReadonlyArray<readonly string[]>,
  options: MoleculeTableLayoutOptions = {},
): MoleculeTableLayout {
  const first = rows[0];
  const counts: number[] = [];
  countStructures(rows, rows.length > 1 || options.header ? 1 : 0, counts);

  const header =
    options.header ?? (first !== undefined && isHeader(first, counts));
  if (!header && first !== undefined && rows.length > 1) {
    addStructures(first, counts);
  }

  const names = header ? first : undefined;
  const structureColumn =
    bestStructureColumn(counts, names) ?? (hasColumns(rows) ? 0 : undefined);
  const labelColumn = moleculeLabelColumn(
    rows,
    header ? 1 : 0,
    names,
    structureColumn,
  );
  return {
    header,
    ...(structureColumn === undefined ? {} : { structureColumn }),
    ...(labelColumn === undefined ? {} : { labelColumn }),
  };
}

/**
 * Whether a cell holds a structure.
 *
 * - A cell spanning several lines is a structure when it is a molfile.
 * - Any other cell is parsed as SMILES, or as SMARTS when it uses query syntax,
 *   and must give at least one atom: OpenChemLib reads `46.07` and `64-17-5`
 *   as empty molecules.
 * - An idCode is never tried: OpenChemLib decodes almost any word into some
 *   molecule.
 * @param text - One trimmed cell.
 * @returns True when it parses to at least one atom.
 */
export function isStructureCell(text: string): boolean {
  if (text.includes('\n')) return looksLikeMolfile(text);
  if (!STRUCTURE_CHARS.test(text) || !/[A-Za-z]/.test(text)) return false;
  try {
    const molecule = Molecule.fromSmiles(text, {
      smartsMode: looksLikeSmarts(text) ? 'smarts' : 'smiles',
      noCoordinates: true,
      noStereo: true,
    });
    return molecule.getAllAtoms() > 0;
  } catch {
    return false;
  }
}

/** A header saying its column holds the structures. */
const STRUCTURE_HEADER =
  /\b(?:smiles|smarts|structure|smi|id[ _-]?code|molfile|mol)\b/i;

/**
 * The characters of a line notation. Checked on every sampled cell before any
 * is handed to the parser.
 */
const STRUCTURE_CHARS = /^[A-Za-z0-9@+\-[\]()=#$%*\\/.:~&,;!]+$/;

/**
 * The characters of a header cell: a word first, then words, digits and the
 * punctuation of a unit (`Purity (%)`, `MW, g/mol`, `Cat. #`).
 */
const HEADER_CHARS = /^\p{L}[\p{L}\p{N} _.,/%()#°-]*$/u;

function countStructures(
  rows: ReadonlyArray<readonly string[]>,
  start: number,
  counts: number[],
): void {
  const end = Math.min(rows.length, start + SAMPLE);
  for (let index = start; index < end; index++) {
    addStructures(rows[index] ?? [], counts);
  }
}

function addStructures(cells: readonly string[], counts: number[]): void {
  for (let column = 0; column < cells.length; column++) {
    const count = counts[column] ?? 0;
    counts[column] = isStructureCell(cells[column] ?? '') ? count + 1 : count;
  }
}

function isHeader(first: readonly string[], counts: number[]): boolean {
  let named = false;
  for (const cell of first) {
    if (!cell) continue;
    if (isStructureCell(cell)) return false;
    if (!HEADER_CHARS.test(cell)) return false;
    if (STRUCTURE_HEADER.test(cell) || namesMolecule(cell)) named = true;
  }
  // Words above nothing at all are the only row of a list: reading them as a
  // header would leave the list empty.
  return named || hasStructures(counts);
}

function bestStructureColumn(
  counts: number[],
  names: readonly string[] | undefined,
): number | undefined {
  let best: number | undefined;
  let bestCount = 0;
  for (let column = 0; column < counts.length; column++) {
    const count = counts[column] ?? 0;
    if (count > bestCount) {
      best = column;
      bestCount = count;
    } else if (
      count === bestCount &&
      count > 0 &&
      names &&
      STRUCTURE_HEADER.test(names[column] ?? '') &&
      !STRUCTURE_HEADER.test(names[best ?? 0] ?? '')
    ) {
      best = column;
    }
  }
  if (best !== undefined || !names) return best;
  // Nothing parsed, but a header names the column: its cells are structures
  // that could not be read, which the caller reports row by row.
  for (let column = 0; column < names.length; column++) {
    if (STRUCTURE_HEADER.test(names[column] ?? '')) return column;
  }
  return undefined;
}

function hasStructures(counts: number[]): boolean {
  for (const count of counts) {
    if (count > 0) return true;
  }
  return false;
}

function hasColumns(rows: ReadonlyArray<readonly string[]>): boolean {
  for (const row of rows) {
    if (row.length > 0) return true;
  }
  return false;
}

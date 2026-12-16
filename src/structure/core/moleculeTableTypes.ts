/**
 * The files a list of molecules is read from, as the `accept` of a file input.
 * A `.xls` workbook is not among them: it has to be saved as `.xlsx` first.
 */
export const MOLECULE_TABLE_FILES =
  '.sdf,.sd,.mol,.csv,.tsv,.txt,.smi,.smiles,.xlsx';

/**
 * How the molecules were written.
 * - `sdf`: an SDF, or a single molfile.
 * - `delimited`: a table, its columns separated by tabs, commas or semicolons.
 * - `lines`: one line notation per line, then a name after a blank, as in a
 *   Daylight `.smi` file.
 * - `xlsx`: the first sheet of a workbook.
 */
export type MoleculeTableFormat = 'sdf' | 'delimited' | 'lines' | 'xlsx';

/** One record of the file. */
export interface MoleculeTableRow {
  /**
   * Where the record is, so a message can point back at it: the 1-based line
   * of a text file, the row of a sheet, or the record number of an SDF.
   */
  line: number;
  /** One trimmed text cell per column; a missing cell is empty. */
  cells: string[];
}

/** A file of molecules, read as a table. */
export interface MoleculeTable {
  /** How the file was written. */
  format: MoleculeTableFormat;
  /**
   * What separated the columns of a `delimited` file.
   * @default undefined — any other format
   */
  delimiter?: string;
  /**
   * The name of each column: the header row, the fields of an SDF after its
   * `molfile` column, or `Column 1`, `Column 2`… when nothing named them.
   */
  columns: string[];
  /** Whether the first row of the file named the columns. */
  header: boolean;
  /**
   * The column holding the structures: SMILES, SMARTS or molfiles.
   * @default undefined — no column holds a structure
   */
  structureColumn?: number;
  /**
   * The column naming the molecules.
   * @default undefined — no other column holds anything
   */
  labelColumn?: number;
  /** The records, the header row left out. */
  rows: MoleculeTableRow[];
}

/** How a file of molecules is read. */
export interface ReadMoleculeTableOptions {
  /**
   * Whether the first row names the columns. Left out, it is guessed: a row
   * of words above rows of structures is a header.
   * @default undefined — guessed from the content
   */
  header?: boolean;
}

import type {
  MoleculeTable,
  MoleculeTableRow,
  ReadMoleculeTableOptions,
} from './moleculeTableTypes.ts';
import {
  moleculeTableFromRows,
  readMoleculeTable,
} from './readMoleculeTable.ts';

/** A file to read: a `File`, or a `Blob` with the name it came with. */
export interface MoleculeFileInput extends Blob {
  /**
   * The file name; its extension says how the file is read.
   * @default undefined — read as text
   */
  readonly name?: string;
}

/**
 * Reads a file of molecules, dropped or chosen, into a table.
 *
 * - `.xlsx`: the first sheet, read with `read-excel-file`, loaded only then.
 *   A date cell becomes `YYYY-MM-DD`.
 * - `.xls`: refused with a message asking for `.xlsx`.
 * - Anything else is read by `readMoleculeTable` from the bytes of the file,
 *   which decodes them as UTF-8 or, when they are not, as latin1: an SDF, a
 *   molfile, a CSV or TSV table, or one SMILES per line.
 * - `MOLECULE_TABLE_FILES` is the matching `accept` of a file input.
 * @param file - The file.
 * @param options - See {@link ReadMoleculeTableOptions}.
 * @returns The table.
 * @throws {Error} When the file is a `.xls` workbook or not a valid `.xlsx`.
 */
export async function readMoleculeFile(
  file: MoleculeFileInput,
  options: ReadMoleculeTableOptions = {},
): Promise<MoleculeTable> {
  const name = (file.name ?? '').toLowerCase();
  if (name.endsWith('.xls')) {
    throw new Error(
      'This is an old .xls workbook, so nothing was read. Save it as .xlsx and open it again.',
    );
  }
  if (name.endsWith('.xlsx') || file.type === XLSX_TYPE) {
    return moleculeTableFromRows(await sheetRows(file), 'xlsx', {
      header: options.header,
    });
  }
  return readMoleculeTable(await file.arrayBuffer(), options);
}

const XLSX_TYPE =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

type SheetCell = string | number | boolean | Date | null;

async function sheetRows(file: Blob): Promise<MoleculeTableRow[]> {
  const { readSheet } = await import('read-excel-file/universal');
  const sheet = await readSheet(file);
  const rows = new Array<MoleculeTableRow>(sheet.length);
  for (let index = 0; index < sheet.length; index++) {
    const row = sheet[index] ?? [];
    const cells = new Array<string>(row.length);
    for (let column = 0; column < row.length; column++) {
      cells[column] = cellText(row[column] ?? null);
    }
    rows[index] = { line: index + 1, cells };
  }
  return rows;
}

function cellText(cell: SheetCell): string {
  if (cell === null) return '';
  if (cell instanceof Date) return cell.toISOString().slice(0, 10);
  return String(cell);
}

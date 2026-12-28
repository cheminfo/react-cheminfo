import { namingColumns } from './moleculeTableLabel.ts';
import type { MoleculeTable } from './moleculeTableTypes.ts';

/** One molecule of a table: its structure, its name and what else its row says. */
export interface MoleculeEntry {
  /** The structure as written: a line notation, or a whole molfile. */
  structure: string;
  /**
   * What names the molecule.
   * @default undefined — the row holds no name
   */
  label?: string;
  /**
   * Where the row is, so a message can point back at it: the line of a text
   * file, the row of a sheet, or the record of an SDF.
   */
  line: number;
  /**
   * The other cells of the row, under the name of their column. Empty cells
   * are left out.
   * @default undefined — the row holds nothing else
   */
  fields?: Record<string, string>;
}

/**
 * Turns a table of molecules into one entry per row.
 *
 * - The structure is the cell of the structure column; a table whose cells
 *   none of the columns parse is still read from its first column, so every
 *   row can be reported.
 * - The label is the cell of the label column. A row where it is empty is
 *   named by the next column a header calls a name, a title or an identifier,
 *   so a record with no `Name` is named by its `ID`.
 * - Every other cell that holds something is kept as a field, except the one
 *   that supplied the label.
 * @param table - A table, as `readMoleculeTable` reads it.
 * @returns The entries, in the order of the rows.
 */
export function moleculeTableEntries(table: MoleculeTable): MoleculeEntry[] {
  const structureColumn = table.structureColumn ?? 0;
  const naming = labelColumns(table, structureColumn);
  const entries = new Array<MoleculeEntry>(table.rows.length);

  for (let index = 0; index < table.rows.length; index++) {
    const row = table.rows[index];
    const cells = row?.cells ?? [];
    let labelColumn: number | undefined;
    for (let rank = 0; rank < naming.length; rank++) {
      const column = naming[rank] as number;
      if (cells[column]) {
        labelColumn = column;
        break;
      }
    }

    const fields: Record<string, string> = {};
    let kept = 0;
    for (let column = 0; column < cells.length; column++) {
      if (column === structureColumn || column === labelColumn) continue;
      const value = cells[column] ?? '';
      if (!value) continue;
      fields[table.columns[column] ?? `Column ${column + 1}`] = value;
      kept++;
    }

    const label = labelColumn === undefined ? '' : (cells[labelColumn] ?? '');
    entries[index] = {
      structure: cells[structureColumn] ?? '',
      ...(label ? { label } : {}),
      line: row?.line ?? index + 1,
      ...(kept > 0 ? { fields } : {}),
    };
  }
  return entries;
}

/**
 * The columns a row may be named by, the table's own label column first.
 * @param table - The table.
 * @param structureColumn - The column holding the structures, never a label.
 * @returns The columns, in the order they are tried.
 */
function labelColumns(table: MoleculeTable, structureColumn: number): number[] {
  const columns: number[] = [];
  if (table.labelColumn !== undefined) columns.push(table.labelColumn);
  const named = namingColumns(table.columns, structureColumn);
  for (let index = 0; index < named.length; index++) {
    const column = named[index] as number;
    if (column !== table.labelColumn) columns.push(column);
  }
  return columns;
}

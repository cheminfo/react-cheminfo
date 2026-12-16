import { parse } from 'sdf-parser';

import { namedLabelColumn } from './moleculeTableLabel.ts';
import type { MoleculeTable, MoleculeTableRow } from './moleculeTableTypes.ts';

/** The column an SDF's molfiles are in. */
export const MOLFILE_COLUMN = 'molfile';

/**
 * Whether text is an SDF: a line holding only `$$$$` ends each record.
 * @param text - The file, as text.
 * @returns True when a record terminator is found.
 */
export function looksLikeSdf(text: string): boolean {
  return /^\$\$\$\$[^\S\n]*$/m.test(text);
}

/**
 * Reads an SDF, or a single molfile, as a table.
 *
 * - The first column is `molfile`, kept exactly as written: its title line is
 *   often blank and must not be trimmed away.
 * - Each data field becomes a column, in the order the file first uses it.
 *   A record lacking a field has an empty cell there.
 * - The row's `line` is the record number.
 * - The label column is the field named `Name`, `Title`, `ID`, `CAS`…
 * @param text - The SDF.
 * @returns The table.
 */
export function sdfMoleculeTable(text: string): MoleculeTable {
  const { molecules } = parse(text, { dynamicTyping: false, mixedEOL: true });

  const columns = [MOLFILE_COLUMN];
  const indexes = new Map<string, number>();
  for (const molecule of molecules) {
    for (const field of Object.keys(molecule)) {
      if (field === MOLFILE_COLUMN || indexes.has(field)) continue;
      indexes.set(field, columns.length);
      columns.push(field);
    }
  }

  const rows = new Array<MoleculeTableRow>(molecules.length);
  for (let index = 0; index < molecules.length; index++) {
    const molecule = molecules[index];
    const row = new Array<string>(columns.length).fill('');
    if (molecule) {
      row[0] = molecule.molfile;
      for (const [field, column] of indexes) {
        const value: unknown = molecule[field];
        if (typeof value === 'string') row[column] = value.trim();
      }
    }
    rows[index] = { line: index + 1, cells: row };
  }

  const labelColumn = namedLabelColumn(columns, 0);
  return {
    format: 'sdf',
    columns,
    header: false,
    structureColumn: 0,
    ...(labelColumn === undefined ? {} : { labelColumn }),
    rows,
  };
}

/** Rows read to work out what the columns hold. */
export const SAMPLE = 20;

/**
 * Finds the column naming the molecules.
 * @param rows - The rows of the table.
 * @param start - The first row holding data.
 * @param names - The column names, when the table has a header.
 * @param structureColumn - The column holding the structures.
 * @returns The column a header calls a name, else the first other column
 *   holding anything, else nothing.
 */
export function moleculeLabelColumn(
  rows: ReadonlyArray<readonly string[]>,
  start: number,
  names: readonly string[] | undefined,
  structureColumn: number | undefined,
): number | undefined {
  const named = names ? namedLabelColumn(names, structureColumn) : undefined;
  if (named !== undefined) return named;

  const end = Math.min(rows.length, start + SAMPLE);
  let width = 0;
  for (let index = start; index < end; index++) {
    width = Math.max(width, rows[index]?.length ?? 0);
  }
  for (let column = 0; column < width; column++) {
    if (column === structureColumn) continue;
    for (let index = start; index < end; index++) {
      if (rows[index]?.[column]) return column;
    }
  }
  return undefined;
}

/**
 * Finds the column whose name says it names the molecules: `Name`, `Title`,
 * `Compound`…, then `ID`, `Code`, `CAS`…
 * @param names - The column names.
 * @param structureColumn - The column holding the structures, never chosen.
 * @returns The column, or nothing when no name says so.
 */
export function namedLabelColumn(
  names: readonly string[],
  structureColumn: number | undefined,
): number | undefined {
  for (const pattern of LABEL_HEADERS) {
    for (let column = 0; column < names.length; column++) {
      if (column === structureColumn) continue;
      if (pattern.test(names[column] ?? '')) return column;
    }
  }
  return undefined;
}

/**
 * Whether a header says its column names the molecules.
 * @param name - One header cell.
 * @returns True when one of the label patterns matches.
 */
export function namesMolecule(name: string): boolean {
  for (const pattern of LABEL_HEADERS) {
    if (pattern.test(name)) return true;
  }
  return false;
}

/**
 * Headers saying their column names the molecules, best first: a table with
 * both an `ID` and a `Name` is named by its `Name`.
 */
const LABEL_HEADERS = [
  /^(?:name|title|label)$/i,
  /\b(?:name|title|label|compound|molecule|chemical|iupac)\b/i,
  /\b(?:id|identifier|code|cas|ref|reference)\b/i,
];

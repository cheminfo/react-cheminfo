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
 * `Compound`, `IUPAC_NAME`…, then `ID`, `Code`, `CAS`…
 * @param names - The column names.
 * @param structureColumn - The column holding the structures, never chosen.
 * @returns The column, or nothing when no name says so.
 */
export function namedLabelColumn(
  names: readonly string[],
  structureColumn: number | undefined,
): number | undefined {
  return namingColumns(names, structureColumn)[0];
}

/**
 * Finds every column whose name says it names the molecules, the likeliest
 * first, so a row with no `Name` can be named by its `ID`.
 * @param names - The column names.
 * @param structureColumn - The column holding the structures, never chosen.
 * @returns The columns, best name first, leftmost first among equals.
 */
export function namingColumns(
  names: readonly string[],
  structureColumn: number | undefined,
): number[] {
  const columns: number[] = [];
  for (let rank = 1; rank <= LAST_RANK; rank++) {
    for (let column = 0; column < names.length; column++) {
      if (column === structureColumn) continue;
      if (labelRank(names[column] ?? '') === rank) columns.push(column);
    }
  }
  return columns;
}

/**
 * Whether a header says its column names the molecules.
 * @param name - One header cell.
 * @returns True when it reads as a name, a title, a compound, an identifier…
 */
export function namesMolecule(name: string): boolean {
  return labelRank(name) > 0;
}

/** The weakest way a header can name the molecules: an identifier. */
const LAST_RANK = 3;

/** Headers that are only a name: `Name`, `NAME`, `Title`, `Label`. */
const NAME_HEADERS = new Set(['name', 'title', 'label']);

/** Words saying a column names the molecule: `Compound`, `IUPAC name`… */
const NAME_WORDS = new Set([
  'name',
  'title',
  'label',
  'compound',
  'molecule',
  'chemical',
  'iupac',
]);

/** Words saying a column identifies the molecule: `ID`, `CAS`, `Ref`… */
const IDENTIFIER_WORDS = new Set([
  'id',
  'identifier',
  'code',
  'cas',
  'ref',
  'reference',
]);

/** Identifiers written as one word, which no word split would find. */
const IDENTIFIER_HEADERS = new Set([
  'casrn',
  'catalogid',
  'compoundid',
  'moleculeid',
  'registrynumber',
]);

/**
 * How well a header names the molecules: 1 for `Name`, 2 for a header holding
 * a naming word (`Compound`, `IUPAC_NAME`, `preferredName`), 3 for an
 * identifier (`ID`, `CAS`), 0 for anything else.
 * @param header - One header cell.
 * @returns The rank, the best being 1.
 */
function labelRank(header: string): number {
  const words = header
    .replaceAll(/(?<before>[a-z\d])(?<after>[A-Z])/g, '$<before> $<after>')
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u);
  const squashed = words.join('');
  if (NAME_HEADERS.has(squashed)) return 1;
  if (squashed.endsWith('name') || hasWord(words, NAME_WORDS)) return 2;
  if (IDENTIFIER_HEADERS.has(squashed) || hasWord(words, IDENTIFIER_WORDS)) {
    return 3;
  }
  return 0;
}

function hasWord(
  words: readonly string[],
  among: ReadonlySet<string>,
): boolean {
  for (const word of words) {
    if (among.has(word)) return true;
  }
  return false;
}

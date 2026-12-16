import { DEFAULT_DELIMITER } from './delimiters.ts';

/** How a table is read back. */
export interface ReadDelimitedOptions {
  /**
   * What separates two cells. Left out, the separator is guessed from the text.
   * @default undefined — the separator is detected
   */
  delimiter?: string;
}

/** One row of delimited text, and where it starts. */
export interface DelimitedRow {
  /** The cells, as written: nothing is trimmed. */
  cells: string[];
  /**
   * 1-based line the row starts on. A quoted cell holding newlines makes its
   * row span several lines, so this is not the row's index plus one.
   */
  line: number;
}

/**
 * Read delimited text back into rows.
 *
 * Quoting is honoured, so a cell holding the separator, a newline or a doubled
 * quote comes back as it went in. A byte-order mark is dropped, `\r\n` and `\n`
 * both end a line, and a blank line — the trailing one included — is skipped
 * rather than read as a row carrying one empty cell.
 * @param text - The file, as text.
 * @param options - See {@link ReadDelimitedOptions}.
 * @returns The rows, each an array of cells.
 */
export function readDelimited(
  text: string,
  options: ReadDelimitedOptions = {},
): string[][] {
  const rows = readDelimitedRows(text, options);
  const cells = new Array<string[]>(rows.length);
  for (let index = 0; index < rows.length; index++) {
    cells[index] = rows[index]?.cells ?? [];
  }
  return cells;
}

/**
 * Read delimited text back into rows, each with the line it starts on.
 *
 * - Reads exactly as {@link readDelimited} does.
 * - Each row also says on which line of the text it starts, so a message
 *   about a row can point back at it.
 * @param text - The file, as text.
 * @param options - See {@link ReadDelimitedOptions}.
 * @returns The rows, blank lines left out.
 */
export function readDelimitedRows(
  text: string,
  options: ReadDelimitedOptions = {},
): DelimitedRow[] {
  const content = text.codePointAt(0) === 0xfe_ff ? text.slice(1) : text;
  if (content === '') return [];
  const delimiter = options.delimiter ?? detectDelimiter(content);

  const rows: DelimitedRow[] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  let line = 1;
  let rowLine = 1;

  for (let index = 0; index < content.length; index++) {
    const character = content.charAt(index);

    if (quoted) {
      if (character === '"') {
        if (content[index + 1] === '"') {
          cell += '"';
          index++;
        } else {
          quoted = false;
        }
        continue;
      }
      if (
        character === '\n' ||
        (character === '\r' && content[index + 1] !== '\n')
      ) {
        line++;
      }
      cell += character;
      continue;
    }

    if (character === '"' && cell === '') {
      quoted = true;
    } else if (character === delimiter) {
      row.push(cell);
      cell = '';
    } else if (character === '\n' || character === '\r') {
      if (character === '\r' && content[index + 1] === '\n') index++;
      row.push(cell);
      if (!isBlank(row)) rows.push({ cells: row, line: rowLine });
      line++;
      rowLine = line;
      row = [];
      cell = '';
    } else {
      cell += character;
    }
  }

  row.push(cell);
  if (!isBlank(row)) rows.push({ cells: row, line: rowLine });
  return rows;
}

/**
 * Guess what separates the cells of a piece of delimited text.
 *
 * The candidates are counted outside quotes over the first few lines, so a
 * comma inside a compound name does not win against the tabs actually
 * separating the columns.
 * @param text - The file, as text.
 * @returns The separator, falling back to the tab when nothing separates
 *   anything.
 */
export function detectDelimiter(text: string): string {
  let best = DEFAULT_DELIMITER;
  let bestCount = 0;
  for (const candidate of CANDIDATES) {
    const count = countOutsideQuotes(text, candidate);
    if (count > bestCount) {
      best = candidate;
      bestCount = count;
    }
  }
  return best;
}

function isBlank(row: readonly string[]): boolean {
  return row.length === 1 && row[0] === '';
}

/** The separators a file we read is allowed to use, in order of preference. */
const CANDIDATES: readonly string[] = ['\t', ',', ';'];

/** How many lines of the file the guess is made from. */
const SAMPLED_LINES = 10;

function countOutsideQuotes(text: string, delimiter: string): number {
  let count = 0;
  let lines = 0;
  let quoted = false;

  for (let index = 0; index < text.length; index++) {
    const character = text.charAt(index);
    if (quoted) {
      if (character === '"') {
        if (text[index + 1] === '"') {
          index++;
        } else {
          quoted = false;
        }
      }
      continue;
    }
    if (character === '"') {
      quoted = true;
    } else if (character === delimiter) {
      count++;
    } else if (character === '\n') {
      lines++;
      if (lines >= SAMPLED_LINES) break;
    }
  }
  return count;
}

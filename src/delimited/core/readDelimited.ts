import { DEFAULT_DELIMITER, DELIMITER_CANDIDATES } from './delimiters.ts';

/** How a table is read back. */
export interface ReadDelimitedOptions {
  /**
   * What separates two cells. Left out, the separator is guessed from the text.
   * @default undefined — the separator is detected
   */
  delimiter?: string;
  /**
   * The separators the guess chooses among, when `delimiter` is left out.
   * @default undefined — `DELIMITER_CANDIDATES`: tab, semicolon and comma
   */
  delimiters?: readonly string[];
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
  const delimiter =
    options.delimiter ?? detectDelimiter(content, options.delimiters);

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
 * The first few lines are read outside quotes, so a comma inside a compound
 * name does not win against the tabs actually separating the columns. The
 * separator is the one that cuts the most lines into the same number of cells:
 * names such as `1,2,4-trichlorobenzene` put a different number of commas on
 * each line, while the tabs of a table stay as many as its columns. Where two
 * separators agree on that, the earlier one of the list wins, so the commas of
 * the decimals of a table written with tabs do not take it.
 * @param text - The file, as text.
 * @param candidates - The separators to choose among.
 * @returns The separator, falling back to the tab when nothing separates
 *   anything.
 */
export function detectDelimiter(
  text: string,
  candidates: readonly string[] = DELIMITER_CANDIDATES,
): string {
  const lines = countCandidates(text, candidates);
  let best = DEFAULT_DELIMITER;
  let bestAgreeing = 0;
  for (let index = 0; index < candidates.length; index++) {
    const agreeing = agreeingLines(lines, index);
    if (agreeing > bestAgreeing) {
      best = candidates[index] ?? best;
      bestAgreeing = agreeing;
    }
  }
  return best;
}

function isBlank(row: readonly string[]): boolean {
  return row.length === 1 && row[0] === '';
}

/** How many lines of the file the guess is made from. */
const SAMPLED_LINES = 10;

/**
 * How often each candidate occurs on each of the first lines, outside quotes.
 * A line holding nothing is not counted as one.
 * @param text - The file, as text.
 * @param candidates - The separators to count.
 * @returns One array of counts per line, in the order of the candidates.
 */
function countCandidates(
  text: string,
  candidates: readonly string[],
): number[][] {
  const lines: number[][] = [];
  let counts = new Array<number>(candidates.length).fill(0);
  let written = false;
  let quoted = false;

  for (
    let index = 0;
    index < text.length && lines.length < SAMPLED_LINES;
    index++
  ) {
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
    if (character === '\n') {
      if (written) lines.push(counts);
      counts = new Array<number>(candidates.length).fill(0);
      written = false;
      continue;
    }
    if (character === '"') quoted = true;
    const candidate = candidates.indexOf(character);
    if (candidate !== -1) counts[candidate] = (counts[candidate] ?? 0) + 1;
    if (character !== ' ' && character !== '\r') written = true;
  }
  if (written && lines.length < SAMPLED_LINES) lines.push(counts);
  return lines;
}

/**
 * How many lines hold a separator exactly as often as most of the lines that
 * hold it do.
 * @param lines - What `countCandidates` counted.
 * @param candidate - Which separator to look at.
 * @returns The number of lines it cuts into the same number of cells.
 */
function agreeingLines(lines: readonly number[][], candidate: number): number {
  const frequencies = new Map<number, number>();
  for (const counts of lines) {
    const count = counts[candidate] ?? 0;
    if (count > 0) frequencies.set(count, (frequencies.get(count) ?? 0) + 1);
  }
  let agreeing = 0;
  for (const occurrences of frequencies.values()) {
    if (occurrences > agreeing) agreeing = occurrences;
  }
  return agreeing;
}

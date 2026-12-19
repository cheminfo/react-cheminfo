/**
 * The library's one BibTeX writer: an entry, and the values of its fields
 * escaped the same way whether they come from CSL JSON or from one of the
 * family's own references.
 */

import type { LatexTextOptions } from '../../latex/core/latexText.ts';
import { latexUrl } from '../../latex/core/latexText.ts';

import { bibtexValue } from './bibtexText.ts';
import { textOf } from './cslItems.ts';

/**
 * One field of an entry: its name, its value as LaTeX, and whether that value
 * is a macro written bare, as `month = may`. A field whose value is empty is
 * left out.
 */
export type BibtexField = readonly [
  name: string,
  value: string,
  bare?: boolean,
];

/**
 * An entry, one field to a line.
 * @param type - Its type: `article`, `book`, `misc`…
 * @param key - The key it is cited by.
 * @param fields - Its fields, in the order they are written.
 * @returns The entry, from `@type{key,` to its closing brace.
 */
export function bibtexEntry(
  type: string,
  key: string,
  fields: readonly BibtexField[],
): string {
  let text = `@${type}{${key},`;
  for (const [name, value, bare = false] of fields) {
    if (value === '') continue;
    text += bare ? `\n  ${name} = ${value},` : `\n  ${name} = {${value}},`;
  }
  return `${text}\n}`;
}

/**
 * Pages as BibTeX writes them: each range of a list joined by `--`,
 * `123–130` → `123--130` and `5-9, 12-14` → `5--9, 12--14`. A dash, a run of
 * hyphens or a hyphen with a space on each side marks a range; with none of
 * them, a hyphen marks it when it is the only one. Every other hyphen belongs
 * to a page, `II-1293–II-1296` → `II-1293--II-1296`, and `II-1293-II-1296`,
 * which nothing splits for sure, is written as it is.
 * @param page - The pages, `123-130`, `e1234` or `5-9, 12-14`.
 * @param options - What the escaping collects.
 * @returns The value.
 */
export function bibtexPages(
  page: string,
  options: LatexTextOptions = {},
): string {
  let written = '';
  let start = 0;
  for (const match of page.matchAll(PAGE_LIST)) {
    written += pageRange(page.slice(start, match.index), options);
    written += match[0].replaceAll(/\s+/gu, ' ');
    start = match.index + match[0].length;
  }
  return written + pageRange(page.slice(start), options);
}

/**
 * An edition as a style prints it, read first: a value naming a number of up
 * to three digits, or a number from first to tenth, with or without the word
 * edition after it (`7`, `2nd ed.`, `Second edition`), is that number. With
 * `ordinal`, for a BibTeX style printing its own word after the edition, the
 * number is written as an ordinal, `2nd`, and any other value without the
 * word, `Revised edition` → `Revised`. Without it, for biblatex, which makes
 * its own ordinal, the number is written bare, `2`, and any other value as it
 * is, word included. A year is never a number here.
 * @param edition - The edition, as CSL JSON holds it.
 * @param ordinal - Whether a number is written as an ordinal.
 * @param options - What the escaping collects.
 * @returns The value.
 */
export function bibtexEdition(
  edition: string,
  ordinal: boolean,
  options: LatexTextOptions = {},
): string {
  const value = edition.trim();
  const rest = value.replace(EDITION_WORD, '');
  const number = editionNumber(rest);
  if (number === undefined) return bibtexValue(ordinal ? rest : value, options);
  if (!ordinal) return String(number);
  const teen = number % 100 >= 11 && number % 100 <= 13;
  const suffix = teen ? 'th' : (ORDINAL_SUFFIXES[number % 10] ?? 'th');
  return `${number}${suffix}`;
}

/**
 * A variable that may list several values, as doi.org lists the print and the
 * electronic ISSN of a journal: every value, `0028-0836, 1476-4687`.
 * @param value - The variable: a text, a number, or a list of them.
 * @param options - What the escaping collects.
 * @returns The value; empty when nothing in it holds text.
 */
export function bibtexList(
  value: unknown,
  options: LatexTextOptions = {},
): string {
  if (!Array.isArray(value)) return bibtexValue(textOf(value), options);
  const values = value as unknown[];
  let written = '';
  for (let index = 0; index < values.length; index++) {
    const one = bibtexValue(textOf(values[index]), options);
    if (one === '') continue;
    written = written === '' ? one : `${written}, ${one}`;
  }
  return written;
}

/**
 * A DOI or an address as an entry holds it: as it is, but for the characters
 * that would break the entry or the `\url` a style puts it in.
 * @param address - The DOI or the address.
 * @returns The value.
 */
export function bibtexAddress(address: string): string {
  const trimmed = address.trim();
  return trimmed === '' ? '' : latexUrl(trimmed);
}

const PAGE_LIST = /\s*[,;]\s*/gu;
// U+2010 and U+2011 are hyphens, written as ASCII ones.
const HYPHENS = /[\u2010\u2011]/gu;
// A hyphen or a run of them, or a dash: U+2012 to U+2015 or a minus sign.
const DASH_RUNS = /\s*[\u2012-\u2015\u2212-]+\s*/gu;
// The word after an edition, only after a space or a comma: `Revised` keeps
// its `ed`.
const EDITION_WORD = /(?:\s*,\s*|\s+)(?:edition|edn|ed)\.?$/iu;
const EDITION_NUMBER = /^(?<digits>[1-9]\d{0,2})(?:st|nd|rd|th)?\.?$/iu;
const EDITION_WORDS = [
  'first',
  'second',
  'third',
  'fourth',
  'fifth',
  'sixth',
  'seventh',
  'eighth',
  'ninth',
  'tenth',
];
const ORDINAL_SUFFIXES = ['th', 'st', 'nd', 'rd'];

// The number an edition names, `2nd` or `second` → 2.
function editionNumber(text: string): number | undefined {
  const digits = EDITION_NUMBER.exec(text)?.groups?.digits;
  if (digits !== undefined) return Number(digits);
  const index = EDITION_WORDS.indexOf(text.toLowerCase());
  return index === -1 ? undefined : index + 1;
}

// One item of a list of pages, its range joined by `--`.
function pageRange(item: string, options: LatexTextOptions): string {
  const text = item.replaceAll(HYPHENS, '-');
  const marks: Array<[number, number]> = [];
  const hyphens: Array<[number, number]> = [];
  for (const match of text.matchAll(DASH_RUNS)) {
    const run: [number, number] = [match.index, match.index + match[0].length];
    if (isRangeMark(match[0])) marks.push(run);
    else hyphens.push(run);
  }
  const cuts = marks.length > 0 ? marks : loneHyphen(text, hyphens);
  let written = '';
  let start = 0;
  for (const [from, to] of cuts) {
    written += `${bibtexValue(text.slice(start, from), options)}--`;
    start = to;
  }
  return written + bibtexValue(text.slice(start), options);
}

// A dash, a run of hyphens, or a hyphen with a space on each side.
function isRangeMark(run: string): boolean {
  return run.trim() !== '-' || (/^\s/u.test(run) && /\s$/u.test(run));
}

// The only hyphen of an item, when there is text on each side of it.
function loneHyphen(
  text: string,
  hyphens: ReadonlyArray<[number, number]>,
): Array<[number, number]> {
  const [run] = hyphens;
  if (hyphens.length !== 1 || run === undefined) return [];
  const before = text.slice(0, run[0]).trim();
  const after = text.slice(run[1]).trim();
  return before === '' || after === '' ? [] : [run];
}

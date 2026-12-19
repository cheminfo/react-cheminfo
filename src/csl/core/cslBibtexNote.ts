/**
 * The note of a `.bib` entry: what a reader needs that no field of its type
 * prints. That is the kind of work, unless the entry's `type` names it, and
 * when a page of the web was read; on an `@misc`, its number, and its version
 * unless its `version` field holds it, before them, and, for a style printing
 * too little of an `@misc`, its address or its whole reference; on an
 * `@article` not yet in an issue, for a style printing no address, its
 * address. It is written to follow what the style prints before it.
 */

import type { LatexTextOptions } from '../../latex/core/latexText.ts';

import { bibtexAddress } from './bibtexFields.ts';
import { bibtexNoteNames } from './bibtexNames.ts';
import type { BibtexStyle } from './bibtexStyles.ts';
import { bibtexGroup, bibtexText, bibtexValue } from './bibtexText.ts';
import {
  bareDoi,
  notInAnIssue,
  readAddress,
  sameDoi,
} from './cslBibtexAddress.ts';
import type { CslDate, CslItem } from './cslItems.ts';
import { itemYear, namesOf, textOf } from './cslItems.ts';

/** What the note of one entry is written from. */
export interface NoteSource {
  /** The work. */
  item: CslItem;
  /** The type its entry is written as: `misc`, `article`… */
  type: string;
  /** Whether the entry's `type` field names the kind of work. */
  typed: boolean;
  /** The kind of work, as the entry's `type` would name it: `Preprint`. */
  kind: string;
  /** The style the entry is written for. */
  style: BibtexStyle;
  /** What the escaping collects. */
  escaping: LatexTextOptions;
}

/**
 * The note of an entry: the kind of work, unless the entry's `type` names it,
 * then when a page of the web was read. An `@misc` opens it with its number,
 * and its version unless its `version` field holds it, braced so no style
 * changes their case: `{US 7,123,456 B2}`, `{Version 2}. Data set`. With
 * `address-note` it opens with the work's address, `\url{…}. Accessed
 * 2024-05-12`; with `reference-note` it is the whole reference. An `@article`
 * with neither a volume nor pages opens it with its address too, for a style
 * printing no address on any entry. After a comma its parts are a list,
 * `{Version 2}, Data set, accessed 2024-05-12`; after the entry's final period
 * it ends with its own.
 * @param source - See {@link NoteSource}.
 * @returns The note; empty when there is nothing to say.
 */
export function entryNote(source: NoteSource): string {
  const { item, type, typed, kind, style, escaping } = source;
  const genre = typed ? '' : bibtexValue(kind, escaping);
  const accessed = WEB_TYPES.has(item.type)
    ? bibtexValue(dateOf(item.accessed), escaping)
    : '';
  if (type !== 'misc') {
    const linked =
      type === 'article' && style.articleAddressNote && notInAnIssue(item);
    return noteOf(style, [linked ? addressLink(item) : '', genre], accessed);
  }
  const version = textOf(item.version);
  const details = [
    group(bibtexValue(textOf(item.number), escaping)),
    writesVersion(type, version, style)
      ? ''
      : group(bibtexValue(versionOf(version), escaping)),
    genre,
  ];
  if (style.misc === 'reference-note') {
    return referenceNote(source, details, accessed);
  }
  const link = style.misc === 'address-note' ? addressLink(item) : '';
  return noteOf(style, [link, ...details], accessed);
}

/**
 * Whether an entry holds the work's version in its `version` field: every
 * entry but an `@misc`, whose version no BibTeX style prints; and for biber an
 * `@misc` too, when its version starts with a digit, as biblatex writes its
 * own word for version before it.
 * @param type - The type the entry is written as.
 * @param version - The version, as CSL JSON holds it.
 * @param style - The style the entry is written for.
 * @returns `true` when the `version` field holds it.
 */
export function writesVersion(
  type: string,
  version: string,
  style: BibtexStyle,
): boolean {
  if (type !== 'misc') return true;
  return style.biber && DIGIT_FIRST.test(version.trim());
}

/**
 * The `month` macro of a date, `jan`… `dec`; a season writes none.
 * @param date - The date, as CSL JSON holds it.
 * @returns The macro; empty when the date names no month.
 */
export function monthOf(date: unknown): string {
  const month = datePartsOf(date)[1];
  return month === undefined ? '' : (MONTHS[month - 1] ?? '');
}

const MONTHS = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
const WEB_TYPES = new Set(['post', 'post-weblog', 'webpage']);
const DIGIT_FIRST = /^\d/u;
const SENTENCE_END = /[!.?]\}*$/u;

// The parts of a note as the style prints what comes before it: sentences
// after a new block, a list after a comma, and a final period after the
// entry's own.
function noteOf(
  style: BibtexStyle,
  parts: readonly string[],
  accessed: string,
): string {
  if (style.noteAfter === 'comma') {
    const read = accessed === '' ? '' : `accessed ${accessed}`;
    return joinedBy(', ', [...parts, read]);
  }
  const note = sentences([...parts, accessedNote(accessed)]);
  return style.noteAfter === 'period' && note !== '' ? withPeriod(note) : note;
}

// The whole reference, for a style whose `@misc` prints its note alone: who
// made the work, its title, where and when it appeared, what it is, and where
// it is read.
function referenceNote(
  source: NoteSource,
  details: readonly string[],
  accessed: string,
): string {
  const { item, escaping } = source;
  const year = String(itemYear(item) ?? '');
  const doi = bareDoi(textOf(item.DOI));
  const url = textOf(item.URL);
  const ownUrl = url === '' || sameDoi(url, doi) ? '' : bibtexAddress(url);
  const reference = sentences([
    bibtexNoteNames(namesOf(item.author), escaping),
    bibtexText(textOf(item.title), escaping),
    joinedBy(', ', [publishedIn(item, escaping), year]),
    ...details,
    readAt(ownUrl, accessed),
    doi === '' ? '' : String.raw`\url{doi:${bibtexAddress(doi)}}`,
  ]);
  return reference === '' ? '' : withPeriod(reference);
}

// Where a work appeared, then who published it where, as bjnano writes a
// publisher: `PubChem`, `EPFL: Lausanne`, `CSD; CCDC: Cambridge`.
function publishedIn(item: CslItem, escaping: LatexTextOptions): string {
  const publisher = joinedBy(': ', [
    bibtexText(textOf(item.publisher), escaping),
    bibtexValue(textOf(item['publisher-place']), escaping),
  ]);
  const container = bibtexText(textOf(item['container-title']), escaping);
  return joinedBy('; ', [container, publisher]);
}

// `\url{…}` of the address a reader is sent to, the DOI's first; empty for a
// work with neither.
function addressLink(item: CslItem): string {
  const address = readAddress(item);
  return address === '' ? '' : String.raw`\url{${bibtexAddress(address)}}`;
}

// `\url{…} (accessed 2024-05-12)`, or the date alone for a work with no
// address of its own.
function readAt(url: string, accessed: string): string {
  if (url === '') return accessedNote(accessed);
  const link = String.raw`\url{${url}}`;
  return accessed === '' ? link : `${link} (accessed ${accessed})`;
}

function accessedNote(accessed: string): string {
  return accessed === '' ? '' : `Accessed ${accessed}`;
}

// `2.1.0` is `Version 2.1.0`; `Revision C.01` says what it is.
function versionOf(version: string): string {
  const value = version.trim();
  return DIGIT_FIRST.test(value) ? `Version ${value}` : value;
}

function group(latex: string): string {
  return latex === '' ? '' : bibtexGroup(latex);
}

// The parts joined as BibTeX's `add.period$` joins them: a period after a part
// unless it ends with one, a question or an exclamation mark, braces aside.
function sentences(parts: readonly string[]): string {
  let text = '';
  for (const part of parts) {
    if (part === '') continue;
    text = text === '' ? part : `${withPeriod(text)} ${part}`;
  }
  return text;
}

function joinedBy(separator: string, parts: readonly string[]): string {
  let text = '';
  for (const part of parts) {
    if (part === '') continue;
    text = text === '' ? part : `${text}${separator}${part}`;
  }
  return text;
}

function withPeriod(text: string): string {
  return SENTENCE_END.test(text) ? text : `${text}.`;
}

// `2024-05-12`, `2024-05` or `2024`, else the date as the work wrote it.
function dateOf(date: unknown): string {
  const parts = datePartsOf(date);
  let written = '';
  for (let index = 0; index < parts.length && index < 3; index++) {
    const part = String(parts[index] ?? '');
    written += index === 0 ? part : `-${part.padStart(2, '0')}`;
  }
  if (written !== '' || typeof date !== 'object' || date === null) {
    return written;
  }
  const { literal, raw } = date as CslDate;
  return textOf(literal) || textOf(raw);
}

// The year, month and day of a CSL date, as far as it gives them.
function datePartsOf(date: unknown): number[] {
  if (typeof date !== 'object' || date === null) return [];
  const ranges = (date as CslDate)['date-parts'];
  const first: unknown = Array.isArray(ranges) ? ranges[0] : undefined;
  if (!Array.isArray(first)) return [];
  const values = first as unknown[];
  const parts: number[] = [];
  for (let index = 0; index < values.length; index++) {
    const part = Number(values[index]);
    if (!Number.isInteger(part) || part <= 0) break;
    parts.push(part);
  }
  return parts;
}

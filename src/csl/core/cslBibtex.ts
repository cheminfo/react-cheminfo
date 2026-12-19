/**
 * The works a document cites as BibTeX entries, written from their CSL JSON
 * without the citation processor: the `.bib` file a LaTeX export ships. Written
 * for a BibTeX style, each entry is what that style prints well; written for
 * none, it is what biber reads.
 */

import type { LatexTextOptions } from '../../latex/core/latexText.ts';

import type { BibtexField } from './bibtexFields.ts';
import {
  bibtexEdition,
  bibtexEntry,
  bibtexList,
  bibtexPages,
} from './bibtexFields.ts';
import { bibtexKeyBase, takenKeys, uniqueBibtexKey } from './bibtexKeys.ts';
import { bibtexNames } from './bibtexNames.ts';
import type { BibtexStyle } from './bibtexStyles.ts';
import { bibtexEntryType, bibtexStyle, itemKind } from './bibtexStyles.ts';
import { bibtexText, bibtexTitle, bibtexValue } from './bibtexText.ts';
import { addressFields } from './cslBibtexAddress.ts';
import { entryNote, monthOf, writesVersion } from './cslBibtexNote.ts';
import type { CslItem } from './cslItems.ts';
import { itemDate, itemYear, namesOf, textOf } from './cslItems.ts';

/** One work, as an entry of a `.bib` file. */
export interface BibtexEntry {
  /** The citation key, unique within one call. */
  key: string;
  /** The entry, `@article{key,\n  author = {…},\n…}`. */
  text: string;
  /** The item it was written from. */
  item: CslItem;
}

/** How works are written as BibTeX entries, and what their text needs. */
export interface CslBibtexOptions extends LatexTextOptions {
  /**
   * Keys already taken, never handed out again; compared in lower case, as
   * BibTeX compares them.
   * @default undefined
   */
  taken?: ReadonlySet<string>;
  /**
   * Write a journal's abbreviation (`container-title-short`) when it has one.
   * @default false
   */
  shortJournal?: boolean;
  /**
   * The BibTeX style the entries are written for, as `\bibliographystyle`
   * names it: `unsrtnat`, `achemso`, `bjnano`… An edition is then written
   * without the word the style prints after it, a number as an ordinal,
   * `2nd ed.` → `2nd`. The styles known here — BibTeX's own, natbib's and
   * those of the journals a LaTeX export names — also get what they would
   * lose: the DOI's address as `url`, in place of the work's own, on an entry
   * type a style prints a URL and no DOI for, and no `url` at all on a
   * published article for naturemag, which prints none; an `@misc`'s address
   * at the start of its note, the DOI's first, for a style printing neither,
   * and that of an `@article` with no volume or pages for a style printing no
   * address on any entry; a note written as a list where the style prints a
   * comma or a space before it; the type of a report with a number for
   * achemso; and for `bjnano`, which prints an `@misc` by its note alone, its
   * whole reference there, a report as an `@misc` and a master's thesis as a
   * `@phdthesis`. Any other style is assumed to print every field of an
   * `@misc`, as elsarticle-num does.
   * Unset, the entries are written for biber: an edition number bare, `2`; an
   * `@misc` with its kind as `type` and a version starting with a digit as
   * `version`; `url` and `doi` with no LaTeX escape.
   * @default undefined
   */
  bibliographyStyle?: string;
}

/**
 * The works as BibTeX entries, each under a key of its own:
 * `smith2020synthesis`, then `smith2020synthesisa` for a second work that
 * would take it. The same works always get the same keys.
 * @param items - The works, in the order they are written.
 * @param options - Keys to avoid, the journal's name, the style, what the text
 * needs.
 * @returns One entry per work, in the same order.
 */
export function cslBibtexEntries(
  items: readonly CslItem[],
  options: CslBibtexOptions = {},
): BibtexEntry[] {
  const {
    taken,
    shortJournal = false,
    bibliographyStyle,
    packages,
    unknown,
  } = options;
  const used = takenKeys(taken);
  const context: EntryContext = {
    shortJournal,
    style: bibtexStyle(bibliographyStyle),
    escaping: { packages, unknown },
  };
  const entries: BibtexEntry[] = [];
  for (const item of items) {
    const key = uniqueBibtexKey(bibtexKeyBase(item), used);
    const type = bibtexEntryType(item, context.style);
    const fields = entryFields(item, type, context);
    entries.push({ key, text: bibtexEntry(type, key, fields), item });
  }
  return entries;
}

/**
 * The works as the text of a `.bib` file, a blank line between two entries.
 * @param items - The works, in the order they are written.
 * @param options - Keys to avoid, the journal's name, the style, what the text
 * needs.
 * @returns The file, ending with a newline; empty for no work.
 */
export function formatCslBibtex(
  items: readonly CslItem[],
  options: CslBibtexOptions = {},
): string {
  let text = '';
  for (const entry of cslBibtexEntries(items, options)) {
    text = text === '' ? entry.text : `${text}\n\n${entry.text}`;
  }
  return text === '' ? '' : `${text}\n`;
}

/** What every entry of one call is written with. */
interface EntryContext {
  shortJournal: boolean;
  style: BibtexStyle;
  escaping: LatexTextOptions;
}

function entryFields(
  item: CslItem,
  type: string,
  context: EntryContext,
): BibtexField[] {
  const { shortJournal, style, escaping } = context;
  const text = (variable: string): string => textOf(item[variable]);
  const plain = (variable: string): string =>
    bibtexValue(text(variable), escaping);
  const misc = type === 'misc';
  // A thesis and a report name their kind in `type`, which a style prints; so
  // does an `@misc` for biber, whose misc driver prints it.
  const typed =
    type.endsWith('thesis') || type === 'techreport' || (misc && style.biber);
  // No style prints the number of an `@misc`, biblatex included: its note does.
  const number = misc
    ? ''
    : bibtexValue(
        text('issue') || text('number') || text('collection-number'),
        escaping,
      );
  const [venue, where, publisher] = venueOf(item, type, shortJournal);
  const issuer = bibtexValue(publisher, escaping);
  const kind = itemKind(item) || reportType(type, number, style);
  return [
    ['author', bibtexNames(namesOf(item.author), escaping, !style.biber)],
    ['editor', bibtexNames(namesOf(item.editor), escaping, !style.biber)],
    ['title', bibtexTitle(text('title'), escaping)],
    [venue, bibtexText(where, escaping)],
    ['series', bibtexText(text('collection-title'), escaping)],
    ['edition', bibtexEdition(text('edition'), style.ordinalEdition, escaping)],
    ['year', String(itemYear(item) ?? '')],
    ['month', monthOf(itemDate(item)), true],
    ['volume', plain('volume')],
    ['number', number],
    ['pages', bibtexPages(text('page'), escaping)],
    ['pagetotal', plain('number-of-pages')],
    [
      'version',
      writesVersion(type, text('version'), style) ? plain('version') : '',
    ],
    [publisherField(type), issuer],
    // achemso prints a report's issuer, and its place, from `organization`.
    ['organization', type === 'techreport' ? issuer : ''],
    ['address', plain('publisher-place')],
    ['type', typed ? bibtexTitle(kind, escaping) : ''],
    ['isbn', bibtexList(item.ISBN, escaping)],
    ['issn', bibtexList(item.ISSN, escaping)],
    ...addressFields(item, type, style),
    ['note', entryNote({ item, type, typed, kind, style, escaping })],
  ];
}

// Where the work appeared, under the field its entry type reads it from, and
// its publisher; a work that appeared nowhere else is published by it.
function venueOf(
  item: CslItem,
  type: string,
  shortJournal: boolean,
): [field: string, venue: string, publisher: string] {
  const container = textOf(item['container-title']);
  const publisher = textOf(item.publisher);
  if (type === 'article') {
    const short =
      textOf(item['container-title-short']) || textOf(item.journalAbbreviation);
    const journal = shortJournal ? short || container : container || short;
    return ['journal', journal, publisher];
  }
  if (type === 'incollection' || type === 'inproceedings') {
    return ['booktitle', container, publisher];
  }
  if (type !== 'misc') return ['', '', publisher];
  return container === ''
    ? ['howpublished', publisher, '']
    : ['howpublished', container, publisher];
}

function publisherField(type: string): string {
  if (type === 'techreport') return 'institution';
  return type.endsWith('thesis') ? 'school' : 'publisher';
}

// The kind of a report with a number, for a style printing that number only
// after a type: achemso.
function reportType(type: string, number: string, style: BibtexStyle): string {
  if (type !== 'techreport' || number === '') return '';
  return style.reportType ?? '';
}

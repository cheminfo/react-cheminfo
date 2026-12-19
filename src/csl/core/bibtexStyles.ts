/**
 * The entry type a work is written as, and what the BibTeX styles a LaTeX
 * export names do with the entries of a `.bib`, as far as the entries written
 * for them must differ. Each style was read in its own source: which entry
 * types it prints, which of them it prints a URL for and no DOI, which fields
 * its `@misc` prints, and what it prints before a note.
 */

import type { CslItem } from './cslItems.ts';
import { textOf } from './cslItems.ts';

/** How the entries written for one BibTeX style differ. */
export interface BibtexStyle {
  /**
   * Whether the `.bib` is read by biber for biblatex, which prints the
   * version and the type of an `@misc`, and reads `url` and `doi` as they are
   * written.
   */
  biber: boolean;
  /** The entry type written in place of each one the style cannot print. */
  entryTypes: Readonly<Record<string, string>>;
  /**
   * The entry types the style prints a URL for and no DOI, each then given
   * its DOI's address as `url`: every type (`all`), or those listed.
   */
  doiUrlTypes: ReadonlySet<string> | 'all';
  /**
   * Whether an `@article` with a volume or pages is given its DOI's address
   * too, when its type is; when not, it gets no `url` at all, the work's own
   * included: Nature prints a published article with no address.
   */
  doiUrlOnPublished: boolean;
  /**
   * Whether an `@article` with neither a volume nor pages opens its note with
   * its address, the DOI's first, as an `address-note` `@misc` does: for a
   * style printing no `url` and no `doi` on any entry. REVTeX's styles print
   * the DOI of such an article themselves.
   */
  articleAddressNote: boolean;
  /**
   * What an `@misc` entry adds for a style printing too little of it: nothing
   * (`fields`); its address at the start of its note, the DOI's first, for a
   * style printing neither a URL nor a DOI (`address-note`); or its whole
   * reference as its note, for a style printing nothing else
   * (`reference-note`).
   */
  misc: 'address-note' | 'fields' | 'reference-note';
  /**
   * What the style prints before a note: a new block, after which it may give
   * the note a capital itself (`block`), the note then written in sentences; a
   * comma, or a space (`comma`), the note then a list, `accessed 2024-05-12`
   * in lower case; or the entry's own final period (`period`), the note then
   * ending with its own.
   */
  noteAfter: 'block' | 'comma' | 'period';
  /** Whether an edition number is written as an ordinal, `7th`. */
  ordinalEdition: boolean;
  /**
   * The `type` of a report that has a number and no kind of its own, for a
   * style printing that number only after a type.
   * @default undefined — no type is written for it
   */
  reportType?: string;
}

/**
 * How the entries written for a style differ.
 * @param name - The style, as `\bibliographystyle` names it; undefined for a
 * `.bib` written for biber.
 * @returns What the entries do for it. A style not known here is assumed to
 * print every field of an `@misc`, as elsarticle-num does; an edition number
 * is still written as an ordinal.
 */
export function bibtexStyle(name: string | undefined): BibtexStyle {
  if (name === undefined) return BIBER;
  const known = STYLES.get(name);
  return known === undefined ? BIBTEX : { ...BIBTEX, ...known };
}

/**
 * The entry type a work is written as: the one its CSL type maps to, then the
 * one the style prints it as.
 * @param item - The work.
 * @param style - The style, from {@link bibtexStyle}.
 * @returns `article`, `book`, `misc`…
 */
export function bibtexEntryType(item: CslItem, style: BibtexStyle): string {
  let type = ENTRY_TYPES.get(item.type) ?? 'misc';
  if (item.type === 'thesis' || item.type === 'dissertation') {
    const degree = textOf(item.genre) || textOf(item.degree);
    type = MASTER.test(degree) ? 'mastersthesis' : 'phdthesis';
  } else if (item.type.startsWith('entry-')) {
    type = 'incollection';
  }
  return style.entryTypes[type] ?? type;
}

/**
 * The kind of work a thesis, a report or a preprint is, as its entry's `type`
 * names it: its genre, else the subtype doi.org gives a work posted ahead of
 * review (`preprint` → `Preprint`, `working_paper` → `Working paper`). The
 * degree doi.org gives a dissertation is not a kind: a style names a thesis
 * better than `Master of Science` does.
 * @param item - The work.
 * @returns The kind; empty when the work names none.
 */
export function itemKind(item: CslItem): string {
  const genre = textOf(item.genre).trim();
  if (genre !== '' || item.type !== 'posted-content') return genre;
  // Crossref's `other` names no kind.
  const subtype = textOf(item.subtype).trim().replaceAll('_', ' ');
  if (subtype === '' || subtype === 'other') return '';
  return `${subtype.charAt(0).toUpperCase()}${subtype.slice(1)}`;
}

// biblatex prints an edition that is a number as an ordinal before its own
// word, and any other as it is written; its misc driver prints the type and
// the version, never the number; biber reads `url` and `doi` with no LaTeX.
const BIBER: BibtexStyle = {
  biber: true,
  entryTypes: {},
  doiUrlTypes: new Set<string>(),
  doiUrlOnPublished: true,
  articleAddressNote: false,
  misc: 'fields',
  noteAfter: 'block',
  ordinalEdition: false,
};

// A BibTeX style prints its own word after an edition, and reads the digits
// of an edition back to make its own ordinal.
const BIBTEX: BibtexStyle = {
  biber: false,
  entryTypes: {},
  doiUrlTypes: new Set<string>(),
  doiUrlOnPublished: true,
  articleAddressNote: false,
  misc: 'fields',
  noteAfter: 'block',
  ordinalEdition: true,
};

// An `@misc` prints neither `url` nor `doi`, or only as a link on the title.
const ADDRESS_NOTE: Partial<BibtexStyle> = { misc: 'address-note' };
// No entry type prints `url` or `doi`: an `@article` not yet in an issue is
// found by its note too.
const NO_ADDRESS: Partial<BibtexStyle> = {
  ...ADDRESS_NOTE,
  articleAddressNote: true,
};
// REVTeX: as ADDRESS_NOTE, and every type prints its note after a comma.
const ADDRESS_NOTE_LIST: Partial<BibtexStyle> = {
  ...ADDRESS_NOTE,
  noteAfter: 'comma',
};
// natbib prints `url` and no `doi` on an `@misc`, a thesis and a report.
const NATBIB: Partial<BibtexStyle> = {
  doiUrlTypes: new Set(['mastersthesis', 'misc', 'phdthesis', 'techreport']),
};
// No entry type prints `doi`, every one prints `url`.
const URL_ONLY: Partial<BibtexStyle> = { doiUrlTypes: 'all' };
// As URL_ONLY, and the note follows a comma (IEEEtran) or a space
// (iopart-num), its first letter lowered by the style.
const URL_ONLY_LIST: Partial<BibtexStyle> = {
  ...URL_ONLY,
  noteAfter: 'comma',
};
// An `@misc` prints `url` and no `doi`, then a comma and the note as written.
const MISC_URL: Partial<BibtexStyle> = {
  doiUrlTypes: new Set(['misc']),
  noteAfter: 'comma',
};

const STYLES = new Map<string, Partial<BibtexStyle>>([
  // Every type prints its note as written, after the entry's final period,
  // and an `@misc` prints nothing else. `@mastersthesis` and `@techreport`
  // are not printed, where `@phdthesis` prints its `type`.
  [
    'bjnano',
    {
      entryTypes: { mastersthesis: 'phdthesis', techreport: 'misc' },
      misc: 'reference-note',
      noteAfter: 'period',
    },
  ],
  // A report's number is printed only after its type.
  ['achemso', { ...MISC_URL, reportType: 'Technical report' }],
  ['angew', MISC_URL],
  ['rsc', MISC_URL],
  ['IEEEtran', URL_ONLY_LIST],
  ['iopart-num', URL_ONLY_LIST],
  // A published article is printed with no address at all.
  ['naturemag', { ...URL_ONLY, doiUrlOnPublished: false }],
  ['abbrvnat', NATBIB],
  ['plainnat', NATBIB],
  ['unsrtnat', NATBIB],
  // The note follows a comma.
  ['amsplain', { ...NO_ADDRESS, noteAfter: 'comma' }],
  ['aipnum4-2', ADDRESS_NOTE_LIST],
  ['apsrev4-2', ADDRESS_NOTE_LIST],
  ['abbrv', NO_ADDRESS],
  ['acm', NO_ADDRESS],
  ['alpha', NO_ADDRESS],
  ['apalike', NO_ADDRESS],
  ['ieeetr', NO_ADDRESS],
  ['plain', NO_ADDRESS],
  ['siam', NO_ADDRESS],
  ['unsrt', NO_ADDRESS],
  // Prints every field an `@misc` is written with: `url`, and the DOI through
  // urlbst; the note follows a comma.
  ['elsarticle-num', { noteAfter: 'comma' }],
]);

const ENTRY_TYPES = new Map([
  ['article-journal', 'article'],
  ['article-magazine', 'article'],
  ['article-newspaper', 'article'],
  ['book', 'book'],
  ['chapter', 'incollection'],
  ['paper-conference', 'inproceedings'],
  ['report', 'techreport'],
  // doi.org answers with Crossref's names for the same kinds of work.
  ['journal-article', 'article'],
  ['proceedings-article', 'inproceedings'],
  ['book-chapter', 'incollection'],
  ['book-part', 'incollection'],
  ['book-section', 'incollection'],
  ['reference-entry', 'incollection'],
  ['edited-book', 'book'],
  ['monograph', 'book'],
  ['reference-book', 'book'],
]);

// A master's thesis or degree, `Master of Science`, `MSc`.
const MASTER = /master|\bm\.?sc\b/iu;

/**
 * The addresses of a `.bib` entry, its `doi` and its `url`, as the style it is
 * written for prints them: the DOI's address as the URL for a style printing a
 * URL and no DOI, and for biber both as they are written.
 */

import type { BibtexField } from './bibtexFields.ts';
import { bibtexAddress } from './bibtexFields.ts';
import type { BibtexStyle } from './bibtexStyles.ts';
import type { CslItem } from './cslItems.ts';
import { textOf } from './cslItems.ts';

/**
 * The `doi` and `url` fields of an entry. The DOI's own address says nothing
 * the `doi` field does not, and is left out; but for an entry type the style
 * prints a URL and no DOI for, the URL is the DOI's address, in place of the
 * work's own, which is kept only for a work with no DOI, and an article in an
 * issue, under a style printing no address for one, gets none, whatever its
 * source carries. For biber, both are written as they are, but for what would
 * break the entry.
 * @param item - The work.
 * @param type - The type its entry is written as.
 * @param style - The style it is written for.
 * @returns The two fields, empty when the work has no such address.
 */
export function addressFields(
  item: CslItem,
  type: string,
  style: BibtexStyle,
): BibtexField[] {
  const doi = bareDoi(textOf(item.DOI));
  const written = style.biber ? biberAddress : bibtexAddress;
  return [
    ['doi', written(doi)],
    ['url', written(urlOf(item, type, style, doi))],
  ];
}

/**
 * The address a reader is sent to where only one is printed: the DOI's, which
 * lasts, else the work's own.
 * @param item - The work.
 * @returns The address; empty for a work with neither.
 */
export function readAddress(item: CslItem): string {
  return doiAddress(bareDoi(textOf(item.DOI))) || textOf(item.URL).trim();
}

/**
 * Whether a work has neither a volume nor pages: an article published online
 * and not yet in an issue, which only its address finds.
 * @param item - The work.
 * @returns `true` when both are empty.
 */
export function notInAnIssue(item: CslItem): boolean {
  return textOf(item.volume).trim() === '' && textOf(item.page).trim() === '';
}

/**
 * A DOI alone, `10.1021/ci300563h`, whatever resolver or `doi:` prefix it was
 * written with.
 * @param doi - The DOI, or an address resolving it.
 * @returns The DOI.
 */
export function bareDoi(doi: string): string {
  return doi.trim().replace(DOI_PREFIX, '');
}

/**
 * The address resolving a DOI, `https://doi.org/10.1021/ci300563h`. What would
 * change how the address is read is percent-encoded, as the DOI Handbook asks:
 * `%`, `#`, `?`, `"` and white space. A SICI DOI ending `…3.0.co;2-#` is then
 * resolved by `…3.0.co;2-%23`, never cut at its `#`.
 * @param doi - The DOI alone.
 * @returns The address; empty for no DOI.
 */
export function doiAddress(doi: string): string {
  if (doi === '') return '';
  const path = doi.replaceAll(DOI_URL_SPECIALS, (character) =>
    encodeURIComponent(character),
  );
  return `https://doi.org/${path}`;
}

/**
 * Whether an address is the DOI's own, which says nothing the DOI does not: a
 * resolver's, `https://doi.org/10.1021/ci300563h`, or one whose path ends with
 * the DOI, as a repository registers it (`https://zenodo.org/doi/10.5281/…`,
 * `https://datadryad.org/dataset/doi:10.5061/…`) and a publisher keys a page
 * by it (`https://pubs.acs.org/doi/10.1021/ci300563h`).
 * @param url - The address.
 * @param doi - The DOI alone.
 * @returns `true` when the address resolves that DOI.
 */
export function sameDoi(url: string, doi: string): boolean {
  if (doi === '') return false;
  const wanted = doi.toLowerCase();
  if (bareDoi(url).toLowerCase() === wanted) return true;
  const path = addressPath(url);
  return path.endsWith(`/${wanted}`) || path.endsWith(`/doi:${wanted}`);
}

const DOI_PREFIX = /^(?:https?:\/\/(?:dx\.|www\.)?doi\.org\/|doi:\s*)/iu;
// `%` opens an escape, `#` a fragment and `?` a query; a quote and white space
// cannot stand in an address at all.
const DOI_URL_SPECIALS = /[\s"#%?]/gu;
const TRAILING_SLASHES = /\/+$/u;
// A brace, a backslash, white space, which BibTeX would squeeze, and a control.
const BIBER_SPECIALS = /[\s\p{Cc}\\{}]/gu;

// The address an entry's `url` holds: the work's own unless it is the DOI's;
// for a type the style prints a URL and no DOI for, the DOI's first, and none
// for an article in an issue under a style printing no address for one.
function urlOf(
  item: CslItem,
  type: string,
  style: BibtexStyle,
  doi: string,
): string {
  const { doiUrlTypes, doiUrlOnPublished } = style;
  if (doiUrlTypes !== 'all' && !doiUrlTypes.has(type)) {
    const url = textOf(item.URL).trim();
    return sameDoi(url, doi) ? '' : url;
  }
  if (type === 'article' && !doiUrlOnPublished && !notInAnIssue(item)) {
    return '';
  }
  return readAddress(item);
}

// The path of an address, percent-decoded where it can be, in lower case and
// without a final slash; empty for text that is no address.
function addressPath(url: string): string {
  let path = '';
  try {
    path = new URL(url.trim()).pathname;
    path = decodeURIComponent(path);
  } catch {
    // Text that is no address has no path, and a `%` opening no escape leaves
    // the path as it was read.
  }
  return path.replace(TRAILING_SLASHES, '').toLowerCase();
}

// biber reads `url` and `doi` with no LaTeX, and URI-escapes `url` itself, so
// `%`, `#` and every letter stay as they are, and only what would break the
// entry is percent-encoded.
function biberAddress(address: string): string {
  return address
    .trim()
    .replaceAll(BIBER_SPECIALS, (character) => encodeURIComponent(character));
}

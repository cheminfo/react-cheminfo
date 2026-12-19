/**
 * A reference of the family as the BibTeX entry its Cite menu copies and
 * saves, written by the library's one BibTeX writer.
 */

import type { BibtexField } from '../../csl/core/bibtexFields.ts';
import {
  bibtexAddress,
  bibtexEntry,
  bibtexPages,
} from '../../csl/core/bibtexFields.ts';
import { bibtexNames } from '../../csl/core/bibtexNames.ts';
import { bibtexTitle, bibtexValue } from '../../csl/core/bibtexText.ts';
import { referenceToCsl } from '../../csl/core/referenceItem.ts';

import type {
  ArticleReference,
  DatasetReference,
  Reference,
} from './reference.ts';
import { doiUrl, pageRange } from './reference.ts';

/**
 * A reference as a BibTeX entry: an article as an `@article`, a dataset as
 * the `@misc` every style knows.
 * @param reference - Reference to write.
 * @returns The entry, from `@type{key,` to its closing brace.
 */
export function formatBibTeX(reference: Reference): string {
  const key = bibTeXKey(reference);
  return reference.kind === 'dataset'
    ? bibtexEntry('misc', key, datasetBibTeXFields(reference))
    : bibtexEntry('article', key, articleBibTeXFields(reference));
}

/**
 * The key a reference is cited by, which also names its saved file: the ASCII
 * letters of its first author's family name, then its year, `Vanderveen2015`.
 * @param reference - Reference to name.
 * @returns The key.
 */
export function bibTeXKey(reference: Reference): string {
  const first = reference.authors[0];
  const family = first === undefined ? 'reference' : first.family;
  return `${family.replaceAll(/[^a-zA-Z]/g, '')}${reference.year}`;
}

function articleBibTeXFields(reference: ArticleReference): BibtexField[] {
  const { title, journal, year, volume, issue, publisher, doi } = reference;
  return [
    ['author', bibtexNames(referenceToCsl(reference).author ?? [])],
    ['title', bibtexTitle(title)],
    ['journal', bibtexValue(journal)],
    ['year', String(year)],
    ['volume', bibtexValue(volume)],
    ['number', bibtexValue(issue ?? '')],
    ['pages', bibtexPages(pageRange(reference, '--'))],
    ['publisher', bibtexValue(publisher)],
    ['doi', bibtexAddress(doi)],
    ['url', bibtexAddress(doiUrl(reference))],
  ];
}

/**
 * A dataset as the `@misc` entry every BibTeX style knows, its repository
 * standing as the publisher.
 * @param reference - Dataset to write.
 * @returns The fields of the entry.
 */
function datasetBibTeXFields(reference: DatasetReference): BibtexField[] {
  const { title, repository, year, version, doi } = reference;
  return [
    ['author', bibtexNames(referenceToCsl(reference).author ?? [])],
    ['title', bibtexTitle(title)],
    ['howpublished', bibtexValue(repository)],
    ['year', String(year)],
    ['version', bibtexValue(version ?? '')],
    ['publisher', bibtexValue(repository)],
    ['doi', bibtexAddress(doi)],
    ['url', bibtexAddress(doiUrl(reference))],
  ];
}

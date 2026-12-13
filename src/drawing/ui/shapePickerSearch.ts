/**
 * Which entries of the shape menu a search leaves: those whose name or other
 * words, in the page's language or in English, carry what was typed. English
 * is always searched too, so an English word finds its shape on a page in any
 * language.
 */

import type { ChromeKey } from '../../i18n/core/chromeCatalog.ts';
import type { Translate } from '../../i18n/core/index.ts';
import { matchesNeedle } from '../../panel/core/textFilter.ts';
import type { ShapePickerId, ShapeSection } from '../core/shapeCatalog.ts';
import { SHAPE_SECTIONS } from '../core/shapeCatalog.ts';

import { SHAPE_KEYWORD_KEYS, SHAPE_NAME_KEYS } from './shapeNames.ts';

/** The words an entry of the shape menu is found by. */
export type ShapeWords = (id: ShapePickerId) => readonly string[];

/**
 * The sections of the shape menu a search leaves, in the catalogue's order.
 * @param needle - What was typed, through `filterNeedle`; empty leaves all.
 * @param words - The words an entry is found by.
 * @param omit - Entries the site does not offer.
 * @returns Each section holding a match, with its matching entries; a
 * section left empty is dropped.
 */
export function shapeSectionsMatching(
  needle: string,
  words: ShapeWords,
  omit: readonly ShapePickerId[] = [],
): ShapeSection[] {
  const result: ShapeSection[] = [];
  for (const section of SHAPE_SECTIONS) {
    const entries: ShapePickerId[] = [];
    for (const id of section.entries) {
      if (omit.includes(id)) continue;
      if (matchesNeedle(needle, ...words(id))) entries.push(id);
    }
    if (entries.length > 0) result.push({ id: section.id, entries });
  }
  return result;
}

/**
 * The words an entry of the shape menu is found by: its name and its other
 * words in the page's language, then the same two in English.
 * @param t - The chrome's formatter, in the page's language.
 * @param english - The chrome's formatter, in English.
 * @returns The words of each entry.
 */
export function shapeWords(
  t: Translate<ChromeKey>,
  english: Translate<ChromeKey>,
): ShapeWords {
  return (id) => [
    t(SHAPE_NAME_KEYS[id]),
    t(SHAPE_KEYWORD_KEYS[id]),
    english(SHAPE_NAME_KEYS[id]),
    english(SHAPE_KEYWORD_KEYS[id]),
  ];
}

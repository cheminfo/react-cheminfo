/**
 * The language of the page for what is said outside React: the one the served
 * page, or the last in-app move, names on its root element.
 */

import type { Language } from './languages.ts';
import { DEFAULT_LANGUAGE, isLanguage } from './languages.ts';

/**
 * The language the page names.
 * @returns The language, English when the page names none the family speaks.
 */
export function pageLanguage(): Language {
  const page = globalThis.document as Document | undefined;
  const named = page?.documentElement.lang ?? '';
  return isLanguage(named) ? named : DEFAULT_LANGUAGE;
}

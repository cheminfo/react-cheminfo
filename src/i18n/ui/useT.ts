import type { ChromeKey } from '../core/chromeCatalog.ts';
import { CHROME_CATALOG } from '../core/chromeCatalog.ts';
import type { Language, Translate } from '../core/index.ts';
import { catalogTranslate } from '../core/index.ts';
import type { MessageCatalog } from '../core/messageCatalog.ts';

import { useLanguage, useMessagesVersion } from './useLanguage.ts';

// The formatter's own shape belongs to the catalog, not to the hook, and a site
// reads it from either entry point.
export type { Translate } from '../core/index.ts';

/**
 * The formatter of a catalog's text, in the language the page is written in.
 *
 * It is meant to be called while rendering, never kept in a module constant:
 * the language and a translator's edits both change under the page, and only a
 * render picks them up. While neither changes, every render and every
 * component gets the same function, so a memo keyed on it holds.
 * @param catalog - The catalog to read, typed by its English keys.
 * @returns See {@link Translate}.
 */
export function useT<TKey extends string>(
  catalog: MessageCatalog<TKey>,
): Translate<TKey> {
  const language = useLanguage();
  const version = useMessagesVersion();
  catalog.prefetch(language);
  return translatorOf(catalog, language, version);
}

/**
 * The formatter of this library's own text — the header, the Tools menu, the
 * share dialog, the About page.
 *
 * A site reads it for a word it shows beside the chrome's own, so `Share` and
 * `Cite` are written the same way everywhere.
 * @returns `t(key, values)`, typed by the chrome's English catalog.
 */
export function useChromeT(): Translate<ChromeKey> {
  return useT(CHROME_CATALOG);
}

/** The formatter last built for a catalog in a language, and at which version. */
interface KeptTranslator {
  version: number;
  translate: Translate<string>;
}

const translators = new WeakMap<object, Map<Language, KeptTranslator>>();

function translatorOf<TKey extends string>(
  catalog: MessageCatalog<TKey>,
  language: Language,
  version: number,
): Translate<TKey> {
  let byLanguage = translators.get(catalog);
  if (byLanguage === undefined) {
    byLanguage = new Map();
    translators.set(catalog, byLanguage);
  }
  const kept = byLanguage.get(language);
  if (kept?.version === version) return kept.translate;
  const translate = catalogTranslate(catalog, language);
  byLanguage.set(language, { version, translate });
  return translate;
}

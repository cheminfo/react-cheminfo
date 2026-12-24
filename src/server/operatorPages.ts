import { DEFAULT_LANGUAGE, LANGUAGES } from '../i18n/core/languages.ts';
import { readLanguagePath } from '../language/core/languagePath.ts';

import { resolveAddress } from './siteFiles.ts';

/** The pages only a server has, and the routes they read. */
export interface OperatorPages {
  /** Where the operator's routes are, from the site's own root. */
  api: string;
  /** The first segments of the pages' addresses, e.g. `['system']`. */
  pages: readonly string[];
}

/**
 * The file that answers an operator's page, `/system/logs` or `/fr/system`:
 * the home page, in the language of the address.
 * @param files - The files of the site.
 * @param pathname - The address, without its query.
 * @param pages - The first segments of the operator's pages.
 * @returns The file, or `undefined` for any other address.
 */
export function resolveOperatorPage(
  files: ReadonlySet<string>,
  pathname: string,
  pages: readonly string[],
): string | undefined {
  const { language, path } = readLanguagePath(pathname, LANGUAGES);
  const [, segment = ''] = path.split('/');
  if (!pages.includes(segment)) return undefined;
  if (language === DEFAULT_LANGUAGE) return resolveAddress(files, '/');
  return (
    resolveAddress(files, `/${language}/`) ??
    resolveAddress(files, `/${language}`)
  );
}

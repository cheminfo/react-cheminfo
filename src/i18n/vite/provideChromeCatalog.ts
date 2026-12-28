/**
 * The chrome's own words, in every language, for code that runs in Node.
 *
 * A page fetches one language when a visitor asks for it, through loaders
 * written without `with { type: 'json' }`: the dev server serves a JSON file as
 * a JavaScript module, and a browser refuses a chunk it was promised JSON for.
 * Node refuses the opposite. An `import()` of a JSON module that carries no
 * attribute throws there, and the catalog reads a failed fetch as a language it
 * does not have, so a build that awaited `CHROME_CATALOG.load` wrote the page of
 * every language in English with nothing failing. `readFileSync` has no
 * attribute to carry.
 */

import { resolve } from 'node:path';

import { CHROME_CATALOG, DEFAULT_LANGUAGE, LANGUAGES } from '../core/index.ts';

import { readLocaleCatalog } from './localeCatalog.ts';

/** The package's own folder, beside `lib` and `src`, whichever one this is. */
const PACKAGE_ROOT = resolve(import.meta.dirname, '../../..');

let provided = false;

/**
 * Put the chrome's words, in every language the library ships, in memory.
 *
 * Call it before anything in Node reads the chrome in a language other than
 * English: a prerender, a page for an unknown address, a tool answering in the
 * language it was asked in. The files are read once; a second call costs
 * nothing.
 */
export function provideChromeCatalog(): void {
  if (provided) return;
  const read = readLocaleCatalog(CHROME_CATALOG.source, {
    root: PACKAGE_ROOT,
  });
  for (const language of LANGUAGES) {
    if (language === DEFAULT_LANGUAGE) continue;
    CHROME_CATALOG.provide(language, read.messages(language));
  }
  provided = true;
}

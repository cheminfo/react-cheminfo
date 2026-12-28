import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { expect, test } from 'vitest';

const SOURCE = join(import.meta.dirname, '../../..');
const CATALOG = pathToFileURL(join(SOURCE, 'i18n/core/chromeCatalog.ts')).href;
const PROVIDE = pathToFileURL(
  join(SOURCE, 'i18n/vite/provideChromeCatalog.ts'),
).href;

/**
 * The chrome's words as plain Node reads them, which is not how vitest does:
 * vitest transforms a JSON import, and Node refuses one that carries no
 * attribute, as the page's loaders carry none.
 * @returns The same key in every language, once the catalog is provided.
 */
function chromeWordsInNode(): unknown {
  const script = `
    const { CHROME_CATALOG } = await import(${JSON.stringify(CATALOG)});
    const { provideChromeCatalog } = await import(${JSON.stringify(PROVIDE)});
    provideChromeCatalog();
    provideChromeCatalog();
    const words = {};
    for (const language of ['en', 'fr', 'de', 'es', 'it']) {
      words[language] = CHROME_CATALOG.translate('ecosystem.otherTools', language);
    }
    console.log(JSON.stringify(words));
  `;
  const output = execFileSync(
    process.execPath,
    ['--input-type=module', '-e', script],
    { encoding: 'utf8' },
  );
  return JSON.parse(output);
}

test('a build in Node reads the chrome in the language of each page it writes', () => {
  expect(chromeWordsInNode()).toStrictEqual({
    en: 'Our other tools',
    fr: 'Nos autres outils',
    de: 'Unsere weiteren Werkzeuge',
    es: 'Nuestras otras herramientas',
    it: 'I nostri altri strumenti',
  });
});

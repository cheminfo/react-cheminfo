import { expect, test } from 'vitest';

import { CHROME_CATALOG } from '../../../i18n/core/chromeCatalog.ts';
import { catalogTranslate } from '../../../i18n/core/index.ts';
import { filterNeedle } from '../../../panel/core/textFilter.ts';
import { SHAPE_SECTIONS } from '../../core/shapeCatalog.ts';
import { shapeSectionsMatching, shapeWords } from '../shapePickerSearch.ts';

const ENGLISH = catalogTranslate(CHROME_CATALOG, 'en');
const WORDS = shapeWords(ENGLISH, ENGLISH);

test('an empty search leaves every section, less the entries a site omits', () => {
  expect(shapeSectionsMatching('', WORDS)).toStrictEqual(SHAPE_SECTIONS);
  expect(
    shapeSectionsMatching('', WORDS, ['line', 'polyline', 'curve', 'polygon']),
  ).toStrictEqual(SHAPE_SECTIONS.slice(1));
  expect(
    shapeSectionsMatching(filterNeedle('callout'), WORDS, ['rounded-callout']),
  ).toStrictEqual([
    { id: 'callouts', entries: ['rectangle-callout', 'oval-callout'] },
  ]);
});

test('a search keeps the catalogue order, and drops the sections left empty', () => {
  expect(shapeSectionsMatching(filterNeedle(' Star '), WORDS)).toStrictEqual([
    { id: 'basic', entries: ['star'] },
  ]);
  expect(shapeSectionsMatching('arrow', WORDS)).toStrictEqual([
    {
      id: 'arrows',
      entries: ['block-arrow', 'double-arrow', 'chevron', 'pentagon-arrow'],
    },
  ]);
  expect(shapeSectionsMatching('rectangle', WORDS)).toStrictEqual([
    { id: 'basic', entries: ['rectangle', 'rounded-rectangle'] },
    { id: 'callouts', entries: ['rectangle-callout'] },
  ]);
  // A shape is found by its other words too: a database is a cylinder.
  expect(shapeSectionsMatching('database', WORDS)).toStrictEqual([
    { id: 'basic', entries: ['cylinder'] },
  ]);
  expect(shapeSectionsMatching('zzz', WORDS)).toStrictEqual([]);
});

test('a French word and its English word find the same entry', async () => {
  await CHROME_CATALOG.load('fr');
  const words = shapeWords(catalogTranslate(CHROME_CATALOG, 'fr'), ENGLISH);
  const star = [{ id: 'basic', entries: ['star'] }];

  expect(shapeSectionsMatching(filterNeedle('Étoile'), words)).toStrictEqual(
    star,
  );
  expect(shapeSectionsMatching('star', words)).toStrictEqual(star);
  expect(shapeSectionsMatching('flèche', words)).toStrictEqual([
    {
      id: 'arrows',
      entries: ['block-arrow', 'double-arrow', 'chevron', 'pentagon-arrow'],
    },
  ]);
});

import { expect, test } from 'vitest';

import { cslBibtexEntries } from '../cslBibtex.ts';
import type { CslItem } from '../cslItems.ts';

test('a key taken, or written twice, is followed by a letter', () => {
  const amides: CslItem = {
    id: 'amides',
    type: 'article-journal',
    title: 'Synthesis of amides',
    author: [{ family: 'Goßmann', given: 'Anna' }],
    issued: { 'date-parts': [[2020]] },
  };
  const esters: CslItem = { ...amides, id: 'esters', title: 'Synthesis' };
  const total: CslItem = {
    id: 'total',
    type: 'article-journal',
    title: 'The synthèse totale',
    author: [{ family: 'Éluard', given: 'Paul' }],
    issued: { 'date-parts': [[2021]] },
  };
  const again: CslItem = { ...total, id: 'again' };
  const items = [amides, esters, total, again];
  const taken = new Set(['Eluard2021Synthese']);
  const keys: string[] = [];
  for (const entry of cslBibtexEntries(items, { taken })) {
    keys.push(entry.key);
  }
  const repeated: string[] = [];
  for (const entry of cslBibtexEntries(items, { taken })) {
    repeated.push(entry.key);
  }

  expect(keys).toStrictEqual([
    'gossmann2020synthesis',
    'gossmann2020synthesisa',
    'eluard2021synthesea',
    'eluard2021syntheseb',
  ]);
  expect(repeated).toStrictEqual(keys);
  expect(taken).toStrictEqual(new Set(['Eluard2021Synthese']));
});

test('past z, the letters that follow a key go on as aa, ab', () => {
  const items: CslItem[] = [];
  for (let index = 0; index < 29; index++) {
    items.push({ id: String(index), type: 'book', title: 'Spectra' });
  }
  const keys: string[] = [];
  for (const entry of cslBibtexEntries(items)) {
    keys.push(entry.key);
  }

  expect(keys.slice(0, 2)).toStrictEqual(['spectra', 'spectraa']);
  expect(keys.slice(25)).toStrictEqual([
    'spectray',
    'spectraz',
    'spectraaa',
    'spectraab',
  ]);
});

test('a key reads a title as its field does: a < opening no tag is text', () => {
  const items: CslItem[] = [
    { id: 'order', type: 'book', title: 'A<B and B>C orderings' },
    { id: 'italic', type: 'book', title: '<i>Escherichia</i> coli' },
  ];
  const keys: string[] = [];
  for (const entry of cslBibtexEntries(items)) {
    keys.push(entry.key);
  }

  expect(keys).toStrictEqual(['ab', 'escherichia']);
});

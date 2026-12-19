import { expect, test } from 'vitest';

import { cslBibtexEntries, formatCslBibtex } from '../cslBibtex.ts';
import type { CslItem } from '../cslItems.ts';
import { readCslText } from '../cslItems.ts';

import { ZOTERO_COPY } from './zoteroCopy.ts';

const [chemcalc, nmrium] = readCslText(ZOTERO_COPY) as [CslItem, CslItem];

test('a Zotero copy is written as entries keyed on author, year and title', () => {
  expect(cslBibtexEntries([chemcalc, nmrium])).toStrictEqual([
    {
      key: 'patiny2013chemcalc',
      text: `@article{patiny2013chemcalc,
  author = {Patiny, Luc and Borel, Alain},
  title = {{ChemCalc}: {A} {Building} {Block} for {Tomorrow's} {Chemical} {Infrastructure}},
  journal = {Journal of Chemical Information and Modeling},
  year = {2013},
  month = may,
  volume = {53},
  number = {5},
  pages = {1223--1228},
  issn = {1549-9596},
  doi = {10.1021/ci300563h},
}`,
      item: chemcalc,
    },
    {
      key: 'patiny2024nmrium',
      text: `@article{patiny2024nmrium,
  author = {Patiny, Luc and Musallam, Hamed and Bolaños, Alejandro and Zasso, Michaël and Wist, Julien and Karayilan, Metin and Ziegler, Eva and Liermann, Johannes C. and Schlörer, Nils E.},
  title = {{NMRium}: {Teaching} nuclear magnetic resonance spectra interpretation in an online platform},
  journal = {Beilstein Journal of Organic Chemistry},
  year = {2024},
  month = jan,
  volume = {20},
  pages = {25--31},
  doi = {10.3762/bjoc.20.4},
}`,
      item: nmrium,
    },
  ]);
});

test('a journal is named by its abbreviation when asked to', () => {
  const entries = cslBibtexEntries([chemcalc, nmrium], { shortJournal: true });

  expect(entries[0]?.text).toContain('journal = {J. Chem. Inf. Model.},');
  expect(entries[1]?.text).toContain('journal = {Beilstein J. Org. Chem.},');
});

test('every CSL and Crossref type is written as an entry type BibTeX styles know', () => {
  const types = [
    'article-journal',
    'article-magazine',
    'article-newspaper',
    'book',
    'chapter',
    'entry-encyclopedia',
    'paper-conference',
    'thesis',
    'report',
    'article',
    'webpage',
    'dataset',
    'software',
    'patent',
    'journal-article',
    'proceedings-article',
    'book-chapter',
    'book-part',
    'book-section',
    'reference-entry',
    'monograph',
    'edited-book',
    'reference-book',
    'dissertation',
    'posted-content',
  ];
  const items: CslItem[] = [
    { id: 'master', type: 'thesis', genre: 'Master thesis', title: 'Thesis' },
  ];
  for (const type of types) {
    items.push({ id: type, type, title: 'Work' });
  }
  const written: string[] = [];
  for (const entry of cslBibtexEntries(items)) {
    written.push(entry.text.slice(1, entry.text.indexOf('{')));
  }

  expect(written).toStrictEqual([
    'mastersthesis',
    'article',
    'article',
    'article',
    'book',
    'incollection',
    'incollection',
    'inproceedings',
    'phdthesis',
    'techreport',
    'misc',
    'misc',
    'misc',
    'misc',
    'misc',
    'article',
    'inproceedings',
    'incollection',
    'incollection',
    'incollection',
    'incollection',
    'book',
    'book',
    'book',
    'phdthesis',
    'misc',
  ]);
});

test('an article from doi.org keeps its journal and both its ISSNs', () => {
  const article: CslItem = {
    id: 'water',
    type: 'journal-article',
    title: 'Water',
    author: [{ family: 'Smith', given: 'John' }],
    'container-title': 'Nature',
    ISSN: ['0028-0836', '1476-4687'],
    DOI: '10.1038/171737a0',
    URL: 'https://dx.doi.org/10.1038/171737a0',
    issued: { 'date-parts': [[1953, 4, 25]] },
  };

  expect(formatCslBibtex([article])).toBe(
    `@article{smith1953water,
  author = {Smith, John},
  title = {Water},
  journal = {Nature},
  year = {1953},
  month = apr,
  issn = {0028-0836, 1476-4687},
  doi = {10.1038/171737a0},
}
`,
  );
});

test('a DOI is written bare, a season as no month, a journal by its full name', () => {
  const article: CslItem = {
    id: 'water',
    type: 'article-journal',
    title: 'Water',
    author: [{ family: 'Smith', given: 'John' }],
    'container-title': 'Food Chemistry',
    DOI: 'doi:10.1000/x',
    issued: { 'date-parts': [[2020, 21]] },
  };

  expect(formatCslBibtex([article], { shortJournal: true })).toBe(
    `@article{smith2020water,
  author = {Smith, John},
  title = {Water},
  journal = {Food Chemistry},
  year = {2020},
  doi = {10.1000/x},
}
`,
  );
});

test('a .bib file holds the entries a blank line apart', () => {
  const entries = cslBibtexEntries([chemcalc, nmrium]);

  expect(formatCslBibtex([chemcalc, nmrium])).toBe(
    `${entries[0]?.text ?? ''}\n\n${entries[1]?.text ?? ''}\n`,
  );
  expect(formatCslBibtex([])).toBe('');
});

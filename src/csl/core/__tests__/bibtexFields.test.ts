import { expect, test } from 'vitest';

import { bibtexEdition, bibtexList, bibtexPages } from '../bibtexFields.ts';
import { bibtexNames, bibtexNoteNames } from '../bibtexNames.ts';
import { formatCslBibtex } from '../cslBibtex.ts';
import type { CslItem } from '../cslItems.ts';
import { namesOf, readCslItems } from '../cslItems.ts';

test('particles, suffixes and organisations are named as BibTeX reads them', () => {
  const [particles, union] = readCslItems([
    {
      id: 'particles',
      type: 'article-journal',
      title: 'Particles',
      author: [
        {
          family: 'Waals',
          given: 'Johannes Diderik',
          'non-dropping-particle': 'van der',
        },
        { family: 'Beethoven', given: 'Ludwig', 'dropping-particle': 'van' },
        { family: 'King', given: 'Martin Luther', suffix: 'Jr.' },
        { family: 'Alembert', given: 'Jean', 'non-dropping-particle': "d'" },
        { literal: 'International Union of Pure and Applied Chemistry' },
      ],
      issued: { 'date-parts': [[1873]] },
    },
    {
      id: 'union',
      type: 'book',
      title: 'Compendium of chemical terminology',
      author: [
        { literal: 'International Union of Pure and Applied Chemistry' },
      ],
      issued: { 'date-parts': [[1997]] },
    },
  ]) as [CslItem, CslItem];

  expect(formatCslBibtex([particles, union])).toBe(
    `@article{waals1873particles,
  author = {{van der Waals}, Johannes Diderik and van Beethoven, Ludwig and King, Jr., Martin Luther and {d'Alembert}, Jean and {International Union of Pure and Applied Chemistry}},
  title = {Particles},
  year = {1873},
}

@book{international1997compendium,
  author = {{International Union of Pure and Applied Chemistry}},
  title = {Compendium of chemical terminology},
  year = {1997},
}
`,
  );
});

test('a name with no given name is braced whole, its suffix inside', () => {
  const names = namesOf([
    { given: 'Plato' },
    { family: 'Curie' },
    { family: 'King', suffix: 'Jr.' },
  ]);

  expect(bibtexNames(names)).toBe('{Plato} and {Curie} and {King, Jr.}');
});

test('an initial outside ASCII is a special character, abbreviated whole', () => {
  const names = namesOf([
    { family: 'Dupont', given: 'Jean-Émile' },
    { family: 'Nowak', given: 'Łukasz' },
    { family: 'Popescu', given: 'Ștefan' },
    { family: 'Sørensen', given: 'Øystein' },
  ]);

  expect(bibtexNames(names)).toBe(
    String.raw`Dupont, Jean-{\'{E}}mile and Nowak, {\L}ukasz and Popescu, {\textcommabelow{S}}tefan and Sørensen, {\O}ystein`,
  );
});

test('for a BibTeX style, an initial no command spells is grouped whole', () => {
  const names = namesOf([{ family: 'Жуков', given: 'Иван' }]);

  expect(bibtexNames(names, {}, true)).toBe(String.raw`Жуков, {\relax И}ван`);
  expect(bibtexNames(names)).toBe('Жуков, Иван');
});

test('every value of a list is kept, a single value as it is', () => {
  expect(bibtexList(['0028-0836', '', '1476-4687'])).toBe(
    '0028-0836, 1476-4687',
  );
  expect(bibtexList('978-0-471-39362-7')).toBe('978-0-471-39362-7');
  expect(bibtexList(undefined)).toBe('');
});

test('a range of pages is joined by two hyphens, a hyphen inside a page kept', () => {
  expect(bibtexPages('123–130')).toBe('123--130');
  expect(bibtexPages('123--130')).toBe('123--130');
  expect(bibtexPages('5 - 9; 12\u221214')).toBe('5--9; 12--14');
  expect(bibtexPages('S1\u2011S12')).toBe('S1--S12');
  expect(bibtexPages('II-1293–II-1296')).toBe('II-1293--II-1296');
  expect(bibtexPages('II-1293-II-1296')).toBe('II-1293-II-1296');
  expect(bibtexPages('e1234')).toBe('e1234');
});

test('an edition number is an ordinal only when asked for one', () => {
  const ordinals: string[] = [];
  for (const edition of ['1', '2', '3', '4', '11', '12', '13', '21', '22']) {
    ordinals.push(bibtexEdition(edition, true));
  }

  expect(ordinals).toStrictEqual([
    '1st',
    '2nd',
    '3rd',
    '4th',
    '11th',
    '12th',
    '13th',
    '21st',
    '22nd',
  ]);
  expect(bibtexEdition('101', true)).toBe('101st');
  expect(bibtexEdition('112', true)).toBe('112th');
  expect(bibtexEdition(' 7 ', true)).toBe('7th');
  expect(bibtexEdition('7', false)).toBe('7');
  expect(bibtexEdition('2nd', true)).toBe('2nd');
  expect(bibtexEdition('2004', true)).toBe('2004');
  expect(bibtexEdition('Revised & expanded', true)).toBe(
    String.raw`Revised \& expanded`,
  );
});

test('an edition is read before it is written, so no style says edition twice', () => {
  const editions = [
    '2nd ed.',
    '2nd ed',
    '7th edition',
    'Second edition',
    'Second',
    '2nd',
  ];
  const ordinals: string[] = [];
  const numbers: string[] = [];
  for (const edition of editions) {
    ordinals.push(bibtexEdition(edition, true));
    numbers.push(bibtexEdition(edition, false));
  }

  expect(ordinals).toStrictEqual(['2nd', '2nd', '7th', '2nd', '2nd', '2nd']);
  expect(numbers).toStrictEqual(['2', '2', '7', '2', '2', '2']);
  expect(bibtexEdition('Revised edition', true)).toBe('Revised');
  expect(bibtexEdition('Revised edition', false)).toBe('Revised edition');
  expect(bibtexEdition('Revised', true)).toBe('Revised');
  expect(bibtexEdition('Updated', false)).toBe('Updated');
  expect(bibtexEdition('Revised & expanded', false)).toBe(
    String.raw`Revised \& expanded`,
  );
});

test('a note names people by family name and initials', () => {
  const names = namesOf([
    { family: 'Smith', given: 'John Peter' },
    {
      family: 'Waals',
      given: 'Johannes Diderik',
      'non-dropping-particle': 'van der',
    },
    { family: 'Dupont', given: 'Jean-Émile' },
    { family: 'Martin', given: 'J.-P.' },
    { family: 'King', given: 'Martin Luther', suffix: 'Jr.' },
    { literal: 'International Union of Pure and Applied Chemistry' },
    { given: 'Plato' },
    { family: 'Curie' },
  ]);

  expect(bibtexNoteNames(names)).toBe(
    'Smith, J.~P.; van der Waals, J.~D.; Dupont, J.-É.; Martin, J.-P.; King, M.~L., Jr.; International Union of Pure and Applied Chemistry; Plato; Curie',
  );
});

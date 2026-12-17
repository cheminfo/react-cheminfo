import { expect, test } from 'vitest';

import { unpackLinkValue } from '../../../share/core/linkValue.ts';
import { symmetryPageUrl } from '../symmetryLink.ts';

const WATER = [
  { element: 'O', position: [0, 0, 0.1173] },
  { element: 'H', position: [0, 0.7572, -0.4692] },
  { element: 'H', position: [0, -0.7572, -0.4692] },
] as const;

test('the link hands SymmeTry the atoms and the tolerance', async () => {
  const href = await symmetryPageUrl(WATER, {
    tolerance: 0.15,
    name: 'water',
  });

  expect(href).toBeDefined();

  const url = new URL(href ?? '');

  expect(url.origin).toBe('https://symmetry.cheminfo.org');
  expect(url.pathname).toBe('/');
  expect(url.searchParams.get('tolerance')).toBe('0.15');
  expect(url.searchParams.get('lang')).toBeNull();
  await expect(
    unpackLinkValue(url.searchParams.get('xyz') ?? ''),
  ).resolves.toBe(
    [
      '3',
      'water',
      'O 0.000000 0.000000 0.117300',
      'H 0.000000 0.757200 -0.469200',
      'H 0.000000 -0.757200 -0.469200',
      '',
    ].join('\n'),
  );
});

test('the link carries the language the visitor reads in', async () => {
  const href = await symmetryPageUrl(WATER, {
    tolerance: 0.1,
    name: 'water',
    language: 'fr',
  });

  expect(new URL(href ?? '').searchParams.get('lang')).toBe('fr');
});

test('no atom makes no link', async () => {
  await expect(
    symmetryPageUrl([], { tolerance: 0.1, name: 'nothing' }),
  ).resolves.toBeUndefined();
});

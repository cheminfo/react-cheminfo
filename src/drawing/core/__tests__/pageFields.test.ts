import { expect, test } from 'vitest';

import {
  PAGE_COUNT_FIELD,
  PAGE_NUMBER_FIELD,
  fillPageFields,
  hasPageFields,
} from '../pageFields.ts';

test('the page number and the number of pages are filled in', () => {
  expect(fillPageFields('Page {page} of {pages}', 3, 12)).toBe('Page 3 of 12');
  expect(fillPageFields('{page}/{pages}', 1, 1)).toBe('1/1');
  expect(fillPageFields('{page}{page}', 7, 9)).toBe('77');
});

test('text with no field, or a field misspelt, is left as it is', () => {
  expect(fillPageFields('No number', 2, 3)).toBe('No number');
  expect(fillPageFields('{Page} {pagez} {14pt:big}', 2, 3)).toBe(
    '{Page} {pagez} {14pt:big}',
  );
});

test('text holding a field is told from text holding none', () => {
  expect(hasPageFields(`Slide ${PAGE_NUMBER_FIELD}`)).toBe(true);
  expect(hasPageFields(`of ${PAGE_COUNT_FIELD}`)).toBe(true);
  expect(hasPageFields('Example University')).toBe(false);
});

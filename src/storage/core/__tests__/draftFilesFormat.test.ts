/**
 * The format a file was last written in, where its name does not tell it,
 * survives the draft: the page that reloads still saves a PDF split by page as
 * one.
 */

import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { createDraftStore } from '../createDraftStore.ts';
import { documentFile, draftFile } from '../draftFiles.ts';

import { stubIndexedDB } from './fakeIndexedDB.ts';

beforeEach(() => {
  stubIndexedDB();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function readText(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

test('a draft keeps the format of its file, and gives it back', () => {
  const kept = draftFile(
    { name: 'sheet.pdf', saved: 'a', format: 'pdf-pages' },
    'a',
    true,
  );

  expect(kept).toStrictEqual({
    name: 'sheet.pdf',
    modified: false,
    format: 'pdf-pages',
  });
  expect(documentFile(kept, 'a', () => '')).toStrictEqual({
    name: 'sheet.pdf',
    saved: 'a',
    format: 'pdf-pages',
  });
});

test('a file whose name tells its format keeps no format in its draft', () => {
  const kept = draftFile({ name: 'sheet.svg', saved: 'a' }, 'a', true);

  expect(kept).toStrictEqual({ name: 'sheet.svg', modified: false });
  expect(documentFile(kept, 'a', () => '')).toStrictEqual({
    name: 'sheet.svg',
    saved: 'a',
  });
});

test('the store reads the format back, and ignores one that is not a name', async () => {
  const store = createDraftStore({ name: 'test-format', read: readText });
  await store.put({
    id: 'pages',
    document: 'a',
    file: { name: 'sheet.pdf', modified: true, format: 'pdf-pages' },
    createdAt: 1,
    updatedAt: 2,
  });
  await store.putMany([
    {
      id: 'broken',
      document: 'b',
      file: {
        name: 'other.pdf',
        modified: true,
        format: 7 as unknown as string,
      },
      createdAt: 1,
      updatedAt: 1,
    },
  ]);

  const pages = await store.get('pages');
  const broken = await store.get('broken');

  expect(pages?.file).toStrictEqual({
    name: 'sheet.pdf',
    modified: true,
    format: 'pdf-pages',
  });
  expect(broken?.file).toStrictEqual({ name: 'other.pdf', modified: true });
});

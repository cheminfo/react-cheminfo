/**
 * A move picks each file's name before it draws the document, since the name
 * is written into the file: a name another tab takes while the document is
 * drawn is never written over. A move that fails also names the documents it
 * left in the browser before it.
 */

import { expect, test } from 'vitest';

import { withFigureSource } from '../../../download/core/figureSource.ts';
import type { SavedDocument } from '../createSavedDocuments.ts';
import type { DocumentFile } from '../documentFile.ts';
import type { SaveFormat } from '../documentSaverTypes.ts';
import { figureSaveFormats } from '../figureSaveFormats.ts';
import { moveToFolder } from '../moveToFolder.ts';

import { cell, folderOn, memoryStore } from './fakeFileSystem.ts';

const PULLEY: SavedDocument<string> = {
  id: 'p',
  name: 'Pulley',
  savedAt: 2,
  data: 'pulley',
};
const SPRING: SavedDocument<string> = {
  id: 's',
  name: 'Spring',
  savedAt: 1,
  data: 'spring',
};

const PICTURE =
  '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"><rect width="4" height="4"/></svg>';

function figureOf(value: unknown): Promise<string> {
  return withFigureSource(PICTURE, {
    site: 'mechanics',
    href: 'https://mechanics.cheminfo.org/',
    data: { version: 1, value },
  });
}

function svgFormat(
  figure: (document: string) => Promise<string>,
): SaveFormat<string> {
  return figureSaveFormats<string>({
    site: 'mechanics',
    figure,
    documentOf: (states) => states.data?.value as string | undefined,
  })[0];
}

test('a name another tab takes while the document is drawn is left alone, and the document moves under the next one', async () => {
  const files = new Map<string, Blob | string>();
  const { store, kept } = memoryStore([PULLEY]);
  let drawings = 0;

  const outcome = await moveToFolder({
    folder: folderOn(files),
    store,
    format: svgFormat((document) => {
      drawings += 1;
      // The first drawing is slow enough for another tab to save a pulley.
      if (drawings === 1) files.set('Pulley.mechanics.svg', 'the other tab’s');
      return figureOf(document);
    }),
    file: cell<DocumentFile<string> | null>(null),
  });

  expect(outcome).toStrictEqual({
    kind: 'moved',
    count: 1,
    folder: ['Course', 'Week 3'],
  });
  expect(drawings).toBe(2);
  expect(files.get('Pulley.mechanics.svg')).toBe('the other tab’s');
  expect([...files.keys()]).toStrictEqual([
    'Pulley.mechanics.svg',
    'Pulley (2).mechanics.svg',
  ]);
  expect(kept).toStrictEqual([]);
});

test('a move that fails after leaving documents in the browser names them too', async () => {
  const files = new Map<string, Blob | string>();
  const { store, kept } = memoryStore([PULLEY, SPRING]);

  const outcome = await moveToFolder({
    folder: folderOn(files),
    store,
    format: svgFormat((document) => {
      if (document === 'spring') {
        return Promise.reject(new Error('The bench is not on the page.'));
      }
      // A figure of the page on screen, whatever the document.
      return figureOf('block');
    }),
    file: cell<DocumentFile<string> | null>(null),
  });

  expect(outcome).toStrictEqual({
    kind: 'failed',
    count: 0,
    name: 'Spring',
    message: 'The bench is not on the page.',
    refused: ['Pulley'],
  });
  expect(files.size).toBe(0);
  expect(kept).toStrictEqual([PULLEY, SPRING]);
});

/**
 * Two formats of a site may share an extension, such as a PDF and a PDF split
 * by page: Save writes the one the file was written in. A format may also say
 * what it left out of the file, which Save reports beside the name.
 */

import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { downloadBlob } from '../../../download/core/downloadBlob.ts';
import { createDocumentSaver } from '../createDocumentSaver.ts';
import type { DocumentFile } from '../documentFile.ts';
import { formatOfFile, stemOf } from '../documentSaverNames.ts';
import type { SaveFormat } from '../documentSaverTypes.ts';

import { cell, fakeFile } from './fakeFileSystem.ts';

vi.mock('../../../download/core/downloadBlob.ts', () => ({
  downloadBlob: vi.fn(),
}));

const PICKER = { description: 'Picture', accept: { 'text/plain': ['.pic'] } };

const WHOLE: SaveFormat<string> = {
  id: 'whole',
  label: 'Whole',
  extension: '.pic',
  picker: PICKER,
  write: (text) => `whole:${text}`,
};

const BY_PAGE: SaveFormat<string> = {
  id: 'by-page',
  label: 'By page',
  extension: '.pic',
  picker: PICKER,
  write: (text) => `pages:${text}`,
};

const CHEMDRAW: SaveFormat<string> = {
  id: 'chemdraw',
  label: 'ChemDraw',
  extension: '.cdx',
  picker: { description: 'ChemDraw', accept: { 'text/xml': ['.cdx'] } },
  write: (text) => ({
    content: `cdx:${text}`,
    note: 'ChemDraw cannot hold the arrows.',
  }),
};

function saverOf() {
  const file = cell<DocumentFile<string> | null>(null);
  const saver = createDocumentSaver<string>({
    site: 'test',
    formats: [WHOLE, BY_PAGE, CHEMDRAW],
    document: () => 'Aspirin',
    stem: () => 'figure',
    file,
  });
  return { saver, file };
}

const entries = new Map<string, string>();

beforeEach(() => {
  entries.clear();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => entries.set(key, value),
    removeItem: (key: string) => entries.delete(key),
  });
  vi.mocked(downloadBlob).mockClear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

test('a file written in the second of two formats sharing an extension is written in it again', async () => {
  const picked = fakeFile('figure.pic');
  vi.stubGlobal('showSaveFilePicker', () => Promise.resolve(picked.handle));
  const { saver, file } = saverOf();

  await saver.saveTo({
    name: 'figure',
    target: 'file',
    format: 'by-page',
    view: false,
    workspace: false,
  });

  expect(file.value).toStrictEqual({
    name: 'figure.pic',
    handle: picked.handle,
    saved: 'Aspirin',
    format: 'by-page',
  });

  await saver.save();

  expect(picked.written).toStrictEqual(['pages:Aspirin', 'pages:Aspirin']);
  expect(saver.suggestion().format).toBe('by-page');
});

test('a format the name tells is not kept, so a file keeps the shape it had', async () => {
  const picked = fakeFile('figure.pic');
  vi.stubGlobal('showSaveFilePicker', () => Promise.resolve(picked.handle));
  const { saver, file } = saverOf();

  await saver.saveTo({
    name: 'figure',
    target: 'file',
    format: 'whole',
    view: false,
    workspace: false,
  });

  expect(file.value).toStrictEqual({
    name: 'figure.pic',
    handle: picked.handle,
    saved: 'Aspirin',
  });
  expect(saver.suggestion().format).toBe('whole');
});

test('a download keeps the format too, and the next Save as opens on it', async () => {
  const { saver, file } = saverOf();

  const outcome = await saver.saveTo({
    name: 'figure',
    target: 'download',
    format: 'by-page',
    view: false,
    workspace: false,
  });

  expect(outcome).toStrictEqual({
    kind: 'saved',
    target: 'download',
    name: 'figure.pic',
  });
  expect(file.value?.format).toBe('by-page');
  expect(saver.suggestion().format).toBe('by-page');
});

test('a note on what the format left out comes with the outcome, in a file and in a download', async () => {
  const picked = fakeFile('figure.cdx');
  vi.stubGlobal('showSaveFilePicker', () => Promise.resolve(picked.handle));
  const { saver } = saverOf();
  const choice = {
    name: 'figure',
    format: 'chemdraw',
    view: false,
    workspace: false,
  };

  const inFile = await saver.saveTo({ ...choice, target: 'file' });
  const downloaded = await saver.saveTo({ ...choice, target: 'download' });

  expect(inFile).toStrictEqual({
    kind: 'saved',
    target: 'file',
    name: 'figure.cdx',
    note: 'ChemDraw cannot hold the arrows.',
  });
  expect(downloaded).toStrictEqual({
    kind: 'saved',
    target: 'download',
    name: 'figure.cdx',
    note: 'ChemDraw cannot hold the arrows.',
  });
  expect(picked.written).toStrictEqual(['cdx:Aspirin']);
  expect(vi.mocked(downloadBlob).mock.calls).toHaveLength(1);
});

test('a file renamed to another extension is written in the format its name says', () => {
  expect(
    formatOfFile([WHOLE, BY_PAGE, CHEMDRAW], 'figure.cdx', 'by-page').id,
  ).toBe('chemdraw');
  expect(
    formatOfFile([WHOLE, BY_PAGE, CHEMDRAW], 'figure.pic', 'by-page').id,
  ).toBe('by-page');
  expect(
    formatOfFile([WHOLE, BY_PAGE, CHEMDRAW], 'figure.pic', 'gone').id,
  ).toBe('whole');
});

test('a file named in capitals is read in the format its name says, whatever the case', () => {
  expect(
    formatOfFile([WHOLE, BY_PAGE, CHEMDRAW], 'FIGURE.CDX', undefined).id,
  ).toBe('chemdraw');
  expect(stemOf([WHOLE, BY_PAGE, CHEMDRAW], 'FIGURE.CDX')).toBe('FIGURE');
  expect(stemOf([WHOLE, BY_PAGE, CHEMDRAW], 'Figure.Pic')).toBe('Figure');
});

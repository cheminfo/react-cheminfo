/**
 * Save as into the site's folder, when the write fails once the file is made —
 * no room left on the disk: a new file is taken away again, so no empty file
 * keeps the name, even under a name the dialog said is taken by a file in
 * another format; while a file written over — one the dialog said is taken,
 * or the document's own — keeps what it held.
 */

import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { createDocumentSaver } from '../createDocumentSaver.ts';
import type { DocumentFile } from '../documentFile.ts';
import type { SaveFormat } from '../documentSaverTypes.ts';
import type { SiteFolder } from '../siteFolderTypes.ts';

import type { FailingWrite } from './fakeFileSystem.ts';
import { cell, folderOn } from './fakeFileSystem.ts';

const SVG: SaveFormat<string> = {
  id: 'svg',
  label: 'SVG',
  extension: '.tex.svg',
  picker: { description: 'SVG', accept: { 'image/svg+xml': ['.svg'] } },
  write: (text) => `<svg>${text}</svg>`,
};

const ZIP: SaveFormat<string> = {
  id: 'document',
  label: 'ZIP',
  extension: '.tex.zip',
  picker: { description: 'ZIP', accept: { 'application/zip': ['.zip'] } },
  write: (text) => `zip of ${text}`,
};

function saverOf(
  folder: SiteFolder,
  formats: [SaveFormat<string>, ...Array<SaveFormat<string>>] = [SVG],
) {
  const file = cell<DocumentFile<string> | null>(null);
  const saver = createDocumentSaver<string>({
    site: 'test',
    formats,
    document: () => 'E = mc^2',
    stem: () => 'formula',
    file,
    folder,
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
  vi.stubGlobal('showDirectoryPicker', vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

test('a new file whose write fails is taken away, so no empty file keeps the name', async () => {
  const files = new Map<string, Blob | string>();
  const { saver, file } = saverOf(
    folderOn(files, { 'Einstein.tex.svg': 'write' }),
  );

  const outcome = await saver.saveTo({
    ...saver.suggestion(),
    name: 'Einstein',
    target: 'folder',
  });

  expect(outcome).toStrictEqual({
    kind: 'failed',
    name: 'Einstein.tex.svg',
    message: 'disk full',
  });
  expect(files.size).toBe(0);
  expect(file.value).toBeNull();
});

test('a file the dialog said is taken keeps what it held when writing over it fails', async () => {
  const files = new Map<string, Blob | string>([
    ['Einstein.tex.svg', '<svg>E = mc</svg>'],
  ]);
  const { saver } = saverOf(folderOn(files, { 'Einstein.tex.svg': 'write' }));

  const outcome = await saver.saveTo({
    ...saver.suggestion(),
    name: 'Einstein',
    target: 'folder',
    replace: true,
  });

  expect(outcome).toStrictEqual({
    kind: 'failed',
    name: 'Einstein.tex.svg',
    message: 'disk full',
  });
  expect(Object.fromEntries(files)).toStrictEqual({
    'Einstein.tex.svg': '<svg>E = mc</svg>',
  });
});

test('a name the dialog said is taken by a file in the other format makes a new file, taken away when its write fails', async () => {
  const files = new Map<string, Blob | string>([
    ['Einstein.tex.zip', 'zip of E = mc'],
  ]);
  const { saver } = saverOf(folderOn(files, { 'Einstein.tex.svg': 'write' }), [
    SVG,
    ZIP,
  ]);

  await expect(saver.takenNames('folder')).resolves.toStrictEqual(
    new Map([['einstein', 'Einstein']]),
  );

  const outcome = await saver.saveTo({
    ...saver.suggestion(),
    name: 'Einstein',
    target: 'folder',
    replace: true,
  });

  expect(outcome).toStrictEqual({
    kind: 'failed',
    name: 'Einstein.tex.svg',
    message: 'disk full',
  });
  expect(Object.fromEntries(files)).toStrictEqual({
    'Einstein.tex.zip': 'zip of E = mc',
  });
});

test('the document’s own file keeps its last save when Save as writes over it and fails', async () => {
  const files = new Map<string, Blob | string>();
  const failing: Record<string, FailingWrite> = {};
  const { saver } = saverOf(folderOn(files, failing));
  await saver.saveTo({
    ...saver.suggestion(),
    name: 'Einstein',
    target: 'folder',
  });
  failing['Einstein.tex.svg'] = 'write';

  const outcome = await saver.saveTo({
    ...saver.suggestion(),
    name: 'Einstein',
    target: 'folder',
  });

  expect(outcome).toStrictEqual({
    kind: 'failed',
    name: 'Einstein.tex.svg',
    message: 'disk full',
  });
  expect(Object.fromEntries(files)).toStrictEqual({
    'Einstein.tex.svg': '<svg>E = mc^2</svg>',
  });
});

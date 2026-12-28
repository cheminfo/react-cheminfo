/**
 * An editor with formats of its own, a figure that keeps its document in its
 * own form, a view and a workspace to keep, and a backup in files that open in
 * any viewer: each is one option of the one wiring.
 */

import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import type { Cell } from '../../../state/core/cells.ts';
import { readArchive } from '../archiveFiles.ts';
import type { BackupEntryCodec } from '../backupEntries.ts';
import type { DocumentFile } from '../documentFile.ts';
import type { SaveFormat } from '../documentSaverTypes.ts';
import { createEditorDocuments } from '../editorDocuments.ts';
import type { EditorDocumentsOptions } from '../editorDocumentsTypes.ts';
import { readSiteDocument } from '../siteDocument.ts';

import { cell } from './fakeFileSystem.ts';
import { stubIndexedDB } from './fakeIndexedDB.ts';

interface Sketch {
  atoms: string[];
}

beforeEach(() => {
  stubIndexedDB();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function stopNothing(): undefined {
  return undefined;
}

function readSketch(value: unknown): Sketch | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const { atoms } = value as { atoms?: unknown };
  return Array.isArray(atoms) ? { atoms: atoms.map(String) } : undefined;
}

function editorWith(extra: Partial<EditorDocumentsOptions<Sketch>> = {}) {
  const cells = {
    document: cell<Sketch>({ atoms: ['C'] }),
    file: cell<DocumentFile<Sketch> | null>(null),
    draftId: cell<string | null>(null),
  };
  return createEditorDocuments<Sketch>({
    site: 'draw',
    read: readSketch,
    cells,
    signals: {
      batch: (callback) => {
        callback();
      },
      effect: () => stopNothing,
      untracked: (callback) => callback(),
      signal: <T>(value: T): Cell<T> => cell(value),
    },
    empty: () => ({ atoms: [] }),
    isEmpty: (sketch) => sketch.atoms.length === 0,
    open: (sketch) => {
      cells.document.value = sketch;
    },
    notify: () => undefined,
    figure: (sketch) =>
      Promise.resolve(
        `<svg xmlns="http://www.w3.org/2000/svg">${sketch.atoms.join('')}</svg>`,
      ),
    ...extra,
  });
}

function ownFormat(documents: {
  saver: { formats: ReadonlyArray<SaveFormat<Sketch>> };
}): SaveFormat<Sketch> {
  const own = documents.saver.formats.find(
    (format) => format.id === 'document',
  );
  if (!own) throw new Error('The editor saves no file of its own.');
  return own;
}

const pdf: SaveFormat<Sketch> = {
  id: 'pdf',
  label: 'PDF',
  extension: '.pdf',
  picker: { description: 'PDF', accept: { 'application/pdf': ['.pdf'] } },
  write: () => new Blob(['%PDF']),
};

test('the formats of the site come after the two of the library', () => {
  const { formats } = editorWith({ extraFormats: [pdf] }).saver;

  expect(formats.map((format) => format.id)).toStrictEqual([
    'svg',
    'document',
    'pdf',
  ]);
});

test('a figure that keeps its document in its own form is read back by the site', async () => {
  const documents = editorWith({
    readFigure: (svg) => ({ atoms: [svg.replaceAll(/<[^>]*>/g, '')] }),
  });
  const [figure] = documents.saver.formats;

  await expect(
    figure.readBack?.('<svg xmlns="http://www.w3.org/2000/svg">CO</svg>'),
  ).resolves.toStrictEqual({ atoms: ['CO'] });
});

test('a figure that carries no states is read back as no document', async () => {
  const [figure] = editorWith().saver.formats;

  await expect(
    figure.readBack?.('<svg xmlns="http://www.w3.org/2000/svg">CO</svg>'),
  ).resolves.toBeUndefined();
});

test('the own file keeps the view and the workspace only when it is asked to', async () => {
  const documents = editorWith({
    view: () => ({ zoom: 2 }),
    workspace: () => ({ panels: ['page'] }),
    documentGenerator: 'draw.cheminfo.org 1.4.0',
  });
  const own = ownFormat(documents);
  const bare = await readSiteDocument(
    (await own.write({ atoms: ['C'] }, undefined, 'one.draw.zip')) as Blob,
    'draw',
  );
  const full = await readSiteDocument(
    (await own.write(
      { atoms: ['C'] },
      { view: true, workspace: true },
      'one.draw.zip',
    )) as Blob,
    'draw',
  );

  expect(own.holdsParts).toBe(true);
  expect([bare.view, bare.preferences]).toStrictEqual([undefined, undefined]);
  expect(full.view).toStrictEqual({ zoom: 2 });
  expect(full.preferences?.preferences).toStrictEqual({ panels: ['page'] });
  expect(full.generator).toBe('draw.cheminfo.org 1.4.0');
  expect(full.data.map((file) => file.path)).toStrictEqual(['one.draw.svg']);
});

test('the own file holds no parts while the site has none to keep', () => {
  const own = ownFormat(editorWith());

  expect(own.holdsParts).toBe(false);
});

test('a backup is written in the files the site says, so it opens in any viewer', async () => {
  const entries: BackupEntryCodec<Sketch> = {
    extension: 'svg',
    write: (sketch) => `<svg>${sketch.atoms.join('')}</svg>`,
    read: (text) => ({ atoms: [text.replaceAll(/<[^>]*>/g, '')] }),
  };
  const documents = editorWith({ entries });
  await documents.saved.save('Methanol', { atoms: ['CO'] });
  const archive = await documents.backup.write();
  const files = await readArchive(archive ?? new Blob());
  const texts = new Map<string, string>();
  for (const file of files) texts.set(file.path, file.text());

  expect(
    [...texts.keys()].filter((path) => path.endsWith('.svg')),
  ).toHaveLength(1);
  expect(
    [...texts.keys()].filter((path) => path.endsWith('.json')),
  ).toStrictEqual(['manifest.json']);
  expect([...texts.values()]).toContain('<svg>CO</svg>');
});

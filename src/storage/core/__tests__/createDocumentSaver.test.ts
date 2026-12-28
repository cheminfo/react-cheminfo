/**
 * Save asks where the first time and never writes or downloads before the
 * visitor answered; then each place keeps one document: a file written over,
 * a file made in the site's folder, a document in this browser, or a new
 * download each time.
 */

import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { downloadBlob } from '../../../download/core/downloadBlob.ts';
import { createDocumentSaver } from '../createDocumentSaver.ts';
import type { SavedDocuments } from '../createSavedDocuments.ts';
import type { SiteFolder } from '../createSiteFolder.ts';
import type { DocumentFile } from '../documentFile.ts';
import type { SaveFormat } from '../documentSaverTypes.ts';

import {
  cell,
  fakeFile,
  fakeFolder,
  memoryDocuments,
} from './fakeFileSystem.ts';

vi.mock('../../../download/core/downloadBlob.ts', () => ({
  downloadBlob: vi.fn(),
}));

const HTML: SaveFormat<string> = {
  id: 'document',
  label: 'Document',
  extension: '.write.html',
  picker: { description: 'Document', accept: { 'text/html': ['.html'] } },
  write: (text) => `<p>${text}</p>`,
};

function saverOf(
  extra: {
    folder?: SiteFolder;
    savedDocuments?: SavedDocuments<string>;
  } = {},
) {
  const file = cell<DocumentFile<string> | null>(null);
  const text = cell('Aspirin');
  const saver = createDocumentSaver<string>({
    site: 'test',
    formats: [HTML],
    document: () => (text.value === '' ? undefined : text.value),
    stem: () => 'report',
    file,
    ...extra,
  });
  return { saver, file, text };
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

test('the first save asks where, and downloads or picks nothing before', async () => {
  const picker = vi.fn();
  vi.stubGlobal('showSaveFilePicker', picker);
  const { saver } = saverOf();

  await expect(saver.save()).resolves.toStrictEqual({ kind: 'choose' });
  expect(picker).not.toHaveBeenCalled();
  expect(downloadBlob).not.toHaveBeenCalled();
});

test('Firefox and Safari offer this browser and a download; Chrome a file and a folder too', () => {
  const documents = memoryDocuments();

  expect(saverOf({ savedDocuments: documents }).saver.targets()).toStrictEqual([
    'browser',
    'download',
  ]);

  vi.stubGlobal('showSaveFilePicker', vi.fn());
  vi.stubGlobal('showDirectoryPicker', vi.fn());

  expect(saverOf({ savedDocuments: documents }).saver.targets()).toStrictEqual([
    'file',
    'folder',
    'browser',
    'download',
  ]);
});

test('a file picked once is written over by every save after', async () => {
  const picked = fakeFile('report.write.html');
  const picker = vi.fn<
    (options: { suggestedName: string }) => Promise<FileSystemFileHandle>
  >(() => Promise.resolve(picked.handle));
  vi.stubGlobal('showSaveFilePicker', picker);
  const { saver, file, text } = saverOf();

  const first = await saver.saveTo({ ...saver.suggestion(), target: 'file' });

  expect(first).toStrictEqual({
    kind: 'saved',
    target: 'file',
    name: 'report.write.html',
  });
  expect(picker.mock.calls[0]?.[0]).toMatchObject({
    suggestedName: 'report.write.html',
  });

  text.value = 'Aspirin, 2 g';
  await saver.save();

  expect(picker).toHaveBeenCalledOnce();
  expect(picked.written).toStrictEqual([
    '<p>Aspirin</p>',
    '<p>Aspirin, 2 g</p>',
  ]);
  expect(file.value).toStrictEqual({
    name: 'report.write.html',
    handle: picked.handle,
    saved: 'Aspirin, 2 g',
  });
});

test('the choice is remembered: the next document goes there without asking', async () => {
  const picked = fakeFile('report.write.html');
  vi.stubGlobal('showSaveFilePicker', () => Promise.resolve(picked.handle));
  const first = saverOf();
  await first.saver.saveTo({ ...first.saver.suggestion(), target: 'file' });

  const next = saverOf();

  expect(next.saver.remembered()).toBe('file');
  await expect(next.saver.save()).resolves.toMatchObject({
    kind: 'saved',
    target: 'file',
  });
});

test('a folder keeps every document, under a name no other file takes', async () => {
  vi.stubGlobal('showDirectoryPicker', vi.fn());
  const { folder, files } = fakeFolder(['report.write.html']);
  const { saver, file } = saverOf({ folder });

  const outcome = await saver.saveTo({
    ...saver.suggestion(),
    target: 'folder',
  });

  expect(outcome).toStrictEqual({
    kind: 'saved',
    target: 'folder',
    name: 'report (2).write.html',
    wanted: 'report.write.html',
  });
  expect(files.get('report (2).write.html')?.written).toStrictEqual([
    '<p>Aspirin</p>',
  ]);
  expect(files.get('report.write.html')?.written).toStrictEqual([]);
  expect(file.value?.name).toBe('report (2).write.html');

  await saver.saveTo({ ...saver.suggestion(), target: 'folder' });

  expect(files.get('report (2).write.html')?.written).toHaveLength(2);
});

test('in this browser, a save replaces the document it is, renamed or not', async () => {
  const documents = memoryDocuments();
  await documents.save('report', 'Someone else’s');
  const { saver, text } = saverOf({ savedDocuments: documents });

  await expect(
    saver.saveTo({ ...saver.suggestion(), target: 'browser' }),
  ).resolves.toStrictEqual({
    kind: 'saved',
    target: 'browser',
    name: 'report (2)',
    wanted: 'report',
  });

  text.value = 'Aspirin, 2 g';
  await saver.save();

  expect(documents.rows.map((row) => [row.name, row.data])).toStrictEqual([
    ['report', 'Someone else’s'],
    ['report (2)', 'Aspirin, 2 g'],
  ]);
});

test('a download each time makes a new copy on every save', async () => {
  const { saver } = saverOf();
  await saver.saveTo({ ...saver.suggestion(), target: 'download' });
  await saver.save();

  expect(
    vi.mocked(downloadBlob).mock.calls.map((call) => call[1]),
  ).toStrictEqual(['report.write.html', 'report.write.html']);
});

test('nothing to save says so, and a refused write says why', async () => {
  const { saver, text, file } = saverOf();
  text.value = '';

  await expect(saver.save()).resolves.toStrictEqual({ kind: 'empty' });

  text.value = 'Aspirin';
  const locked = fakeFile('locked.write.html');
  (
    locked.handle as unknown as { createWritable: () => Promise<never> }
  ).createWritable = () =>
    Promise.reject(new DOMException('Not allowed.', 'NotAllowedError'));
  file.value = { name: 'locked.write.html', handle: locked.handle, saved: '' };

  await expect(saver.save()).resolves.toStrictEqual({
    kind: 'failed',
    name: 'locked.write.html',
    message: 'Not allowed.',
  });
});

test('a file named in capitals is written over, whatever the case of its extension', async () => {
  const opened = fakeFile('REPORT.WRITE.HTML');
  const { saver, file } = saverOf();
  file.value = { name: opened.handle.name, handle: opened.handle, saved: '' };

  const outcome = await saver.save();

  expect(outcome).toStrictEqual({
    kind: 'saved',
    target: 'file',
    name: 'REPORT.WRITE.HTML',
  });
  expect(opened.written).toStrictEqual(['<p>Aspirin</p>']);
});

test('a file no format of the site writes is never written over: Save asks where', async () => {
  const photo = fakeFile('photo.png');
  const { saver, file } = saverOf();
  file.value = { name: photo.handle.name, handle: photo.handle, saved: '' };

  const outcome = await saver.save();

  expect(outcome).toStrictEqual({ kind: 'choose' });
  expect(photo.written).toStrictEqual([]);
  expect(saver.suggestion()).toMatchObject({
    name: 'photo.png',
    format: 'document',
  });
});

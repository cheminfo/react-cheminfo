/**
 * A move whose write fails once the file is made — no room left on the disk —
 * takes that file away again: no empty file is left under the name it was to
 * take, and its document stays in the browser. A file that took the name
 * meanwhile, from another tab, stays as it is.
 */

import { expect, test } from 'vitest';

import type { DocumentFile } from '../documentFile.ts';
import type { SaveFormat } from '../documentSaverTypes.ts';
import { moveToFolder } from '../moveToFolder.ts';

import type { FailingWrite } from './fakeFileSystem.ts';
import { cell, folderOn, memoryStore } from './fakeFileSystem.ts';

const TEXT: SaveFormat<string> = {
  id: 'text',
  label: 'Text',
  extension: '.notes.txt',
  picker: { description: 'Text', accept: { 'text/plain': ['.txt'] } },
  write: (text, _parts, name) => `${name}: ${text}`,
};

const NOTES = { id: 'n', name: 'Notes', savedAt: 2, data: 'orbitals' };
const PLAN = { id: 'p', name: 'Plan', savedAt: 1, data: 'week 3' };

test.each<[string, FailingWrite]>([
  ['opening the file for writing', 'open'],
  ['writing into the file', 'write'],
])(
  '%s fails: the file the move made is taken away, and its document stays in the browser',
  async (_step, failing) => {
    const files = new Map<string, Blob | string>();
    const { store, kept } = memoryStore([NOTES, PLAN]);

    const outcome = await moveToFolder({
      folder: folderOn(files, { 'Plan.notes.txt': failing }),
      store,
      format: TEXT,
      file: cell<DocumentFile<string> | null>(null),
    });

    expect(outcome).toStrictEqual({
      kind: 'failed',
      count: 1,
      name: 'Plan',
      message: 'disk full',
    });
    expect(Object.fromEntries(files)).toStrictEqual({
      'Notes.notes.txt': 'Notes.notes.txt: orbitals',
    });
    expect(kept).toStrictEqual([PLAN]);
  },
);

test('a file that takes the name while the figure is drawn stays as it is, when the write under the next name fails', async () => {
  const files = new Map<string, Blob | string>();
  const { store, kept } = memoryStore([PLAN]);
  // Another tab saves "Plan" in the same folder while this one draws it.
  const drawnSlowly: SaveFormat<string> = {
    ...TEXT,
    write: (text, parts, name) => {
      if (files.size === 0) files.set(name, 'Plan, saved from another tab');
      return TEXT.write(text, parts, name);
    },
  };

  const outcome = await moveToFolder({
    folder: folderOn(files, { 'Plan (2).notes.txt': 'write' }),
    store,
    format: drawnSlowly,
    file: cell<DocumentFile<string> | null>(null),
  });

  expect(outcome).toStrictEqual({
    kind: 'failed',
    count: 0,
    name: 'Plan',
    message: 'disk full',
  });
  expect(Object.fromEntries(files)).toStrictEqual({
    'Plan.notes.txt': 'Plan, saved from another tab',
  });
  expect(kept).toStrictEqual([PLAN]);
});

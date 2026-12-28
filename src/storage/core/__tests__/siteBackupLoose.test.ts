/**
 * A site whose backup entries are loose restores a file of its own format
 * that the table of contents does not list: one picked in place of an
 * archive, one an archive holds beside its table, or an archive made by hand.
 */

import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import type { BackupEntryCodec } from '../backupEntries.ts';
import { writeArchive } from '../backupFiles.ts';
import type { Draft, DraftStore } from '../createDraftStore.ts';
import { createSavedDocuments } from '../createSavedDocuments.ts';
import type { DraftSession } from '../draftSessionTypes.ts';
import { createSiteBackup } from '../siteBackup.ts';

import { stubIndexedDB } from './fakeIndexedDB.ts';

beforeEach(() => {
  stubIndexedDB();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

interface Note {
  text: string;
}

// A note is a lone line of text, as a picture is a lone SVG.
function lines(loose: boolean): BackupEntryCodec<Note> {
  return {
    extension: 'note',
    write: (document) => document.text,
    read: (text) => (text.startsWith('note:') ? { text } : undefined),
    ...(loose ? { loose } : {}),
  };
}

function readNote(value: unknown): Note | undefined {
  return typeof value === 'object' &&
    value !== null &&
    'text' in value &&
    typeof value.text === 'string'
    ? { text: value.text }
    : undefined;
}

function memoryDrafts() {
  const kept = new Map<string, Draft<Note>>();
  const store: DraftStore<Note> = {
    isAvailable: () => Promise.resolve(true),
    list: () => Promise.resolve([...kept.values()]),
    get: (id) => Promise.resolve(kept.get(id)),
    put: (draft) => {
      kept.set(draft.id, draft);
      return Promise.resolve();
    },
    putMany: (drafts) => {
      for (const draft of drafts) kept.set(draft.id, draft);
      return Promise.resolve();
    },
    delete: (id) => {
      kept.delete(id);
      return Promise.resolve();
    },
  };
  const session: DraftSession = {
    start: () => Promise.resolve(() => undefined),
    keep: () => vi.fn(),
    flush: () => Promise.resolve(),
    discardPending: vi.fn(),
    heldElsewhere: () => Promise.resolve(new Set()),
    changed: vi.fn(),
    open: () => Promise.resolve(true),
  };
  return { kept, store, session, current: () => null };
}

function backupOf(loose: boolean, drafts = memoryDrafts()) {
  const backup = createSiteBackup({
    stem: 'notes-cheminfo',
    generator: 'notes.cheminfo.org',
    documents: createSavedDocuments<Note>({
      name: `notes-${loose ? 'loose' : 'strict'}`,
      read: readNote,
    }),
    drafts,
    entries: lines(loose),
  });
  return { backup, drafts };
}

test('a lone file of the site is restored as a draft named after it, and the picker accepts it', async () => {
  const { backup, drafts } = backupOf(true);
  const lone = new File(['note: benzene'], 'benzene.note');

  expect(backup.accept).toBe('.zip,application/zip,.note');
  await expect(backup.read(lone)).resolves.toStrictEqual({
    documents: 0,
    drafts: 1,
    copies: 0,
  });

  const [draft] = [...drafts.kept.values()];

  expect(draft?.document).toStrictEqual({ text: 'note: benzene' });
  expect(draft?.file).toStrictEqual({ name: 'benzene.note', modified: true });
});

test('a lone file the site cannot read restores nothing', async () => {
  const { backup, drafts } = backupOf(true);

  await expect(
    backup.read(new File(['hello'], 'hello.note')),
  ).resolves.toStrictEqual({ documents: 0, drafts: 0, copies: 0 });
  expect(drafts.kept.size).toBe(0);
});

test('an archive made by hand, with no table of contents, restores its files of the site', async () => {
  const { backup, drafts } = backupOf(true);
  const archive = await writeArchive([
    { path: 'a/one.NOTE', content: 'note: one' },
    { path: 'a/two.note', content: 'note: two' },
    { path: 'readme.txt', content: 'hello' },
    { path: 'a/three.note', content: 'not a note' },
  ]);

  await expect(backup.read(archive)).resolves.toStrictEqual({
    documents: 0,
    drafts: 2,
    copies: 0,
  });
  expect(
    [...drafts.kept.values()].map((draft) => draft.document.text).toSorted(),
  ).toStrictEqual(['note: one', 'note: two']);
  expect([...drafts.kept.values()].some((draft) => draft.file)).toBe(false);
});

test('a file the table of contents lists is restored once, under its identifier', async () => {
  const { backup, drafts } = backupOf(true);
  const archive = await writeArchive([
    {
      path: 'manifest.json',
      content: JSON.stringify({
        generator: 'notes.cheminfo.org',
        version: 1,
        drafts: [
          {
            id: 'listed',
            name: 'one.note',
            path: 'drafts/001-one.note',
            createdAt: 1,
            updatedAt: 2,
          },
        ],
      }),
    },
    { path: 'drafts/001-one.note', content: 'note: one' },
    { path: 'drafts/stray.note', content: 'note: beside' },
  ]);

  await expect(backup.read(archive)).resolves.toStrictEqual({
    documents: 0,
    drafts: 2,
    copies: 0,
  });
  expect(drafts.kept.get('listed')?.file).toStrictEqual({
    name: 'one.note',
    modified: true,
  });
});

test('a site whose entries are not loose still refuses what is no backup', async () => {
  const { backup, drafts } = backupOf(false);

  expect(backup.accept).toBe('.zip,application/zip');
  await expect(
    backup.read(
      await writeArchive([{ path: 'one.note', content: 'note: one' }]),
    ),
  ).resolves.toBeUndefined();
  await expect(
    backup.read(new File(['note: one'], 'one.note')),
  ).rejects.toThrow('This file is not a ZIP archive, so nothing was imported.');
  expect(drafts.kept.size).toBe(0);
});

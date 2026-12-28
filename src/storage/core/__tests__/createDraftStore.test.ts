/**
 * The drafts of a site live in a database of their own, which is emptied, not
 * migrated, when the version of the documents they hold is raised.
 */

import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { createDraftStore } from '../createDraftStore.ts';

import { stubIndexedDB } from './fakeIndexedDB.ts';

interface Note {
  text: string;
}

function readNote(value: unknown): Note | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const { text } = value as { text?: unknown };
  return typeof text === 'string' ? { text } : undefined;
}

beforeEach(() => {
  stubIndexedDB();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/**
 * Keep a draft the way the database of version 1 held it.
 * @param name - The database's name.
 * @param row - The row of the draft.
 * @returns Once it is kept.
 */
function keepInVersionOne(name: string, row: unknown): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name, 1);
    request.addEventListener('upgradeneeded', () => {
      request.result.createObjectStore('drafts', { keyPath: 'id' }).put(row);
    });
    request.addEventListener('success', () => {
      request.result.close();
      resolve();
    });
    request.addEventListener('error', () => {
      reject(
        request.error ?? new Error('The database of version 1 did not open.'),
      );
    });
  });
}

test('the drafts of an earlier database version are deleted, not migrated', async () => {
  await keepInVersionOne('notes-cheminfo', {
    id: 'ethanol',
    document: { text: 'CCO' },
    createdAt: 1,
    updatedAt: 2,
  });
  const store = createDraftStore<Note>({
    name: 'notes-cheminfo',
    read: readNote,
  });

  await expect(store.list()).resolves.toStrictEqual([]);

  await store.put({
    id: 'again',
    document: { text: 'CCO' },
    createdAt: 3,
    updatedAt: 4,
  });
  const kept = await store.list();

  expect(kept.map((draft) => draft.id)).toStrictEqual(['again']);
});

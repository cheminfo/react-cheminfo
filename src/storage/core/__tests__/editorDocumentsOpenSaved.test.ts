/**
 * A document saved in this browser opens in a draft of its own: the draft of
 * the document it replaces stays as it was, as when a new document starts.
 */

import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import type { DocumentFile } from '../documentFile.ts';
import { createEditorDocuments } from '../editorDocuments.ts';

import { stubIndexedDB } from './fakeIndexedDB.ts';
import { reactiveSignals } from './reactiveSignals.ts';

interface Doc {
  items: string[];
}

function readDoc(value: unknown): Doc | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const { items } = value as { items?: unknown };
  if (!Array.isArray(items)) return undefined;
  return { items: items.filter((item) => typeof item === 'string') };
}

// Web Locks held by the page, as one browser holds them.
const locks = new Map<string, () => void>();

beforeEach(() => {
  stubIndexedDB();
  const entries = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => entries.set(key, value),
    removeItem: (key: string) => entries.delete(key),
  });
  vi.stubGlobal('sessionStorage', undefined);
  locks.clear();
  vi.stubGlobal('navigator', {
    locks: {
      request: (
        name: string,
        _options: unknown,
        callback: (lock: unknown) => Promise<void> | undefined,
      ) => {
        if (locks.has(name)) return Promise.resolve(callback(null));
        const held = callback({ name });
        locks.set(name, () => undefined);
        return Promise.resolve(held).then(() => {
          locks.delete(name);
        });
      },
      query: () =>
        Promise.resolve({ held: [...locks.keys()].map((name) => ({ name })) }),
    },
  });
  vi.stubGlobal('requestAnimationFrame', (callback: () => void) => {
    callback();
    return 0;
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

test('opening a saved document leaves the draft of the one it replaces as it was', async () => {
  const signals = reactiveSignals();
  const cells = {
    document: signals.signal<Doc>({ items: [] }),
    file: signals.signal<DocumentFile<Doc> | null>(null),
    draftId: signals.signal<string | null>(null),
  };
  const documents = createEditorDocuments<Doc>({
    site: 'test',
    read: readDoc,
    cells,
    signals,
    empty: () => ({ items: [] }),
    isEmpty: (document) => document.items.length === 0,
    open: (document) => {
      cells.document.value = document;
    },
    notify: () => undefined,
    figure: () => Promise.resolve('<svg xmlns="http://www.w3.org/2000/svg"/>'),
  });
  const stop = await documents.draftSession.start({ linked: true });
  cells.document.value = { items: ['benzene'] };
  await documents.draftSession.flush();
  const replaced = cells.draftId.value;

  documents.openSaved({
    id: 'saved-1',
    name: 'Toluene',
    savedAt: 1,
    data: { items: ['toluene'] },
  });
  await documents.draftSession.flush();

  const kept = new Map<string, Doc>();
  for (const draft of await documents.drafts.list()) {
    kept.set(draft.id, draft.document);
  }

  expect(replaced).not.toBeNull();
  expect(kept.get(replaced ?? '')).toStrictEqual({ items: ['benzene'] });
  expect(cells.draftId.value).not.toBe(replaced);
  expect(kept.get(cells.draftId.value ?? '')).toStrictEqual({
    items: ['toluene'],
  });

  stop();
});

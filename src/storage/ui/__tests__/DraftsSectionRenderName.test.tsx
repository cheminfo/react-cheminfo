// @vitest-environment jsdom
/**
 * A site draws the name of a draft as it likes — a formula through `<MF>` —
 * and is given the draft and its document, to draw only the names it made.
 */

import { act } from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { host, mountRoot, root, unmountRoot } from '../../../__tests__/root.ts';
import type { Draft, DraftStore } from '../../core/createDraftStore.ts';
import type { DraftSession } from '../../core/draftSessionTypes.ts';
import { DraftsSection } from '../DraftsSection.tsx';

beforeEach(() => {
  mountRoot();
  const entries = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => {
      entries.set(key, value);
    },
    removeItem: (key: string) => {
      entries.delete(key);
    },
  });
});

afterEach(() => {
  unmountRoot();
  vi.unstubAllGlobals();
});

const NOW = Date.now();

const DRAFTS: Array<Draft<string>> = [
  { id: 'formula', document: 'C6H12O6', createdAt: NOW, updatedAt: NOW },
  {
    id: 'file',
    document: 'x^2',
    file: { name: 'Square.tex.svg', modified: true },
    createdAt: NOW,
    updatedAt: NOW - 1000,
  },
];

const store: DraftStore<string> = {
  isAvailable: () => Promise.resolve(true),
  list: () => Promise.resolve(DRAFTS),
  get: (id) => Promise.resolve(DRAFTS.find((draft) => draft.id === id)),
  put: () => Promise.resolve(),
  putMany: () => Promise.resolve(),
  delete: () => Promise.resolve(),
};

const session: DraftSession = {
  start: () => Promise.resolve(vi.fn()),
  keep: () => vi.fn(),
  flush: () => Promise.resolve(),
  discardPending: vi.fn(),
  heldElsewhere: () => Promise.resolve(new Set()),
  changed: vi.fn(),
  open: vi.fn(() => Promise.resolve(true)),
};

test('the name is drawn by the site, given the draft and its document', async () => {
  await act(async () => {
    root.render(
      <DraftsSection
        store={store}
        session={session}
        available
        version={0}
        currentId={null}
        live=""
        name={(draft, document) => draft.file?.name ?? document}
        renderName={(name, draft, document) =>
          draft.file ? name : `formula ${name} of ${draft.id}: ${document}`
        }
        notify={vi.fn()}
      />,
    );
    await Promise.resolve();
  });
  act(() => {
    host.querySelector<HTMLButtonElement>('.folder-panel__toggle')?.click();
  });

  expect(
    [...host.querySelectorAll('.folder-panel__open')].map(
      (row) => row.textContent ?? '',
    ),
  ).toStrictEqual([
    expect.stringContaining('formula C6H12O6 of formula: C6H12O6'),
    expect.stringContaining('Square.tex.svg'),
  ]);
});

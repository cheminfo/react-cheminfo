// @vitest-environment jsdom
/**
 * A site whose figure keeps its document in a form of its own opens the files
 * of its folder itself: the panel hands it the file and its handle, and says so
 * when the site could not.
 */
import { act } from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { NoResizeObserver } from '../../../__tests__/dom.ts';
import { host, mountRoot, root, unmountRoot } from '../../../__tests__/root.ts';
import {
  cell,
  memoryDocuments,
} from '../../../storage/core/__tests__/fakeFileSystem.ts';
import { createDocumentSaver } from '../../../storage/core/createDocumentSaver.ts';
import type { DraftStore } from '../../../storage/core/createDraftStore.ts';
import type { DocumentFile } from '../../../storage/core/documentFile.ts';
import type { DraftSession } from '../../../storage/core/draftSessionTypes.ts';
import type { SiteBackup } from '../../../storage/core/siteBackup.ts';
import type { SiteFolder } from '../../../storage/core/siteFolderTypes.ts';
import type { FolderExample } from '../../../storage/ui/ExamplesSection.tsx';
import { EditorFolderPanel } from '../EditorFolderPanel.tsx';

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', NoResizeObserver);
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

function stopNothing(): void {
  // Nothing was subscribed to.
}

const FILE = new File(['<svg/>'], 'Benzene.mechanics.svg');
const HANDLE = {
  name: FILE.name,
  getFile: () => Promise.resolve(FILE),
} as unknown as FileSystemFileHandle;

const FOLDER: SiteFolder = {
  current: () =>
    Promise.resolve({ name: 'Course' } as FileSystemDirectoryHandle),
  writable: vi.fn(),
  choose: vi.fn(),
  readable: () => Promise.resolve(true),
  allow: vi.fn(),
  list: () =>
    Promise.resolve([{ name: FILE.name, handle: HANDLE, modified: 1 }]),
  search: () => Promise.resolve([]),
  folders: () => Promise.resolve([]),
  path: () => [],
  open: vi.fn(),
  createFolder: vi.fn(() => Promise.resolve()),
  forget: vi.fn(),
  changed: vi.fn(),
  subscribe: () => stopNothing,
};

const SAVED = memoryDocuments();

const SAVER = createDocumentSaver<string>({
  site: 'mechanics',
  formats: [
    {
      id: 'figure',
      label: 'Figure',
      extension: '.mechanics.svg',
      picker: { description: 'Figure', accept: { 'image/svg+xml': ['.svg'] } },
      write: (text) => `<svg>${text}</svg>`,
    },
  ],
  document: () => 'bench',
  stem: () => 'figure',
  file: cell<DocumentFile<string> | null>(null),
  savedDocuments: SAVED,
  folder: FOLDER,
});

const DRAFTS: DraftStore<string> = {
  isAvailable: () => Promise.resolve(true),
  list: () => Promise.resolve([]),
  get: () => Promise.resolve(undefined),
  put: () => Promise.resolve(),
  putMany: () => Promise.resolve(),
  delete: () => Promise.resolve(),
};

const SESSION = {
  start: () => Promise.resolve(stopNothing),
  flush: () => Promise.resolve(),
  discardPending: () => undefined,
  heldElsewhere: () => Promise.resolve(new Set()),
  changed: () => undefined,
  open: () => Promise.resolve(true),
  keep: () => stopNothing,
} as DraftSession;

const BACKUP: SiteBackup = {
  write: () => Promise.resolve(undefined),
  read: () => Promise.resolve(undefined),
  fileName: () => 'mechanics-backup.zip',
};

async function openTheFile(
  openFile: (file: File, handle: FileSystemFileHandle) => void | Promise<void>,
  notify: (text: string, intent?: 'success' | 'danger') => void,
): Promise<void> {
  await act(async () => {
    root.render(
      <EditorFolderPanel<string, FolderExample>
        name="Figures"
        testId="figures-panel"
        site="mechanics"
        saver={SAVER}
        notify={notify}
        live="bench"
        empty={false}
        file={null}
        drafts={{
          store: DRAFTS,
          session: SESSION,
          available: true,
          version: 0,
          currentId: null,
        }}
        saved={{ store: SAVED, onOpen: () => undefined }}
        backup={BACKUP}
        openFile={openFile}
      />,
    );
    await Promise.resolve();
    await Promise.resolve();
  });
  const row = [
    ...host.querySelectorAll<HTMLButtonElement>('.folder-panel__open'),
  ].find((button) => button.textContent?.includes(FILE.name));
  await act(async () => {
    row?.click();
    await Promise.resolve();
    await Promise.resolve();
  });
}

test('a file of the folder is handed to the site with its handle, and nothing else is said', async () => {
  const openFile = vi.fn();
  const notify = vi.fn();
  await openTheFile(openFile, notify);

  expect(openFile).toHaveBeenCalledOnce();
  expect(openFile.mock.calls[0]?.[0]).toBe(FILE);
  expect(openFile.mock.calls[0]?.[1]).toBe(HANDLE);
  expect(notify).not.toHaveBeenCalled();
  expect(document.querySelector('.bp6-alert')).toBeNull();
});

test('a site that could not open the file has it said as a file holding no figure', async () => {
  const notify = vi.fn();
  await openTheFile(() => {
    throw new Error('not a drawing');
  }, notify);

  expect(notify.mock.calls).toStrictEqual([
    ['Benzene.mechanics.svg holds no figure of this site to open.', 'danger'],
  ]);
});

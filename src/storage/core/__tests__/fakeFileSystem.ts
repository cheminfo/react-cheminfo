import { vi } from 'vitest';

import type { SavedDocument, SavedDocuments } from '../createSavedDocuments.ts';
import type { Cell } from '../documentFile.ts';
import type { FolderEntry, SiteFolder } from '../siteFolderTypes.ts';

/**
 * A value a test reads and writes as a signal would hold it.
 * @param value - What it holds first.
 * @returns The cell.
 */
export function cell<T>(value: T): Cell<T> {
  const holder = { value, peek: () => holder.value };
  return holder;
}

/**
 * A file of this computer, recording what is written into it.
 * @param name - Its name.
 * @returns Its handle, and what was written into it.
 */
export function fakeFile(name: string) {
  const written: string[] = [];
  const handle = {
    kind: 'file',
    name,
    queryPermission: () => Promise.resolve('granted'),
    createWritable: () =>
      Promise.resolve({
        write: (content: string) => {
          written.push(content);
          return Promise.resolve();
        },
        close: () => Promise.resolve(),
        abort: () => Promise.resolve(),
      }),
    isSameEntry: (other: { name: string }) =>
      Promise.resolve(other.name === name),
    getFile: () => Promise.resolve({ lastModified: 1 }),
  };
  return { handle: handle as unknown as FileSystemFileHandle, written };
}

/**
 * The site's folder, holding the named files.
 * @param names - The files it holds.
 * @param options - Its own name.
 * @param options.name - What the folder is called. Defaults to `'Notebook'`.
 * @returns The folder, and its files by name.
 */
export function fakeFolder(
  names: readonly string[],
  options: { name?: string } = {},
) {
  const { name: folderName = 'Notebook' } = options;
  const files = new Map<string, ReturnType<typeof fakeFile>>();
  for (const name of names) files.set(name, fakeFile(name));
  const directory = {
    kind: 'directory',
    name: folderName,
    getFileHandle: (name: string, created?: { create?: boolean }) => {
      let entry = files.get(name);
      if (!entry && created?.create) {
        entry = fakeFile(name);
        files.set(name, entry);
      }
      return entry
        ? Promise.resolve(entry.handle)
        : Promise.reject(new DOMException('absent', 'NotFoundError'));
    },
  } as unknown as FileSystemDirectoryHandle;
  const folder = {
    writable: () => Promise.resolve(directory),
    list: (): Promise<FolderEntry[]> => {
      const entries: FolderEntry[] = [];
      for (const [name, file] of files) {
        entries.push({ name, handle: file.handle, modified: 1 });
      }
      return Promise.resolve(entries);
    },
    changed: vi.fn(),
  } as unknown as SiteFolder;
  return { folder, files };
}

/**
 * Documents kept in this browser, in memory.
 * @returns The store, with the rows it holds.
 */
export function memoryDocuments(): SavedDocuments<string> & {
  rows: Array<SavedDocument<string>>;
} {
  const rows: Array<SavedDocument<string>> = [];
  return {
    rows,
    isAvailable: () => Promise.resolve(true),
    list: () => Promise.resolve([...rows]),
    named: (name) => Promise.resolve(rows.find((row) => row.name === name)),
    save: (name, data) => {
      const previous = rows.find((row) => row.name === name);
      const row = {
        id: previous?.id ?? `id-${rows.length + 1}`,
        name,
        savedAt: 1,
        data,
      };
      if (previous) rows[rows.indexOf(previous)] = row;
      else rows.push(row);
      return Promise.resolve(row);
    },
    update: (id, data) => {
      const row = rows.find((candidate) => candidate.id === id);
      if (row) row.data = data;
      return Promise.resolve(row);
    },
    rename: () => Promise.resolve(),
    remove: () => Promise.resolve(),
    restore: () => Promise.resolve(0),
    subscribe: () => stopNothing,
  };
}

/**
 * Documents a folder panel lists and never changes.
 * @param documents - What it holds, the latest first.
 * @returns The store.
 */
export function listedDocuments(
  documents: Array<SavedDocument<string>>,
): SavedDocuments<string> {
  return {
    isAvailable: () => Promise.resolve(true),
    list: () => Promise.resolve(documents),
    named: () => Promise.resolve(undefined),
    save: () => Promise.reject(new Error('not in this test')),
    update: () => Promise.resolve(undefined),
    rename: () => Promise.resolve(),
    remove: () => Promise.resolve(),
    restore: () => Promise.resolve(0),
    subscribe: () => stopNothing,
  };
}

/** Where writing a file fails: opening it for writing, or writing into it. */
export type FailingWrite = 'open' | 'write';

/**
 * The site's folder, `Course`, open on its subfolder `Week 3`, keeping what is
 * written into each file: a file is empty from the moment it is created, and
 * gone once removed. It lists its files, as the name dialog reads them.
 * @param files - The files it holds, by name, which it fills.
 * @param failing - The files a write fails on, by name, with `disk full`; read
 * at each write, so a test may name one after a first write went through.
 * @returns The folder.
 */
export function folderOn(
  files: Map<string, Blob | string>,
  failing: Readonly<Record<string, FailingWrite>> = {},
): SiteFolder {
  const directory = {
    kind: 'directory',
    name: 'Course',
    getFileHandle: (name: string, options?: { create?: boolean }) => {
      if (!files.has(name)) {
        if (!options?.create) {
          return Promise.reject(new DOMException('absent', 'NotFoundError'));
        }
        files.set(name, '');
      }
      return Promise.resolve(fileIn(files, name, failing));
    },
    removeEntry: (name: string) =>
      files.delete(name)
        ? Promise.resolve()
        : Promise.reject(new DOMException('absent', 'NotFoundError')),
  } as unknown as FileSystemDirectoryHandle;
  return {
    writable: () => Promise.resolve(directory),
    current: () => Promise.resolve(directory),
    path: () => ['Week 3'],
    list: (extensions: readonly string[]): Promise<FolderEntry[]> => {
      const entries: FolderEntry[] = [];
      for (const name of files.keys()) {
        if (!extensions.some((extension) => name.endsWith(extension))) continue;
        const handle = fileIn(files, name, failing);
        entries.push({ name, handle, modified: 1 });
      }
      return Promise.resolve(entries);
    },
    changed: vi.fn(),
  } as unknown as SiteFolder;
}

/**
 * Documents saved in this browser, as a move sees them: listed in the order
 * given, and gone once removed.
 * @param documents - What it holds.
 * @returns The store, and the documents it still holds.
 */
export function memoryStore<D>(documents: Array<SavedDocument<D>>) {
  const kept = [...documents];
  const store = {
    list: () => Promise.resolve([...kept]),
    remove: (id: string) => {
      const index = kept.findIndex((document) => document.id === id);
      if (index !== -1) kept.splice(index, 1);
      return Promise.resolve();
    },
  } as unknown as SavedDocuments<D>;
  return { store, kept };
}

function stopNothing(): void {
  // Nothing was subscribed to.
}

// A file of `folderOn`: what is written lands in `files`, unless `failing`
// names it.
function fileIn(
  files: Map<string, Blob | string>,
  name: string,
  failing: Readonly<Record<string, FailingWrite>>,
): FileSystemFileHandle {
  return {
    kind: 'file',
    name,
    queryPermission: () => Promise.resolve('granted'),
    isSameEntry: (other: { name: string }) =>
      Promise.resolve(other.name === name),
    createWritable: () => {
      if (failing[name] === 'open') {
        return Promise.reject(new Error('disk full'));
      }
      return Promise.resolve({
        write: (content: Blob | string) => {
          if (failing[name] === 'write') {
            return Promise.reject(new Error('disk full'));
          }
          files.set(name, content);
          return Promise.resolve();
        },
        close: () => Promise.resolve(),
        abort: () => Promise.resolve(),
      });
    },
  } as unknown as FileSystemFileHandle;
}

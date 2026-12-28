import equal from 'fast-deep-equal';

import { errorMessage } from '../../error/core/toError.ts';

import type { SavedDocument, SavedDocuments } from './createSavedDocuments.ts';
import type { Cell, DocumentFile } from './documentFile.ts';
import { splitWritten } from './documentSaverNames.ts';
import type { SaveFormat } from './documentSaverTypes.ts';
import { freeFileName, writeFile } from './fileAccess.ts';
import {
  fileStem,
  holdsEntry,
  missingFolder,
  removeUnwrittenFile,
} from './folderChecks.ts';
import type { SiteFolder } from './siteFolderTypes.ts';

// How many names a document is drawn under before the move gives up, when
// another tab keeps taking the one picked.
const NAME_ATTEMPTS = 3;
const NAME_TAKEN = 'taken';

/** What moving documents out of this browser did. */
export type MoveOutcome =
  | {
      kind: 'moved';
      /** How many documents are now files of the folder. */
      count: number;
      /** The folder they went to, the chosen one first. */
      folder: readonly string[];
    }
  /**
   * Some would not have read back from the file made for them — a figure of
   * the page on screen rather than of the document — so no file was written
   * for them and they stay in the browser; the others moved.
   */
  | {
      kind: 'refused';
      /** How many documents are now files of the folder. */
      count: number;
      /** The folder the others went to, the chosen one first. */
      folder: readonly string[];
      /** The ones still in the browser, by the name each is saved under. */
      names: readonly string[];
    }
  /** The visitor picked no folder, or refused to let the page write it. */
  | { kind: 'cancelled' }
  /** This browser keeps no folder of the computer. */
  | { kind: 'unavailable' }
  /**
   * One could not be written: it and the ones after it stay in the browser.
   * Its `name` is the one it is saved under in the browser.
   */
  | {
      kind: 'failed';
      count: number;
      name: string;
      message: string;
      /**
       * The folder they were to go to, when that folder is no longer on this
       * computer: moved, renamed or deleted since it was chosen.
       * @default undefined — the folder is there
       */
      missingFolder?: string;
      /**
       * The ones before it left in the browser, by the name each is saved
       * under, because their files would not have opened them here again.
       * @default [] — none was
       */
      refused?: readonly string[];
    };

/** What {@link moveToFolder} moves, and where. */
export interface MoveToFolderOptions<D> {
  /** The site's folder: the one open in the panel receives the files. */
  folder: SiteFolder;
  /** The documents saved in this browser. */
  store: SavedDocuments<D>;
  /** The format the files are written in, the site's usual one. */
  format: SaveFormat<D>;
  /** Where the document on screen is kept, moved with it when it is one. */
  file: Cell<DocumentFile<D> | null>;
  /**
   * The documents to move, by their identifier.
   * @default every document saved in this browser
   */
  ids?: readonly string[];
}

/**
 * Move documents saved in this browser to the site's folder on this
 * computer: each becomes a file under its own name, numbered when another
 * file takes it, and leaves the browser once the file is written. A document
 * its file would not read back as — a figure of the page on screen, drawn
 * whatever the document — gets no file and stays in the browser. The one on
 * screen stays on screen, and Save then writes over its file. Call it from a
 * click: the browser asks for the folder, or for leave to write it, only then.
 * @param options - See {@link MoveToFolderOptions}.
 * @returns What was done.
 */
export async function moveToFolder<D>(
  options: MoveToFolderOptions<D>,
): Promise<MoveOutcome> {
  const { folder, store, format, file, ids } = options;
  const directory = await folder.writable();
  if (directory === null) return { kind: 'cancelled' };
  if (directory === undefined) return { kind: 'unavailable' };
  const wanted = ids ? new Set(ids) : undefined;
  const listed = await store.list();
  const documents = listed.filter(
    (document) => !wanted || wanted.has(document.id),
  );
  let count = 0;
  const refused: string[] = [];
  let failure: { name: string; message: string } | undefined;
  for (const document of documents) {
    try {
      // eslint-disable-next-line no-await-in-loop -- one at a time: each name must be free of the files written before, and a failure leaves the rest in the browser
      const handle = await moveOne(directory, document, format, store);
      if (handle === undefined) {
        refused.push(document.name);
        continue;
      }
      const kept = file.peek();
      if (kept?.savedId === document.id) {
        file.value = { name: handle.name, handle, saved: kept.saved };
      }
    } catch (error) {
      failure = { name: document.name, message: errorMessage(error) };
      break;
    }
    count++;
  }
  folder.changed();
  if (failure) {
    const missing = await missingFolder(directory);
    return {
      kind: 'failed',
      count,
      ...failure,
      ...(missing === undefined ? {} : { missingFolder: missing }),
      ...(refused.length === 0 ? {} : { refused }),
    };
  }
  const root = await folder.current();
  const where = [root?.name ?? directory.name, ...folder.path()];
  return refused.length === 0
    ? { kind: 'moved', count, folder: where }
    : { kind: 'refused', count, folder: where, names: refused };
}

// Write one document as a file of the folder, under a name no file takes yet,
// then forget it in the browser. What would not read back as the document is
// never written, and the document stays: `undefined` says so.
async function moveOne<D>(
  directory: FileSystemDirectoryHandle,
  document: SavedDocument<D>,
  format: SaveFormat<D>,
  store: SavedDocuments<D>,
): Promise<FileSystemFileHandle | undefined> {
  let written: Awaited<ReturnType<typeof writeUnderFreeName>> = NAME_TAKEN;
  for (let attempt = 0; attempt < NAME_ATTEMPTS; attempt++) {
    // eslint-disable-next-line no-await-in-loop -- a name another tab took while the document was drawn is tried again, in turn
    written = await writeUnderFreeName(directory, document, format);
    if (written !== NAME_TAKEN) break;
  }
  if (written === NAME_TAKEN) {
    throw new Error(
      `each free name was taken while ${document.name} was drawn`,
    );
  }
  if (written !== undefined) await store.remove(document.id);
  return written;
}

// The name is written into the file, so it is picked before the document is
// drawn. A name another tab took meanwhile is never written over: the move
// draws the document again under the next free one. A file made and then not
// written, on a full disk, is taken away again.
async function writeUnderFreeName<D>(
  directory: FileSystemDirectoryHandle,
  document: SavedDocument<D>,
  format: SaveFormat<D>,
): Promise<FileSystemFileHandle | undefined | typeof NAME_TAKEN> {
  const name = await freeFileName(
    directory,
    fileStem(document.name),
    format.extension,
  );
  const { content } = splitWritten(
    await format.write(document.data, undefined, name),
  );
  if (!(await holdsDocument(format, content, document.data))) return undefined;
  if (await holdsEntry(directory, name)) return NAME_TAKEN;
  const handle = await directory.getFileHandle(name, { create: true });
  try {
    await writeFile(handle, () => Promise.resolve(content));
  } catch (error) {
    await removeUnwrittenFile(directory, name);
    throw error;
  }
  return handle;
}

/**
 * Whether what a format wrote for a document holds that document, as the
 * format reads it back. Both sides go through JSON, as a figure's state does,
 * so a typed array, or keys in another order, still read as the same document.
 * @param format - The format the file is written in.
 * @param content - What it wrote for the document.
 * @param document - The document, as the browser keeps it.
 * @returns `true` when the format reads nothing back, or reads the document.
 */
async function holdsDocument<D>(
  format: SaveFormat<D>,
  content: Blob | string,
  document: D,
): Promise<boolean> {
  if (format.readBack === undefined) return true;
  try {
    const read = await format.readBack(content);
    return equal(throughJson(read), throughJson(document));
  } catch {
    return false;
  }
}

function throughJson(value: unknown): unknown {
  const text = JSON.stringify(value);
  return text === undefined ? undefined : (JSON.parse(text) as unknown);
}

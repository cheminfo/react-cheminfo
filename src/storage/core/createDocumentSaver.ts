import { errorMessage } from '../../error/core/toError.ts';
import {
  readStorageText,
  removeStorageEntry,
  writeStorageText,
} from '../../state/core/storageEntry.ts';

import { createSiteFolder } from './createSiteFolder.ts';
import type { DocumentPartsKept, SaveTarget } from './documentFile.ts';
import { SAVE_TARGETS } from './documentFile.ts';
import {
  namesInBrowser,
  namesInFolder,
  suggestedChoice,
  writesName,
} from './documentSaverNames.ts';
import type {
  DocumentSaver,
  DocumentSaverOptions,
  SaveChoice,
  SaveOutcome,
} from './documentSaverTypes.ts';
import { createDocumentWriter } from './documentWriter.ts';
import { canPickFiles, canPickFolders, chooseSaveFile } from './fileAccess.ts';
import { fileStem } from './folderChecks.ts';
import { moveToFolder } from './moveToFolder.ts';
import { saveInBrowser } from './saveInBrowser.ts';
import { saveInFolder } from './saveInFolder.ts';

/**
 * Save a site's documents in one of four places — a file the visitor picks,
 * the site's folder, this browser, or a download — and remember the place, so
 * Ctrl+S asks once and never again. The file a document is kept in is a
 * signal the site's draft keeps, so Save still writes there after a reload.
 * @param options - See {@link DocumentSaverOptions}.
 * @returns See {@link DocumentSaver}.
 */
export function createDocumentSaver<D>(
  options: DocumentSaverOptions<D>,
): DocumentSaver<D> {
  const { site, formats, file, savedDocuments, stem } = options;
  const folder = options.folder ?? createSiteFolder(site);
  const rememberedKey = `${site}:save-target`;

  function targets(): SaveTarget[] {
    return SAVE_TARGETS.filter((target) => {
      if (target === 'file') return canPickFiles();
      if (target === 'folder') return canPickFolders();
      if (target === 'browser') return savedDocuments !== undefined;
      return true;
    });
  }

  function remembered(): SaveTarget | undefined {
    const stored = readStorageText(rememberedKey);
    return targets().find((target) => target === stored);
  }

  const { formatOf, writeOver, download } = createDocumentWriter({
    formats,
    file,
  });

  function suggestion(): SaveChoice {
    return suggestedChoice(formats, file.peek(), {
      offered: targets(),
      remembered: remembered(),
      stem,
    });
  }

  async function inFolder(
    choice: SaveChoice,
    document: D,
    parts: DocumentPartsKept | undefined,
  ): Promise<SaveOutcome> {
    const outcome = await saveInFolder({
      folder,
      stem: choice.name,
      extension: formatOf(choice.format).extension,
      replace: choice.replace === true,
      kept: file.peek()?.handle,
      write: (handle) => writeOver(handle, document, parts, choice.format),
    });
    return outcome ?? download(choice, document, parts);
  }

  async function inBrowser(
    choice: SaveChoice,
    document: D,
  ): Promise<SaveOutcome> {
    if (!savedDocuments) return download(choice, document, undefined);
    try {
      const { outcome, kept } = await saveInBrowser(
        savedDocuments,
        choice.name,
        document,
        file.peek()?.savedId,
        choice.replace === true,
      );
      file.value = kept;
      return outcome;
    } catch (error) {
      return {
        kind: 'failed',
        name: choice.name,
        message: errorMessage(error),
      };
    }
  }

  async function saveTo(choice: SaveChoice): Promise<SaveOutcome> {
    const document = options.document();
    if (document === undefined) return { kind: 'empty' };
    const target = targets().includes(choice.target)
      ? choice.target
      : 'download';
    writeStorageText(rememberedKey, target);
    if (target === 'browser') return inBrowser(choice, document);
    // A file cannot take every name the browser keeps, e.g. a time's colon.
    const named = { ...choice, name: fileStem(choice.name) };
    const format = formatOf(named.format);
    const parts = format.holdsParts
      ? { view: named.view, workspace: named.workspace }
      : undefined;
    if (target === 'file') {
      const name = `${named.name}${format.extension}`;
      const handle = await chooseSaveFile(name, format.picker);
      if (handle === null) return { kind: 'cancelled' };
      if (handle === undefined) return download(named, document, parts);
      return writeOver(handle, document, parts, format.id);
    }
    if (target === 'folder') return inFolder(named, document, parts);
    return download(named, document, parts);
  }

  return {
    formats,
    folder,
    file,
    ...(savedDocuments ? { savedDocuments } : {}),
    targets,
    remembered,
    remember: (target) => {
      if (target === undefined) removeStorageEntry(rememberedKey);
      else writeStorageText(rememberedKey, target);
    },
    takenNames: (target) => {
      const kept = file.peek();
      if (target === 'browser') {
        return savedDocuments
          ? namesInBrowser(savedDocuments, kept?.savedId)
          : Promise.resolve(new Map());
      }
      return namesInFolder(folder, formats, kept?.handle?.name);
    },
    suggestion,
    save: async () => {
      const document = options.document();
      if (document === undefined) return { kind: 'empty' };
      const kept = file.peek();
      if (kept?.handle && writesName(formats, kept.handle.name)) {
        return writeOver(kept.handle, document, kept.parts, kept.format);
      }
      if (kept?.savedId && savedDocuments) {
        const saved = await savedDocuments.update(kept.savedId, document);
        if (saved) {
          file.value = { name: saved.name, savedId: saved.id, saved: document };
          return { kind: 'saved', target: 'browser', name: saved.name };
        }
      }
      const target = remembered();
      if (target === undefined) return { kind: 'choose' };
      if (target === 'folder' || target === 'browser') {
        return { kind: 'name', target };
      }
      return saveTo({ ...suggestion(), target });
    },
    saveTo,
    moveToFolder: async (ids) =>
      savedDocuments
        ? moveToFolder({
            folder,
            store: savedDocuments,
            format: formats[0],
            file,
            ids,
          })
        : { kind: 'moved', count: 0, folder: [] },
  };
}

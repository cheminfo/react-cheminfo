/**
 * Everything an editor keeps its documents with, wired once the way every
 * editor of the family wires it: the drafts kept as the document changes,
 * the documents saved in this browser under a name, their backup, and Save,
 * which writes the figure that opens here again.
 */

import { createDocumentSaver } from './createDocumentSaver.ts';
import { createDraftSession } from './createDraftSession.ts';
import { createDraftStore } from './createDraftStore.ts';
import type { SavedDocument } from './createSavedDocuments.ts';
import { createSavedDocuments } from './createSavedDocuments.ts';
import { createDraftStatus } from './draftKeeping.ts';
import type {
  EditorDocuments,
  EditorDocumentsOptions,
} from './editorDocumentsTypes.ts';
import { figureSaveFormats } from './figureSaveFormats.ts';
import { createSiteBackup } from './siteBackup.ts';

/**
 * Wire an editor's drafts, saved documents, backup and Save.
 * @param options - The site, its document and how it is read and shown.
 * @returns The stores, the saver, and the moves around them.
 */
export function createEditorDocuments<D>(
  options: EditorDocumentsOptions<D>,
): EditorDocuments<D> {
  const { site, read, cells, signals, empty, isEmpty, open } = options;
  const { notify, figure, shown, language, entries } = options;
  const { readFigure, view, workspace, documentGenerator } = options;
  const { extraFormats = [], draftsName } = options;
  const { limit, keepSaved = true, stem = () => 'figure' } = options;
  const { generator = `${site}.cheminfo.org` } = options;
  const { document: onScreen, file, draftId } = cells;
  const name = `${site}-cheminfo`;
  const draftsUnder = draftsName ?? name;
  const draftStatus = createDraftStatus(signals.signal);
  const drafts = createDraftStore<D>({ name: draftsUnder, read });
  const draftSession = createDraftSession<D>({
    scope: draftsUnder,
    store: drafts,
    cells,
    status: draftStatus,
    signals,
    empty,
    isEmpty,
    reset: (document) => {
      open(document, { forget: true });
    },
    notify,
    keepSaved,
    ...(limit === undefined ? {} : { limit }),
    ...(shown ? { shown } : {}),
    ...(language ? { language } : {}),
  });
  const saved = createSavedDocuments<D>({ name, read });
  const backup = createSiteBackup({
    stem: name,
    generator,
    documents: saved,
    drafts: {
      store: drafts,
      session: draftSession,
      current: () => draftId.peek(),
    },
    ...(entries ? { entries } : {}),
  });
  const [figureFormat, documentFormat] = figureSaveFormats<D>({
    site,
    figure,
    // An editor's figure carries its document as its data, as it is.
    documentOf: (states) => states.data?.value as D | undefined,
    ...(readFigure ? { readFigure } : {}),
    ...(view ? { view } : {}),
    ...(workspace ? { workspace } : {}),
    ...(documentGenerator ? { generator: documentGenerator } : {}),
  });
  const saver = createDocumentSaver<D>({
    site,
    formats: [figureFormat, documentFormat, ...extraFormats],
    document: () => {
      const document = onScreen.peek();
      return isEmpty(document) ? undefined : document;
    },
    stem,
    file,
    savedDocuments: saved,
  });

  function markSaved(document: SavedDocument<D>): void {
    file.value = {
      name: document.name,
      savedId: document.id,
      saved: document.data,
    };
  }

  function keepNowhere(): void {
    signals.batch(() => {
      file.value = null;
      draftId.value = null;
    });
  }

  return {
    drafts,
    draftSession,
    draftStatus,
    saved,
    backup,
    saver,
    markSaved,
    openSaved: (document) => {
      // One change: the draft of the document it replaces stays as it was.
      signals.batch(() => {
        open(document.data, { forget: false });
        keepNowhere();
        markSaved(document);
      });
    },
    keepInFile: (handle) => {
      file.value = {
        name: handle.name,
        handle,
        saved: onScreen.peek(),
      };
    },
    keepNowhere,
  };
}

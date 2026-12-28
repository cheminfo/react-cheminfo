import type { Language } from '../../i18n/core/languages.ts';
import type { Cell, SignalTools } from '../../state/core/cells.ts';

import type { BackupEntryCodec } from './backupEntries.ts';
import type { DraftStore } from './createDraftStore.ts';
import type { SavedDocument, SavedDocuments } from './createSavedDocuments.ts';
import type { DocumentSaver, SaveFormat } from './documentSaverTypes.ts';
import type {
  DraftCells,
  DraftSession,
  DraftStatus,
} from './draftSessionTypes.ts';
import type { SiteBackup } from './siteBackup.ts';

/** What an editor keeps its documents with. */
export interface EditorDocumentsOptions<D> {
  /**
   * The site's name, as its figures name it: its stores are
   * `<site>-cheminfo`, its backups say `<site>.cheminfo.org` made them.
   */
  site: string;
  /**
   * Who a backup says made it.
   * @default `${site}.cheminfo.org`
   */
  generator?: string;
  /**
   * The name the drafts are kept under, in this browser's database and in the
   * keys that tell its tabs apart: for a site whose drafts were first kept
   * under another name, which they keep so that none is lost.
   * @default `${site}-cheminfo`
   */
  draftsName?: string;
  /** Read a kept document, trusted for nothing. */
  read: (value: unknown) => D | undefined;
  /** The document on screen, the file it is kept in and its draft. */
  cells: DraftCells<D>;
  /** The site's `batch`, `effect`, `untracked` and `signal`. */
  signals: SignalTools & { signal: <T>(value: T) => Cell<T> };
  /** An empty document. */
  empty: () => D;
  /** Whether a document holds nothing worth keeping. */
  isEmpty: (document: D) => boolean;
  /**
   * Show a document in place of the one on screen: `forget` for a draft
   * reopened, which leaves nothing to undo behind it.
   */
  open: (document: D, options: { forget: boolean }) => void;
  /**
   * Once a draft is on screen: clear the selection, frame it.
   * @default nothing more is done
   */
  shown?: () => void;
  /** Say something to the visitor, in the status line. */
  notify: (text: string, intent?: 'success' | 'danger') => void;
  /**
   * The figure of the document it is given, as the SVG that opens here again,
   * carrying that document as its `data`. It must draw that document, not the
   * page: a move to this computer writes every document saved in this browser
   * through it, and keeps in the browser any whose figure does not carry it.
   * @param document - The document to draw: the one on screen for Save, a
   * saved one for a move.
   * @returns The SVG.
   */
  figure: (document: D) => Promise<string>;
  /**
   * The document a figure holds, read from its text, for a site whose figure
   * keeps its document in a form of its own rather than as its `data`.
   * @param svg - The figure's text.
   * @returns The document, or `undefined` when the figure holds none.
   * @default the `data` the figure carries
   */
  readFigure?: (svg: string) => Promise<D | undefined> | D | undefined;
  /**
   * The formats Save as offers after the two the library writes, the site's
   * own: a PDF, a deck, a notation another program opens. Each is written from
   * the document it is given.
   * @default none
   */
  extraFormats?: ReadonlyArray<SaveFormat<D>>;
  /**
   * Where the view stands, which the site's own file keeps when the visitor
   * asks for it.
   * @default undefined — the file holds no view
   */
  view?: () => unknown;
  /**
   * The preferences the site's own file keeps as its workspace when the
   * visitor asks for it, keyed as the site's bucket keeps them.
   * @default undefined — the file holds no workspace
   */
  workspace?: () => Record<string, unknown>;
  /**
   * The build that writes the site's own file, e.g. `draw.cheminfo.org 1.4.0`.
   * @default undefined — the file names no build
   */
  documentGenerator?: string;
  /**
   * How a backup writes a document or a draft: a file of the site's own that
   * opens in any viewer, such as its SVG, in place of JSON.
   * @default undefined — a JSON file
   */
  entries?: BackupEntryCodec<D>;
  /**
   * The name a new file is offered under, before its extension.
   * @default 'figure'
   */
  stem?: () => string;
  /**
   * How many drafts are kept.
   * @default 20
   */
  limit?: number;
  /**
   * Whether a draft also keeps the document as it was last saved.
   * @default true
   */
  keepSaved?: boolean;
  /**
   * The language messages are said in.
   * @default English
   */
  language?: () => Language;
}

/** What an editor keeps its documents with, and the moves around them. */
export interface EditorDocuments<D> {
  /** Where the drafts are written. */
  drafts: DraftStore<D>;
  /** The site's draft session. */
  draftSession: DraftSession;
  /** What a drafts list reads. */
  draftStatus: DraftStatus;
  /** The documents saved in this browser under a name. */
  saved: SavedDocuments<D>;
  /** Everything kept in this browser, out as one file and back in. */
  backup: SiteBackup;
  /** Save and Save as, wired to the document on screen. */
  saver: DocumentSaver<D>;
  /** Remember that the document on screen is the one just saved. */
  markSaved: (document: SavedDocument<D>) => void;
  /**
   * Open a document saved in this browser, in one change: undo brings back
   * the one before, and the draft of that one stays in the Drafts list.
   */
  openSaved: (document: SavedDocument<D>) => void;
  /** Keep the document in the file it was opened from, which Save writes. */
  keepInFile: (handle: FileSystemFileHandle) => void;
  /** The document on screen is kept in no file and no draft. */
  keepNowhere: () => void;
}

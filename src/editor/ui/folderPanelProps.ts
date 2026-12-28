import type { ComponentType, ReactNode } from 'react';

import type { OpenFigureOptions } from '../../host/ui/useOpenFigure.tsx';
import type { PanelFrameProps } from '../../panel/ui/PanelFrame.tsx';
import type { DocumentFile } from '../../storage/core/documentFile.ts';
import type {
  DocumentSaver,
  NamedTarget,
} from '../../storage/core/documentSaverTypes.ts';
import type { SiteBackup } from '../../storage/core/siteBackup.ts';
import type { FolderExample } from '../../storage/ui/ExamplesSection.tsx';
import type { ConfirmOpen } from '../../storage/ui/useOpenConfirmation.tsx';

import type {
  EditorFolderDrafts,
  EditorFolderExamples,
  EditorFolderSaved,
} from './FolderPanelSections.tsx';

/** What an editor's folder panel is given, however it opens a file. */
export interface EditorFolderPanelBaseProps<D, E extends FolderExample> {
  /** The panel's name, as the rail titles it: `Figures`, `Charts`. */
  name: string;
  /** What a test finds the panel by: `figures-panel`. */
  testId: string;
  /** The site the figures belong to, `TOOL.name`. */
  site: string;
  /** The site's saver. */
  saver: DocumentSaver<D>;
  /** Says what a save or an open did: the status line's `say`. */
  notify: (text: string, intent?: 'success' | 'danger') => void;
  /** The document on screen. */
  live: D;
  /** Whether there is nothing on screen to save. */
  empty: boolean;
  /** Where the document on screen is kept. */
  file: DocumentFile<D> | null;
  /** The drafts this browser keeps as the visitor works. */
  drafts: EditorFolderDrafts<D>;
  /** The documents saved in this browser under a name. */
  saved: EditorFolderSaved<D>;
  /** The site's backup, written and read by the toolbar. */
  backup: SiteBackup;
  /**
   * The examples to start from; null for none.
   * @default null
   */
  examples?: EditorFolderExamples<E> | null;
  /**
   * What is asked before a file, a saved document or an example replaces the
   * document on screen.
   * @default undefined — nothing is asked, Undo brings it back
   */
  confirmOpen?: ConfirmOpen;
  /**
   * The places the toolbar saves in, in this order.
   * @default ['folder', 'browser']
   */
  savePlaces?: readonly NamedTarget[];
  /**
   * Toolbar items after the save items: a save in this browser of its own.
   * @default undefined
   */
  afterSave?: ReactNode;
  /**
   * Toolbar items after Back up and Restore: a toggle of the site's.
   * @default undefined
   */
  afterBackup?: ReactNode;
  /**
   * Whether the panel starts with where the document on screen is kept.
   * @default !(empty && file === null)
   */
  placeLine?: boolean;
  /**
   * What the site's files end with, as the folder lists them.
   * @default the extensions of the saver's formats
   */
  extensions?: readonly string[];
  /**
   * The panel's frame.
   * @default PanelFrame
   */
  frame?: ComponentType<PanelFrameProps>;
  /**
   * Sections of the site's own, after the examples.
   * @default undefined
   */
  children?: ReactNode;
}

/**
 * What an editor's folder panel is given when a file of the folder shows a
 * figure of the site, which the panel opens and reports on itself.
 */
export interface EditorFolderPanelProps<
  D,
  E extends FolderExample,
> extends EditorFolderPanelBaseProps<D, E> {
  /** Show a figure of the site opened from a file of the folder. */
  onOpen: OpenFigureOptions['onOpen'];
  /**
   * Take in the workspace a document of the site was saved with.
   * @default undefined — a document opens on its figure alone
   */
  onWorkspace?: OpenFigureOptions['onWorkspace'];
  /**
   * Keep the file of the folder just opened as the one Save writes over.
   * @param handle - The file.
   */
  keepInFile: (handle: FileSystemFileHandle) => void;
  /**
   * Not with `onOpen`: see {@link EditorFolderPanelOpenFileProps}.
   * @default undefined
   */
  openFile?: never;
}

/**
 * What an editor's folder panel is given when the site opens the files of its
 * folder itself: a figure that carries its document in a form of its own, or
 * files of more kinds than a figure.
 */
export interface EditorFolderPanelOpenFileProps<
  D,
  E extends FolderExample,
> extends EditorFolderPanelBaseProps<D, E> {
  /**
   * Open a file of the folder, as the site's own Open does: it keeps the file
   * as the one Save writes over, and says what went wrong. A rejection is said
   * as a file holding nothing of the site.
   * @param file - The file.
   * @param handle - Its handle, which Save writes over.
   */
  openFile: (file: File, handle: FileSystemFileHandle) => void | Promise<void>;
  /**
   * Not with `openFile`: the site opens the file.
   * @default undefined
   */
  onOpen?: never;
  /**
   * Not with `openFile`: the site opens the file.
   * @default undefined
   */
  onWorkspace?: never;
  /**
   * Not with `openFile`: the site opens the file.
   * @default undefined
   */
  keepInFile?: never;
}

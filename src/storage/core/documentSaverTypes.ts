import type { SavedDocuments } from './createSavedDocuments.ts';
import type { SiteFolder } from './createSiteFolder.ts';
import type {
  Cell,
  DocumentFile,
  DocumentPartsKept,
  ReadonlyCell,
  SaveTarget,
} from './documentFile.ts';
import type { PickerType } from './fileAccess.ts';
import type { MoveOutcome } from './moveToFolder.ts';

/**
 * What a format writes: the file's content, or the content with a sentence
 * saying what the file could not hold, which Save reports beside the name.
 */
export type WrittenContent =
  Blob | string | { content: Blob | string; note: string };

/** A format a site saves its documents in. */
export interface SaveFormat<D> {
  /** Its identifier, e.g. `document` or `svg`. */
  id: string;
  /**
   * What Save as calls it: its words, or a key of the chrome's catalog, which
   * is said in the language of the page.
   */
  label: string;
  /** The extension its files take, e.g. `.write.html`. */
  extension: string;
  /** What the browser's file picker calls it, and the types it accepts. */
  picker: PickerType;
  /**
   * Whether it can carry the view and the workspace beside the data.
   * @default false
   */
  holdsParts?: boolean;
  /**
   * Whether Save as offers it now: a format that needs the page laid out on
   * sheets, or a document of a kind it can hold, is left out of the dialog
   * while it cannot be written. Read each time the dialog opens; a file that
   * is already in it is still written in it.
   * @default undefined — always offered
   */
  available?: () => boolean;
  /**
   * The file's content, given the name it is saved under: drawn from the
   * document it is given, never from the page on screen, since a move out of
   * the browser writes every saved document through it. A format that has to
   * leave something out says so with a note, which Save reports.
   */
  write: (
    document: D,
    parts: DocumentPartsKept | undefined,
    name: string,
  ) => Promise<WrittenContent> | WrittenContent;
  /**
   * The document a file of this format holds, read back from what `write`
   * wrote, or `undefined` when it holds none; one that throws holds none. A
   * move out of the browser writes a file, and forgets the browser's copy,
   * only when this is that copy as the browser keeps it, compared through
   * JSON, so key order, typed arrays and undefined fields make no difference.
   * @default undefined — the file is not read back, and is trusted
   */
  readBack?: (content: Blob | string) => Promise<unknown>;
}

/** Where and how to save, as the visitor chose it. */
export interface SaveChoice {
  /** The name, without its extension. */
  name: string;
  /** Where the document is kept. */
  target: SaveTarget;
  /** The format, by its identifier. */
  format: string;
  /** Keep the view with the data, in a format that holds it. */
  view: boolean;
  /** Keep the workspace with the data, in a format that holds it. */
  workspace: boolean;
  /**
   * In the folder, write over a file already going by that name: the name
   * dialog said so before.
   * @default false — the name another file takes gets ` (2)`
   */
  replace?: boolean;
}

/** The places a new document is saved in under a name it is asked for. */
export type NamedTarget = 'folder' | 'browser';

/** What `createDocumentSaver` saves, and where it keeps it. */
export interface DocumentSaverOptions<D> {
  /** The site, e.g. `write`: names its folder and the choice it remembers. */
  site: string;
  /** The formats it saves in, the usual one first. */
  formats: readonly [SaveFormat<D>, ...Array<SaveFormat<D>>];
  /**
   * The document now.
   * @returns It, or `undefined` while there is nothing to save.
   */
  document: () => D | undefined;
  /**
   * The name a document never saved is offered, without its extension.
   * @returns E.g. its title, or the minute it is saved.
   */
  stem: () => string;
  /** Where the document on screen is kept; the site's draft keeps it too. */
  file: Cell<DocumentFile<D> | null>;
  /**
   * The documents kept in this browser under a name, which "In this browser"
   * saves into.
   * @default undefined — that place is not offered
   */
  savedDocuments?: SavedDocuments<D>;
  /**
   * The folder "In a folder" saves into.
   * @default createSiteFolder(site)
   */
  folder?: SiteFolder;
}

/** What a save did. */
export type SaveOutcome =
  | {
      kind: 'saved';
      target: SaveTarget;
      /** The name it was kept under. */
      name: string;
      /** The name asked for, when another document already took it. */
      wanted?: string;
      /**
       * What the format left out of the file, in the words it gave.
       * @default undefined — it left nothing out
       */
      note?: string;
    }
  | { kind: 'choose' }
  /** A new document, going where Save was told: the page asks its name. */
  | { kind: 'name'; target: NamedTarget }
  | { kind: 'cancelled' }
  | { kind: 'empty' }
  | {
      kind: 'failed';
      name: string;
      message: string;
      /**
       * The folder it was to be written in, when that folder is no longer on
       * this computer: moved, renamed or deleted since it was chosen.
       * @default undefined — the folder is there, or none was used
       */
      missingFolder?: string;
    };

/** Save and Save as, the same way on every site of the family. */
export interface DocumentSaver<D> {
  /** The site's formats. */
  readonly formats: readonly [SaveFormat<D>, ...Array<SaveFormat<D>>];
  /** The site's folder. */
  readonly folder: SiteFolder;
  /** Where the document on screen is kept: what `documentPlace` reads. */
  readonly file: ReadonlyCell<DocumentFile<D> | null>;
  /**
   * The documents kept in this browser under a name.
   * @default undefined — the site keeps none
   */
  readonly savedDocuments?: SavedDocuments<D>;
  /** The places this browser offers, here. */
  targets: () => SaveTarget[];
  /** The place chosen before, while this browser still offers it. */
  remembered: () => SaveTarget | undefined;
  /**
   * Choose where Save keeps a new document, or `undefined` to ask each time.
   * @param target - The place.
   */
  remember: (target: SaveTarget | undefined) => void;
  /**
   * The names the documents of a place go by, by their key: the files of the
   * folder open in the panel, without their extension, or the documents
   * saved in this browser.
   * @param target - The place.
   * @returns The names, for the name dialog to say what a name replaces.
   */
  takenNames: (target: NamedTarget) => Promise<ReadonlyMap<string, string>>;
  /** What Save as opens on: where the document is, else what was chosen. */
  suggestion: () => SaveChoice;
  /**
   * Save: over the file the document is kept in, else where the visitor
   * chose before. Call it from the key or the click that saves: a browser
   * opens its picker only while one lasts.
   * @returns `choose` when nothing was chosen yet: the page asks where;
   * `name` for a new document going to the folder or this browser: the page
   * asks its name.
   */
  save: () => Promise<SaveOutcome>;
  /**
   * Save where the visitor just chose, and remember the place for the next
   * documents. Call it from the click that chose.
   */
  saveTo: (choice: SaveChoice) => Promise<SaveOutcome>;
  /**
   * Move documents saved in this browser to the site's folder on this
   * computer, as files of the site's usual format. Call it from a click.
   * @param ids - The documents; every one saved in this browser by default.
   * @returns What was done.
   */
  moveToFolder: (ids?: readonly string[]) => Promise<MoveOutcome>;
}

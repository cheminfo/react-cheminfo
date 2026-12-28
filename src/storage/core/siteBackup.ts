import { isArchive, readArchive } from './archiveFiles.ts';
import type { BackupDrafts } from './backupDraftsRestore.ts';
import {
  loneDraft,
  restoreDrafts,
  strayDrafts,
} from './backupDraftsRestore.ts';
import type { BackupEntryCodec } from './backupEntries.ts';
import {
  JSON_ENTRIES,
  numberedEntry,
  readBackupEntry,
} from './backupEntries.ts';
import type { ArchiveEntry } from './backupFiles.ts';
import { backupFileName, filesByPath, writeArchive } from './backupFiles.ts';
import type { BackupManifest } from './backupManifest.ts';
import { BACKUP_MANIFEST, readBackupManifest } from './backupManifest.ts';
import type { Draft } from './createDraftStore.ts';
import type { SavedDocument, SavedDocuments } from './createSavedDocuments.ts';

export type { BackupDrafts } from './backupDraftsRestore.ts';

/** What a site backs up. */
export interface SiteBackupOptions<D> {
  /** Names the archive, `<stem>-backup-<date>.zip`, e.g. `write-cheminfo`. */
  stem: string;
  /** Who writes it, kept in its table of contents, e.g. `write.cheminfo.org`. */
  generator: string;
  /** The documents saved in this browser under a name. */
  documents: SavedDocuments<D>;
  /**
   * The drafts, for a site that keeps several of them.
   * @default undefined — the backup holds the saved documents alone
   */
  drafts?: BackupDrafts<D>;
  /**
   * How each document and draft is written into the archive and read back.
   * @default JSON_ENTRIES — the JSON the site stores
   */
  entries?: BackupEntryCodec<D>;
}

/** How many of each came back from a backup. */
export interface RestoredBackup {
  /** The documents saved under a name. */
  documents: number;
  /** The drafts. */
  drafts: number;
  /** The drafts open in another tab, which came back as copies of their own. */
  copies: number;
}

/** A site's backup: everything it keeps in this browser, as one file. */
export interface SiteBackup {
  /**
   * The archive.
   * @returns It, or undefined while nothing is kept.
   */
  write: () => Promise<Blob | undefined>;
  /**
   * Take everything in an archive back.
   * @returns How many came back; undefined when the file is a ZIP archive
   * but no backup.
   * @throws {Error} When the file is not a ZIP archive.
   */
  read: (file: Blob) => Promise<RestoredBackup | undefined>;
  /** The name the archive is downloaded under, dated today. */
  fileName: () => string;
  /**
   * What the Restore file picker accepts: the archive, and a lone file of the
   * site's own format when its entries are loose.
   * @default '.zip,application/zip'
   */
  accept?: string;
}

/** What the Restore file picker accepts for a ZIP archive. */
export const ARCHIVE_ACCEPT = '.zip,application/zip';

// An archive with no table of contents, which only a loose codec reads.
const NO_MANIFEST: { manifest: BackupManifest; folder: string } = {
  manifest: {
    generator: '',
    version: 1,
    exportedAt: 0,
    documents: [],
    drafts: [],
  },
  folder: '',
};

/**
 * Everything a site keeps in this browser — the documents saved under a name
 * and, where it keeps several, its drafts — out as one ZIP archive, and the
 * same archive back in. Each document is the JSON the site stores, read again
 * by the site's own reader on the way back, so a backup taken by an older
 * build cannot break the page. Restoring twice changes nothing: a document
 * replaces the one of its name, a draft the one of its identifier.
 * @param options - See {@link SiteBackupOptions}.
 * @returns See {@link SiteBackup}.
 */
export function createSiteBackup<D>(options: SiteBackupOptions<D>): SiteBackup {
  const { stem, generator, documents, drafts, entries: own } = options;
  const codec = own ?? (JSON_ENTRIES as BackupEntryCodec<D>);
  const { extension, loose = false } = codec;
  return {
    write: async () => {
      if (drafts) await drafts.session.flush();
      const saved = (await documents.isAvailable())
        ? await documents.list()
        : [];
      const kept =
        drafts && (await drafts.store.isAvailable())
          ? await drafts.store.list()
          : [];
      if (saved.length === 0 && kept.length === 0) return undefined;
      const manifest: BackupManifest = {
        generator,
        version: 1,
        exportedAt: Date.now(),
        documents: [],
        drafts: [],
      };
      const writing: Array<Promise<string>> = [];
      for (const document of saved) {
        writing.push(Promise.resolve(codec.write(document.data)));
      }
      for (const draft of kept) {
        writing.push(Promise.resolve(codec.write(draft.document)));
      }
      const texts = await Promise.all(writing);
      const entries: ArchiveEntry[] = [];
      for (const [index, document] of saved.entries()) {
        const path = `documents/${numberedEntry(index, document.name, 'document', extension)}`;
        entries.push({ path, content: texts[index] ?? '' });
        manifest.documents.push({
          id: document.id,
          name: document.name,
          savedAt: document.savedAt,
          path,
        });
      }
      for (const [index, draft] of kept.entries()) {
        const name = draft.file?.name;
        const called = name ?? codec.name?.(draft.document) ?? '';
        const path = `drafts/${numberedEntry(index, called, 'draft', extension)}`;
        entries.push({ path, content: texts[saved.length + index] ?? '' });
        manifest.drafts.push({
          id: draft.id,
          ...(name ? { name } : {}),
          createdAt: draft.createdAt,
          updatedAt: draft.updatedAt,
          path,
        });
      }
      entries.unshift({
        path: BACKUP_MANIFEST,
        content: JSON.stringify(manifest, null, 2),
      });
      return writeArchive(entries);
    },
    read: async (file) => {
      if (drafts && loose && !(await isArchive(file))) {
        const alone = await loneDraft(codec, file);
        return {
          documents: 0,
          ...(await restoreDrafts(drafts, alone ? [alone] : [])),
        };
      }
      const files = await readArchive(file);
      const contents = await readBackupManifest(files);
      if (!contents && !(drafts && loose)) return undefined;
      const { manifest, folder } = contents ?? NO_MANIFEST;
      const byPath = filesByPath(files);
      const entriesAt = (paths: ReadonlyArray<{ path: string }>) => {
        const reading: Array<Promise<D | undefined>> = [];
        for (const { path } of paths) {
          reading.push(readBackupEntry(codec, byPath.get(folder + path)));
        }
        return Promise.all(reading);
      };
      const data = await entriesAt(manifest.documents);
      const named: Array<SavedDocument<unknown>> = [];
      for (const [index, entry] of manifest.documents.entries()) {
        const { id, name, savedAt } = entry;
        named.push({ id, name, savedAt, data: data[index] });
      }
      const restored = await documents.restore(named);
      const result: RestoredBackup = {
        documents: restored,
        drafts: 0,
        copies: 0,
      };
      if (!drafts || (manifest.drafts.length === 0 && !loose)) return result;
      const read = await entriesAt(manifest.drafts);
      const incoming: Array<Draft<D>> = [];
      for (const [index, entry] of manifest.drafts.entries()) {
        const document = read[index];
        if (document === undefined) continue;
        incoming.push({
          id: entry.id,
          document,
          createdAt: entry.createdAt,
          updatedAt: entry.updatedAt,
          // The file it was kept in is on another computer: Save asks again.
          ...(entry.name ? { file: { name: entry.name, modified: true } } : {}),
        });
      }
      if (loose) {
        const listed = new Set<string>();
        for (const { path } of [...manifest.documents, ...manifest.drafts]) {
          listed.add(folder + path);
        }
        incoming.push(...(await strayDrafts(codec, files, listed)));
      }
      return { ...result, ...(await restoreDrafts(drafts, incoming)) };
    },
    fileName: () => backupFileName(stem, 'zip'),
    accept:
      drafts && loose ? `${ARCHIVE_ACCEPT},.${extension}` : ARCHIVE_ACCEPT,
  };
}

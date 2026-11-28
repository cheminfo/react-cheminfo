import type * as ZipModule from '@zip.js/zip.js';

import { toError } from '../../error/core/toError.ts';

/** One file written into a backup archive. */
export interface ArchiveEntry {
  /** Its path in the archive, `/`-separated, e.g. `drawings/benzene.svg`. */
  path: string;
  /** What it holds. */
  content: string | Blob | Uint8Array;
}

/** One file read out of a backup archive. */
export interface ArchiveFile {
  /** Its path in the archive. */
  path: string;
  /** Its bytes. */
  bytes: Uint8Array;
  /**
   * Its bytes read as UTF-8.
   * @returns The text.
   */
  text: () => string;
}

/**
 * How zip.js writes and reads every archive of a site, backups and documents
 * alike: on the page's own thread. A backup is a few files written once, so
 * the workers zip.js would start are a second script to load for no
 * measurable gain, and a CSP that forbids them would make the backup fail.
 */
export const ZIP_OPTIONS = { useWebWorkers: false };

type Zip = typeof ZipModule;

let zip: Promise<Zip> | null = null;

/**
 * zip.js, fetched the first time an archive is written or read: a page that
 * never backs anything up never downloads it. A fetch that failed is tried
 * again on the next call. The reader of a document's manifest shares it, so
 * the module is fetched once whichever needs it first.
 * @returns The module.
 */
export function loadZip(): Promise<Zip> {
  zip ??= import('@zip.js/zip.js').catch((error: unknown) => {
    zip = null;
    throw error;
  });
  return zip;
}

/**
 * The name a backup is downloaded under: the site, then the day it was taken,
 * so several backups sort by date in a downloads folder.
 * @param stem - Names what is backed up, e.g. `draw-cheminfo`.
 * @param extension - The file's extension, without the dot.
 * @param date - When the backup is taken, now when left out.
 * @returns E.g. `draw-cheminfo-backup-2026-11-01.zip`.
 */
export function backupFileName(
  stem: string,
  extension: string,
  date: Date = new Date(),
): string {
  return `${stem}-backup-${date.toISOString().slice(0, 10)}.${extension}`;
}

/**
 * Write files into one ZIP archive, in the order given.
 * @param entries - The files.
 * @returns The archive.
 */
export async function writeArchive(
  entries: readonly ArchiveEntry[],
): Promise<Blob> {
  const library = await loadZip();
  const { BlobWriter, ZipWriter } = library;
  const writer = new ZipWriter(new BlobWriter('application/zip'), ZIP_OPTIONS);
  for (const { path, content } of entries) {
    // eslint-disable-next-line no-await-in-loop -- entries keep their order in the archive
    await writer.add(path, readerOf(library, content));
  }
  return writer.close();
}

/**
 * Whether a file is a ZIP archive, read off its first bytes rather than its
 * name: a backup renamed by a mail client is still a backup.
 * @param file - The file.
 * @returns Whether it starts like a ZIP archive.
 */
export async function isArchive(file: Blob): Promise<boolean> {
  const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  return (
    head.length === 4 &&
    head[0] === 0x50 &&
    head[1] === 0x4b &&
    ((head[2] === 0x03 && head[3] === 0x04) ||
      (head[2] === 0x05 && head[3] === 0x06))
  );
}

/**
 * Read every file out of a ZIP archive; folders are skipped.
 * @param file - The archive.
 * @returns Its files, in the archive's order.
 * @throws {Error} When the file is not a ZIP archive.
 */
export async function readArchive(file: Blob): Promise<ArchiveFile[]> {
  if (!(await isArchive(file))) {
    throw new Error('This file is not a ZIP archive, so nothing was imported.');
  }
  const { BlobReader, Uint8ArrayWriter, ZipReader } = await loadZip();
  const reader = new ZipReader(new BlobReader(file), ZIP_OPTIONS);
  try {
    const entries = await reader.getEntries();
    const files: Array<Promise<ArchiveFile>> = [];
    for (const entry of entries) {
      if (entry.directory) continue;
      files.push(
        entry.getData(new Uint8ArrayWriter()).then((bytes) => ({
          path: entry.filename,
          bytes,
          text: () => new TextDecoder().decode(bytes),
        })),
      );
    }
    return await Promise.all(files);
  } catch (error) {
    throw new Error(
      `This archive could not be read (${toError(error).message}), so nothing was imported.`,
      { cause: error },
    );
  } finally {
    await reader.close();
  }
}

/**
 * A file of an archive read as JSON.
 * @param file - The file, or nothing.
 * @returns What it holds; undefined when it is missing or not JSON.
 */
export function readArchiveJson(file: ArchiveFile | undefined): unknown {
  return file === undefined ? undefined : readJsonText(file.text());
}

/**
 * The text of an archive's file read as JSON: a `manifest.json` written by
 * some other program is not one of the family's.
 * @param text - The file's text.
 * @returns What it holds; undefined when it is not JSON.
 * @throws {Error} What parsing threw, when it is not a syntax error.
 */
export function readJsonText(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch (error) {
    if (error instanceof SyntaxError) return undefined;
    throw error;
  }
}

/**
 * The files of an archive by their path.
 * @param files - The files.
 * @returns Each file under its path.
 */
export function filesByPath(
  files: readonly ArchiveFile[],
): Map<string, ArchiveFile> {
  const byPath = new Map<string, ArchiveFile>();
  for (const file of files) byPath.set(file.path, file);
  return byPath;
}

/**
 * The `manifest.json` nearest the top of an archive that reads, in any folder,
 * so an archive unzipped and zipped again inside a folder still opens.
 * @param files - The files of the archive.
 * @param read - What makes a manifest of parsed JSON, or refuses it.
 * @returns The manifest, with the folder its paths start from; undefined when
 *   no `manifest.json` reads.
 */
export function findArchiveManifest<T>(
  files: readonly ArchiveFile[],
  read: (value: unknown) => T | undefined,
): { manifest: T; folder: string } | undefined {
  for (const candidate of manifestCandidates(files)) {
    const manifest = read(readArchiveJson(candidate));
    if (manifest !== undefined) {
      return {
        manifest,
        folder: candidate.path.slice(0, -MANIFEST_NAME.length),
      };
    }
  }
  return undefined;
}

/**
 * The entries of an archive that may be its manifest, the shallowest first:
 * the order {@link findArchiveManifest} reads them in, for a reader that
 * reads one entry at a time.
 * @param entries - The archive's entries, by path.
 * @returns The ones named `manifest.json`, at the root or in a folder.
 */
export function manifestCandidates<TEntry extends { path: string }>(
  entries: readonly TEntry[],
): TEntry[] {
  return entries
    .filter(
      ({ path }) =>
        path === MANIFEST_NAME || path.endsWith(`/${MANIFEST_NAME}`),
    )
    .toSorted((a, b) => a.path.length - b.path.length);
}

const MANIFEST_NAME = 'manifest.json';

/**
 * Read a JSON backup.
 * @param file - The file the visitor picked.
 * @returns What it holds, not yet checked.
 * @throws {Error} When the file is not JSON.
 */
export async function readJsonFile(file: Blob): Promise<unknown> {
  try {
    return JSON.parse(await file.text());
  } catch (error) {
    throw new Error('This file is not JSON, so nothing was imported.', {
      cause: error,
    });
  }
}

function readerOf(
  library: Zip,
  content: ArchiveEntry['content'],
): ZipModule.TextReader | ZipModule.BlobReader | ZipModule.Uint8ArrayReader {
  if (typeof content === 'string') return new library.TextReader(content);
  if (content instanceof Blob) return new library.BlobReader(content);
  return new library.Uint8ArrayReader(content);
}

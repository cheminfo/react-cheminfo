import { toError } from '../../error/core/toError.ts';

import {
  ZIP_READ_OPTIONS,
  ZIP_STORED_OPTIONS,
  ZIP_WRITE_OPTIONS,
  loadZip,
  zipReaderOf,
} from './zipLibrary.ts';

/** One file written into a backup archive. */
export interface ArchiveEntry {
  /** Its path in the archive, `/`-separated, e.g. `drawings/benzene.svg`. */
  path: string;
  /** What it holds. */
  content: string | Blob | Uint8Array;
  /**
   * Written as it is (stored, ZIP's method 0) instead of deflated: for content
   * compressed already, such as a PNG, a JPEG or a video, which deflate only
   * spends time on, or wherever saving sooner matters more than a smaller
   * archive. Its CRC-32 and sizes go in its local header, before its bytes, so
   * a reader reading the archive from its start, as ImageJ and Fiji do, reads
   * it back too.
   * @default false
   */
  stored?: boolean;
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
 * Write files into one ZIP archive, in the order given. Every file is started
 * at once, so zip.js deflates them side by side, or copies those stored; when
 * one fails, the others are stopped before its error is thrown.
 * @param entries - The files.
 * @returns The archive.
 * @throws {Error} The error of the first file that could not be written.
 */
export async function writeArchive(
  entries: readonly ArchiveEntry[],
): Promise<Blob> {
  const library = await loadZip();
  const { BlobWriter, ZipWriter } = library;
  const writer = new ZipWriter(
    new BlobWriter('application/zip'),
    ZIP_WRITE_OPTIONS,
  );
  const stop = new AbortController();
  const adding: Array<Promise<unknown>> = [];
  for (const { path, content, stored = false } of entries) {
    adding.push(
      writer.add(path, zipReaderOf(library, content), {
        signal: stop.signal,
        ...(stored ? ZIP_STORED_OPTIONS : {}),
      }),
    );
  }
  try {
    await Promise.all(adding);
  } catch (error) {
    stop.abort(error);
    await Promise.allSettled(adding);
    throw error;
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
  const reader = new ZipReader(new BlobReader(file), ZIP_READ_OPTIONS);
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

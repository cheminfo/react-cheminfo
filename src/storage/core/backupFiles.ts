import {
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
export function filesByPath<TFile extends { path: string }>(
  files: readonly TFile[],
): Map<string, TFile> {
  const byPath = new Map<string, TFile>();
  for (const file of files) byPath.set(file.path, file);
  return byPath;
}

/**
 * The `manifest.json` nearest the top of an archive that reads, in any folder,
 * so an archive unzipped and zipped again inside a folder still opens. The
 * candidates are read one at a time, the shallowest first, until one reads.
 * @param files - The files of the archive, by path.
 * @param textOf - Reads a file's text.
 * @param read - What makes a manifest of parsed JSON, or refuses it.
 * @returns The manifest, with the folder its paths start from; undefined when
 *   no `manifest.json` reads.
 */
export async function findArchiveManifest<TFile extends { path: string }, T>(
  files: readonly TFile[],
  textOf: (file: TFile) => string | Promise<string>,
  read: (value: unknown) => T | undefined,
): Promise<{ manifest: T; folder: string } | undefined> {
  for (const candidate of manifestCandidates(files)) {
    // eslint-disable-next-line no-await-in-loop -- the shallowest manifest that reads wins, so they are read in order
    const manifest = read(readJsonText(await textOf(candidate)));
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
 * the order {@link findArchiveManifest} reads them in.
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

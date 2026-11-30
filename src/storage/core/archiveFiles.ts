/**
 * Reading the files of a ZIP archive: every one's bytes, or every one as a
 * Blob. A file the archive stores as it is (ZIP's method 0) lies in it byte
 * for byte, so as a Blob it is a slice of the archive: an original of many
 * megabytes is neither read nor copied to be opened.
 */

import type * as ZipModule from '@zip.js/zip.js';

import { bytesBlob } from '../../download/core/bytesBlob.ts';
import { toError } from '../../error/core/toError.ts';

import type { Zip } from './zipLibrary.ts';
import { ZIP_READ_OPTIONS, loadZip } from './zipLibrary.ts';

/** One file read out of an archive. */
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

/** One file of an archive, as a Blob. */
export interface ArchiveBlob {
  /** Its path in the archive. */
  path: string;
  /**
   * What it holds. A file stored uncompressed is a slice of the archive, so
   * nothing of it is read or copied until the Blob is; reading it then fails,
   * as any read of a file does, once the archive's own file has changed on
   * disk. Any other file is inflated when the archive is opened.
   */
  blob: Blob;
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
 * Read every file out of a ZIP archive; folders are skipped. The files are
 * read side by side, one stored as it is straight from its place in the
 * archive.
 * @param file - The archive.
 * @returns Its files, in the archive's order.
 * @throws {Error} When the file is not a ZIP archive, or one of its files
 * cannot be read.
 */
export function readArchive(file: Blob): Promise<ArchiveFile[]> {
  return eachFile(file, async (library, entry, stored) => {
    const bytes =
      stored === undefined
        ? await entry.getData(new library.Uint8ArrayWriter())
        : new Uint8Array(await stored.arrayBuffer());
    return {
      path: entry.filename,
      bytes,
      text: () => new TextDecoder().decode(bytes),
    };
  });
}

/**
 * Open a ZIP archive: each of its files as a Blob; folders are skipped. A file
 * stored uncompressed is a slice of the archive, read only when its Blob is;
 * the others are inflated side by side, as {@link readArchive} reads them. The
 * originals a document carries stored then cost nothing to open.
 * @param file - The archive.
 * @returns Its files, in the archive's order.
 * @throws {Error} When the file is not a ZIP archive, or one of its files
 * cannot be inflated.
 */
export function openArchive(file: Blob): Promise<ArchiveBlob[]> {
  return eachFile(file, async (library, entry, stored) => ({
    path: entry.filename,
    blob:
      stored ?? bytesBlob(await entry.getData(new library.Uint8ArrayWriter())),
  }));
}

// ZIP's compression method for a file stored as it is (APPNOTE 4.4.5).
const STORED = 0;

// Every file of an archive, read side by side by `read`, which is given the
// slice of the archive the file is when it is stored as it is.
async function eachFile<T>(
  file: Blob,
  read: (
    library: Zip,
    entry: ZipModule.FileEntry,
    stored: Blob | undefined,
  ) => Promise<T>,
): Promise<T[]> {
  if (!(await isArchive(file))) {
    throw new Error('This file is not a ZIP archive, so nothing was imported.');
  }
  const library = await loadZip();
  const reader = new library.ZipReader(
    new library.BlobReader(file),
    ZIP_READ_OPTIONS,
  );
  try {
    const files: Array<Promise<T>> = [];
    for (const entry of await reader.getEntries()) {
      if (entry.directory) continue;
      files.push(
        storedSlice(library, file, entry).then((stored) =>
          read(library, entry, stored),
        ),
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

// The slice of the archive a file is, when it is stored as it is and not
// encrypted. zip.js checks the file's local header against the archive's
// directory and finds where its bytes start, as it does before reading them,
// here without reading them; it then also refuses a file whose bytes overlap
// another's, or whose data descriptor disagrees with the directory, which a
// read lets through. Such a file is read as any other, which gives what a
// read gives, its error included.
async function storedSlice(
  library: Zip,
  archive: Blob,
  entry: ZipModule.FileEntry,
): Promise<Blob | undefined> {
  if (
    entry.compressionMethod !== STORED ||
    entry.encrypted ||
    entry.compressedSize !== entry.uncompressedSize
  ) {
    return undefined;
  }
  try {
    await entry.getData(new library.Uint8ArrayWriter(), {
      checkOverlappingEntryOnly: true,
    });
  } catch (error) {
    const { message } = toError(error);
    if (
      message === library.ERR_OVERLAPPING_ENTRY ||
      message === library.ERR_AMBIGUOUS_ARCHIVE
    ) {
      return undefined;
    }
    throw error;
  }
  const start = entry.localDirectory?.dataOffset;
  return start === undefined
    ? undefined
    : archive.slice(start, start + entry.compressedSize);
}

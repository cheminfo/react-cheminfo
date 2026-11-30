// readArchive as react-cheminfo reads an archive at commit 6794963, after
// 0.152.1 (src/storage/core/backupFiles.ts, with its isArchive and the loader
// and the read options of src/storage/core/zipLibrary.ts): every file read
// whole through zip.js, side by side, a file stored as it is included. The
// reference of the archive readers' differential test; the benchmark's copy
// benchmark/lazyEntries/today.js is this file with its types stripped.
import type * as ZipModule from '@zip.js/zip.js';

import { toError } from '../../../error/core/toError.ts';

type Zip = typeof ZipModule;

/** One file read out of an archive, as react-cheminfo's ArchiveFile is. */
export interface ReadFile {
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

const ZIP_READ_OPTIONS = { useWebWorkers: false };

let zip: Promise<Zip> | null = null;

/**
 * Read every file out of a ZIP archive; folders are skipped.
 * @param file - The archive.
 * @returns Its files, in the archive's order.
 * @throws {Error} When the file is not a ZIP archive.
 */
export async function readArchiveReference(file: Blob): Promise<ReadFile[]> {
  if (!(await isArchive(file))) {
    throw new Error('This file is not a ZIP archive, so nothing was imported.');
  }
  const { BlobReader, Uint8ArrayWriter, ZipReader } = await loadZip();
  const reader = new ZipReader(new BlobReader(file), ZIP_READ_OPTIONS);
  try {
    const entries = await reader.getEntries();
    const files: Array<Promise<ReadFile>> = [];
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

async function isArchive(file: Blob): Promise<boolean> {
  const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  return (
    head.length === 4 &&
    head[0] === 0x50 &&
    head[1] === 0x4b &&
    ((head[2] === 0x03 && head[3] === 0x04) ||
      (head[2] === 0x05 && head[3] === 0x06))
  );
}

function loadZip(): Promise<Zip> {
  zip ??= import('@zip.js/zip.js').catch((error: unknown) => {
    zip = null;
    throw error;
  });
  return zip;
}

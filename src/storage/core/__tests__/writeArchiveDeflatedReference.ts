// writeArchive as react-cheminfo writes it at commit 1cffc24, after 0.152.1
// (src/storage/core/backupFiles.ts, with the loader and the write options of
// src/storage/core/zipLibrary.ts), before an entry could be stored: every
// entry deflated, all of them started at once in zip.js's workers. The
// reference of the stored entries' differential test; the benchmark's copy
// benchmark/storedEntries/deflated.js is this file with its types stripped.
import type * as ZipModule from '@zip.js/zip.js';

import type { ArchiveEntry } from '../backupFiles.ts';

type Zip = typeof ZipModule;

const ZIP_WRITE_OPTIONS = { useWebWorkers: true, keepOrder: true };

let zip: Promise<Zip> | null = null;

/**
 * Write files into one ZIP archive, in the order given, every one deflated.
 * Every file is started at once, so zip.js deflates them side by side; when
 * one fails, the others are stopped before its error is thrown.
 * @param entries - The files.
 * @returns The archive.
 * @throws {Error} The error of the first file that could not be written.
 */
export async function writeArchiveDeflatedReference(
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
  for (const { path, content } of entries) {
    adding.push(
      writer.add(path, readerOf(library, content), { signal: stop.signal }),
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

function loadZip(): Promise<Zip> {
  zip ??= import('@zip.js/zip.js').catch((error: unknown) => {
    zip = null;
    throw error;
  });
  return zip;
}

function readerOf(
  library: Zip,
  content: ArchiveEntry['content'],
): ZipModule.TextReader | ZipModule.BlobReader | ZipModule.Uint8ArrayReader {
  if (typeof content === 'string') return new library.TextReader(content);
  if (content instanceof Blob) return new library.BlobReader(content);
  return new library.Uint8ArrayReader(content);
}

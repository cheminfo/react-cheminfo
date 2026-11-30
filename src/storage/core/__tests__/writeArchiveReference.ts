// writeArchive of react-cheminfo 0.152.1 (src/storage/core/backupFiles.ts at
// that release), the reference of the differential tests: the same code with
// the loader and the options it read, renamed. It adds one entry after the
// other, each deflated on the calling thread.
import type * as ZipModule from '@zip.js/zip.js';

import type { ArchiveEntry } from '../backupFiles.ts';

type Zip = typeof ZipModule;

const ZIP_OPTIONS = { useWebWorkers: false };

let zip: Promise<Zip> | null = null;

/**
 * Write files into one ZIP archive, in the order given.
 * @param entries - The files.
 * @returns The archive.
 */
export async function writeArchiveReference(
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

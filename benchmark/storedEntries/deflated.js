// writeArchive as it is before an entry can be stored, every entry deflated,
// all of them started at once in zip.js's workers: the tests' copy
// src/storage/core/__tests__/writeArchiveDeflatedReference.ts with its types
// stripped (node:module stripTypeScriptTypes) and written into the doc
// comments, the function renamed.

const ZIP_WRITE_OPTIONS = { useWebWorkers: true, keepOrder: true };

let zip = null;

/**
 * Write files into one ZIP archive, in the order given, every one deflated.
 * Every file is started at once, so zip.js deflates them side by side; when
 * one fails, the others are stopped before its error is thrown.
 * @param {Array<{ path: string, content: string | Blob | Uint8Array, stored?: boolean }>} entries - The files.
 * @returns {Promise<Blob>} The archive.
 * @throws {Error} The error of the first file that could not be written.
 */
export async function writeArchiveDeflated(entries) {
  const library = await loadZip();
  const { BlobWriter, ZipWriter } = library;
  const writer = new ZipWriter(
    new BlobWriter('application/zip'),
    ZIP_WRITE_OPTIONS,
  );
  const stop = new AbortController();
  const adding = [];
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

function loadZip() {
  zip ??= import('@zip.js/zip.js').catch((error) => {
    zip = null;
    throw error;
  });
  return zip;
}

function readerOf(library, content) {
  if (typeof content === 'string') return new library.TextReader(content);
  if (content instanceof Blob) return new library.BlobReader(content);
  return new library.Uint8ArrayReader(content);
}

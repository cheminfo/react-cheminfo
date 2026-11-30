// writeArchive of react-cheminfo 0.152.1, which adds one entry after the
// other, each deflated on the calling thread: the tests' copy
// src/storage/core/__tests__/writeArchiveReference.ts with its types stripped
// (node:module stripTypeScriptTypes) and written into the doc comments, the
// function renamed.

const ZIP_OPTIONS = { useWebWorkers: false };

let zip = null;

/**
 * Write files into one ZIP archive, in the order given.
 * @param {Array<{ path: string, content: string | Blob | Uint8Array }>} entries - The files.
 * @returns {Promise<Blob>} The archive.
 */
export async function writeArchiveOneByOne(entries) {
  const library = await loadZip();
  const { BlobWriter, ZipWriter } = library;
  const writer = new ZipWriter(new BlobWriter('application/zip'), ZIP_OPTIONS);
  for (const { path, content } of entries) {
    // eslint-disable-next-line no-await-in-loop -- entries keep their order in the archive
    await writer.add(path, readerOf(library, content));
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

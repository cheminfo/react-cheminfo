// writeArchive writing the entries marked stored as they are, their CRC-32
// and sizes in their local headers, as src/storage/core/backupFiles.ts writes
// it, with the loader, the write options and the reader of an entry's content
// of src/storage/core/zipLibrary.ts: types stripped (node:module
// stripTypeScriptTypes) and written into the doc comments, the function
// renamed.

/**
 * How zip.js writes every archive of a site: deflated in its own workers, off
 * the page's thread and several entries side by side, each laid out in the
 * order it was added. The build loaded here starts its worker from a `blob:`
 * URL of code it carries, so nothing more is fetched; where no worker starts —
 * a runtime without workers such as Node, or a page whose CSP leaves `blob:`
 * out of `worker-src` — zip.js deflates on the calling thread instead.
 */
const ZIP_WRITE_OPTIONS = { useWebWorkers: true, keepOrder: true };

/**
 * How zip.js writes an entry stored rather than deflated: its bytes as they
 * are (ZIP's method 0), with their CRC-32 and sizes in the entry's local
 * header instead of in a data descriptor after them. A reader that reads an
 * archive from its start, one header after the other, finds where stored
 * bytes end only there: Java's `ZipInputStream`, which ImageJ and Fiji open a
 * ZIP with, refuses a stored entry followed by a descriptor. zip.js holds the
 * entry until it has read it whole, then writes its header and its bytes.
 */
const ZIP_STORED_OPTIONS = { level: 0, dataDescriptor: false };

let zip = null;

/**
 * Write files into one ZIP archive, in the order given. Every file is started
 * at once, so zip.js deflates them side by side, or copies those stored; when
 * one fails, the others are stopped before its error is thrown.
 * @param {Array<{ path: string, content: string | Blob | Uint8Array, stored?: boolean }>} entries - The files.
 * @returns {Promise<Blob>} The archive.
 * @throws {Error} The error of the first file that could not be written.
 */
export async function writeArchiveStored(entries) {
  const library = await loadZip();
  const { BlobWriter, ZipWriter } = library;
  const writer = new ZipWriter(
    new BlobWriter('application/zip'),
    ZIP_WRITE_OPTIONS,
  );
  const stop = new AbortController();
  const adding = [];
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
 * zip.js, fetched the first time an archive is written or read: a page that
 * never backs anything up never downloads it. A fetch that failed is tried
 * again on the next call. The writer and the readers of archives share it, so
 * the module is fetched once whichever needs it first.
 * @returns {Promise<object>} The module.
 */
function loadZip() {
  zip ??= import('@zip.js/zip.js').catch((error) => {
    zip = null;
    throw error;
  });
  return zip;
}

/**
 * The zip.js reader an archive's entry is written from: a text, as UTF-8, a
 * Blob or bytes.
 * @param {object} library - zip.js, as {@link loadZip} gives it.
 * @param {string | Blob | Uint8Array} content - What the entry holds.
 * @returns {object} The reader.
 */
function zipReaderOf(library, content) {
  if (typeof content === 'string') return new library.TextReader(content);
  if (content instanceof Blob) return new library.BlobReader(content);
  return new library.Uint8ArrayReader(content);
}

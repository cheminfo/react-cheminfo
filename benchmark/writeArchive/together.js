// writeArchive starting every entry at once, deflated by zip.js's workers
// where the runtime starts them, as src/storage/core/backupFiles.ts writes
// it, with the loader and the options of src/storage/core/zipLibrary.ts:
// types stripped (node:module stripTypeScriptTypes) and written into the doc
// comments, the function renamed.

/**
 * How zip.js writes every archive of a site: deflated in its own workers, off
 * the page's thread and several entries side by side, each laid out in the
 * order it was added. The build loaded here starts its worker from a `blob:`
 * URL of code it carries, so nothing more is fetched; where no worker starts —
 * a runtime without workers such as Node, or a page whose CSP leaves `blob:`
 * out of `worker-src` — zip.js deflates on the calling thread instead.
 */
const ZIP_WRITE_OPTIONS = { useWebWorkers: true, keepOrder: true };

let zip = null;

/**
 * Write files into one ZIP archive, in the order given. Every file is started
 * at once, so zip.js deflates them side by side; when one fails, the others
 * are stopped before its error is thrown.
 * @param {Array<{ path: string, content: string | Blob | Uint8Array }>} entries - The files.
 * @returns {Promise<Blob>} The archive.
 * @throws {Error} The error of the first file that could not be written.
 */
export async function writeArchiveTogether(entries) {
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

function readerOf(library, content) {
  if (typeof content === 'string') return new library.TextReader(content);
  if (content instanceof Blob) return new library.BlobReader(content);
  return new library.Uint8ArrayReader(content);
}

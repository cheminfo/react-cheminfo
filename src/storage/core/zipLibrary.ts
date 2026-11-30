import type * as ZipModule from '@zip.js/zip.js';

/** zip.js, the module {@link loadZip} gives. */
export type Zip = typeof ZipModule;

/**
 * How zip.js reads every archive of a site, backups and documents alike: on
 * the page's own thread.
 */
export const ZIP_READ_OPTIONS = { useWebWorkers: false };

/**
 * How zip.js writes every archive of a site: deflated in its own workers, off
 * the page's thread and several entries side by side, each laid out in the
 * order it was added. The build loaded here starts its worker from a `blob:`
 * URL of code it carries, so nothing more is fetched; where no worker starts —
 * a runtime without workers such as Node, or a page whose CSP leaves `blob:`
 * out of `worker-src` — zip.js deflates on the calling thread instead.
 */
export const ZIP_WRITE_OPTIONS = { useWebWorkers: true, keepOrder: true };

/**
 * How zip.js writes an entry stored rather than deflated: its bytes as they
 * are (ZIP's method 0), with their CRC-32 and sizes in the entry's local
 * header instead of in a data descriptor after them. A reader that reads an
 * archive from its start, one header after the other, finds where stored
 * bytes end only there: Java's `ZipInputStream`, which ImageJ and Fiji open a
 * ZIP with, refuses a stored entry followed by a descriptor. zip.js holds the
 * entry until it has read it whole, then writes its header and its bytes.
 */
export const ZIP_STORED_OPTIONS = { level: 0, dataDescriptor: false };

let zip: Promise<Zip> | null = null;

/**
 * zip.js, fetched the first time an archive is written or read: a page that
 * never backs anything up never downloads it. A fetch that failed is tried
 * again on the next call. The writer and the readers of archives share it, so
 * the module is fetched once whichever needs it first.
 * @returns The module.
 */
export function loadZip(): Promise<Zip> {
  zip ??= import('@zip.js/zip.js').catch((error: unknown) => {
    zip = null;
    throw error;
  });
  return zip;
}

/**
 * The zip.js reader an archive's entry is written from: a text, as UTF-8, a
 * Blob or bytes.
 * @param library - zip.js, as {@link loadZip} gives it.
 * @param content - What the entry holds.
 * @returns The reader.
 */
export function zipReaderOf(
  library: Zip,
  content: string | Blob | Uint8Array,
): ZipModule.TextReader | ZipModule.BlobReader | ZipModule.Uint8ArrayReader {
  if (typeof content === 'string') return new library.TextReader(content);
  if (content instanceof Blob) return new library.BlobReader(content);
  return new library.Uint8ArrayReader(content);
}

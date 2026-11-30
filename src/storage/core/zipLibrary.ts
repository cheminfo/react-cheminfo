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

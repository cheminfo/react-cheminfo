// A project reopened by openArchive of src/storage/core/archiveFiles.ts, as
// the image site reopens it once it opens its projects: each original stored
// as it is a slice of the archive, nothing of it read or copied, any other
// file inflated and made a Blob as today's site does, the figure read from its
// Blob. The opener is the module's code with its types stripped
// (node:module stripTypeScriptTypes) and written into the doc comments, with
// the loader and the read options of src/storage/core/zipLibrary.ts and the
// bytesBlob of src/download/core/bytesBlob.ts, the function renamed; read.js
// and opened.js each hold a copy of the code they share.

import { toError } from './toError.js';

const ZIP_READ_OPTIONS = { useWebWorkers: false };

let zip = null;

/**
 * A project's figure and originals, opened by openArchive.
 * @param {Blob} file - The project.
 * @returns {Promise<{ figure: string, originals: Blob[] }>} The figure's text, and each original as a Blob.
 */
export async function reopenOpened(file) {
  const files = await openArchiveOpened(file);
  let figure;
  const originals = [];
  for (const { path, blob } of files) {
    if (path.startsWith('images/')) {
      originals.push(blob);
    } else if (figure === undefined && path.endsWith('.svg')) {
      figure = blob;
    }
  }
  return { figure: figure === undefined ? '' : await figure.text(), originals };
}

/**
 * Open a ZIP archive: each of its files as a Blob; folders are skipped. A file
 * stored uncompressed is a slice of the archive, read only when its Blob is;
 * the others are inflated side by side, as readArchive reads them. The
 * originals a document carries stored then cost nothing to open.
 * @param {Blob} file - The archive.
 * @returns {Promise<Array<{ path: string, blob: Blob }>>} Its files, in the archive's order.
 * @throws {Error} When the file is not a ZIP archive, or one of its files cannot be inflated.
 */
function openArchiveOpened(file) {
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
async function eachFile(file, read) {
  if (!(await isArchive(file))) {
    throw new Error('This file is not a ZIP archive, so nothing was imported.');
  }
  const library = await loadZip();
  const reader = new library.ZipReader(
    new library.BlobReader(file),
    ZIP_READ_OPTIONS,
  );
  try {
    const files = [];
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
async function storedSlice(library, archive, entry) {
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

async function isArchive(file) {
  const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  return (
    head.length === 4 &&
    head[0] === 0x50 &&
    head[1] === 0x4b &&
    ((head[2] === 0x03 && head[3] === 0x04) ||
      (head[2] === 0x05 && head[3] === 0x06))
  );
}

function loadZip() {
  zip ??= import('@zip.js/zip.js').catch((error) => {
    zip = null;
    throw error;
  });
  return zip;
}

// bytesBlob and unsharedBytes of src/download/core/, for one piece of bytes.
function bytesBlob(bytes, type = '') {
  return new Blob([unsharedBytes(bytes)], { type });
}

function unsharedBytes(bytes) {
  return bytes.buffer instanceof ArrayBuffer ? bytes : new Uint8Array(bytes);
}

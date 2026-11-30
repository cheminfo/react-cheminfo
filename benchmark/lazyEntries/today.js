// A project reopened as the image site reopens it today: readArchive as
// react-cheminfo reads an archive at commit 6794963, every file read whole
// through zip.js, side by side, then each original copied into a Blob, as the
// site's archivedFiles does with bytesBlob, and the figure decoded. The
// reader is the tests' copy
// src/storage/core/__tests__/readArchiveReference.ts with its types stripped
// (node:module stripTypeScriptTypes) and written into the doc comments, the
// function renamed.

import { toError } from './toError.js';

const ZIP_READ_OPTIONS = { useWebWorkers: false };

let zip = null;

/**
 * A project's figure and originals, read back as the image site reads them
 * today.
 * @param {Blob} file - The project.
 * @returns {Promise<{ figure: string, originals: Blob[] }>} The figure's text, and each original as a Blob.
 */
export async function reopenToday(file) {
  const files = await readArchiveToday(file);
  let figure = '';
  const originals = [];
  for (const { path, bytes, text } of files) {
    if (path.startsWith('images/')) {
      originals.push(new Blob([bytes], { type: '' }));
    } else if (figure === '' && path.endsWith('.svg')) {
      figure = text();
    }
  }
  return { figure, originals };
}

/**
 * Read every file out of a ZIP archive; folders are skipped.
 * @param {Blob} file - The archive.
 * @returns {Promise<Array<{ path: string, bytes: Uint8Array, text: () => string }>>} Its files, in the archive's order.
 * @throws {Error} When the file is not a ZIP archive.
 */
async function readArchiveToday(file) {
  if (!(await isArchive(file))) {
    throw new Error('This file is not a ZIP archive, so nothing was imported.');
  }
  const { BlobReader, Uint8ArrayWriter, ZipReader } = await loadZip();
  const reader = new ZipReader(new BlobReader(file), ZIP_READ_OPTIONS);
  try {
    const entries = await reader.getEntries();
    const files = [];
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

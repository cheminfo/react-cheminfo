/**
 * The manifest of a saved document of the family (`siteDocument.ts`), read
 * from the archive's directory and that one entry, so asking whether a ZIP is
 * a document never inflates the images of one that is not. It is found where
 * `findArchiveManifest` finds it — the shallowest `manifest.json` that reads
 * as one —, so a document unzipped and zipped again inside a folder still
 * opens.
 */

import { isArchive, manifestCandidates, readJsonText } from './backupFiles.ts';
import type { DocumentManifest } from './siteDocument.ts';
import { readManifest } from './siteDocument.ts';
import { ZIP_READ_OPTIONS, loadZip } from './zipLibrary.ts';

/**
 * The manifest of the document a file is, read from the archive's directory
 * and its manifest alone.
 * @param file - The file: any file, a ZIP or not.
 * @returns The manifest, or `undefined` when the file is no ZIP or no
 *   document of the family.
 * @throws {Error} When the file starts like a ZIP but its directory cannot be read.
 */
export async function readArchiveManifest(
  file: Blob,
): Promise<DocumentManifest | undefined> {
  if (!(await isArchive(file))) return undefined;
  const { BlobReader, TextWriter, ZipReader } = await loadZip();
  const reader = new ZipReader(new BlobReader(file), ZIP_READ_OPTIONS);
  try {
    const entries = await reader.getEntries();
    const files = [];
    for (const entry of entries) {
      if (!entry.directory) files.push({ path: entry.filename, entry });
    }
    for (const { entry } of manifestCandidates(files)) {
      // eslint-disable-next-line no-await-in-loop -- the shallowest manifest that reads wins, so they are read in order
      const text = await entry.getData(new TextWriter());
      const manifest = readManifest(readJsonText(text));
      if (manifest !== undefined) return manifest;
    }
    return undefined;
  } finally {
    await reader.close();
  }
}

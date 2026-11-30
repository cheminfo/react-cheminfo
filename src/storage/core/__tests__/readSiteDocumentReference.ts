// readSiteDocument as react-cheminfo reads a document at commit 6794963,
// after 0.152.1 (src/storage/core/siteDocument.ts, with the manifest finder,
// filesByPath and readArchiveJson of src/storage/core/backupFiles.ts):
// every file of the archive read whole by readArchiveReference, the manifest,
// the view and the preferences read from them. The reference of the document
// readers' differential test. What it calls unchanged since is imported.
import { isSameSite } from '../../../ecosystem/core/lookup.ts';
import type { ArchiveFile } from '../archiveFiles.ts';
import { readJsonText } from '../backupFiles.ts';
import { readManifest } from '../documentManifest.ts';
import type { SiteDocument } from '../siteDocumentFiles.ts';
import type { WorkspaceRecord } from '../workspaceFile.ts';
import { readWorkspaceValue } from '../workspaceFile.ts';

import { readArchiveReference } from './readArchiveReference.ts';

const ATTACHMENTS = 'files/';
const MANIFEST_NAME = 'manifest.json';

/**
 * Read a document back.
 * @param file - The archive.
 * @param site - The site reading it: a document of another one is refused.
 * @returns The document.
 * @throws {Error} When the file is no document, or another site's, or its data
 * is missing.
 */
export async function readSiteDocumentReference(
  file: Blob,
  site?: string,
): Promise<SiteDocument> {
  const files = await readArchiveReference(file);
  const found = findArchiveManifest(files);
  if (!found) {
    throw new Error(
      'This archive holds no saved document, so nothing was opened.',
    );
  }
  const { manifest, folder } = found;
  if (site !== undefined && !isSameSite(manifest.site, site)) {
    throw new Error(
      `This document was saved by ${manifest.site}, so it does not open here.`,
    );
  }
  const byPath = new Map<string, ArchiveFile>();
  for (const entry of files) byPath.set(entry.path, entry);
  const data: ArchiveFile[] = [];
  for (const path of manifest.data) {
    const entry = byPath.get(`${folder}${path}`);
    if (entry) data.push({ ...entry, path });
  }
  if (data.length === 0) {
    throw new Error('This document has lost its data, so nothing was opened.');
  }
  const attachments: ArchiveFile[] = [];
  const kept = `${folder}${ATTACHMENTS}`;
  for (const entry of files) {
    if (!entry.path.startsWith(kept)) continue;
    attachments.push({ ...entry, path: entry.path.slice(kept.length) });
  }
  const view = manifest.view
    ? readArchiveJson(byPath.get(`${folder}${manifest.view}`))
    : undefined;
  return {
    site: manifest.site,
    ...(manifest.generator ? { generator: manifest.generator } : {}),
    ...(manifest.savedAt ? { savedAt: manifest.savedAt } : {}),
    data,
    ...(view === undefined ? {} : { view }),
    ...readPreferencesPart(
      byPath.get(`${folder}${manifest.preferences ?? ''}`),
      { listed: manifest.preferences !== undefined, site: manifest.site },
    ),
    attachments,
  };
}

function findArchiveManifest(files: readonly ArchiveFile[]) {
  const candidates = files
    .filter(
      ({ path }) =>
        path === MANIFEST_NAME || path.endsWith(`/${MANIFEST_NAME}`),
    )
    .toSorted((a, b) => a.path.length - b.path.length);
  for (const candidate of candidates) {
    const manifest = readManifest(readArchiveJson(candidate));
    if (manifest !== undefined) {
      return {
        manifest,
        folder: candidate.path.slice(0, -MANIFEST_NAME.length),
      };
    }
  }
  return undefined;
}

function readArchiveJson(file: ArchiveFile | undefined): unknown {
  return file === undefined ? undefined : readJsonText(file.text());
}

function readPreferencesPart(
  entry: ArchiveFile | undefined,
  options: { listed: boolean; site: string },
): { preferences?: WorkspaceRecord } {
  if (!options.listed || !entry) return {};
  try {
    return {
      preferences: readWorkspaceValue(readArchiveJson(entry), options.site),
    };
  } catch {
    return {};
  }
}

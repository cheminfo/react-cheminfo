/**
 * The document of a site an archive's files make (`siteDocument.ts`): its
 * manifest found, its data and attachments picked out, its view and
 * preferences parsed. It is the same whether the files were read whole or
 * opened as Blobs, so both ways of reading a document share it.
 */

import { isSameSite } from '../../ecosystem/core/lookup.ts';

import type { ArchiveFile } from './archiveFiles.ts';
import {
  filesByPath,
  findArchiveManifest,
  readJsonText,
} from './backupFiles.ts';
import { readManifest } from './documentManifest.ts';
import type { WorkspaceRecord } from './workspaceFile.ts';
import { readWorkspaceValue } from './workspaceFile.ts';

/** The folder of a document that holds the files it carries beside its data. */
export const ATTACHMENTS_FOLDER = 'files/';

/**
 * A document read back, its files read whole (`ArchiveFile`, unless said
 * otherwise) or opened as Blobs.
 */
export interface SiteDocument<TFile extends { path: string } = ArchiveFile> {
  /** The site it belongs to. */
  site: string;
  /** The build that wrote it, when it says. */
  generator?: string;
  /** When it was saved, as ISO 8601, when it says. */
  savedAt?: string;
  /** Its data files, in the order they were written. */
  data: TFile[];
  /** The view it was saved with, parsed but not checked. */
  view?: unknown;
  /** The preferences it carries, not yet fitted to the reader's. */
  preferences?: WorkspaceRecord;
  /** The files it carries beside, their paths taken from inside `files/`. */
  attachments: TFile[];
}

/**
 * The document an archive's files make. The manifest is found wherever the
 * archive keeps it, so a document unzipped and zipped again inside a folder
 * still opens. A view or preferences that do not read are left out rather
 * than costing the data.
 * @param files - The archive's files, by path.
 * @param textOf - Reads a file's text: the manifest's, the view's and the
 * preferences'.
 * @param site - The site reading it: a document of another one is refused.
 * Left out, a document of any site is read, and says which it belongs to.
 * @returns The document.
 * @throws {Error} When the files make no document, or another site's, or its
 * data is missing.
 */
export async function documentFromFiles<TFile extends { path: string }>(
  files: readonly TFile[],
  textOf: (file: TFile) => string | Promise<string>,
  site: string | undefined,
): Promise<SiteDocument<TFile>> {
  const found = await findArchiveManifest(files, textOf, readManifest);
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
  const byPath = filesByPath(files);
  const data: TFile[] = [];
  for (const path of manifest.data) {
    const entry = byPath.get(`${folder}${path}`);
    if (entry) data.push({ ...entry, path });
  }
  if (data.length === 0) {
    throw new Error('This document has lost its data, so nothing was opened.');
  }
  const attachments: TFile[] = [];
  const kept = `${folder}${ATTACHMENTS_FOLDER}`;
  for (const entry of files) {
    if (!entry.path.startsWith(kept)) continue;
    attachments.push({ ...entry, path: entry.path.slice(kept.length) });
  }
  const jsonOf = async (entry: TFile | undefined) =>
    entry === undefined ? undefined : readJsonText(await textOf(entry));
  const view = manifest.view
    ? await jsonOf(byPath.get(`${folder}${manifest.view}`))
    : undefined;
  return {
    site: manifest.site,
    ...(manifest.generator ? { generator: manifest.generator } : {}),
    ...(manifest.savedAt ? { savedAt: manifest.savedAt } : {}),
    data,
    ...(view === undefined ? {} : { view }),
    ...(await readPreferencesPart(
      byPath.get(`${folder}${manifest.preferences ?? ''}`),
      jsonOf,
      { listed: manifest.preferences !== undefined, site: manifest.site },
    )),
    attachments,
  };
}

async function readPreferencesPart<TFile>(
  entry: TFile | undefined,
  jsonOf: (entry: TFile) => Promise<unknown>,
  options: { listed: boolean; site: string },
): Promise<{ preferences?: WorkspaceRecord }> {
  if (!options.listed || !entry) return {};
  try {
    return {
      preferences: readWorkspaceValue(await jsonOf(entry), options.site),
    };
  } catch {
    return {};
  }
}

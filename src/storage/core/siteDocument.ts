import { sanitizeFileName } from '../../download/core/sanitizeFileName.ts';
import {
  SOURCE_FORMAT,
  SOURCE_VERSION,
} from '../../download/core/sourceEnvelope.ts';

import type { ArchiveBlob } from './archiveFiles.ts';
import { openArchive, readArchive } from './archiveFiles.ts';
import type { ArchiveEntry } from './backupFiles.ts';
import { writeArchive } from './backupFiles.ts';
import type { DocumentManifest } from './documentManifest.ts';
import type { SiteDocument } from './siteDocumentFiles.ts';
import { ATTACHMENTS_FOLDER, documentFromFiles } from './siteDocumentFiles.ts';
import type { WorkspaceRecord } from './workspaceFile.ts';
import { writeWorkspaceText } from './workspaceFile.ts';

const MANIFEST = 'manifest.json';
const VIEW = 'view.json';
const PREFERENCES = 'preferences.json';
const RESERVED: ReadonlySet<string> = new Set([MANIFEST, VIEW, PREFERENCES]);

/** What a document holds: its data, and what it may carry beside. */
export interface SiteDocumentParts {
  /**
   * The site's own files, what the document is about — a drawing's SVG, a
   * molfile — each at the path it is unzipped to.
   */
  data: readonly ArchiveEntry[];
  /**
   * Where the view stood when it was saved, as the site writes it.
   * @default undefined — the document opens on the site's own view
   */
  view?: unknown;
  /**
   * The preferences it opens with: the workspace, its panels and their
   * settings.
   * @default undefined — the document opens in the reader's own workspace
   */
  preferences?: WorkspaceRecord;
  /**
   * Files it carries beside its data, kept under `files/`.
   * @default []
   */
  attachments?: readonly ArchiveEntry[];
}

/** Who writes a document. */
export interface WriteSiteDocumentOptions {
  /** The site it belongs to, e.g. `draw`, checked when it is read. */
  site: string;
  /**
   * The build that wrote it, e.g. `draw.cheminfo.org 1.4.0`.
   * @default undefined
   */
  generator?: string;
  /**
   * When it is saved.
   * @default now
   */
  date?: Date;
}

/**
 * Write a document: one ZIP archive holding the site's data files as they open
 * anywhere — an SVG stays a picture any program shows — and, when asked, the
 * view and the preferences, and the files it carries.
 * @param parts - What the document holds.
 * @param options - Who writes it.
 * @returns The archive.
 * @throws {Error} When there is no data, or a data file takes a reserved name.
 */
export async function writeSiteDocument(
  parts: SiteDocumentParts,
  options: WriteSiteDocumentOptions,
): Promise<Blob> {
  const { data, view, preferences, attachments = [] } = parts;
  const { site, generator, date = new Date() } = options;
  if (data.length === 0) {
    throw new Error('A document holds at least one data file.');
  }
  for (const { path } of data) {
    if (RESERVED.has(path) || path.startsWith(ATTACHMENTS_FOLDER)) {
      throw new Error(`${path} is a name the document keeps for itself.`);
    }
  }
  const manifest: DocumentManifest = {
    format: SOURCE_FORMAT,
    version: SOURCE_VERSION,
    site,
    ...(generator ? { generator } : {}),
    savedAt: date.toISOString(),
    data: data.map(({ path }) => path),
    ...(view === undefined ? {} : { view: VIEW }),
    ...(preferences ? { preferences: PREFERENCES } : {}),
    ...(attachments.length > 0
      ? { attachments: attachments.map(({ path }) => path) }
      : {}),
  };
  const entries: ArchiveEntry[] = [
    { path: MANIFEST, content: `${JSON.stringify(manifest, null, 2)}\n` },
    ...data,
  ];
  if (view !== undefined) {
    entries.push({ path: VIEW, content: `${JSON.stringify(view, null, 2)}\n` });
  }
  if (preferences) {
    entries.push({
      path: PREFERENCES,
      content: writeWorkspaceText(preferences, site),
    });
  }
  for (const attachment of attachments) {
    entries.push({
      ...attachment,
      path: `${ATTACHMENTS_FOLDER}${attachment.path}`,
    });
  }
  return writeArchive(entries);
}

/**
 * Read a document back, every file of it. The manifest is found wherever the
 * archive keeps it, so a document unzipped and zipped again inside a folder
 * still opens. A view or preferences that do not read are left out rather
 * than costing the data.
 * @param file - The archive.
 * @param site - The site reading it: a document of another one is refused.
 * Left out, a document of any site is read, and says which it belongs to.
 * @default undefined
 * @returns The document.
 * @throws {Error} When the file is no document, or another site's, or its data
 * is missing.
 */
export async function readSiteDocument(
  file: Blob,
  site?: string,
): Promise<SiteDocument> {
  return documentFromFiles(
    await readArchive(file),
    (entry) => entry.text(),
    site,
  );
}

/**
 * Open a document: what {@link readSiteDocument} reads, its data and its
 * attachments each a Blob. A file the archive stores as it is, such as an
 * original kept in a project, is a slice of the archive, read only when its
 * Blob is.
 * @param file - The archive.
 * @param site - The site opening it: a document of another one is refused.
 * Left out, a document of any site is opened, and says which it belongs to.
 * @default undefined
 * @returns The document.
 * @throws {Error} As {@link readSiteDocument}.
 */
export async function openSiteDocument(
  file: Blob,
  site?: string,
): Promise<SiteDocument<ArchiveBlob>> {
  return documentFromFiles(
    await openArchive(file),
    (entry) => entry.blob.text(),
    site,
  );
}

/**
 * The name a document is saved under: the site's own extension after its
 * stem, so the file says which site opens it, and still unzips anywhere.
 * @param stem - What the document is called, e.g. `benzene`.
 * @param site - The site, e.g. `draw`.
 * @returns E.g. `benzene.draw.zip`.
 */
export function siteDocumentName(stem: string, site: string): string {
  return `${sanitizeFileName(stem, site)}${siteDocumentExtension(site)}`;
}

/**
 * The extension a site's documents end in.
 * @param site - The site, e.g. `draw`.
 * @returns E.g. `.draw.zip`.
 */
export function siteDocumentExtension(site: string): string {
  return `.${site}.zip`;
}

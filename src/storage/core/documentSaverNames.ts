import type { SavedDocuments } from './createSavedDocuments.ts';
import { nameKey } from './createSavedDocuments.ts';
import type { DocumentFile, SaveTarget } from './documentFile.ts';
import type {
  SaveChoice,
  SaveFormat,
  WrittenContent,
} from './documentSaverTypes.ts';
import { fileStem, hasExtension } from './folderChecks.ts';
import type { SiteFolder } from './siteFolderTypes.ts';

/**
 * The format a file name says it is in: the one whose extension ends it, the
 * longest winning, else the site's usual one.
 * @param formats - The site's formats, the usual one first.
 * @param name - The file name.
 * @returns The format.
 */
export function formatOfName<D>(
  formats: readonly [SaveFormat<D>, ...Array<SaveFormat<D>>],
  name: string,
): SaveFormat<D> {
  const matching = formats.filter((format) =>
    hasExtension(name, format.extension),
  );
  return (
    matching.toSorted((a, b) => b.extension.length - a.extension.length)[0] ??
    formats[0]
  );
}

/**
 * Whether a file of that name is one of the site's own: it ends with the
 * extension of one of the formats, whatever the case. Anything else, a photo
 * or a file of another program, is not written over with a document.
 * @param formats - The site's formats, the usual one first.
 * @param name - The file name.
 * @returns Whether a format writes it.
 */
export function writesName<D>(
  formats: readonly [SaveFormat<D>, ...Array<SaveFormat<D>>],
  name: string,
): boolean {
  return formats.some((format) => hasExtension(name, format.extension));
}

/**
 * The format a file is in: the one it was last written in, while its name
 * still ends in that format's extension, else the one its name says. Two
 * formats of a site may share an extension, which the name cannot tell apart.
 * @param formats - The site's formats, the usual one first.
 * @param name - The file name.
 * @param id - The format the file was last written in, when it is known.
 * @returns The format.
 */
export function formatOfFile<D>(
  formats: readonly [SaveFormat<D>, ...Array<SaveFormat<D>>],
  name: string,
  id: string | undefined,
): SaveFormat<D> {
  const last =
    id === undefined ? undefined : formats.find((format) => format.id === id);
  return last && hasExtension(name, last.extension)
    ? last
    : formatOfName(formats, name);
}

/**
 * What a format wrote, split into the file's content and the note on what it
 * left out.
 * @param written - What the format's `write` gave.
 * @returns The content, and the note when there is one.
 */
export function splitWritten(written: WrittenContent): {
  content: Blob | string;
  note?: string;
} {
  if (typeof written === 'string' || written instanceof Blob) {
    return { content: written };
  }
  return written;
}

/**
 * A file name without the extension of its format.
 * @param formats - The site's formats.
 * @param name - The file name.
 * @returns The name a document goes by.
 */
export function stemOf<D>(
  formats: readonly [SaveFormat<D>, ...Array<SaveFormat<D>>],
  name: string,
): string {
  const { extension } = formatOfName(formats, name);
  return hasExtension(name, extension)
    ? name.slice(0, -extension.length)
    : name;
}

/**
 * The names the site's files go by in the folder open in the panel, by key,
 * the one on screen left out.
 * @param folder - The site's folder.
 * @param formats - The site's formats.
 * @param current - The file the document on screen is kept in.
 * @returns The names, without their extension.
 */
export async function namesInFolder<D>(
  folder: SiteFolder,
  formats: readonly [SaveFormat<D>, ...Array<SaveFormat<D>>],
  current: string | undefined,
): Promise<ReadonlyMap<string, string>> {
  const names = new Map<string, string>();
  const files = await folder.list(formats.map((format) => format.extension));
  for (const { name } of files) {
    if (name === current) continue;
    const stem = stemOf(formats, name);
    names.set(nameKey(stem), stem);
  }
  return names;
}

/**
 * The names the documents saved in this browser go by, by key, the one on
 * screen left out.
 * @param saved - The site's saved documents.
 * @param current - The saved document on screen.
 * @returns The names.
 */
export async function namesInBrowser<D>(
  saved: SavedDocuments<D>,
  current: string | undefined,
): Promise<ReadonlyMap<string, string>> {
  const names = new Map<string, string>();
  for (const { id, name } of await saved.list()) {
    if (id !== current) names.set(nameKey(name), name);
  }
  return names;
}

/**
 * Whether the folder's file of that name is the one the document is kept in,
 * which Save writes over rather than beside.
 * @param handle - The file the document is kept in.
 * @param directory - The folder.
 * @param name - The file name asked for.
 * @returns True when it is that file.
 */
export async function isKeptAs(
  handle: FileSystemFileHandle | undefined,
  directory: FileSystemDirectoryHandle,
  name: string,
): Promise<boolean> {
  if (!handle) return false;
  try {
    return await handle.isSameEntry(await directory.getFileHandle(name));
  } catch {
    return false;
  }
}

/**
 * What Save as opens on: where the document is kept, else the place chosen
 * before, else the first one offered.
 * @param formats - The site's formats, the usual one first.
 * @param kept - Where the document on screen is kept.
 * @param context - What this browser offers, and what was chosen before.
 * @param context.offered - The places this browser offers.
 * @param context.remembered - The place chosen before.
 * @param context.stem - The name a document never saved is offered.
 * @returns The choice.
 */
export function suggestedChoice<D>(
  formats: readonly [SaveFormat<D>, ...Array<SaveFormat<D>>],
  kept: DocumentFile<D> | null,
  context: {
    offered: readonly SaveTarget[];
    remembered: SaveTarget | undefined;
    stem: () => string;
  },
): SaveChoice {
  const { offered, remembered, stem } = context;
  const where = kept?.savedId ? 'browser' : kept?.handle ? 'file' : undefined;
  const target =
    remembered ??
    offered.find((place) => place === where) ??
    offered[0] ??
    'download';
  const name = kept ? stemOf(formats, kept.name) : stem();
  return {
    name: target === 'browser' ? name : fileStem(name),
    target,
    format: kept
      ? formatOfFile(formats, kept.name, kept.format).id
      : formats[0].id,
    view: kept?.parts?.view ?? false,
    workspace: kept?.parts?.workspace ?? false,
  };
}

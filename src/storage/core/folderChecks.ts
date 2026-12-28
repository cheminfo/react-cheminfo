import { sanitizeFileName } from '../../download/core/sanitizeFileName.ts';

/**
 * The name a document is written under on this computer, before its
 * extension: the one it goes by, without what a file system refuses. A name
 * kept in this browser may carry a time, `07:01`, which no file can.
 * @param name - The name the document goes by.
 * @returns The name of its file.
 */
export function fileStem(name: string): string {
  return sanitizeFileName(name, 'document');
}

/**
 * Whether a file name ends with an extension, whatever the case: a file
 * another program wrote is `FIGURE.SVG` as often as `figure.svg`.
 * @param name - The file name.
 * @param extension - The extension, dot included, e.g. `.svg`.
 * @returns Whether the name ends with it.
 */
export function hasExtension(name: string, extension: string): boolean {
  return name.toLowerCase().endsWith(extension.toLowerCase());
}

/**
 * Whether a folder already holds an entry of that name, a file or a folder.
 * Asked just before a file is made, it says whether the file is the caller's
 * own, which it may take away again when its write fails.
 * @param folder - The folder.
 * @param name - The name, extension included.
 * @returns Whether the name is taken.
 */
export async function holdsEntry(
  folder: FileSystemDirectoryHandle,
  name: string,
): Promise<boolean> {
  try {
    await folder.getFileHandle(name);
    return true;
  } catch (error) {
    if (!(error instanceof DOMException)) throw error;
    if (error.name === 'NotFoundError') return false;
    // A folder under that name is not free either.
    if (error.name === 'TypeMismatchError') return true;
    throw error;
  }
}

/**
 * Take away a file made for a write that then failed, so no empty file is left
 * under its name. Pass only a file whose name no entry took just before it was
 * made (`holdsEntry`): one written over is the visitor's. A file that cannot
 * be taken away stays, and the write's own failure is still what is reported.
 * @param directory - The folder it was made in.
 * @param name - Its name.
 */
export async function removeUnwrittenFile(
  directory: FileSystemDirectoryHandle,
  name: string,
): Promise<void> {
  try {
    await directory.removeEntry(name);
  } catch {
    // Left as it is: the failed write is what the caller reports.
  }
}

/**
 * The name of a folder that is no longer on this computer. A folder moved,
 * renamed or deleted since it was chosen keeps its handle, and every file
 * asked of it is then not found, whatever its name.
 * @param directory - The folder.
 * @returns Its name when it is gone, else `undefined`.
 */
export async function missingFolder(
  directory: FileSystemDirectoryHandle,
): Promise<string | undefined> {
  try {
    await directory.keys().next();
    return undefined;
  } catch (error) {
    return error instanceof DOMException && error.name === 'NotFoundError'
      ? directory.name
      : undefined;
  }
}

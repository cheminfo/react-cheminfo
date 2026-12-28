import { downloadBlob } from '../../download/core/downloadBlob.ts';
import { errorMessage } from '../../error/core/toError.ts';

import type { Cell, DocumentFile, DocumentPartsKept } from './documentFile.ts';
import {
  formatOfFile,
  formatOfName,
  splitWritten,
} from './documentSaverNames.ts';
import type {
  SaveChoice,
  SaveFormat,
  SaveOutcome,
} from './documentSaverTypes.ts';
import { writeFile } from './fileAccess.ts';

/** What {@link createDocumentWriter} writes with, and where it keeps the file. */
export interface DocumentWriterOptions<D> {
  /** The site's formats, the usual one first. */
  formats: readonly [SaveFormat<D>, ...Array<SaveFormat<D>>];
  /** Where the document on screen is kept: written once it is saved. */
  file: Cell<DocumentFile<D> | null>;
}

/** The two ways a document leaves the page as a file. */
export interface DocumentWriter<D> {
  /**
   * The format of an identifier.
   * @param id - Its identifier.
   * @returns It, else the site's usual one.
   */
  formatOf: (id: string) => SaveFormat<D>;
  /**
   * Write a document over a file the visitor chose or the folder made, in the
   * format the file already is.
   * @param handle - The file.
   * @param document - The document.
   * @param parts - What goes beside the data, in a format that holds it.
   * @param formatId - The format the file was last written in, when it is known.
   * @returns What was done, with the format's note on what it left out.
   */
  writeOver: (
    handle: FileSystemFileHandle,
    document: D,
    parts: DocumentPartsKept | undefined,
    formatId: string | undefined,
  ) => Promise<SaveOutcome>;
  /**
   * Download a document, as the format of the choice.
   * @param choice - The name and the format.
   * @param document - The document.
   * @param parts - What goes beside the data, in a format that holds it.
   * @returns What was done, with the format's note on what it left out.
   */
  download: (
    choice: SaveChoice,
    document: D,
    parts: DocumentPartsKept | undefined,
  ) => Promise<SaveOutcome>;
}

/**
 * The writes of a site's saver: a file written over, or a download. Each keeps
 * the file the document is now kept in, with the format it was written in
 * where its name does not tell it.
 * @param options - See {@link DocumentWriterOptions}.
 * @returns See {@link DocumentWriter}.
 */
export function createDocumentWriter<D>(
  options: DocumentWriterOptions<D>,
): DocumentWriter<D> {
  const { formats, file } = options;

  function formatOf(id: string): SaveFormat<D> {
    return formats.find((format) => format.id === id) ?? formats[0];
  }

  // The format is kept only where the file's name cannot tell it.
  function keptFormat(
    name: string,
    format: SaveFormat<D>,
  ): { format?: string } {
    return formatOfName(formats, name).id === format.id
      ? {}
      : { format: format.id };
  }

  return {
    formatOf,
    writeOver: async (handle, document, parts, formatId) => {
      const format = formatOfFile(formats, handle.name, formatId);
      let note: string | undefined;
      try {
        await writeFile(handle, async () => {
          const written = splitWritten(
            await format.write(document, parts, handle.name),
          );
          note = written.note;
          return written.content;
        });
      } catch (error) {
        return {
          kind: 'failed',
          name: handle.name,
          message: errorMessage(error),
        };
      }
      file.value = {
        name: handle.name,
        handle,
        saved: document,
        ...keptParts(parts),
        ...keptFormat(handle.name, format),
      };
      return {
        kind: 'saved',
        target: 'file',
        name: handle.name,
        ...(note === undefined ? {} : { note }),
      };
    },
    download: async (choice, document, parts) => {
      const format = formatOf(choice.format);
      const name = `${choice.name}${format.extension}`;
      let note: string | undefined;
      try {
        const written = splitWritten(await format.write(document, parts, name));
        const { content } = written;
        note = written.note;
        const type = Object.keys(format.picker.accept)[0] ?? '';
        downloadBlob(
          content instanceof Blob ? content : new Blob([content], { type }),
          name,
        );
      } catch (error) {
        return { kind: 'failed', name, message: errorMessage(error) };
      }
      file.value = {
        name,
        saved: document,
        ...keptParts(parts),
        ...keptFormat(name, format),
      };
      return {
        kind: 'saved',
        target: 'download',
        name,
        ...(note === undefined ? {} : { note }),
      };
    },
  };
}

function keptParts(parts: DocumentPartsKept | undefined): {
  parts?: DocumentPartsKept;
} {
  return parts ? { parts } : {};
}

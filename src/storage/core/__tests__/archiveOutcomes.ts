import { digestHex } from '../../../download/core/digestHex.ts';
import { toError } from '../../../error/core/toError.ts';
import type { ArchiveBlob, ArchiveFile } from '../archiveFiles.ts';
import type { SiteDocument } from '../siteDocumentFiles.ts';

/** One file of an archive as a reader gave it. */
export interface FileFacts {
  /** Its path. */
  path: string;
  /** Its size, in bytes. */
  size: number;
  /** The SHA-256 of its bytes, in hex. */
  sha256: string;
  /** The SHA-256 of its text, written back as UTF-8, in hex. */
  textSha256: string;
}

/** What reading an archive gave: its files, or why it was refused. */
export type ReadOutcome = { files: FileFacts[] } | { refused: string };

/**
 * What reading a document gave, each of its files by its facts, or why it was
 * refused.
 */
export type DocumentOutcome =
  | {
      document: Omit<SiteDocument, 'data' | 'attachments'> & {
        data: FileFacts[];
        attachments: FileFacts[];
      };
    }
  | { refused: string };

/**
 * What a reader of whole files gave, its refusal included.
 * @param reading - What `readArchive` or a copy of it returned.
 * @returns The outcome.
 */
export function readOutcome(
  reading: Promise<readonly ArchiveFile[]>,
): Promise<ReadOutcome> {
  return reading.then(async (files) => {
    const facts: FileFacts[] = [];
    for (const { path, bytes, text } of files) {
      // eslint-disable-next-line no-await-in-loop -- one file hashed at a time
      facts.push(await factsOf(path, bytes, text()));
    }
    return { files: facts };
  }, refusal);
}

/**
 * What an opener of Blobs gave, its refusal included, each Blob read whole.
 * @param opening - What `openArchive` returned.
 * @returns The outcome.
 */
export function openOutcome(
  opening: Promise<readonly ArchiveBlob[]>,
): Promise<ReadOutcome> {
  return opening.then(async (files) => {
    const facts: FileFacts[] = [];
    for (const { path, blob } of files) {
      // eslint-disable-next-line no-await-in-loop -- one Blob read at a time
      const bytes = new Uint8Array(await blob.arrayBuffer());
      // eslint-disable-next-line no-await-in-loop -- one Blob read at a time
      facts.push(await factsOf(path, bytes, await blob.text()));
    }
    return { files: facts };
  }, refusal);
}

/**
 * What a reader of documents gave, its refusal included, each file read whole
 * or its Blob read.
 * @param reading - What `readSiteDocument`, `openSiteDocument` or a copy of
 * one returned.
 * @returns The outcome.
 */
export function documentOutcome(
  reading: Promise<SiteDocument<{ path: string }>>,
): Promise<DocumentOutcome> {
  return reading.then(async ({ data, attachments, ...rest }) => {
    const document = {
      ...rest,
      data: await filesFacts(data),
      attachments: await filesFacts(attachments),
    };
    return { document };
  }, refusal);
}

/**
 * The facts of a file given its bytes.
 * @param path - Its path.
 * @param bytes - Its bytes.
 * @param text - Its text, as the reader decoded it.
 * @returns The facts.
 */
export async function factsOf(
  path: string,
  bytes: Uint8Array,
  text: string = new TextDecoder().decode(bytes),
): Promise<FileFacts> {
  return {
    path,
    size: bytes.length,
    sha256: await digestHex('SHA-256', bytes),
    textSha256: await digestHex('SHA-256', new TextEncoder().encode(text)),
  };
}

function refusal(error: unknown): { refused: string } {
  return { refused: toError(error).message };
}

async function filesFacts(
  files: ReadonlyArray<{ path: string }>,
): Promise<FileFacts[]> {
  const facts: FileFacts[] = [];
  for (const file of files) {
    // eslint-disable-next-line no-await-in-loop -- one file at a time
    facts.push(await factsOf(file.path, await bytesOf(file)));
  }
  return facts;
}

// A file's bytes, read whole or read from its Blob.
async function bytesOf(file: { path: string }): Promise<Uint8Array> {
  if ('blob' in file && file.blob instanceof Blob) {
    return new Uint8Array(await file.blob.arrayBuffer());
  }
  if ('bytes' in file && file.bytes instanceof Uint8Array) return file.bytes;
  throw new Error(`${file.path} holds neither bytes nor a Blob`);
}

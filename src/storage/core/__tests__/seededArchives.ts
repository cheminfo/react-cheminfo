import type { ArchiveEntry } from '../backupFiles.ts';

type Content = ArchiveEntry['content'];

/** The patterns of bytes {@link bytesFor} draws. */
export type BytesPattern = (typeof PATTERNS)[number];

// Sizes around zip.js's 64 KiB and 256 KiB chunks, and odd ones.
const SIZES = [
  0, 1, 2, 3, 7, 13, 255, 256, 65_535, 65_537, 262_143, 262_144, 262_145,
  1_000_003,
];
const FOLDERS = ['images', 'a', 'files', 'tables', 'é', 'avec espace', '😀'];
const CHARACTERS = ['a', 'Z', '0', ',', '\n', '\0', 'é', 'µ', '😀', '<'];
const KINDS = ['text', 'blob', 'bytes', 'view'] as const;
const PATTERNS = ['random', 'runs', 'zeros'] as const;

/**
 * An archive's entries drawn from a seeded generator: up to 11 of them, each a
 * text, a Blob, a Uint8Array or a view at an offset into a larger one, of a
 * size around zip.js's chunks, of random, run-length or zero bytes, under
 * nested folders with spaces and non-ASCII names. The same generator gives the
 * same archives.
 * @param random - The seeded generator, e.g. `new XSadd(seed).random`.
 * @param index - The archive's number, written into its file names.
 * @returns The entries.
 */
export function seededArchive(
  random: () => number,
  index: number,
): ArchiveEntry[] {
  const count = Math.floor(random() * 12);
  const entries: ArchiveEntry[] = [];
  for (let entry = 0; entry < count; entry++) {
    const kind = pick(random, KINDS);
    entries.push({
      path: pathOf(random, `${index}-${entry}.${kind}`),
      content: contentOf(random, kind, pick(random, SIZES)),
    });
  }
  return entries;
}

/**
 * Seeded bytes of one pattern: random, runs of one value changing about every
 * thousand bytes, or zeros.
 * @param random - The seeded generator.
 * @param pattern - The pattern.
 * @param size - How many bytes.
 * @returns The bytes.
 */
export function bytesFor(
  random: () => number,
  pattern: BytesPattern,
  size: number,
): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(size);
  if (pattern === 'zeros') return bytes;
  let value = 0;
  for (let index = 0; index < size; index++) {
    if (pattern === 'random' || random() < 0.001) {
      value = Math.floor(random() * 256);
    }
    bytes[index] = value;
  }
  return bytes;
}

/**
 * The bytes an entry's content is written as: a text in UTF-8.
 * @param content - The content.
 * @returns Its bytes.
 */
export async function bytesOf(content: Content): Promise<Uint8Array> {
  if (typeof content === 'string') return new TextEncoder().encode(content);
  if (content instanceof Blob) {
    return new Uint8Array(await content.arrayBuffer());
  }
  return content;
}

function pathOf(random: () => number, name: string): string {
  const depth = Math.floor(random() * 3);
  const parts: string[] = [];
  for (let level = 0; level < depth; level++) {
    parts.push(pick(random, FOLDERS));
  }
  parts.push(name);
  return parts.join('/');
}

function contentOf(
  random: () => number,
  kind: (typeof KINDS)[number],
  size: number,
): Content {
  if (kind === 'text') {
    let text = '';
    for (let index = 0; index < size; index++) {
      text += pick(random, CHARACTERS);
    }
    return text;
  }
  const pattern = pick(random, PATTERNS);
  if (kind === 'view') {
    const offset = 1 + Math.floor(random() * 7);
    return bytesFor(random, pattern, size + offset + 3).subarray(
      offset,
      offset + size,
    );
  }
  const bytes = bytesFor(random, pattern, size);
  return kind === 'blob' ? new Blob([bytes]) : bytes;
}

function pick<T>(random: () => number, values: readonly T[]): T {
  const value = values[Math.floor(random() * values.length)];
  if (value === undefined) throw new Error('nothing to pick from');
  return value;
}

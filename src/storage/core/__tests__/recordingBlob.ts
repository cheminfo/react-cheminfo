import { zipRecords } from './zipRecords.ts';

/** A range of a Blob's bytes, from `start` up to `end`. */
export type ByteRange = readonly [start: number, end: number];

// ZIP's compression method for a file stored as it is (APPNOTE 4.4.5).
const STORED = 0;

/**
 * A Blob that notes each range of its bytes read, through itself or any slice
 * of it, in its own coordinates: how a test sees which bytes of an archive a
 * reader touched.
 */
export class RecordingBlob extends Blob {
  readonly #reads: ByteRange[];
  readonly #start: number;

  /**
   * A Blob of the given parts.
   * @param parts - What it holds.
   * @param reads - Where the reads are noted, shared with its slices.
   * @param start - Where it starts in the Blob it is a slice of.
   */
  constructor(parts: BlobPart[], reads: ByteRange[] = [], start = 0) {
    super(parts);
    this.#reads = reads;
    this.#start = start;
  }

  /**
   * The ranges read so far, in the order they were read.
   * @returns The ranges.
   */
  get reads(): readonly ByteRange[] {
    return this.#reads;
  }

  override slice(start?: number, end?: number, type?: string): RecordingBlob {
    const from = position(start, this.size, 0);
    const to = Math.max(from, position(end, this.size, this.size));
    return new RecordingBlob(
      [super.slice(from, to, type)],
      this.#reads,
      this.#start + from,
    );
  }

  override arrayBuffer(): Promise<ArrayBuffer> {
    this.#note();
    return super.arrayBuffer();
  }

  override text(): Promise<string> {
    this.#note();
    return super.text();
  }

  override stream(): ReadableStream<Uint8Array<ArrayBuffer>> {
    this.#note();
    return super.stream();
  }

  #note(): void {
    this.#reads.push([this.#start, this.#start + this.size]);
  }
}

/**
 * How many reads, none of them empty, lay inside the bytes of a file stored as
 * it is in an archive: a read of that file, in whole or in part. zip.js's
 * search for the directory reads an archive's last 64 KiB, which may start
 * inside a stored file but runs past it.
 * @param archive - The archive.
 * @param reads - The ranges of it read.
 * @param counted - Whether the reads of a stored file, by its name, count.
 * @default every stored file's
 * @returns How many of them read a stored file.
 */
export function storedFileReads(
  archive: Uint8Array,
  reads: readonly ByteRange[],
  counted: (name: string) => boolean = () => true,
): number {
  const stored: ByteRange[] = [];
  for (const { name, method, data, compressedSize } of zipRecords(archive)) {
    if (method === STORED && counted(name)) {
      stored.push([data, data + compressedSize]);
    }
  }
  let inside = 0;
  for (const [from, to] of reads) {
    if (
      to > from &&
      stored.some(([start, end]) => from >= start && to <= end)
    ) {
      inside++;
    }
  }
  return inside;
}

// A position given to Blob#slice, from the end when negative, kept inside.
function position(value: number | undefined, size: number, given: number) {
  if (value === undefined) return given;
  if (value < 0) return Math.max(size + value, 0);
  return Math.min(value, size);
}

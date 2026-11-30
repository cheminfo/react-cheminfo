import { digestHex } from '../../../download/core/digestHex.ts';
import { ZIP_READ_OPTIONS, loadZip } from '../zipLibrary.ts';

/**
 * What a file's local header holds: the record a reader reading an archive
 * from its start goes by, one header after the other, as Java's
 * `ZipInputStream` does for ImageJ and Fiji.
 */
export interface LocalHeader {
  /**
   * Whether a data descriptor follows the file's bytes, holding their CRC-32
   * and sizes instead of the header.
   */
  dataDescriptor: boolean;
  /** The CRC-32 the header holds: 0 when a data descriptor holds it. */
  crc32: number | undefined;
  /** The size in the archive it holds: 0 when a data descriptor holds it. */
  compressedSize: number | undefined;
  /** The size of what the file holds: 0 when a data descriptor holds it. */
  size: number | undefined;
}

/** One file of an archive: how the archive says it is written, and what it holds. */
export interface LaidOutEntry {
  /** Its path in the archive. */
  path: string;
  /** ZIP's compression method: 0 stored, 8 deflated. */
  method: number;
  /** The size of what it holds, in bytes. */
  size: number;
  /** The size it takes in the archive, in bytes. */
  compressedSize: number;
  /** The CRC-32 of what it holds, as the archive's directory records it. */
  crc32: number | undefined;
  /** What its local header holds. */
  local: LocalHeader;
  /** The SHA-256 of what it holds, read back, in hex. */
  sha256: string;
}

/** An archive's files, in the order its directory lists them. */
export interface ArchiveLayout {
  /** The files, each read back; folders are skipped. */
  entries: LaidOutEntry[];
  /** Whether each file's bytes start after those of the file before it. */
  inOrder: boolean;
}

/**
 * How an archive is laid out, read with zip.js as the family's readers read
 * it, every file's content read back and hashed.
 * @param archive - The archive.
 * @returns Its files, and whether they are laid out in the directory's order.
 */
export async function readLayout(archive: Blob): Promise<ArchiveLayout> {
  const { BlobReader, Uint8ArrayWriter, ZipReader } = await loadZip();
  const reader = new ZipReader(new BlobReader(archive), ZIP_READ_OPTIONS);
  try {
    const entries: LaidOutEntry[] = [];
    let inOrder = true;
    let offset = -1;
    for (const entry of await reader.getEntries()) {
      if (entry.directory) continue;
      inOrder &&= entry.offset > offset;
      offset = entry.offset;
      // eslint-disable-next-line no-await-in-loop -- one file read back at a time
      const bytes = await entry.getData(new Uint8ArrayWriter());
      // zip.js reads the local header when it reads the file's bytes.
      const header = entry.localDirectory;
      if (header === undefined) {
        throw new Error(`zip.js read no local header for ${entry.filename}`);
      }
      entries.push({
        path: entry.filename,
        method: entry.compressionMethod,
        size: entry.uncompressedSize,
        compressedSize: entry.compressedSize,
        crc32: entry.crc32,
        local: {
          dataDescriptor: header.bitFlag.dataDescriptor,
          crc32: header.crc32,
          compressedSize: header.compressedSize,
          size: header.uncompressedSize,
        },
        // eslint-disable-next-line no-await-in-loop -- one file hashed at a time
        sha256: await digestHex('SHA-256', bytes),
      });
    }
    return { entries, inOrder };
  } finally {
    await reader.close();
  }
}

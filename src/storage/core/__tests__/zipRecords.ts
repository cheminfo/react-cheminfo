// Where the records of an archive's files lie, read off its bytes as APPNOTE
// 4.3.7, 4.3.12, 4.3.14 to 4.3.16 and 4.5.3 lay them out, so a test can tell
// which bytes of an archive a reader touched, or build an archive no writer of
// the family writes by changing a few bytes of one that it does. An archive
// with a comment is not read.

/** Where the records of one file of an archive lie. */
export interface ZipRecord {
  /** Its name, as its central record holds it. */
  name: string;
  /** The offset of its central directory record. */
  central: number;
  /** The offset of its local header. */
  local: number;
  /** The offset of its bytes, after its local header. */
  data: number;
  /** ZIP's compression method its central record says: 0 stored, 8 deflated. */
  method: number;
  /** The size of its bytes in the archive, as its central record says. */
  compressedSize: number;
  /** The length of its local header's extra field. */
  localExtra: number;
  /** The length of its central record's extra field. */
  centralExtra: number;
}

// Offsets within the records, and the value a ZIP64 field stands in for.
const END_OF_DIRECTORY = 22;
const DIRECTORY_COUNT = 10;
const DIRECTORY_OFFSET = 16;
const ZIP64_LOCATOR = 20;
const ZIP64_LOCATED_END = 8;
const ZIP64_COUNT = 32;
const ZIP64_OFFSET = 48;
const ZIP64_FIELD = 0x0001;
const IN_ZIP64 = 0xff_ff_ff_ff;
const CENTRAL_SIZE = 46;
const CENTRAL_METHOD = 10;
const CENTRAL_COMPRESSED_SIZE = 20;
const CENTRAL_UNCOMPRESSED_SIZE = 24;
const CENTRAL_NAME_LENGTH = 28;
const CENTRAL_EXTRA_LENGTH = 30;
const CENTRAL_COMMENT_LENGTH = 32;
const CENTRAL_LOCAL_OFFSET = 42;
const LOCAL_SIZE = 30;
const LOCAL_NAME_LENGTH = 26;
const LOCAL_EXTRA_LENGTH = 28;

/**
 * The records of every file of an archive, in its directory's order.
 * @param bytes - The archive.
 * @returns Where each file's records lie.
 */
export function zipRecords(bytes: Uint8Array): ZipRecord[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const end = bytes.length - END_OF_DIRECTORY;
  let count = view.getUint16(end + DIRECTORY_COUNT, true);
  let central = view.getUint32(end + DIRECTORY_OFFSET, true);
  if (central === IN_ZIP64) {
    const located = end - ZIP64_LOCATOR + ZIP64_LOCATED_END;
    const zip64End = Number(view.getBigUint64(located, true));
    count = Number(view.getBigUint64(zip64End + ZIP64_COUNT, true));
    central = Number(view.getBigUint64(zip64End + ZIP64_OFFSET, true));
  }
  const records: ZipRecord[] = [];
  for (let index = 0; index < count; index++) {
    const nameLength = view.getUint16(central + CENTRAL_NAME_LENGTH, true);
    const centralExtra = view.getUint16(central + CENTRAL_EXTRA_LENGTH, true);
    const comment = view.getUint16(central + CENTRAL_COMMENT_LENGTH, true);
    const [compressedSize, local] = sizeAndOffset(
      view,
      central,
      central + CENTRAL_SIZE + nameLength,
      centralExtra,
    );
    const localName = view.getUint16(local + LOCAL_NAME_LENGTH, true);
    const localExtra = view.getUint16(local + LOCAL_EXTRA_LENGTH, true);
    records.push({
      name: new TextDecoder().decode(
        bytes.subarray(
          central + CENTRAL_SIZE,
          central + CENTRAL_SIZE + nameLength,
        ),
      ),
      central,
      local,
      data: local + LOCAL_SIZE + localName + localExtra,
      method: view.getUint16(central + CENTRAL_METHOD, true),
      compressedSize,
      localExtra,
      centralExtra,
    });
    central += CENTRAL_SIZE + nameLength + centralExtra + comment;
  }
  return records;
}

/**
 * An archive with some of its bytes changed.
 * @param archive - The archive.
 * @param change - Changes its bytes in place, given where its records lie.
 * @returns The changed archive.
 */
export async function changedArchive(
  archive: Blob,
  change: (view: DataView, records: readonly ZipRecord[]) => void,
): Promise<Blob> {
  const bytes = new Uint8Array(await archive.arrayBuffer());
  change(new DataView(bytes.buffer), zipRecords(bytes));
  return new Blob([bytes]);
}

// A central record's compressed size and local header offset, from its ZIP64
// extra field where the record holds the value standing in for one: the
// field's values follow in a fixed order, each there only when it stands in.
function sizeAndOffset(
  view: DataView,
  central: number,
  extra: number,
  extraLength: number,
): [compressedSize: number, local: number] {
  const size = view.getUint32(central + CENTRAL_UNCOMPRESSED_SIZE, true);
  let compressedSize = view.getUint32(central + CENTRAL_COMPRESSED_SIZE, true);
  let local = view.getUint32(central + CENTRAL_LOCAL_OFFSET, true);
  let field = extra;
  while (field < extra + extraLength) {
    const length = view.getUint16(field + 2, true);
    if (view.getUint16(field, true) === ZIP64_FIELD) {
      let value = field + 4;
      if (size === IN_ZIP64) value += 8;
      if (compressedSize === IN_ZIP64) {
        compressedSize = Number(view.getBigUint64(value, true));
        value += 8;
      }
      if (local === IN_ZIP64) local = Number(view.getBigUint64(value, true));
    }
    field += 4 + length;
  }
  return [compressedSize, local];
}

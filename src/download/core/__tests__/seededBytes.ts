// Seeded inputs of the base64 differential tests: bytes, text a figure may
// hold, and bytes handed over without the platform's encoder or with a
// stand-in for it.

import type { XSadd } from 'ml-xsadd';

/**
 * Characters a figure's text may hold: of one, two, three and four bytes of
 * UTF-8, the first and the last of each length among them.
 */
const WELL_FORMED = [
  'a',
  'Z',
  '0',
  '+',
  '/',
  '=',
  '<',
  '&',
  ' ',
  '\n',
  '\u0000',
  '\u007F',
  '\u0080',
  'é',
  '²',
  'µ',
  'Δ',
  '\u07FF',
  '\u0800',
  '–',
  '漢',
  '\uFFFF',
  '\u{10000}',
  '😀',
  '\u{10FFFF}',
];

/** Half a surrogate pair, which UTF-8 writes as U+FFFD. */
const LONE_SURROGATES = ['\uD83D', '\uDE00'];

/**
 * Seeded bytes.
 * @param random - The generator.
 * @param length - How many.
 * @returns The bytes, in an array of their own.
 */
export function seededBytes(
  random: XSadd,
  length: number,
): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(length);
  for (let index = 0; index < length; index++) {
    bytes[index] = random.getUint32() & 0xff;
  }
  return bytes;
}

/**
 * Seeded text, of characters from one to four bytes of UTF-8.
 * @param random - The generator.
 * @param length - How many characters.
 * @param lone - Whether half a surrogate pair may be among them.
 * @returns The text.
 */
export function seededText(
  random: XSadd,
  length: number,
  lone: boolean,
): string {
  const alphabet = lone ? [...WELL_FORMED, ...LONE_SURROGATES] : WELL_FORMED;
  let text = '';
  for (let index = 0; index < length; index++) {
    text += alphabet[random.getUint32() % alphabet.length] ?? '';
  }
  return text;
}

/**
 * Whether the platform encodes base64 itself.
 * @returns Whether `Uint8Array.prototype.toBase64` is there.
 */
export function hasPlatformEncoder(): boolean {
  return 'toBase64' in Uint8Array.prototype;
}

/**
 * Bytes as a platform without its own base64 encoder hands them over: their
 * prototype is that of every typed array, which holds no `toBase64`.
 * @param bytes - The bytes.
 * @returns The same bytes.
 */
export function withoutPlatformEncoder<Bytes extends Uint8Array>(
  bytes: Bytes,
): Bytes {
  Reflect.setPrototypeOf(bytes, Reflect.getPrototypeOf(Uint8Array.prototype));
  return bytes;
}

/**
 * Bytes whose own `toBase64` stands in for the platform's encoder, so what
 * they are written as says which encoder wrote them.
 * @param bytes - The bytes.
 * @param text - What the stand-in writes.
 * @returns The same bytes.
 */
export function withStandInEncoder<Bytes extends Uint8Array>(
  bytes: Bytes,
  text: string,
): Bytes {
  Object.defineProperty(bytes, 'toBase64', { value: () => text });
  return bytes;
}

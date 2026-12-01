/**
 * Pictures as `data:` URLs, the way a document holds them: bytes or a file
 * read into one, an SVG written into one, and an SVG or the bytes read back
 * out of one — without a `FileReader` or a `fetch`, so it runs in a worker,
 * under a content security policy forbidding `data:` fetches, and in Node.
 */

import { decode, encode } from 'uint8-base64';

/** The type of an SVG picture. */
const SVG_TYPE = 'image/svg+xml';

/**
 * Bytes that write themselves in base64, with `Uint8Array.prototype.toBase64`,
 * which TypeScript declares in its ESNext library only.
 */
interface Base64Writer extends Uint8Array {
  toBase64: () => string;
}

/**
 * Bytes as a base64 `data:` URL: a PNG encoded in memory, written where an
 * `<img>` reads it, so the picture travels with the SVG or the page that
 * shows it.
 * @param bytes - The bytes.
 * @param type - What they hold: `image/png`.
 * @returns The URL.
 */
export function bytesDataUrl(bytes: Uint8Array, type: string): string {
  return `data:${type};base64,${bytesBase64(bytes)}`;
}

/**
 * Bytes in base64 — the standard alphabet, padded with `=` — as a `data:` URL,
 * a figure on the clipboard and a figure's packed state write them: by the
 * platform's own encoder, `Uint8Array.prototype.toBase64` (Chrome 140,
 * Firefox 133, Safari 18.2), where there is one, and elsewhere by
 * uint8-base64's table, which writes the same text.
 * @param bytes - The bytes.
 * @returns Their base64.
 * @throws {TypeError} Where the platform encodes them, when their buffer was
 * transferred away; uint8-base64 writes such bytes as an empty text.
 */
export function bytesBase64(bytes: Uint8Array): string {
  if (writesBase64(bytes)) return bytes.toBase64();
  return new TextDecoder().decode(encode(bytes));
}

/**
 * A blob as a base64 `data:` URL, as a `FileReader` writes it.
 * @param blob - The blob, its `type` naming what it holds.
 * @returns The URL.
 */
export async function blobDataUrl(blob: Blob): Promise<string> {
  const type = blob.type || 'application/octet-stream';
  return bytesDataUrl(new Uint8Array(await blob.arrayBuffer()), type);
}

/**
 * An SVG as a base64 `data:` URL: what a document stores for a picture.
 * @param svg - The SVG document.
 * @returns The URL.
 */
export function svgDataUrl(svg: string): string {
  return bytesDataUrl(new TextEncoder().encode(svg), SVG_TYPE);
}

/**
 * The SVG document a `data:` URL holds, whether written in base64 or
 * percent-encoded.
 * @param src - The URL.
 * @returns The SVG's text, or `undefined` for any other picture, or for a URL
 *   that cannot be decoded.
 */
export function svgOfDataUrl(src: string): string | undefined {
  const match = /^data:image\/svg\+xml(?<parameters>[^,]*),(?<data>.*)$/is.exec(
    src,
  );
  if (!match?.groups) return undefined;
  const { parameters = '', data = '' } = match.groups;
  try {
    if (!parameters.toLowerCase().endsWith(';base64')) {
      return decodeURIComponent(data);
    }
    const text = new TextEncoder().encode(data.replaceAll(/\s/g, ''));
    return new TextDecoder().decode(decode(text));
  } catch {
    return undefined;
  }
}

/**
 * The bytes a base64 `data:` URL holds, decoded without `fetch`, which a
 * page's content security policy may forbid for `data:` addresses.
 * @param src - A base64 data URL, e.g. `data:image/png;base64,iVBOR…`.
 * @returns The decoded bytes.
 * @throws {Error} When the URL is not base64-encoded.
 */
export function dataUrlBytes(src: string): Uint8Array {
  const comma = src.indexOf(',');
  if (comma === -1 || !src.slice(0, comma).endsWith(';base64')) {
    throw new Error('Expected a base64 data URI.');
  }
  return decode(new TextEncoder().encode(src.slice(comma + 1)));
}

function writesBase64(bytes: Uint8Array): bytes is Base64Writer {
  return 'toBase64' in bytes && typeof bytes.toBase64 === 'function';
}

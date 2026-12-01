// The base64 writers at react-cheminfo commit b99db92, after 0.152.1: the
// private base64() of src/download/core/dataUrl.ts, behind bytesDataUrl,
// blobDataUrl and svgDataUrl — uint8-base64's table encoder, its bytes decoded
// as text. figureClipboard.ts's figureHtml and figurePacking.ts's
// packFigureValue wrote their base64 with the same expression. The reference
// of the differential tests; the benchmark's copy benchmark/dataUrl/today.js
// is this file with its types stripped.

import { encode } from 'uint8-base64';

/** The type of an SVG picture. */
const SVG_TYPE = 'image/svg+xml';

/**
 * Bytes in base64: the standard alphabet, padded with `=`.
 * @param bytes - The bytes.
 * @returns Their base64.
 */
export function base64Reference(bytes: Uint8Array): string {
  return new TextDecoder().decode(encode(bytes));
}

/**
 * Bytes as a base64 `data:` URL.
 * @param bytes - The bytes.
 * @param type - What they hold: `image/png`.
 * @returns The URL.
 */
export function bytesDataUrlReference(bytes: Uint8Array, type: string): string {
  return `data:${type};base64,${base64Reference(bytes)}`;
}

/**
 * An SVG as a base64 `data:` URL.
 * @param svg - The SVG document.
 * @returns The URL.
 */
export function svgDataUrlReference(svg: string): string {
  return bytesDataUrlReference(new TextEncoder().encode(svg), SVG_TYPE);
}

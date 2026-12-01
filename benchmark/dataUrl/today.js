// The base64 writers at react-cheminfo commit b99db92, after 0.152.1: the
// tests' reference src/download/core/__tests__/dataUrlReference.ts with its
// types stripped (node:module stripTypeScriptTypes) and written into the doc
// comments, the functions renamed; and figureClipboard.ts's figureHtml, which
// wrote its picture and its figure with the same base64, copied in, its
// layout attributes (pngLayout: the same in both variants) passed in.

import { encode } from 'uint8-base64';

/** The type of an SVG picture. */
const SVG_TYPE = 'image/svg+xml';

/** The attribute the picture in the clipboard's HTML carries the figure in. */
const FIGURE_CLIPBOARD_ATTRIBUTE = 'data-cheminfo-figure';

/**
 * Bytes in base64: the standard alphabet, padded with `=`.
 * @param {Uint8Array} bytes - The bytes.
 * @returns {string} Their base64.
 */
export function base64Today(bytes) {
  return new TextDecoder().decode(encode(bytes));
}

/**
 * Bytes as a base64 `data:` URL.
 * @param {Uint8Array} bytes - The bytes.
 * @param {string} type - What they hold: `image/png`.
 * @returns {string} The URL.
 */
export function bytesDataUrlToday(bytes, type) {
  return `data:${type};base64,${base64Today(bytes)}`;
}

/**
 * An SVG as a base64 `data:` URL.
 * @param {string} svg - The SVG document.
 * @returns {string} The URL.
 */
export function svgDataUrlToday(svg) {
  return bytesDataUrlToday(new TextEncoder().encode(svg), SVG_TYPE);
}

/**
 * The picture as the clipboard's HTML: the PNG, laid out at the size it
 * states, carrying the figure.
 * @param {Uint8Array} png - The PNG file's bytes.
 * @param {string} svg - The figure.
 * @param {string} layout - Its `width` and `height` attributes.
 * @returns {string} The `<img>` element.
 */
export function figureHtmlToday(png, svg, layout) {
  const picture = new TextDecoder().decode(encode(png));
  const figure = new TextDecoder().decode(
    encode(new TextEncoder().encode(svg)),
  );
  return `<img src="data:image/png;base64,${picture}"${layout} ${FIGURE_CLIPBOARD_ATTRIBUTE}="${figure}">`;
}

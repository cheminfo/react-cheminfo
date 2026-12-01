// The base64 writers of this change: bytesBase64 and its test of the
// platform's encoder, bytesDataUrl and svgDataUrl (src/download/core/
// dataUrl.ts) with their types stripped (node:module stripTypeScriptTypes) and
// written into the doc comments, the functions renamed; and figureClipboard.ts's
// figureHtml copied in, its layout attributes (pngLayout: the same in both
// variants) passed in.

import { encode } from 'uint8-base64';

/** The type of an SVG picture. */
const SVG_TYPE = 'image/svg+xml';

/** The attribute the picture in the clipboard's HTML carries the figure in. */
const FIGURE_CLIPBOARD_ATTRIBUTE = 'data-cheminfo-figure';

/**
 * Bytes as a base64 `data:` URL.
 * @param {Uint8Array} bytes - The bytes.
 * @param {string} type - What they hold: `image/png`.
 * @returns {string} The URL.
 */
export function bytesDataUrlNew(bytes, type) {
  return `data:${type};base64,${bytesBase64New(bytes)}`;
}

/**
 * Bytes in base64: the standard alphabet, padded with `=`. The platform's own
 * encoder, `Uint8Array.prototype.toBase64`, writes them where there is one,
 * uint8-base64's table elsewhere.
 * @param {Uint8Array} bytes - The bytes.
 * @returns {string} Their base64.
 */
export function bytesBase64New(bytes) {
  if (writesBase64(bytes)) return bytes.toBase64();
  return new TextDecoder().decode(encode(bytes));
}

/**
 * An SVG as a base64 `data:` URL.
 * @param {string} svg - The SVG document.
 * @returns {string} The URL.
 */
export function svgDataUrlNew(svg) {
  return bytesDataUrlNew(new TextEncoder().encode(svg), SVG_TYPE);
}

/**
 * The picture as the clipboard's HTML: the PNG, laid out at the size it
 * states, carrying the figure.
 * @param {Uint8Array} png - The PNG file's bytes.
 * @param {string} svg - The figure.
 * @param {string} layout - Its `width` and `height` attributes.
 * @returns {string} The `<img>` element.
 */
export function figureHtmlNew(png, svg, layout) {
  const picture = bytesDataUrlNew(png, 'image/png');
  const figure = bytesBase64New(new TextEncoder().encode(svg));
  return `<img src="${picture}"${layout} ${FIGURE_CLIPBOARD_ATTRIBUTE}="${figure}">`;
}

// Whether the bytes write themselves in base64: the platform's encoder.
function writesBase64(bytes) {
  return 'toBase64' in bytes && typeof bytes.toBase64 === 'function';
}

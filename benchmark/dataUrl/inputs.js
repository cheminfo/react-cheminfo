// What benchmark/dataUrl.js writes, built at start: the image site's figure
// for J1 (PI-Ag_2-2_0010.tif) as benchmark/svgTag/figure.js lays it out, and
// its picture, a PNG of 4 930 655 seeded bytes (J1's), read back out of it and
// laid at the start of a buffer twice its size, as fast-png's encoder hands a
// PNG over (its IOBuffer doubles what it needs); and 10 000 seeded bytes in
// an array of their own, as a blob read or a TextEncoder hands bytes over — a
// thumbnail, a figure's packed state.

import { XSadd } from 'ml-xsadd';
import { decode } from 'uint8-base64';

import { buildFigures } from '../svgTag/figure.js';

/** The bytes of J1's figure's picture. */
const PICTURE_BYTES = 4_930_655;

/** The bytes of the small input. */
const SMALL_BYTES = 10_000;

/** The picture's `href`, in the figure. */
const PICTURE_HREF = /href="data:image\/png;base64,(?<base64>[^"]*)"/;

/**
 * J1's figure, its picture, and a small input.
 * @returns {{ svg: string, picture: Uint8Array, small: Uint8Array }} The
 * figure as one-byte text, its picture's bytes, and the small input.
 */
export function buildInputs() {
  const svg = buildFigures()['one-byte'];
  const base64 = PICTURE_HREF.exec(svg)?.groups?.base64 ?? '';
  const png = decode(new TextEncoder().encode(base64));
  if (png.length !== PICTURE_BYTES) {
    throw new Error(`the figure's picture holds ${png.length} bytes`);
  }
  const picture = new Uint8Array(
    new ArrayBuffer(2 * png.length),
    0,
    png.length,
  );
  picture.set(png);
  const random = new XSadd(20261201);
  const small = new Uint8Array(SMALL_BYTES);
  for (let index = 0; index < small.length; index++) {
    small[index] = random.getUint32() & 0xff;
  }
  return { svg, picture, small };
}

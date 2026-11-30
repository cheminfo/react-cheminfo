// The archives the suites of benchmark/writeArchive.js write, built at start
// from seeded bytes (ml-xsadd), so every runtime writes the same files. Each
// stands for one the image site writes, with its sizes and its kinds of
// content: text, 16-bit samples deflate shrinks a little, compressed images
// it cannot shrink. Nothing here imports a Node module.

import { XSadd } from 'ml-xsadd';

/** The sets, in the order they are timed when none is named. */
export const SET_NAMES = ['j1', 'bacteria', 'frames', 'stack'];

const SEEDS = { j1: 20261129, bacteria: 323, frames: 240, stack: 126 };
// The 16-bit samples stand for micrographs IMAGE_WIDTH pixels wide: a field
// from 0 to `peak` turning over FIELD_PERIOD pixels, plus `noiseBits` of
// noise. zlib's level 6 takes 5.1 % off J1's (5.0 % off the real TIFF) and
// 23.0 % off the stack's (22.7 % off the real stack).
const IMAGE_WIDTH = 2048;
const FIELD_PERIOD = 1500;
const J1_SAMPLES = { noiseBits: 12, peak: 65_535 - 4096 };
const STACK_SAMPLES = { noiseBits: 10, peak: 2048 };
const BASE64 =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const DIGITS = '0123456789.,-\n';

/**
 * One set's entries, as writeArchive takes them.
 * @param {string} name - One of SET_NAMES.
 * @returns {{ name: string, label: string, entries: Array<{ path: string, content: string | Blob | Uint8Array }> }} The set.
 */
export function buildSet(name) {
  const random = new XSadd(SEEDS[name]);
  if (name === 'j1') {
    return {
      name,
      label:
        "J1's project: its 6.6 M-character figure, its 8.4 MB 16-bit TIFF, a manifest and three attachments",
      entries: [
        { path: 'manifest.json', content: textOf(random, 409, DIGITS) },
        {
          path: 'PI-Ag_2-2_0010.image.svg',
          content: figureOf(random, 6_644_301),
        },
        {
          path: 'images/a/PI-Ag_2-2_0010.tif',
          content: new Blob([samplesOf(random, 8_391_182, J1_SAMPLES)]),
        },
        { path: 'files/workflow.json', content: textOf(random, 1145, DIGITS) },
        { path: 'files/run.json', content: textOf(random, 2232, DIGITS) },
        {
          path: 'files/tables/s3.csv',
          content: textOf(random, 96_339, DIGITS),
        },
      ],
    };
  }
  if (name === 'stack') {
    return {
      name,
      label: 'a 126 MB 16-bit stack of 240 frames, one entry',
      entries: [
        {
          path: 'images/a/stack-240.tif',
          content: new Blob([samplesOf(random, 126_006_101, STACK_SAMPLES)]),
        },
      ],
    };
  }
  const [count, size] = name === 'frames' ? [240, 417_495] : [323, 24_363];
  const entries = [];
  for (let index = 1; index <= count; index++) {
    const file = `frame-${String(index).padStart(4, '0')}.png`;
    entries.push({
      path: `images/${file}/${file}`,
      content: new Blob([incompressibleBytes(random, size)]),
    });
  }
  return {
    name,
    label:
      name === 'frames'
        ? '240 PNG frames of 0.42 MB, compressed already'
        : "the bacteria movie's 323 PNG frames of 24 kB, compressed already",
    entries,
  };
}

/**
 * A small archive holding every kind of content, the empty ones included:
 * each variant writes it before anything is timed.
 * @returns {Array<{ path: string, content: string | Blob | Uint8Array }>} The entries.
 */
export function warmEntries() {
  const random = new XSadd(1);
  return [
    { path: 'warm/text.txt', content: textOf(random, 70_001, DIGITS) },
    { path: 'warm/figure.svg', content: figureOf(random, 90_001) },
    {
      path: 'warm/blob.bin',
      content: new Blob([incompressibleBytes(random, 300_007)]),
    },
    {
      path: 'warm/samples.bin',
      content: samplesOf(random, 262_145, J1_SAMPLES),
    },
    {
      path: 'warm/view.bin',
      content: incompressibleBytes(random, 65_537).subarray(1),
    },
    { path: 'warm/empty.txt', content: '' },
    { path: 'warm/empty.bin', content: new Uint8Array(0) },
    { path: 'warm/empty.blob', content: new Blob([]) },
  ];
}

/**
 * Seeded bytes deflate cannot shrink, standing in for a file compressed
 * already: a PNG, a JPEG, a video.
 * @param {XSadd} random - The seeded generator.
 * @param {number} length - How many bytes.
 * @returns {Uint8Array} The bytes.
 */
export function incompressibleBytes(random, length) {
  const bytes = new Uint8Array(length);
  for (let index = 0; index < length; index++) {
    bytes[index] = random.getUint32() >>> 24;
  }
  return bytes;
}

// Little-endian 16-bit samples: a field from 0 to `peak` plus `noiseBits` of
// noise. An odd length ends on one random byte.
function samplesOf(random, length, { noiseBits, peak }) {
  const bytes = new Uint8Array(length);
  const shift = 32 - noiseBits;
  const columns = new Float64Array(IMAGE_WIDTH);
  for (let x = 0; x < IMAGE_WIDTH; x++) {
    columns[x] = (peak / 4) * (1 + Math.sin(x / FIELD_PERIOD));
  }
  let y = 0;
  let row = (peak / 4) * 2;
  let x = 0;
  for (let index = 0; index + 1 < length; index += 2) {
    const value = Math.round(columns[x] + row + (random.getUint32() >>> shift));
    bytes[index] = value & 0xff;
    bytes[index + 1] = value >>> 8;
    x++;
    if (x === IMAGE_WIDTH) {
      x = 0;
      y++;
      row = (peak / 4) * (1 + Math.cos(y / (FIELD_PERIOD * 1.35)));
    }
  }
  if (length % 2 === 1) bytes[length - 1] = random.getUint32() >>> 24;
  return bytes;
}

// A figure as the site writes it: the SVG around one raster image whose
// href holds a base64 PNG, here base64 characters drawn at random.
function figureOf(random, length) {
  const head =
    '<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048"><image id="raster" width="2048" height="2048" href="data:image/png;base64,';
  const tail = '"/><g data-panel="a"><path d="M0 0h10v10z"/></g></svg>';
  return `${head}${textOf(random, length - head.length - tail.length, BASE64)}${tail}`;
}

function textOf(random, length, alphabet) {
  const codes = new Uint8Array(length);
  for (let index = 0; index < length; index++) {
    codes[index] = alphabet.codePointAt(
      Math.floor(random.getFloat() * alphabet.length),
    );
  }
  return new TextDecoder().decode(codes);
}

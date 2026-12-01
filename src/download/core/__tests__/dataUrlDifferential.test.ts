import { XSadd } from 'ml-xsadd';
import { expect, test } from 'vitest';

import { pipeBytes } from '../../../share/core/linkBytes.ts';
import {
  blobDataUrl,
  bytesDataUrl,
  svgDataUrl,
  svgOfDataUrl,
} from '../dataUrl.ts';
import {
  figureClipboardParts,
  readClipboardFigure,
} from '../figureClipboard.ts';
import { packFigureValue, unpackFigureValue } from '../figurePacking.ts';

import {
  base64Reference,
  bytesDataUrlReference,
  svgDataUrlReference,
} from './dataUrlReference.ts';
import { seededBytes, seededText } from './seededBytes.ts';

const TYPES = ['image/png', 'image/jpeg', 'application/octet-stream', ''];

// What the seeded SVGs read back as, counted once from 0.152.1's URLs: as
// written, or changed — half a surrogate pair reads back as U+FFFD.
const READ_BACK = { asWritten: 578, changed: 422 };

test('seeded bytes and SVGs become the data: URLs 0.152.1 wrote', () => {
  const random = new XSadd(1201);
  const current: string[] = [];
  const reference: string[] = [];
  for (let length = 0; length < 400; length++) {
    const bytes = seededBytes(random, length * 7);
    const type = TYPES[length % TYPES.length] ?? '';
    const svg = `<svg>${seededText(random, length, true)}</svg>`;
    current.push(bytesDataUrl(bytes, type), svgDataUrl(svg));
    reference.push(
      bytesDataUrlReference(bytes, type),
      svgDataUrlReference(svg),
    );
  }

  expect(current).toStrictEqual(reference);
});

test("seeded SVGs read back from their data: URLs as from 0.152.1's", () => {
  const random = new XSadd(2026);
  const svgs = Array.from(
    { length: 1000 },
    (_, index) =>
      `<svg>${seededText(random, index % 97, index % 2 === 1)}</svg>`,
  );
  const reference = svgs.map((svg) => svgOfDataUrl(svgDataUrlReference(svg)));
  let asWritten = 0;
  for (let index = 0; index < svgs.length; index++) {
    if (reference[index] === svgs[index]) asWritten++;
  }

  expect(svgs.map((svg) => svgOfDataUrl(svgDataUrl(svg)))).toStrictEqual(
    reference,
  );
  expect({ asWritten, changed: svgs.length - asWritten }).toStrictEqual(
    READ_BACK,
  );
});

test('blobs become the data: URLs 0.152.1 wrote', async () => {
  const random = new XSadd(12);
  const lengths = [0, 1, 2, 3, 1000, 65_537];
  const blobs = lengths.map((length, index) => {
    const bytes = seededBytes(random, length);
    const type = TYPES[index % TYPES.length] ?? '';
    return { bytes, type, blob: new Blob([bytes], { type }) };
  });
  const urls = await Promise.all(blobs.map(({ blob }) => blobDataUrl(blob)));

  expect(urls).toStrictEqual(
    blobs.map(({ bytes, type }) =>
      bytesDataUrlReference(bytes, type || 'application/octet-stream'),
    ),
  );
});

test("the clipboard's HTML carries the picture and the figure 0.152.1 wrote", async () => {
  const random = new XSadd(31);
  const figures = [
    { width: 1, length: 0 },
    { width: 640, length: 1001 },
    { width: 2048, length: 100_003 },
  ].map(({ width, length }) => ({
    width,
    png: seededPng(random, width, length),
    svg: `<svg xmlns="http://www.w3.org/2000/svg"><text>${seededText(random, length % 500, false)}</text></svg>`,
  }));
  const html = await Promise.all(
    figures.map(({ png, svg }) =>
      textOf(
        figureClipboardParts(
          Promise.resolve(new Blob([png], { type: 'image/png' })),
          Promise.resolve(svg),
        )['text/html'],
      ),
    ),
  );

  expect(html).toStrictEqual(
    figures.map(
      ({ width, png, svg }) =>
        `<img src="${bytesDataUrlReference(png, 'image/png')}" width="${width}" height="${width + 1}" data-cheminfo-figure="${base64Reference(new TextEncoder().encode(svg))}">`,
    ),
  );
  expect(html.map((text) => readClipboardFigure(text))).toStrictEqual(
    figures.map(({ svg }) => svg),
  );
});

test('packed states are their gzip in the base64 0.152.1 wrote', async () => {
  const random = new XSadd(7);
  const values = [0, 10, 1000, 20_000].map((length) => ({
    name: seededText(random, length % 300, false),
    values: Array.from({ length }, () => random.getUint32() % 1000),
  }));
  const packed = await Promise.all(
    values.map((value) => packFigureValue(value)),
  );
  const gzipped = await Promise.all(
    values.map((value) =>
      pipeBytes(
        new TextEncoder().encode(JSON.stringify(value)),
        new CompressionStream('gzip'),
      ),
    ),
  );

  expect(packed).toStrictEqual(gzipped.map((gzip) => base64Reference(gzip)));
  await expect(
    Promise.all(packed.map((text) => unpackFigureValue(text))),
  ).resolves.toStrictEqual(values);
});

/**
 * The text of a rendering handed to the clipboard.
 * @param part - The rendering, being made.
 * @returns Its text, or an empty string when there is none.
 */
async function textOf(part: Promise<Blob> | undefined): Promise<string> {
  const blob = await part;
  return blob === undefined ? '' : blob.text();
}

/**
 * A PNG of seeded image data: its signature, a header stating its size —
 * `width` × `width + 1` pixels, no resolution — one IDAT chunk of seeded
 * bytes, and its end.
 * @param random - The generator.
 * @param width - Its width in pixels.
 * @param length - The bytes of its image data.
 * @returns The PNG's bytes.
 */
function seededPng(
  random: XSadd,
  width: number,
  length: number,
): Uint8Array<ArrayBuffer> {
  const end = 8 + 25 + 12 + length;
  const png = new Uint8Array(end + 12);
  const view = new DataView(png.buffer);
  png.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  view.setUint32(8, 13);
  png.set([0x49, 0x48, 0x44, 0x52], 12);
  view.setUint32(16, width);
  view.setUint32(20, width + 1);
  view.setUint32(33, length);
  png.set([0x49, 0x44, 0x41, 0x54], 37);
  png.set(seededBytes(random, length), 41);
  png.set([0x49, 0x45, 0x4e, 0x44], end + 4);
  return png;
}

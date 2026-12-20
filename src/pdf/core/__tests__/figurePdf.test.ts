// @vitest-environment jsdom
import {
  PDFDocument,
  PDFName,
  PDFRawStream,
  decodePDFRawStream,
} from 'pdf-lib';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { isSplitPdf, writeFigurePdf } from '../figurePdf.ts';
import { readPdfAttachment } from '../pdfAttachment.ts';

// The package's main file is a UMD build that looks for jsPDF on the global
// object; a browser bundler reads its ES build, and so does this test.
const { esBuild } = vi.hoisted(() => ({
  esBuild: 'svg2pdf.js/dist/svg2pdf.es.min.js',
}));
vi.mock('svg2pdf.js', () => import(esBuild));

// jsdom and Node each bring a Uint8Array, and pdf-lib takes the bytes of an
// attachment only from the one it sees: a browser has one.
class OneRealmEncoder extends TextEncoder {
  override encode(input?: string): Uint8Array<ArrayBuffer> {
    return new Uint8Array(super.encode(input));
  }
}

beforeEach(() => {
  vi.stubGlobal('TextEncoder', OneRealmEncoder);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  Reflect.deleteProperty(SVGElement.prototype, 'getBBox');
});

/** A figure with no text, so no font is fetched. */
const FIGURE =
  '<svg xmlns="http://www.w3.org/2000/svg" width="200pt" height="100pt" viewBox="0 0 200 100"><generator>glassware.cheminfo.org</generator><rect x="10" y="10" width="50" height="20" fill="#0d9488"/></svg>';

const PAGE =
  '<svg xmlns="http://www.w3.org/2000/svg" width="100pt" height="150pt" viewBox="0 0 100 150"><circle cx="50" cy="50" r="20"/></svg>';

function isOwn(text: string): boolean {
  return text.includes('<generator>glassware.cheminfo.org</generator>');
}

test('a figure PDF names its title and creator and carries its SVG', async () => {
  const pdf = await writeFigurePdf(FIGURE, {
    title: 'Reflux',
    creator: 'glassware.cheminfo.org',
    attachment: {
      description: 'The apparatus, which glassware.cheminfo.org opens again',
    },
  });
  const bytes = await pdf.arrayBuffer();
  const document = await PDFDocument.load(bytes, { updateMetadata: false });

  expect(document.getTitle()).toBe('Reflux');
  expect(document.getCreator()).toBe('glassware.cheminfo.org');
  expect(document.getPageCount()).toBe(1);
  expect(document.getPage(0).getSize()).toStrictEqual({
    width: 200,
    height: 100,
  });
  await expect(readPdfAttachment(bytes, isOwn)).resolves.toBe(FIGURE);
  await expect(isSplitPdf(pdf)).resolves.toBe(false);
});

test('a PDF asked to carry nothing only shows the figure', async () => {
  const pdf = await writeFigurePdf(FIGURE, {
    title: 'Reflux',
    creator: 'write.cheminfo.org',
  });
  const bytes = await pdf.arrayBuffer();
  const document = await PDFDocument.load(bytes, { updateMetadata: false });

  expect(document.getTitle()).toBe('Reflux');
  expect(document.catalog.has(PDFName.of('Names'))).toBe(false);
  await expect(readPdfAttachment(bytes, () => true)).resolves.toBeUndefined();
});

test('a figure split by page is a page per sheet, and says so', async () => {
  const pdf = await writeFigurePdf(FIGURE, {
    title: 'Two sheets',
    creator: 'draw.cheminfo.org',
    attachment: { description: 'The drawing', name: 'figure.svg' },
    pages: [PAGE, PAGE],
  });
  const document = await PDFDocument.load(await pdf.arrayBuffer());

  expect(document.getPageCount()).toBe(2);
  expect(document.getPage(1).getSize()).toStrictEqual({
    width: 100,
    height: 150,
  });
  await expect(isSplitPdf(pdf)).resolves.toBe(true);
  await expect(readPdfAttachment(await pdf.arrayBuffer(), isOwn)).resolves.toBe(
    FIGURE,
  );
});

/** Labels in Times, a font every PDF holds, so none is fetched. */
const LABELS =
  '<svg xmlns="http://www.w3.org/2000/svg" width="60pt" height="40pt" viewBox="0 0 60 40">' +
  '<text x="5" y="15" font-family="Times" font-size="12" style="fill: #1e293b; paint-order: stroke; stroke: #ffffff; stroke-width: 3">743</text>' +
  '<text x="5" y="32" font-family="Times" font-size="12" textLength="9" lengthAdjust="spacingAndGlyphs">H</text>' +
  '</svg>';

test('a haloed label prints over its halo, and one letter at its own width', async () => {
  layOutText();
  const pdf = await writeFigurePdf(LABELS, {
    title: 'Labels',
    creator: 'plot.cheminfo.org',
    attachment: {
      description: 'The plot, which plot.cheminfo.org opens again',
    },
  });
  const content = await pageContent(pdf);

  expect(textRuns(content)).toStrictEqual([
    { mode: '1 Tr', text: '743' },
    { mode: '0 Tr', text: '743' },
    { mode: '0 Tr', text: 'H' },
  ]);
  expect(content).not.toMatch(/Infinity|NaN/);
});

// jsdom lays no text out, and svg2pdf.js measures every text it draws: here
// each one is six units wide, and no canvas is there to measure it instead.
function layOutText(): void {
  Object.defineProperty(SVGElement.prototype, 'getBBox', {
    configurable: true,
    value: () => ({ x: 0, y: 0, width: 6, height: 12 }),
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
}

async function pageContent(pdf: Blob): Promise<string> {
  const document = await PDFDocument.load(await pdf.arrayBuffer());
  const contents = document.getPage(0).node.lookup(PDFName.of('Contents'));
  if (!(contents instanceof PDFRawStream)) {
    throw new TypeError('The page is not drawn by a single stream.');
  }
  return new TextDecoder('latin1').decode(
    decodePDFRawStream(contents).decode(),
  );
}

// Each text the page draws: its rendering mode, 0 filled and 1 stroked, and
// what it shows.
function textRuns(content: string): Array<{ mode: string; text: string }> {
  const runs: Array<{ mode: string; text: string }> = [];
  for (const [block] of content.matchAll(/BT\n[\s\S]*?\nET/g)) {
    runs.push({
      mode: /\d Tr/.exec(block)?.[0] ?? '',
      text: /\((?<shown>.*)\) Tj/.exec(block)?.groups?.shown ?? '',
    });
  }
  return runs;
}

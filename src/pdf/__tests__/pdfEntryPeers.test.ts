import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { expect, test } from 'vitest';

import { staticGraph } from '../../build/vite/__tests__/importGraph.ts';

const ENTRY = resolve(import.meta.dirname, '../../pdf.ts');

const PDF_PEERS = new Set(['jspdf', 'pdf-lib', 'svg2pdf.js']);

test('importing react-cheminfo/pdf loads none of the PDF libraries', () => {
  const offenders: string[] = [];
  for (const [file, specifiers] of staticGraph(ENTRY)) {
    for (const specifier of specifiers) {
      if (PDF_PEERS.has(specifier)) offenders.push(`${file}: ${specifier}`);
    }
  }

  expect(offenders).toStrictEqual([]);
});

test('the PDF libraries are optional peers the door imports when it writes or reads', () => {
  const manifest = JSON.parse(
    readFileSync(resolve(import.meta.dirname, '../../../package.json'), 'utf8'),
  ) as {
    peerDependencies: Record<string, string>;
    peerDependenciesMeta: Record<string, { optional?: boolean }>;
  };
  const imported = new Set<string>();
  for (const file of staticGraph(ENTRY).keys()) {
    const imports = readFileSync(file, 'utf8').matchAll(
      /\bimport\(\s*'(?<specifier>[^'.][^']*)'\s*\)/gu,
    );
    for (const match of imports) {
      imported.add((match.groups as { specifier: string }).specifier);
    }
  }

  expect([...imported].toSorted()).toStrictEqual([...PDF_PEERS].toSorted());

  for (const peer of PDF_PEERS) {
    expect(manifest.peerDependencies[peer]).toBeDefined();
    expect(manifest.peerDependenciesMeta[peer]?.optional).toBe(true);
  }
});

test('the faces a PDF is set in ship with the package, beside their licence', () => {
  const fonts = resolve(import.meta.dirname, '../../../assets/fonts');
  const source = readFileSync(
    resolve(import.meta.dirname, '../core/pdfFonts.ts'),
    'utf8',
  );
  const named = [
    ...source.matchAll(
      /'\.\.\/\.\.\/\.\.\/assets\/fonts\/(?<file>[\w-]+\.ttf)'/gu,
    ),
  ];

  expect(named.map((match) => match.groups?.file)).toStrictEqual([
    'Arimo-Regular.ttf',
    'Arimo-Bold.ttf',
    'Arimo-Italic.ttf',
    'Arimo-BoldItalic.ttf',
  ]);

  const sizes: number[] = [];
  const glyphNames: number[] = [];
  for (const match of named) {
    const face = readFileSync(resolve(fonts, match.groups?.file ?? ''));
    sizes.push(face.length);
    glyphNames.push(postFormat(face));
  }

  expect(sizes).toStrictEqual([444_880, 452_040, 468_408, 474_584]);
  // Format 3 names no glyph; jsPDF copies the table whole into every PDF.
  expect(glyphNames).toStrictEqual([3, 3, 3, 3]);
  expect(readFileSync(resolve(fonts, 'OFL.txt'), 'utf8')).toContain(
    'SIL OPEN FONT LICENSE Version 1.1',
  );
});

// The format of a TrueType face's `post` table, read off its table directory.
function postFormat(face: Buffer): number {
  const entry = face.indexOf('post', 12, 'latin1');
  return face.readUInt32BE(face.readUInt32BE(entry + 8)) / 0x1_0000;
}

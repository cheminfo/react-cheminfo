// @vitest-environment jsdom
import { expect, test } from 'vitest';

import { assignPdfFonts } from '../pdfFonts.ts';
import { ownPresentation } from '../svgPresentation.ts';

const SVG = 'xmlns="http://www.w3.org/2000/svg"';

function parsed(svg: string): Element {
  return new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement;
}

function families(root: Element): Array<string | undefined> {
  const found: Array<string | undefined> = [];
  for (const text of root.querySelectorAll('text')) {
    found.push(ownPresentation(text, 'font-family'));
  }
  return found;
}

test('a Latin-1 text in Times or Courier keeps the PDF’s own font', () => {
  const root = parsed(
    `<svg ${SVG}><text font-family="Times New Roman">CH3</text><g font-family="monospace"><text>OH</text></g></svg>`,
  );

  expect([...assignPdfFonts(root)]).toStrictEqual([]);
  expect(families(root)).toStrictEqual(['times', 'courier']);
});

test('any other text is set in Arimo, in the faces its runs ask for', () => {
  const root = parsed(
    `<svg ${SVG}><text font-family="Times">Δ<tspan font-weight="bold" font-family="Arial">H</tspan></text><text font-family="Helvetica" font-style="italic">k<tspan font-weight="700">2</tspan></text></svg>`,
  );

  expect([...assignPdfFonts(root)].toSorted()).toStrictEqual([
    'bold',
    'bolditalic',
    'italic',
    'normal',
  ]);
  expect(families(root)).toStrictEqual(['Arimo', 'Arimo']);
  expect(root.querySelectorAll('tspan[font-family]')).toHaveLength(0);
});

test('a weight or a slant set in a style is written as a face the PDF has', () => {
  const root = parsed(
    `<svg ${SVG}><text style="font-size: 12px; font-weight: 600">equivalence 5.00 mL</text><g style="font-style: oblique 10deg"><text>pK<tspan style="font-weight: bolder">a</tspan></text></g></svg>`,
  );

  expect([...assignPdfFonts(root)].toSorted()).toStrictEqual([
    'bold',
    'bolditalic',
    'italic',
  ]);
  expect(new XMLSerializer().serializeToString(root)).toBe(
    `<svg ${SVG}>` +
      '<text style="font-size: 12px; font-family: Arimo; font-weight: bold; font-style: normal">equivalence 5.00 mL</text>' +
      '<g style="font-style: oblique 10deg"><text style="font-family: Arimo; font-weight: normal; font-style: italic">pK<tspan style="font-weight: bold; font-style: italic">a</tspan></text></g>' +
      '</svg>',
  );
});

test('a sans-serif family is set in Arimo, a serif one in Times', () => {
  const root = parsed(
    `<svg ${SVG}><text font-family="sans-serif">a</text><text style="font-family: ui-sans-serif, system-ui; font-size: 9px">b</text><text font-family="Noto Serif, serif">c</text><text font-family="'Times New Roman', serif">d</text></svg>`,
  );

  expect([...assignPdfFonts(root)]).toStrictEqual(['normal']);
  expect(families(root)).toStrictEqual(['Arimo', 'Arimo', 'times', 'times']);
});

// @vitest-environment jsdom
import { expect, test } from 'vitest';

import {
  dropSingleCharacterLengths,
  dropUnseenPictures,
  paintStrokesFirst,
} from '../svgForPdf.ts';

const SVG = 'xmlns="http://www.w3.org/2000/svg"';

function parsed(svg: string): Element {
  return new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement;
}

function markup(root: Element): string {
  return new XMLSerializer().serializeToString(root);
}

test('a label haloed under its letters is drawn as its halo, then its letters', () => {
  const root = parsed(
    `<svg ${SVG}><text id="peak" x="5" y="9" style="fill: #1e293b; font-size: 12px; paint-order: stroke; stroke: #ffffff; stroke-width: 3">743</text></svg>`,
  );

  paintStrokesFirst(root);

  expect(markup(root)).toBe(
    `<svg ${SVG}>` +
      '<text x="5" y="9" style="font-size: 12px; paint-order: stroke; stroke: #ffffff; stroke-width: 3; fill: none">743</text>' +
      '<text id="peak" x="5" y="9" style="fill: #1e293b; font-size: 12px; paint-order: stroke; stroke-width: 3; stroke: none">743</text>' +
      '</svg>',
  );
});

test('a paint order and a halo inherited from a group split the text, its runs too', () => {
  const root = parsed(
    `<svg ${SVG}><g paint-order="stroke" stroke="white" stroke-width="2"><text>k<tspan fill="red">2</tspan></text></g></svg>`,
  );

  paintStrokesFirst(root);

  expect(markup(root)).toBe(
    `<svg ${SVG}><g paint-order="stroke" stroke="white" stroke-width="2">` +
      '<text style="fill: none">k<tspan style="fill: none">2</tspan></text>' +
      '<text style="stroke: none">k<tspan fill="red">2</tspan></text>' +
      '</g></svg>',
  );
});

test('the halo of a line leaves its markers to the line', () => {
  const root = parsed(
    `<svg ${SVG}><path d="M0 0L9 0" paint-order="markers stroke" stroke="white" fill="blue" marker-end="url(#arrow)"/></svg>`,
  );

  paintStrokesFirst(root);

  expect(markup(root)).toBe(
    `<svg ${SVG}>` +
      '<path d="M0 0L9 0" paint-order="markers stroke" stroke="white" style="fill: none; marker-start: none; marker-mid: none; marker-end: none"/>' +
      '<path d="M0 0L9 0" paint-order="markers stroke" fill="blue" marker-end="url(#arrow)" style="stroke: none"/>' +
      '</svg>',
  );
});

test('an element filled first, or painting only one of the two, is left alone', () => {
  const source =
    `<svg ${SVG}>` +
    '<text paint-order="normal" stroke="white">a</text>' +
    '<text paint-order="markers fill" stroke="white">b</text>' +
    '<text paint-order="stroke">c</text>' +
    '<text paint-order="stroke" stroke="white" fill="none">d</text>' +
    '</svg>';
  const root = parsed(source);

  paintStrokesFirst(root);

  expect(markup(root)).toBe(source);
});

test('a single character keeps its own width, a longer text its length', () => {
  const root = parsed(
    `<svg ${SVG}>` +
      '<text textLength="8.34" lengthAdjust="spacingAndGlyphs">1</text>' +
      '<text textLength="11.64" lengthAdjust="spacingAndGlyphs">10</text>' +
      '<text textLength="5"> H </text>' +
      '</svg>',
  );

  dropSingleCharacterLengths(root);

  expect(markup(root)).toBe(
    `<svg ${SVG}>` +
      '<text>1</text>' +
      '<text textLength="11.64" lengthAdjust="spacingAndGlyphs">10</text>' +
      '<text> H </text>' +
      '</svg>',
  );
});

test('a picture nobody sees is left out, unless something may refer to it', () => {
  const root = parsed(
    `<svg ${SVG}>` +
      '<image class="under" style="opacity: 0" href="a.png"/>' +
      '<g style="opacity: 0"><image class="grouped" href="b.png"/></g>' +
      '<image id="shared" style="opacity: 0" href="c.png"/>' +
      '<image class="faint" style="opacity: 0.1" href="d.png"/>' +
      '<image class="shown" href="e.png"/>' +
      '</svg>',
  );

  dropUnseenPictures(root);

  const kept: Array<string | null> = [];
  for (const image of root.querySelectorAll('image')) {
    kept.push(image.getAttribute('href'));
  }

  expect(kept).toStrictEqual(['c.png', 'd.png', 'e.png']);
  expect(document.body.childElementCount).toBe(0);
});

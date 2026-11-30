import { expect, test } from 'vitest';

import {
  svgAttribute,
  svgRootTag,
  svgSizeInPoints,
  svgTagById,
} from '../svgMarkup.ts';

test('an SVG is measured at the size it states, in points', () => {
  // NMRium writes its size in pixels, three quarters of a point each.
  expect(
    svgSizeInPoints(
      '<svg class="nmr-svg"  viewBox="0 0 800 400" width="800"  height="400" xmlns="http://www.w3.org/2000/svg"></svg>',
    ),
  ).toStrictEqual({ width: 600, height: 300 });
  expect(svgSizeInPoints('<svg width="72pt" height="1in"/>')).toStrictEqual({
    width: 72,
    height: 72,
  });
  expect(
    svgSizeInPoints("<svg width='25.4mm' height='2.54cm'/>"),
  ).toStrictEqual({ width: 72, height: 72 });
});

test('a missing side is completed from the view box', () => {
  expect(svgSizeInPoints('<svg viewBox="0,0,200,100"/>')).toStrictEqual({
    width: 150,
    height: 75,
  });
  expect(
    svgSizeInPoints('<svg width="300pt" viewBox="0 0 200 100"/>'),
  ).toStrictEqual({ width: 300, height: 150 });
  expect(
    svgSizeInPoints('<svg height="50pt" viewBox="0 0 200 100"/>'),
  ).toStrictEqual({ width: 100, height: 50 });
  expect(
    svgSizeInPoints('<svg width="100%" height="100%" viewBox="0 0 40 20"/>'),
  ).toStrictEqual({ width: 30, height: 15 });
});

test('an SVG stating no size gets the 300 × 150 pixels a browser gives it', () => {
  expect(svgSizeInPoints('<svg/>')).toStrictEqual({
    width: 225,
    height: 112.5,
  });
  expect(svgSizeInPoints('<svg width="80"/>')).toStrictEqual({
    width: 60,
    height: 112.5,
  });
});

test('an attribute is read in double or single quotes, its entities replaced', () => {
  const root = svgRootTag(
    `<?xml version="1.0"?><svg width='120' data-note="A &amp; B &lt;3&gt; &quot;x&quot;" viewBox="0 0 120 80"><rect/></svg>`,
  );

  expect([
    root,
    svgAttribute(root, 'width'),
    svgAttribute(root, 'data-note'),
    svgAttribute(root, 'viewBox'),
    svgAttribute(root, 'height'),
  ]).toStrictEqual([
    `<svg width='120' data-note="A &amp; B &lt;3&gt; &quot;x&quot;" viewBox="0 0 120 80">`,
    '120',
    'A & B <3> "x"',
    '0 0 120 80',
    undefined,
  ]);
});

test('the opening tag of an element is found by its id', () => {
  const svg =
    '<svg width="4" height="4"><metadata><image:files xmlns:image="https://image.cheminfo.org/ns#">{}</image:files></metadata><g><image id="raster" href="data:image/png;base64,QUJD" width="2" height="2"></image><image id="other"/></g></svg>';

  expect([
    svgTagById(svg, 'image', 'raster'),
    svgTagById(svg, 'image', 'other'),
    svgTagById(svg, 'image', 'files'),
    svgTagById(svg, 'g', 'raster'),
    svgTagById(svg, 'image:files', ''),
  ]).toStrictEqual([
    '<image id="raster" href="data:image/png;base64,QUJD" width="2" height="2">',
    '<image id="other"/>',
    undefined,
    undefined,
    undefined,
  ]);
});

test('an id is found past a picture of millions of characters, as the pattern finds it', () => {
  const href = `data:image/png;base64,${'QUJD'.repeat(1_000_000)}`;
  const svg = `<svg><imageX id="raster"/><image xid="raster"/><image href="${href}" data-id="raster" width="2"/></svg>`;
  const tag = svgTagById(svg, 'image', 'raster');

  expect(tag?.length).toBe(4_000_065);
  expect(tag?.slice(0, 28)).toBe('<image href="data:image/png;');
  expect(tag?.slice(-30)).toBe('" data-id="raster" width="2"/>');
});

test('a tag left open, or an id holding a >, is never found', () => {
  expect(
    svgTagById('<svg><image id="raster" href="data:,x"', 'image', 'raster'),
  ).toBeUndefined();
  expect(svgTagById('<image id="a>b"/>', 'image', 'a>b')).toBeUndefined();
  expect(svgTagById('<image id="a&gt;b"/>', 'image', 'a&gt;b')).toBe(
    '<image id="a&gt;b"/>',
  );
});

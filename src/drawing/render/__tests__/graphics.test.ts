import { expect, test } from 'vitest';

import { LINE_DASHES } from '../../core/dashes.ts';
import type { DrawGraphic, DrawPathGraphic } from '../../core/graphics.ts';
import { graphicPath, graphicPrimitive } from '../graphics.ts';
import { primitiveMarkup } from '../primitiveMarkup.ts';

import { STYLE } from './drawingStyle.ts';

const BOX: DrawGraphic = {
  type: 'graphic',
  id: 'd1',
  kind: 'rectangle',
  x: 0,
  y: 0,
  width: 20,
  height: 10,
};

test('each shape is one path through its corners or round its box', () => {
  expect(graphicPath(BOX)).toBe('M0 0L20 0L20 10L0 10Z');
  expect(graphicPath({ ...BOX, radius: 2 })).toBe(
    'M2 0L18 0C19.1 0 20 0.9 20 2L20 8C20 9.1 19.1 10 18 10L2 10C0.9 10 0 9.1 0 8L0 2C0 0.9 0.9 0 2 0Z',
  );
  // A radius larger than the box allows rounds it into a stadium, no more.
  expect(graphicPath({ ...BOX, radius: 50 })).toBe(
    'M5 0L15 0C17.76 0 20 2.24 20 5L20 5C20 7.76 17.76 10 15 10L5 10C2.24 10 0 7.76 0 5L0 5C0 2.24 2.24 0 5 0Z',
  );
  expect(graphicPath({ ...BOX, kind: 'ellipse' })).toBe(
    'M0 5A10 5 0 1 0 20 5A10 5 0 1 0 0 5Z',
  );

  const points = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 5, y: 8 },
  ];

  expect(
    graphicPath({ type: 'graphic', id: 'd2', kind: 'polygon', points }),
  ).toBe('M0 0L10 0L5 8Z');
  expect(
    graphicPath({ type: 'graphic', id: 'd2', kind: 'polyline', points }),
  ).toBe('M0 0L10 0L5 8');
});

test('a curve is one cubic piece per side, through every point', () => {
  const arc = [
    { x: 0, y: 0 },
    { x: 10, y: -10 },
    { x: 20, y: 0 },
  ];

  expect(
    graphicPath({
      type: 'graphic',
      id: 'd2',
      kind: 'polyline',
      points: arc,
      smooth: true,
    }),
  ).toBe('M0 0C0 -4.71 5.29 -10 10 -10C14.71 -10 20 -4.71 20 0');
  expect(
    graphicPath({
      type: 'graphic',
      id: 'd2',
      kind: 'polygon',
      points: arc,
      smooth: true,
    }),
  ).toMatch(/^M0 0(?:C[^C]*){3}Z$/);
  // A point given control points by hand is drawn through them.
  expect(
    graphicPath({
      type: 'graphic',
      id: 'd2',
      kind: 'polyline',
      points: arc,
      smooth: true,
      controls: [
        null,
        { before: { x: 6, y: -12 }, after: { x: 14, y: -8 } },
        null,
      ],
    }),
  ).toBe('M0 0C0 -4.71 6 -12 10 -10C14 -8 20 -4.71 20 0');
  // Two points are a straight side however they are drawn.
  expect(
    graphicPath({
      type: 'graphic',
      id: 'd2',
      kind: 'polyline',
      points: arc.slice(0, 2),
      smooth: true,
    }),
  ).toBe('M0 0L10 -10');
});

test('two points given control points are drawn as the curve they are bounded by', () => {
  const arc: DrawGraphic = {
    type: 'graphic',
    id: 'd2',
    kind: 'polyline',
    points: [
      { x: 0, y: 0 },
      { x: 30, y: 0 },
    ],
    smooth: true,
    controls: [
      { before: { x: -10, y: 10 }, after: { x: 10, y: -10 } },
      { before: { x: 20, y: -10 }, after: { x: 40, y: 10 } },
    ],
  };
  // A dot made smooth, then its tangent pulled out to the right.
  const pulled: DrawGraphic = {
    type: 'graphic',
    id: 'd3',
    kind: 'polyline',
    points: [
      { x: 40, y: 32 },
      { x: 40, y: 32 },
    ],
    smooth: true,
    controls: [{ before: { x: 30, y: 32 }, after: { x: 50, y: 32 } }, null],
  };
  const { extent } = graphicPrimitive(pulled, STYLE);
  let right = -Infinity;
  for (const point of extent) right = Math.max(right, point.x);

  expect([graphicPath(arc), graphicPath(pulled)]).toStrictEqual([
    'M0 0C10 -10 20 -10 30 0',
    'M40 32C50 32 40 32 40 32',
  ]);
  expect(right).toBeCloseTo(44.43, 2);
});

test('a path of no length is a dot whatever its dash: no dash is left to hide it', () => {
  const at = { x: 40, y: 32 };
  const dot: DrawPathGraphic = {
    type: 'graphic',
    id: 'd4',
    kind: 'polyline',
    points: [at, { ...at }],
    lineWidth: 2,
  };
  const markups: string[] = [];
  for (const { value } of LINE_DASHES) {
    const plain = graphicPrimitive({ ...dot, dashed: value }, STYLE);
    const smooth = graphicPrimitive(
      { ...dot, smooth: true, dashed: value },
      STYLE,
    );
    markups.push(primitiveMarkup(plain, STYLE), primitiveMarkup(smooth, STYLE));
  }
  const line = graphicPrimitive(
    { ...dot, points: [at, { x: 50, y: 32 }], dashed: 'short' },
    STYLE,
  );

  expect(markups).toStrictEqual(
    new Array(2 * LINE_DASHES.length).fill(
      '<path d="M40 32L40 32" stroke-width="2"/>',
    ),
  );
  expect(line.dash).toStrictEqual([4, 4]);
});

test('a fill is written as a colour and an opacity, which every editor reads', () => {
  const primitive = graphicPrimitive(
    {
      ...BOX,
      lineWidth: 1,
      dashed: true,
      fill: '#0072b280',
      outline: false,
    },
    STYLE,
  );

  expect(primitive).toStrictEqual({
    kind: 'path',
    d: 'M0 0L20 0L20 10L0 10Z',
    width: 1,
    extent: [
      { x: 0, y: 0 },
      { x: 20, y: 0 },
      { x: 20, y: 10 },
      { x: 0, y: 10 },
    ],
    dash: [5, 3],
    fill: '#0072b280',
    outline: false,
  });
  expect(primitiveMarkup(primitive, STYLE)).toBe(
    '<path d="M0 0L20 0L20 10L0 10Z" stroke-width="1" stroke-dasharray="5 3" stroke-linecap="butt" fill="#0072b2" fill-opacity="0.5" stroke="none"/>',
  );
  expect(primitiveMarkup(graphicPrimitive(BOX, STYLE), STYLE)).toBe(
    '<path d="M0 0L20 0L20 10L0 10Z"/>',
  );
});

test('a shape of the catalogue is one path, its holes after its outline', () => {
  const diamond: DrawGraphic = {
    type: 'graphic',
    id: 'd3',
    kind: 'shape',
    shape: 'diamond',
    x: 0,
    y: 0,
    width: 10,
    height: 10,
  };

  expect(graphicPath(diamond)).toBe('M5 0L10 5L5 10L0 5Z');
  // Turned half a turn about the middle of its box, a triangle stands on its apex.
  expect(graphicPath({ ...diamond, shape: 'triangle', rotation: 180 })).toBe(
    'M5 10L0 0L10 0Z',
  );
  expect(graphicPath({ ...diamond, shape: 'donut' })).toBe(
    'M10 5C10 7.76 7.76 10 5 10C2.24 10 0 7.76 0 5C0 2.24 2.24 0 5 0C7.76 0 10 2.24 10 5Z M7.5 5C7.5 3.62 6.38 2.5 5 2.5C3.62 2.5 2.5 3.62 2.5 5C2.5 6.38 3.62 7.5 5 7.5C6.38 7.5 7.5 6.38 7.5 5Z',
  );
});

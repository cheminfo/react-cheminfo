import { XSadd } from 'ml-xsadd';
import { expect, test } from 'vitest';

import {
  ADJUST_INSET,
  adjustHandleAt,
  adjustHandles,
  dragAdjustHandle,
  resetAdjustHandle,
} from '../adjustHandles.ts';
import type { DrawBoxGraphic, DrawShapeGraphic } from '../graphics.ts';
import { pictureHandleAt } from '../pictureHandles.ts';
import { SHAPES, SHAPE_IDS } from '../shapeCatalog.ts';
import { parseShapeParams, resolveShapeValues } from '../shapeParams.ts';
import type { Point } from '../types.ts';

import { roundedPoints, xy } from './shapeTesting.ts';

const ARROW: DrawShapeGraphic = {
  type: 'graphic',
  id: 'd1',
  kind: 'shape',
  shape: 'block-arrow',
  x: 10,
  y: 20,
  width: 100,
  height: 60,
};
const ROUNDED: DrawBoxGraphic = {
  type: 'graphic',
  id: 'd2',
  kind: 'rectangle',
  x: 10,
  y: 20,
  width: 100,
  height: 60,
  radius: 5,
};

// Where a graphic's adjust handles are drawn, to a thousandth.
function drawnAt(graphic: DrawBoxGraphic, pixel: number): Point[] {
  const points: Point[] = [];
  for (const { point } of adjustHandles(graphic, pixel)) points.push(point);
  return roundedPoints(points);
}

test('a handle on an edge is drawn inside the box, clear of the stretch handle there', () => {
  // The neck of the head on the top edge, the top of the shaft on the left.
  expect(adjustHandles(ARROW, 0.5)).toStrictEqual([
    { handle: 0, point: { x: 80, y: 20 + ADJUST_INSET / 2 } },
    { handle: 1, point: { x: 10 + ADJUST_INSET / 2, y: 35 } },
  ]);
  // A box thinner than the inset keeps the handle in its middle.
  expect(drawnAt({ ...ARROW, x: 0, y: 0, height: 10 }, 1)).toStrictEqual(
    xy('95 5, 14 2.5'),
  );
  expect(adjustHandles(ROUNDED, 0.5)).toStrictEqual([
    { handle: 'radius', point: { x: 15, y: 27 } },
  ]);
});

test('a handle inside the box sits where its value puts it, turned with the box', () => {
  const star: DrawShapeGraphic = { ...ARROW, shape: 'star', x: 0, y: 0 };

  expect(drawnAt(star, 1)).toStrictEqual(xy('61.803 22.918'));
  // A quarter turn clockwise about (50, 30).
  expect(drawnAt({ ...star, rotation: 90 }, 1)).toStrictEqual(
    xy('57.082 41.803'),
  );
  expect(drawnAt({ ...star, shape: 'regular-polygon' }, 1)).toStrictEqual([]);
  expect(drawnAt({ ...ROUNDED, kind: 'ellipse' }, 1)).toStrictEqual([]);
  expect(drawnAt({ ...ROUNDED, radius: 0 }, 1)).toStrictEqual([]);
});

test('an adjust handle is found within reach, before the stretch handle under it', () => {
  // The tip dragged onto the bottom right corner of the box.
  const callout: DrawShapeGraphic = {
    ...ARROW,
    shape: 'rectangle-callout',
    x: 0,
    y: 0,
    params: { tipX: 0.5, tipY: 0.5 },
  };
  const corner = { x: 101, y: 61 };

  expect(adjustHandleAt(callout, corner, 1)).toBe(0);
  expect(pictureHandleAt(callout, corner, 1)).toBe('se');
  expect(adjustHandleAt(callout, { x: 109, y: 61 }, 1)).toBeUndefined();
  expect(adjustHandleAt(ROUNDED, { x: 16, y: 26 }, 0.5)).toBe('radius');
});

test('a drag sets what its handle moves, within the range and what the box allows', () => {
  const star: DrawShapeGraphic = { ...ARROW, shape: 'star', x: 0, y: 0 };
  const centre = { x: 50, y: 33.167 };

  expect(dragAdjustHandle(star, 0, centre)).toStrictEqual({
    params: { inner: 0.05 },
  });
  expect(
    dragAdjustHandle({ ...star, shape: 'rectangle-callout' }, 0, {
      x: 100,
      y: 60,
    }),
  ).toStrictEqual({ params: { tipX: 0.5, tipY: 0.5 } });
  // Dragged past the tail, the head is as long as the arrow.
  expect(dragAdjustHandle(ARROW, 0, { x: -100, y: 0 })).toStrictEqual({
    params: { head: 1.66667 },
  });
  expect(dragAdjustHandle(ROUNDED, 'radius', { x: 22, y: 0 })).toStrictEqual({
    radius: 12,
  });
  expect(dragAdjustHandle(ROUNDED, 'radius', { x: 200, y: 0 })).toStrictEqual({
    radius: 30,
  });
  expect(dragAdjustHandle(ROUNDED, 'radius', { x: 0, y: 0 })).toStrictEqual({
    radius: undefined,
  });
  expect(dragAdjustHandle(ARROW, 2, centre)).toStrictEqual({});
  expect(dragAdjustHandle(ARROW, 'radius', centre)).toStrictEqual({});
  expect(dragAdjustHandle(ROUNDED, 0, centre)).toStrictEqual({});
});

test('a handle let go where it was taken stores nothing, the box turned or not', () => {
  let released = 0;
  for (const shape of ['star', 'block-arrow', 'rounded-callout'] as const) {
    for (const rotation of [0, 30]) {
      const graphic: DrawShapeGraphic = { ...ARROW, shape, rotation };
      for (const { handle, point } of adjustHandles(graphic, 1)) {
        released++;

        expect(dragAdjustHandle(graphic, handle, point)).toStrictEqual({
          params: undefined,
        });
      }
    }
  }

  expect(released).toBe(10);
});

test('a double click gives what its handle moves back its default', () => {
  const callout: DrawShapeGraphic = {
    ...ARROW,
    shape: 'rounded-callout',
    params: { tipX: 0.3, tipY: -0.7, radius: 0.25 },
  };

  expect(resetAdjustHandle(callout, 0)).toStrictEqual({
    params: { radius: 0.25 },
  });
  expect(resetAdjustHandle(callout, 1)).toStrictEqual({
    params: { tipX: 0.3, tipY: -0.7 },
  });
  expect(
    resetAdjustHandle(
      { ...ARROW, shape: 'star', params: { points: 7, inner: 0.6 } },
      0,
    ),
  ).toStrictEqual({ params: { points: 7 } });
  expect(resetAdjustHandle(ROUNDED, 'radius')).toStrictEqual({
    radius: undefined,
  });
  expect(resetAdjustHandle(callout, 2)).toStrictEqual({});
  expect(resetAdjustHandle(callout, 'radius')).toStrictEqual({});
  expect(resetAdjustHandle(ROUNDED, 0)).toStrictEqual({});
});

test('every handle, dragged to where it is drawn, gives back the values it shows', () => {
  const random = new XSadd(20261211);
  const between = (min: number, max: number) =>
    min + (max - min) * random.getFloat();
  let dragged = 0;
  const wrong: string[] = [];
  const beyond: string[] = [];
  for (const shape of SHAPE_IDS) {
    const definition = SHAPES[shape];
    for (let trial = 0; trial < 50; trial++) {
      const drawn: Record<string, number> = {};
      for (const { name, min, max } of definition.params) {
        drawn[name] = between(min, max);
      }
      const params = parseShapeParams(shape, drawn);
      const size = { width: between(5, 300), height: between(5, 300) };
      const graphic: DrawShapeGraphic = {
        ...ARROW,
        shape,
        ...(params ? { params } : {}),
        x: between(-200, 200),
        y: between(-200, 200),
        ...size,
        rotation: trial % 2 === 0 ? 30 : between(-180, 180),
      };
      const pixel = between(0.25, 4);
      const before = resolveShapeValues(definition, params, size);
      for (const { handle, point } of adjustHandles(graphic, pixel)) {
        dragged++;
        const after = resolveShapeValues(
          definition,
          dragAdjustHandle(graphic, handle, point).params,
          size,
        );
        for (const { name } of definition.params) {
          if (Math.abs((after[name] ?? 0) - (before[name] ?? 0)) > 1e-5) {
            wrong.push(`${shape} ${name}`);
          }
        }
        // Anywhere near the box, what a drag sets is what the box draws.
        const pointer = {
          x: graphic.x + between(-1, 2) * size.width,
          y: graphic.y + between(-1, 2) * size.height,
        };
        const stored = dragAdjustHandle(graphic, handle, pointer).params ?? {};
        const shown = resolveShapeValues(definition, stored, size);
        for (const { name, min, max } of definition.params) {
          const value = stored[name];
          // A value the drag left alone may still be beyond the box.
          if (value === undefined || value === params?.[name]) continue;
          if (
            value < min ||
            value > max ||
            Math.abs(value - (shown[name] ?? 0)) > 1e-5
          ) {
            beyond.push(`${shape} ${name}`);
          }
        }
      }
    }
  }

  // Sixteen shapes have handles, nineteen in all, each dragged fifty times.
  expect(dragged).toBe(950);
  expect(wrong).toStrictEqual([]);
  expect(beyond).toStrictEqual([]);
});

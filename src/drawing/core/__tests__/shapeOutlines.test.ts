import { expect, test } from 'vitest';

import { sampleContour } from '../contour.ts';
import { signedArea } from '../geometry.ts';
import type { ShapeId, ShapeParams, ShapeSize } from '../shapeCatalog.ts';
import { SHAPES, SHAPE_IDS } from '../shapeCatalog.ts';
import { shapeOutline } from '../shapeGeometry.ts';
import type { Point } from '../types.ts';

import { ends, vertices, xy } from './shapeTesting.ts';

const BOX: ShapeSize = { width: 100, height: 60 };

// The corners of a shape drawn as one outline of straight sides.
function corners(
  shape: ShapeId,
  params?: ShapeParams,
  size: ShapeSize = BOX,
): Point[] {
  const { contours, holes } = shapeOutline(shape, size, params);

  expect(contours).toHaveLength(1);
  expect(holes).toBeUndefined();

  return vertices(contours[0]);
}

test('a triangle stands on its base, its apex along the top edge', () => {
  expect(corners('triangle')).toStrictEqual(xy('50 0, 100 60, 0 60'));
  expect(corners('right-triangle')).toStrictEqual(xy('0 0, 100 60, 0 60'));
  expect(corners('triangle', { apex: 1 })).toStrictEqual(
    xy('100 0, 100 60, 0 60'),
  );
});

test('a parallelogram leans and a trapezoid narrows by a share of the shorter side', () => {
  expect(corners('diamond')).toStrictEqual(xy('50 0, 100 30, 50 60, 0 30'));
  expect(corners('parallelogram')).toStrictEqual(
    xy('15 0, 100 0, 85 60, 0 60'),
  );
  expect(corners('parallelogram', { slant: -0.25 })).toStrictEqual(
    xy('0 0, 85 0, 100 60, 15 60'),
  );
  expect(corners('trapezoid')).toStrictEqual(xy('15 0, 85 0, 100 60, 0 60'));
  // Narrowed past its top, a trapezoid is a triangle, never crossed.
  expect(corners('trapezoid', { inset: 10 })).toStrictEqual(
    xy('50 0, 50 0, 100 60, 0 60'),
  );
});

test('a regular polygon and a star touch the four sides of their box, a corner at the top', () => {
  expect(corners('regular-polygon')).toStrictEqual(
    xy('50 0, 100 22.918, 80.902 60, 19.098 60, 0 22.918'),
  );
  expect(corners('regular-polygon', { sides: 4 })).toStrictEqual(
    corners('diamond'),
  );
  // Five points: each side runs straight on to the next point but one.
  expect(corners('star')).toStrictEqual(
    xy(
      '50 0, 61.803 22.918, 100 22.918, 69.098 37.082, 80.902 60, 50 45.836, 19.098 60, 30.902 37.082, 0 22.918, 38.197 22.918',
    ),
  );
  expect(corners('star', { points: 4 })).toStrictEqual(
    xy(
      '50 0, 63.435 21.939, 100 30, 63.435 38.061, 50 60, 36.565 38.061, 0 30, 36.565 21.939',
    ),
  );
});

test('a plus is two bars crossing, a third of the shorter side thick', () => {
  expect(corners('plus')).toStrictEqual(
    xy(
      '40 0, 60 0, 60 20, 100 20, 100 40, 60 40, 60 60, 40 60, 40 40, 0 40, 0 20, 40 20',
    ),
  );
});

test('a donut is a ring of quarter arcs, its hole a quarter of the shorter side in', () => {
  const { contours, holes = [] } = shapeOutline('donut', BOX);

  expect(contours).toHaveLength(1);
  expect(holes).toHaveLength(1);
  expect(ends(contours[0])).toBe('M100 30 C50 60 C0 30 C50 0 C100 30');
  expect(ends(holes[0])).toBe('M85 30 C50 15 C15 30 C50 45 C85 30');
});

test('a cylinder is its body and its top, the body starting at the front of the top', () => {
  const { contours } = shapeOutline('cylinder', BOX);

  expect(contours).toHaveLength(2);
  expect(ends(contours[0])).toBe(
    'M0 7.5 C50 15 C100 7.5 L100 52.5 C50 60 C0 52.5',
  );
  expect(ends(contours[1])).toBe('M100 7.5 C50 15 C0 7.5 C50 0 C100 7.5');
});

test('a cube is three faces sharing their edges', () => {
  const { contours } = shapeOutline('cube', BOX);

  expect(contours).toHaveLength(3);
  expect(vertices(contours[0])).toStrictEqual(xy('0 15, 85 15, 85 60, 0 60'));
  expect(vertices(contours[1])).toStrictEqual(xy('0 15, 15 0, 100 0, 85 15'));
  expect(vertices(contours[2])).toStrictEqual(
    xy('85 15, 100 0, 100 45, 85 60'),
  );
});

test('a head is a share of the shorter side, so a longer arrow keeps its head', () => {
  expect(corners('block-arrow')).toStrictEqual(
    xy('0 15, 70 15, 70 0, 100 30, 70 60, 70 45, 0 45'),
  );
  expect(
    corners('block-arrow', undefined, { width: 500, height: 60 }),
  ).toStrictEqual(xy('0 15, 470 15, 470 0, 500 30, 470 60, 470 45, 0 45'));
  expect(corners('double-arrow')).toStrictEqual(
    xy('0 30, 30 0, 30 15, 70 15, 70 0, 100 30, 70 60, 70 45, 30 45, 30 60'),
  );
  expect(corners('chevron')).toStrictEqual(
    xy('0 0, 70 0, 100 30, 70 60, 0 60, 30 30'),
  );
  expect(corners('pentagon-arrow')).toStrictEqual(
    xy('0 0, 70 0, 100 30, 70 60, 0 60'),
  );
});

test('a head longer than its arrow is drawn as long as the arrow, two heads half of it each', () => {
  expect(corners('block-arrow', { head: 5 })).toStrictEqual(
    xy('0 15, 0 15, 0 0, 100 30, 0 60, 0 45, 0 45'),
  );
  expect(corners('double-arrow', { head: 5 })).toStrictEqual(
    xy('0 30, 50 0, 50 15, 50 15, 50 0, 100 30, 50 60, 50 45, 50 45, 50 60'),
  );
});

test('a callout leaves the side facing its tip, by a notch when the tip is inside', () => {
  expect(corners('rectangle-callout')).toStrictEqual(
    xy('0 0, 100 0, 100 60, 41.667 60, 29.167 67.5, 16.667 60, 0 60'),
  );
  expect(corners('rectangle-callout', { tipX: 0, tipY: -0.75 })).toStrictEqual(
    xy('0 0, 37.5 0, 50 -15, 62.5 0, 100 0, 100 60, 0 60'),
  );
  expect(corners('rectangle-callout', { tipX: 0.75, tipY: 0 })).toStrictEqual(
    xy('0 0, 100 0, 100 22.5, 125 30, 100 37.5, 100 60, 0 60'),
  );
  expect(
    corners('rectangle-callout', { tipX: -0.75, tipY: 0.1 }),
  ).toStrictEqual(xy('0 0, 100 0, 100 60, 0 60, 0 43.5, -25 36, 0 28.5'));
  expect(corners('rectangle-callout', { tipX: 0.1, tipY: 0.2 })).toStrictEqual(
    xy('0 0, 100 0, 100 60, 72.5 60, 60 42, 47.5 60, 0 60'),
  );
  // A tip far along a side keeps the tail's base clear of the corner.
  expect(corners('rectangle-callout', { tipX: 3, tipY: 4 })).toStrictEqual(
    xy('0 0, 100 0, 100 60, 100 60, 350 270, 75 60, 0 60'),
  );
});

test('a rounded callout keeps its tail clear of its rounded corners', () => {
  const { contours } = shapeOutline('rounded-callout', BOX);

  expect(contours).toHaveLength(1);
  expect(ends(contours[0])).toBe(
    'M10 0 L90 0 C100 10 L100 50 C90 60 L39.167 60 L29.167 67.5 L19.167 60 L10 60 C0 50 L0 10 C10 0',
  );
});

test('an oval callout opens a twelfth of a half turn either side of its tip', () => {
  const { contours } = shapeOutline('oval-callout', BOX);

  expect(contours).toHaveLength(1);
  expect(ends(contours[0])).toBe(
    'M22.451 55.035 C5.035 16.88 C65.811 1.539 C99.092 35.691 C47.004 59.946 L29.167 67.5',
  );
});

test('every shape is wound clockwise at its own proportions, each hole the other way', () => {
  const wound = { contours: 0, holes: 0 };
  const wrong: string[] = [];
  for (const id of SHAPE_IDS) {
    const { width, height } = SHAPES[id].size;
    const { contours, holes = [] } = shapeOutline(id, {
      width: 50 * width,
      height: 50 * height,
    });
    for (const contour of contours) {
      wound.contours++;
      if (!contour.closed || signedArea(sampleContour(contour)) <= 0) {
        wrong.push(id);
      }
    }
    for (const hole of holes) {
      wound.holes++;
      if (signedArea(sampleContour(hole)) >= 0) wrong.push(`${id} hole`);
    }
  }

  // A contour per shape, a second for the cylinder, two more for the cube.
  expect(wound).toStrictEqual({ contours: 21, holes: 1 });
  expect(wrong).toStrictEqual([]);
});

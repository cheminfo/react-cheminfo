import { expect, test } from 'vitest';

import { GRAPHIC_TOOLS } from '../graphicTools.ts';
import type { ShapePickerId, ShapeSectionId } from '../shapeCatalog.ts';
import {
  SHAPES,
  SHAPE_IDS,
  SHAPE_SECTIONS,
  isShapeId,
} from '../shapeCatalog.ts';
import { resolveShapeValues } from '../shapeParams.ts';
import { shapeAspect } from '../shapePlacing.ts';

test('the menu offers every drawing tool and every shape once, in four sections', () => {
  const sections: ShapeSectionId[] = [];
  const offered: ShapePickerId[] = [];
  for (const section of SHAPE_SECTIONS) {
    sections.push(section.id);
    offered.push(...section.entries);
  }

  expect(sections).toStrictEqual(['lines', 'basic', 'arrows', 'callouts']);
  expect(offered).toHaveLength(26);
  expect(offered.toSorted()).toStrictEqual(
    [...GRAPHIC_TOOLS, ...SHAPE_IDS].toSorted(),
  );
});

test('a shape is filed under its own name, and no drawing tool is a shape', () => {
  for (const id of SHAPE_IDS) expect(SHAPES[id].id).toBe(id);

  expect(Object.keys(SHAPES).toSorted()).toStrictEqual(
    [...SHAPE_IDS].toSorted(),
  );
  expect(isShapeId('star')).toBe(true);
  expect(isShapeId('hexagram')).toBe(false);
  expect(isShapeId(5)).toBe(false);

  for (const tool of GRAPHIC_TOOLS) expect(isShapeId(tool)).toBe(false);
});

test('every default lies within its range, a followed one for every count', () => {
  let checked = 0;
  const outside: string[] = [];
  for (const id of SHAPE_IDS) {
    for (const { name, min, max, default: value } of SHAPES[id].params) {
      checked++;
      if (!(min < max && value >= min && value <= max)) {
        outside.push(`${id} ${name}`);
      }
    }
  }

  expect(checked).toBe(24);
  expect(outside).toStrictEqual([]);

  const inner = SHAPES.star.params[1];
  const followed: number[] = [];
  for (let points = 3; points <= 24; points++) {
    const value = inner?.follows?.({ points }) ?? Number.NaN;
    if (!(value >= 0.05 && value <= 1)) followed.push(points);
  }

  expect(inner?.name).toBe('inner');
  expect(followed).toStrictEqual([]);
});

test('a handle drags every ratio and coordinate, and no count has one', () => {
  const size = { width: 100, height: 60 };
  const unhandled: string[] = [];
  const dragged: string[] = [];
  let handles = 0;
  for (const id of SHAPE_IDS) {
    const definition = SHAPES[id];
    const values = resolveShapeValues(definition, undefined, size);
    const read = new Set<string>();
    for (const handle of definition.handles) {
      handles++;
      const at = handle.at(size, values);
      for (const name of Object.keys(handle.drag(size, values, at))) {
        read.add(name);
      }
    }
    for (const { name, kind } of definition.params) {
      if (kind === 'count' && read.has(name)) dragged.push(`${id} ${name}`);
      if (kind !== 'count' && !read.has(name)) unhandled.push(`${id} ${name}`);
    }
  }

  expect(unhandled).toStrictEqual([]);
  expect(dragged).toStrictEqual([]);
  expect(handles).toBe(19);
});

test('a click and Shift keep the proportions of the undistorted shape', () => {
  expect(shapeAspect({ shape: 'triangle' })).toBe(2 / Math.sqrt(3));
  expect(shapeAspect({ shape: 'star' })).toBeCloseTo(1.051462, 6);
  expect(
    shapeAspect({ shape: 'regular-polygon', params: { sides: 6 } }),
  ).toBeCloseTo(Math.sqrt(3) / 2, 12);
  expect(
    shapeAspect({ shape: 'regular-polygon', params: { sides: 4 } }),
  ).toBeCloseTo(1, 12);
  // A shape with no proportions of its own keeps those of its click.
  expect(shapeAspect({ shape: 'block-arrow' })).toBe(2);
  expect(shapeAspect({ shape: 'cylinder' })).toBe(0.75);
});

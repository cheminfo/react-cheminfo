/**
 * The pictures of the shape menu: a drawing tool's own icon, and a shape of
 * the catalogue fitted into the square the tool icons leave in their margin.
 */

import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';

import type { ShapeId } from '../../core/shapeCatalog.ts';
import { SHAPE_IDS } from '../../core/shapeCatalog.ts';
import { EditorToolIcon } from '../EditorToolIcon.tsx';
import { ShapeGlyph } from '../ShapeGlyph.tsx';

// The path data of a shape's glyph.
function glyphPath(id: ShapeId): string {
  const html = renderToStaticMarkup(<ShapeGlyph id={id} />);
  return /<path d="(?<data>[^"]*)"/.exec(html)?.groups?.data ?? '';
}

// The coordinates a path passes through: every point but a curve's controls.
function passedThrough(data: string): number[] {
  const values: number[] = [];
  for (const { groups } of data.matchAll(
    /(?<command>[MLC])(?<list>[^MLCZ]*)/g,
  )) {
    const numbers = (groups?.list ?? '').trim().split(/[\s,]+/);
    const from = groups?.command === 'C' ? numbers.length - 2 : 0;
    for (let index = from; index < numbers.length; index++) {
      values.push(Number(numbers[index]));
    }
  }
  return values;
}

test('a drawing tool keeps its own icon', () => {
  expect(renderToStaticMarkup(<ShapeGlyph id="rectangle" size={24} />)).toBe(
    renderToStaticMarkup(<EditorToolIcon tool="rectangle" size={24} />),
  );
});

test('a shape is its outline, fitted into the twelve units inside the margin', () => {
  expect(renderToStaticMarkup(<ShapeGlyph id="diamond" size={24} />)).toBe(
    '<svg class="tool-icon" width="24" height="24" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2L14 8L8 14L2 8Z"></path></svg>',
  );
  // Wider than tall, so the width spans the twelve units.
  expect(glyphPath('triangle')).toBe('M8 2.8L14 13.2L2 13.2Z');
  // A donut's hole is a second outline in the same path.
  expect(glyphPath('donut').match(/M/g)).toHaveLength(2);

  const outside: string[] = [];
  for (const id of SHAPE_IDS) {
    for (const value of passedThrough(glyphPath(id))) {
      if (!(value >= 2 && value <= 14)) {
        outside.push(id);
        break;
      }
    }
  }

  expect(outside).toStrictEqual([]);
});

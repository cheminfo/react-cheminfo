import { expect, test } from 'vitest';

import type { PeriodicElement } from '../elements.ts';
import { PERIODIC_ELEMENTS, elementBySymbol } from '../elements.ts';
import { tableGeometry } from '../geometry.ts';
import { cellOf, elementByArrowKey, placedElements } from '../layout.ts';

const BAND = tableGeometry(18, 'band');

test('the rail is the default, and a 32-column table has neither form', () => {
  expect(tableGeometry().insertion?.form).toBe('rail');
  expect(tableGeometry(18, 'rail')).toBe(tableGeometry());
  expect(tableGeometry(32, 'band')).toBe(tableGeometry(32));
});

test('the band fills group 3 from period 6, and the rows start beside it', () => {
  expect(BAND.insertion).toStrictEqual({
    form: 'band',
    column: 3,
    row: 6,
    rowSpan: 2,
    seriesRow: 9,
  });
  expect(BAND.innerTransitionColumn).toBe(4);
});

test('the two rows hold all fifteen lanthanoids and actinoids', () => {
  expect(cellOf(at('La'), 18, 'band')).toStrictEqual({ column: 4, row: 9 });
  expect(cellOf(at('Lu'), 18, 'band')).toStrictEqual({ column: 18, row: 9 });
  expect(cellOf(at('Ac'), 18, 'band')).toStrictEqual({ column: 4, row: 10 });
  expect(cellOf(at('Lr'), 18, 'band')).toStrictEqual({ column: 18, row: 10 });
  expect(cellOf(at('Hf'), 18, 'band')).toStrictEqual({ column: 4, row: 6 });
});

test('every element has a cell of its own, and none stands under the band', () => {
  const taken = new Set<string>();
  for (const { cell } of placedElements(18, 'band')) {
    expect(cell.column).toBeLessThanOrEqual(18);
    expect(cell.column === 3 && cell.row >= 6).toBe(false);

    taken.add(`${String(cell.column)}:${String(cell.row)}`);
  }

  expect(taken.size).toBe(PERIODIC_ELEMENTS.length);
});

test('the d label starts after the band, which crosses its row', () => {
  const labels = BAND.blockLabels.map(({ block, cell, columnSpan }) => ({
    block,
    from: cell.column,
    to: cell.column + columnSpan - 1,
  }));

  expect(labels).toStrictEqual([
    { block: 's', from: 1, to: 2 },
    { block: 'd', from: 4, to: 12 },
    { block: 'p', from: 13, to: 18 },
    { block: 'f', from: 1, to: 2 },
  ]);
});

test('the arrow keys step over the band', () => {
  expect(elementByArrowKey('ArrowRight', 'Ba', 18, 'band')?.symbol).toBe('Hf');
  expect(elementByArrowKey('ArrowLeft', 'Hf', 18, 'band')?.symbol).toBe('Ba');
  expect(elementByArrowKey('ArrowDown', 'Y', 18, 'band')).toBeNull();
  expect(elementByArrowKey('ArrowRight', 'Lu', 18, 'band')?.symbol).toBe('Ac');
  expect(elementByArrowKey('ArrowRight', 'Lr', 18, 'band')).toBeNull();
  // The rail keeps its own walk.
  expect(elementByArrowKey('ArrowRight', 'Ba')?.symbol).toBe('Lu');
});

function at(symbol: string): PeriodicElement {
  const element = elementBySymbol(symbol);
  if (element === undefined) throw new Error(`no element ${symbol}`);
  return element;
}

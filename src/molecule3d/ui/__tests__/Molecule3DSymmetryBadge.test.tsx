import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';

import type { ViewerAtom } from '../../../crystal3d/core/types.ts';
import type { SymmetryReport } from '../../core/symmetryScene.ts';
import { Molecule3DSymmetryBadge } from '../Molecule3DSymmetryBadge.tsx';

const WATER: readonly ViewerAtom[] = [
  { element: 'O', position: [0, 0, 0.1173] },
  { element: 'H', position: [0, 0.7572, -0.4692] },
  { element: 'H', position: [0, -0.7572, -0.4692] },
];

function render(report: SymmetryReport): string {
  return renderToStaticMarkup(
    <Molecule3DSymmetryBadge report={report} name="water" />,
  );
}

function textOf(html: string): string {
  return html.replaceAll(/<[^>]*>/g, '');
}

test('the badge names the group and the tolerance it was read at', () => {
  const html = render({
    group: 'C2v',
    closed: true,
    tolerance: 0.1,
    atoms: WATER,
  });

  expect(html).toContain('>C<sub>2v</sub></span>');
  expect(textOf(html)).toBe('C2vat 0.10 Å');
});

test('a linear molecule is written with its infinity', () => {
  const html = render({
    group: 'Dinfh',
    closed: true,
    tolerance: 0.2,
    atoms: WATER,
  });

  expect(textOf(html)).toBe('D∞hat 0.20 Å');
});

test('operations that do not close say the tolerance is too loose', () => {
  const html = render({
    group: 'C3v',
    closed: false,
    tolerance: 0.5,
    atoms: WATER,
  });

  // The warning sign before the sentence draws no text of its own.
  expect(textOf(html)).toMatch(
    /^C3vat 0\.50 Å.*Not a group at this tolerance: lower it\.$/u,
  );
});

test('a molecule too large to search says so, and a single atom says nothing', () => {
  const many: ViewerAtom[] = [];
  for (let index = 0; index < 250; index++) {
    many.push({ element: 'C', position: [index, 0, 0] });
  }

  expect(
    textOf(render({ group: null, closed: true, tolerance: 0.1, atoms: many })),
  ).toBe('Too many atoms to search for symmetry: 250, at most 200.');
  expect(
    render({
      group: null,
      closed: true,
      tolerance: 0.1,
      atoms: WATER.slice(0, 1),
    }),
  ).toBe('');
});

test('a molecule the search cannot read says so', () => {
  expect(
    textOf(render({ group: null, closed: true, tolerance: 0.1, atoms: WATER })),
  ).toBe('The point group could not be read at this tolerance.');
});

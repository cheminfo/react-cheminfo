import { expect, test } from 'vitest';

import type { ViewerAtom } from '../../../crystal3d/core/types.ts';
import type { MoleculeSymmetry } from '../symmetryScene.ts';
import {
  MAX_SYMMETRY_ATOMS,
  moleculeSymmetry,
  shownDrawings,
} from '../symmetryScene.ts';

/** Where benzene is put, away from the origin the detector works about. */
const CENTRE = [5, -2, 1] as const;

/**
 * An atom placed relative to {@link CENTRE}.
 * @param element - Its symbol.
 * @param x - Offset along x, ångström.
 * @param y - Offset along y.
 * @param z - Offset along z.
 * @returns The atom.
 */
function atom(element: string, x: number, y: number, z: number): ViewerAtom {
  return {
    element,
    position: [CENTRE[0] + x, CENTRE[1] + y, CENTRE[2] + z],
  };
}

const BENZENE: ViewerAtom[] = [
  atom('C', 1.39, 0, 0),
  atom('C', 0.695, 1.2038, 0),
  atom('C', -0.695, 1.2038, 0),
  atom('C', -1.39, 0, 0),
  atom('C', -0.695, -1.2038, 0),
  atom('C', 0.695, -1.2038, 0),
  atom('H', 2.47, 0, 0),
  atom('H', 1.235, 2.1391, 0),
  atom('H', -1.235, 2.1391, 0),
  atom('H', -2.47, 0, 0),
  atom('H', -1.235, -2.1391, 0),
  atom('H', 1.235, -2.1391, 0),
];

const WATER: ViewerAtom[] = [
  { element: 'O', position: [0, 0, 0.1173] },
  { element: 'H', position: [0, 0.7572, -0.4692] },
  { element: 'H', position: [0, -0.7572, -0.4692] },
];

const CARBON_DIOXIDE: ViewerAtom[] = [
  { element: 'O', position: [0, 0, -1.16] },
  { element: 'C', position: [0, 0, 0] },
  { element: 'O', position: [0, 0, 1.16] },
];

/**
 * The group of a few atoms at the overlay's default tolerance.
 * @param atoms - The atoms, at least two.
 * @returns What the overlay found.
 */
function searched(atoms: readonly ViewerAtom[]): MoleculeSymmetry {
  const symmetry = moleculeSymmetry(atoms, 0.1);
  if (symmetry === null) throw new Error('the atoms were not searched');
  return symmetry;
}

const EVERY_LAYER = {
  symmetryAxes: true,
  symmetryMirrors: true,
  symmetryInversion: true,
  symmetryImproper: true,
};

test('benzene is D6h, and its elements are drawn where it is', () => {
  const { detection, layers } = searched(BENZENE);

  expect(detection.group).toBe('D6h');
  expect(detection.order).toBe(24);
  expect(detection.closed).toBe(true);
  expect(layers.axes).toHaveLength(7);
  expect(layers.mirrors).toHaveLength(7);
  expect(layers.inversion).toHaveLength(1);
  // The S6 rod, and the plane it reflects in.
  expect(layers.improper).toHaveLength(2);

  const drawings = shownDrawings(layers, EVERY_LAYER);

  expect(drawings).toHaveLength(17);

  for (const drawing of drawings) {
    expect(drawing.point).toStrictEqual([5, -2, 1]);
  }
});

test('the switches choose the layers, axes first', () => {
  const symmetry = searched(BENZENE);
  const drawings = shownDrawings(symmetry.layers, {
    ...EVERY_LAYER,
    symmetryMirrors: false,
    symmetryImproper: false,
  });
  const kinds: string[] = [];
  for (const drawing of drawings) kinds.push(drawing.kind);

  expect(kinds).toStrictEqual([
    'rotation',
    'rotation',
    'rotation',
    'rotation',
    'rotation',
    'rotation',
    'rotation',
    'inversion',
  ]);
  expect(
    shownDrawings(symmetry.layers, {
      symmetryAxes: false,
      symmetryMirrors: false,
      symmetryInversion: false,
      symmetryImproper: false,
    }),
  ).toStrictEqual([]);
});

test('water is C2v: one axis and two mirrors', () => {
  const symmetry = searched(WATER);

  expect(symmetry.detection.group).toBe('C2v');
  expect(symmetry.layers.axes).toHaveLength(1);
  expect(symmetry.layers.mirrors).toHaveLength(2);
  expect(symmetry.layers.inversion).toStrictEqual([]);
  expect(symmetry.layers.improper).toStrictEqual([]);
});

test('carbon dioxide is D∞h, with its axis, its plane and its centre', () => {
  const symmetry = searched(CARBON_DIOXIDE);
  const { axes, mirrors, inversion } = symmetry.layers;

  expect(symmetry.detection.group).toBe('Dinfh');
  expect(axes).toHaveLength(1);
  expect(axes[0]?.label).toBe('C∞');
  expect(mirrors).toHaveLength(1);
  expect(inversion).toHaveLength(1);
});

test('a single atom, or more than a small molecule holds, is not searched', () => {
  expect(moleculeSymmetry(WATER.slice(0, 1), 0.1)).toBeNull();

  const many: ViewerAtom[] = [];
  for (let index = 0; index <= MAX_SYMMETRY_ATOMS; index++) {
    many.push({ element: 'C', position: [index * 1.5, 0, 0] });
  }

  expect(moleculeSymmetry(many, 0.1)).toBeNull();
});

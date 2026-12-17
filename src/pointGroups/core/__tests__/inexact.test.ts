/**
 * Operations read off coordinates as a file writes them: each turns by an
 * exact angle, about an axis only as exact as the coordinates. Classing and
 * naming them must never read a product of two of them back as an angle.
 */

import { expect, test } from 'vitest';

import type { Vec3 } from '../../../crystal3d/core/vec3.ts';
import { DEFAULT_TOLERANCE, detectPointGroup } from '../detect.ts';
import { conjugacyClasses, operationsOf } from '../groups.ts';
import { operationNames } from '../operationNames.ts';
import { operationClassIndices } from '../point/classes.ts';

import type { MoleculeAtom } from './molecules.ts';
import {
  BENZENE,
  METHANE,
  elementsOf,
  orbitAtoms,
  positionsOf,
} from './molecules.ts';

/** Four points in general position: their orbit under G has exactly G. */
const SEED: readonly MoleculeAtom[] = [
  { element: 'C', position: [0.9137, 0.4271, 1.2831] },
  { element: 'N', position: [1.7213, -0.6132, 0.3117] },
  { element: 'O', position: [0.2119, 1.9312, -0.7734] },
  { element: 'F', position: [-0.8814, 0.7731, 1.5522] },
];

/**
 * The positions of a molecule as a file with `decimals` decimals holds them.
 * @param atoms - The exact molecule.
 * @param decimals - How many decimals each coordinate keeps.
 * @returns The rounded positions.
 */
function written(atoms: readonly MoleculeAtom[], decimals: number): Vec3[] {
  const scale = 10 ** decimals;
  const positions = positionsOf(atoms);
  const rounded = new Array<Vec3>(positions.length);
  for (let index = 0; index < positions.length; index++) {
    const [x, y, z] = positions[index] as Vec3;
    rounded[index] = [
      Math.round(x * scale) / scale,
      Math.round(y * scale) / scale,
      Math.round(z * scale) / scale,
    ];
  }
  return rounded;
}

test('benzene written to four decimals is classed and named as the exact one', () => {
  const elements = elementsOf(BENZENE);
  const exact = detectPointGroup(positionsOf(BENZENE), elements);
  const found = detectPointGroup(written(BENZENE, 4), elements);

  expect(found.group).toBe('D6h');
  expect(found.closed).toBe(true);
  expect(new Set(operationClassIndices(found.operations)).size).toBe(12);
  expect(conjugacyClasses(found.operations)).toHaveLength(12);
  expect(operationNames(found.operations).toSorted()).toStrictEqual(
    operationNames(exact.operations).toSorted(),
  );
});

test('methane written to three decimals keeps the five classes of Td', () => {
  const found = detectPointGroup(written(METHANE, 3), elementsOf(METHANE));

  expect(found.group).toBe('Td');
  expect(conjugacyClasses(found.operations)).toHaveLength(5);
  expect(new Set(operationNames(found.operations)).size).toBe(24);
});

test('operations that do not close are still named, one name each', () => {
  // At the default tolerance the general orbit of C7v reads as a set of
  // operations that is no group.
  const atoms = orbitAtoms(SEED, operationsOf('C7v'));
  const found = detectPointGroup(
    positionsOf(atoms),
    elementsOf(atoms),
    DEFAULT_TOLERANCE,
  );

  expect(found.operations).toHaveLength(14);
  expect(operationNames(found.operations)).toHaveLength(14);
});

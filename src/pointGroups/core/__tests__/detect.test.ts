import { assert, expect, test } from 'vitest';

import {
  multiplyMatrices,
  rotationMatrix,
} from '../../../crystal3d/core/mat3.ts';
import type { DetectionResult } from '../detect.ts';
import {
  DEFAULT_TOLERANCE,
  detectPointGroup,
  detectWithOptions,
} from '../detect.ts';
import { operationsOf } from '../groups.ts';
import type { PointOperationKind } from '../operations.ts';
import { axisLetter } from '../point/labels.ts';
import { finitePointGroups } from '../pointGroupTable.ts';

import type { MoleculeAtom } from './molecules.ts';
import {
  BENZENE,
  CARBONYL_SULFIDE,
  CARBON_DIOXIDE,
  METHANE,
  WATER,
  elementsOf,
  ethane,
  orbitAtoms,
  positionsOf,
  turnAtoms,
} from './molecules.ts';

/** Four points in general position: their orbit under G has exactly G. */
const SEED: readonly MoleculeAtom[] = [
  { element: 'C', position: [0.9137, 0.4271, 1.2831] },
  { element: 'N', position: [1.7213, -0.6132, 0.3117] },
  { element: 'O', position: [0.2119, 1.9312, -0.7734] },
  { element: 'F', position: [-0.8814, 0.7731, 1.5522] },
];

/** An arbitrary rotation, so no test can pass by sitting in the standard frame. */
const TILT = multiplyMatrices(
  rotationMatrix([0.3714, 0.5571, 0.7428], 0.7),
  rotationMatrix([0.8018, -0.5345, 0.2673], 1.9),
);

/** The molecules written out here, and the group each geometry has. */
const NAMED: ReadonlyArray<readonly [string, readonly MoleculeAtom[], string]> =
  [
    ['water', WATER, 'C2v'],
    ['benzene', BENZENE, 'D6h'],
    ['methane', METHANE, 'Td'],
    ['eclipsed ethane', ethane(0), 'D3h'],
    ['staggered ethane', ethane(60), 'D3d'],
    ['ethane at 30°', ethane(30), 'D3'],
    ['carbon dioxide', CARBON_DIOXIDE, 'Dinfh'],
    ['carbonyl sulfide', CARBONYL_SULFIDE, 'Cinfv'],
  ];

test('every finite group is detected from the orbit of four general points', () => {
  let checked = 0;
  for (const group of finitePointGroups()) {
    const found = detect(orbitAtoms(SEED, operationsOf(group.id)), 1e-4);

    expect([group.id, found.group, found.order, found.closed]).toStrictEqual([
      group.id,
      group.id,
      group.order,
      true,
    ]);

    checked++;
  }

  expect(checked).toBe(51);
});

test('the same orbit in an arbitrary frame gives the same group', () => {
  for (const group of finitePointGroups()) {
    const atoms = turnAtoms(orbitAtoms(SEED, operationsOf(group.id)), TILT);

    expect([group.id, detect(atoms, 1e-4).group]).toStrictEqual([
      group.id,
      group.id,
    ]);
  }
});

test('every molecule written out here is the group its geometry makes', () => {
  for (const [name, atoms, group] of NAMED) {
    expect([name, detect(atoms, DEFAULT_TOLERANCE).group]).toStrictEqual([
      name,
      group,
    ]);
  }
});

test('and is still that group at a tolerance of a millionth of an ångström', () => {
  for (const [name, atoms, group] of NAMED) {
    const found = detect(atoms, 1e-6);

    expect([name, found.group, found.closed]).toStrictEqual([
      name,
      group,
      true,
    ]);
  }
});

test('the order the detector reports is the order of the group it names', () => {
  const benzene = detect(BENZENE, DEFAULT_TOLERANCE);

  expect(benzene.group).toBe('D6h');
  expect(benzene.order).toBe(24);
  expect(benzene.operations).toHaveLength(24);
  expect(countKind(benzene, 'sigma')).toBe(7);

  assert(benzene.principalAxis !== null, 'benzene has no principal axis');

  expect(axisLetter(benzene.principalAxis)).toBe('z');
});

test('a linear molecule is detected without counting an axis at all', () => {
  const dioxide = detect(CARBON_DIOXIDE, DEFAULT_TOLERANCE);

  expect([dioxide.group, dioxide.order, dioxide.operations]).toStrictEqual([
    'Dinfh',
    Infinity,
    [],
  ]);
  expect(detect(CARBONYL_SULFIDE, DEFAULT_TOLERANCE).group).toBe('Cinfv');
});

test('ethane is D3 until the tolerance is loose enough to call it staggered', () => {
  // 30° off staggered moves a hydrogen by half an ångström: D3 at any tolerance
  // a structure could justify.
  expect(detect(ethane(30), 0.1).group).toBe('D3');

  // 2° off staggered moves it by 0.036 Å, so the answer turns over between a
  // tolerance of 0.02 Å and one of 0.1.
  const nearlyStaggered = ethane(58);

  expect(detect(nearlyStaggered, 0.02).group).toBe('D3');

  const loose = detect(nearlyStaggered, 0.1);

  expect(loose.group).toBe('D3d');
  // No operation of that D3d moves an atom further than 0.036 Å, so it holds.
  expect(loose.closed).toBe(true);
});

test('an element is never mapped onto another, whatever the geometry', () => {
  const disguised: MoleculeAtom[] = [...CARBON_DIOXIDE];
  disguised[0] = { element: 'S', position: [0, 0, -1.162] };

  expect(detect(disguised, DEFAULT_TOLERANCE).group).toBe('Cinfv');
});

test('the tolerance the answer holds at comes back with it', () => {
  const positions = positionsOf(WATER);
  const elements = elementsOf(WATER);

  expect(DEFAULT_TOLERANCE).toBe(0.1);
  expect(detectPointGroup(positions, elements).tolerance).toBe(0.1);
  expect(detectPointGroup(positions, elements, 0.01).tolerance).toBe(0.01);
});

test('a position without an element is refused', () => {
  expect(() => detectPointGroup([[0, 0, 0]], [])).toThrow(
    'every position needs an element symbol',
  );
});

/**
 * The detector, on a list of atoms.
 * @param atoms - The molecule.
 * @param tolerance - How far an atom may land from its image, ångström.
 * @returns What the detector found.
 */
function detect(
  atoms: readonly MoleculeAtom[],
  tolerance: number,
): DetectionResult {
  return detectWithOptions(positionsOf(atoms), elementsOf(atoms), {
    tolerance,
  });
}

/**
 * How many of the operations found are of one kind.
 * @param found - What the detector found.
 * @param kind - The kind to count.
 * @returns The count.
 */
function countKind(found: DetectionResult, kind: PointOperationKind): number {
  let count = 0;
  for (const operation of found.operations) {
    if (operation.kind === kind) count++;
  }
  return count;
}

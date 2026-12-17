/**
 * Structures as a force field or a file leaves them: every atom a little off
 * where the symmetry puts it. The detector reads their group at the tolerance
 * asked for, and the group it names is exact, so every axis it draws relates
 * to every other as it should.
 */

import { XSadd } from 'ml-xsadd';
import { expect, test } from 'vitest';

import type { Vec3 } from '../../../crystal3d/core/vec3.ts';
import { DEFAULT_TOLERANCE, detectPointGroup } from '../detect.ts';
import { operationNames } from '../operationNames.ts';

import type { MoleculeAtom } from './molecules.ts';
import {
  BENZENE,
  METHANE,
  WATER,
  elementsOf,
  positionsOf,
} from './molecules.ts';

const LIFTS = [0.005, 0.01, 0.02, 0.04];

test('benzene with one hydrogen out of its plane is still D6h at 0.1 Å', () => {
  const wrong: string[] = [];
  let cases = 0;
  for (let index = 0; index < BENZENE.length; index++) {
    if ((BENZENE[index] as MoleculeAtom).element !== 'H') continue;
    for (let step = 0; step < LIFTS.length; step++) {
      const lift = LIFTS[step] as number;
      const found = detectPointGroup(
        lifted(BENZENE, index, lift),
        elementsOf(BENZENE),
        DEFAULT_TOLERANCE,
      );
      cases++;
      const reading = `${found.group} ${found.order} ${found.closed}`;
      if (reading !== 'D6h 24 true') {
        wrong.push(`H ${index} up ${lift} Å: ${reading}`);
      }
    }
  }

  expect(cases).toBe(24);
  expect(wrong).toStrictEqual([]);
});

test('a tolerance tighter than the lift keeps the one plane through it', () => {
  const index = firstHydrogen(BENZENE);
  const found = detectPointGroup(
    lifted(BENZENE, index, 0.02),
    elementsOf(BENZENE),
    0.01,
  );

  expect([found.group, found.order, found.closed]).toStrictEqual([
    'Cs',
    2,
    true,
  ]);
});

test('methane with its carbon off the centroid is still Td', () => {
  const positions = positionsOf(METHANE);
  const elements = elementsOf(METHANE);
  const carbon = elements.indexOf('C');
  const [x, y, z] = positions[carbon] as Vec3;
  positions[carbon] = [x + 1e-4, y - 0.6e-4, z + 0.8e-4];

  const found = detectPointGroup(positions, elements, DEFAULT_TOLERANCE);

  expect([found.group, found.order, found.closed]).toStrictEqual([
    'Td',
    24,
    true,
  ]);
});

test('up to 0.01 Å of noise leaves water, benzene and methane in their groups', () => {
  const molecules: Array<[string, readonly MoleculeAtom[], string, number]> = [
    ['water', WATER, 'C2v', 4],
    ['benzene', BENZENE, 'D6h', 24],
    ['methane', METHANE, 'Td', 24],
  ];
  const wrong: string[] = [];
  let cases = 0;
  for (const [name, atoms, group, order] of molecules) {
    for (let seed = 1; seed <= 10; seed++) {
      const found = detectPointGroup(
        shaken(atoms, seed, 0.01),
        elementsOf(atoms),
        DEFAULT_TOLERANCE,
      );
      cases++;
      const names = new Set(operationNames(found.operations)).size;
      const reading = `${found.group} ${found.order} ${found.closed} ${names}`;
      if (reading !== `${group} ${order} true ${order}`) {
        wrong.push(`${name}, seed ${seed}: ${reading}`);
      }
    }
  }

  expect(cases).toBe(30);
  expect(wrong).toStrictEqual([]);
});

/**
 * The positions of a molecule with one atom moved along z.
 * @param atoms - The molecule, flat in the xy plane.
 * @param index - Which atom.
 * @param lift - How far it moves, in ångström.
 * @returns The positions.
 */
function lifted(
  atoms: readonly MoleculeAtom[],
  index: number,
  lift: number,
): Vec3[] {
  const positions = positionsOf(atoms);
  const [x, y, z] = positions[index] as Vec3;
  positions[index] = [x, y, z + lift];
  return positions;
}

/**
 * The positions of a molecule, each coordinate moved by up to `amplitude`.
 * @param atoms - The molecule.
 * @param seed - The seed the moves are drawn from.
 * @param amplitude - The largest move of a coordinate, in ångström.
 * @returns The positions.
 */
function shaken(
  atoms: readonly MoleculeAtom[],
  seed: number,
  amplitude: number,
): Vec3[] {
  const generator = new XSadd(seed);
  const positions = positionsOf(atoms);
  for (let index = 0; index < positions.length; index++) {
    const [x, y, z] = positions[index] as Vec3;
    positions[index] = [
      x + (2 * generator.getFloat() - 1) * amplitude,
      y + (2 * generator.getFloat() - 1) * amplitude,
      z + (2 * generator.getFloat() - 1) * amplitude,
    ];
  }
  return positions;
}

/**
 * Where the first hydrogen of a molecule is.
 * @param atoms - The molecule.
 * @returns Its index.
 */
function firstHydrogen(atoms: readonly MoleculeAtom[]): number {
  for (let index = 0; index < atoms.length; index++) {
    if ((atoms[index] as MoleculeAtom).element === 'H') return index;
  }
  throw new Error('no hydrogen');
}

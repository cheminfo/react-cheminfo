import { Molecule } from 'openchemlib';
import { beforeAll, expect, test } from 'vitest';

import type { KeptConformer } from '../conformerMinimum.ts';
import { isSameShape, minimisedShapes } from '../conformerMinimum.ts';
import { generateConformers } from '../conformers.ts';
import { registerResources } from '../oclResources.ts';

import { butane, options, relativeEnergies } from './conformerTesting.ts';

beforeAll(async () => {
  await registerResources();
});

test('cyclohexane lists one chair: the flipped copy minimises into the same one', () => {
  const set = generateConformers(
    Molecule.fromSmiles('C1CCCCC1'),
    options({ maxConformers: 10 }),
  );

  expect(set.conformers).toHaveLength(1);
  expect(set.produced).toBe(2);
  expect(set.stoppedBy).toBe('exhausted');
  expect(set.potentialConformerCount).toBe(1);
  expect(set.conformers[0]?.energy).toBeCloseTo(-3.561, 3);
});

test('gauche butane and its mirror image are both listed, beside anti', () => {
  const set = generateConformers(butane(), options({ maxConformers: 10 }));

  expect(set.produced).toBe(3);
  expect(set.stoppedBy).toBe('exhausted');
  expect(relativeEnergies(set.conformers)).toStrictEqual([0, 0.782, 0.782]);
});

test('cyclohexanol keeps its equatorial and its axial chair apart', () => {
  const set = generateConformers(
    Molecule.fromSmiles('OC1CCCCC1'),
    options({ maxConformers: 10 }),
  );

  expect(set.produced).toBe(4);
  expect(energyLevels(set.conformers)).toStrictEqual([0, 0.322]);
  // The equatorial chair turns its hydroxyl to one side or the other: two
  // mirror images at one energy. Which of them the four copies fall into
  // turns on the last digit of the arithmetic, so one JavaScript engine lists
  // one of them and another both. A conformer may share its energy only with
  // its mirror image; anything else is a copy of one minimum left unmerged.
  expect(tiesOtherThanMirrorImages(set.conformers)).toStrictEqual([]);
});

test('unminimised conformers are never merged, having no energy to compare', () => {
  const set = generateConformers(
    Molecule.fromSmiles('C1CCCCC1'),
    options({ maxConformers: 10, minimisation: 'none' }),
  );

  expect(set.conformers).toHaveLength(2);
});

type RankedConformer = KeptConformer & { relativeEnergy: number | null };

// The distinct relative energies of a set, lowest first.
function energyLevels(conformers: readonly RankedConformer[]): number[] {
  const energies = relativeEnergies(conformers);
  const levels: number[] = [];
  for (let index = 0; index < energies.length; index++) {
    const energy = energies[index] as number;
    if (!levels.includes(energy)) levels.push(energy);
  }
  return levels.toSorted((a, b) => a - b);
}

// Pairs of conformers, numbered from one, at one energy without being each
// other's mirror image.
function tiesOtherThanMirrorImages(
  conformers: readonly RankedConformer[],
): string[] {
  const energies = relativeEnergies(conformers);
  const shapes = minimisedShapes(conformers);
  const pairs: string[] = [];
  for (let first = 0; first < conformers.length; first++) {
    for (let second = first + 1; second < conformers.length; second++) {
      const shapeA = shapes[first];
      const shapeB = shapes[second];
      if (!shapeA || !shapeB || energies[first] !== energies[second]) continue;
      const mirrored = { ...shapeB, chirality: -shapeB.chirality };
      if (isSameShape(shapeA, shapeB) || !isSameShape(shapeA, mirrored)) {
        pairs.push(`${first + 1}-${second + 1}`);
      }
    }
  }
  return pairs;
}

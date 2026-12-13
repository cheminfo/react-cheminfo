import { Molecule } from 'openchemlib';

import type { ConformerOptions } from '../conformerOptions.ts';
import { DEFAULT_CONFORMER_OPTIONS } from '../conformerOptions.ts';

/**
 * Butane: anti and the two mirror-image gauche conformers.
 * @returns A new molecule.
 */
export function butane(): Molecule {
  return Molecule.fromSmiles('CCCC');
}

/**
 * The default options, with no time limit, and the given overrides.
 * @param overrides - The options a test sets.
 * @returns The options of the run.
 */
export function options(
  overrides: Partial<ConformerOptions>,
): ConformerOptions {
  // A budget nothing can spend. These runs are about what the generator and the
  // force field produce, never about the clock, and the ten seconds the
  // defaults carry is a race the machine wins or loses: a loaded runner returns
  // an empty set with `stoppedBy: 'timeout'` and no error, which reads as a
  // chemistry failure. The tests that are about the budget set their own.
  return {
    ...DEFAULT_CONFORMER_OPTIONS,
    timeoutSeconds: Number.POSITIVE_INFINITY,
    ...overrides,
  };
}

/**
 * Relative energies in kcal/mol, to three decimals, in list order.
 * @param conformers - The conformers of a set.
 * @returns Their relative energies; `NaN` for one without an energy.
 */
export function relativeEnergies(
  conformers: ReadonlyArray<{ relativeEnergy: number | null }>,
): number[] {
  const result: number[] = [];
  for (const { relativeEnergy } of conformers) {
    result.push(Math.round((relativeEnergy ?? Number.NaN) * 1000) / 1000);
  }
  return result;
}

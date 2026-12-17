/**
 * The switches of the 3D viewer's symmetry overlay — whether the elements of
 * the model's point group are drawn, and which of them — read here once, so a
 * stored record from before the overlay existed opens with it as it ships.
 */

import type { Molecule3DSettings } from './settings.ts';

/** The switches, in the order the options panel shows them. */
export const SYMMETRY_SWITCHES = [
  'showSymmetry',
  'symmetryAxes',
  'symmetryMirrors',
  'symmetryInversion',
  'symmetryImproper',
  'symmetryLabels',
] as const;

/** One of {@link SYMMETRY_SWITCHES}. */
export type SymmetrySwitch = (typeof SYMMETRY_SWITCHES)[number];

/**
 * The switches of the overlay, each repaired on its own.
 * @param settings - Whatever a site has, possibly read back from storage.
 * @param defaults - What a missing or wrong switch falls back to.
 * @returns Every switch.
 */
export function symmetrySwitches(
  settings: Partial<Molecule3DSettings>,
  defaults: Molecule3DSettings,
): Pick<Molecule3DSettings, SymmetrySwitch> {
  const switches = {} as Record<SymmetrySwitch, boolean>;
  for (const key of SYMMETRY_SWITCHES) {
    const value = settings[key];
    switches[key] = typeof value === 'boolean' ? value : defaults[key];
  }
  return switches;
}

/**
 * The settings of the overlay alone, so a change of them is told apart from a
 * change of the model under them.
 * @param settings - The settings in force.
 * @returns The switches and the tolerance.
 */
export function symmetrySettingsOf(
  settings: Molecule3DSettings,
): Pick<Molecule3DSettings, SymmetrySwitch | 'symmetryTolerance'> {
  return {
    ...symmetrySwitches(settings, settings),
    symmetryTolerance: settings.symmetryTolerance,
  };
}

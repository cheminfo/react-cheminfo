import { expect, test } from 'vitest';

import { writePreferencesToSearch } from '../../../share/core/preferences.ts';
import { createReactiveSystem } from '../../../state/core/__tests__/fakeSignals.ts';
import {
  linkedMolecule3DSettings,
  molecule3DSettingSignals,
  molecule3DSymmetrySignals,
} from '../linkedSettings.ts';
import {
  molecule3DSettingsParams,
  readMolecule3DSettings,
} from '../settingSignals.ts';
import { DEFAULT_MOLECULE_3D_SETTINGS } from '../settings.ts';
import { symmetrySettingsOf } from '../symmetrySettings.ts';

test('the symmetry signals start on the site’s defaults', () => {
  const { signal } = createReactiveSystem();
  const signals = molecule3DSymmetrySignals(signal, {
    ...DEFAULT_MOLECULE_3D_SETTINGS,
    showSymmetry: true,
  });

  expect(Object.keys(signals)).toStrictEqual([
    'showSymmetry',
    'symmetryAxes',
    'symmetryMirrors',
    'symmetryInversion',
    'symmetryImproper',
    'symmetryLabels',
    'symmetryTolerance',
  ]);
  expect(signals.showSymmetry.value).toBe(true);
  expect(signals.symmetryTolerance.value).toBe(0.1);
});

test('a site that links the overlay carries it, and a link opens on it', () => {
  const { signal } = createReactiveSystem();
  const signals = {
    ...molecule3DSettingSignals(signal),
    ...molecule3DSymmetrySignals(signal),
  };
  const linked = linkedMolecule3DSettings(signals);

  expect(linked.query()).toStrictEqual({});

  linked.apply({
    symmetry: '1',
    symmetryLabels: '0',
    symmetryTolerance: '0.25',
  });

  expect(signals.showSymmetry.value).toBe(true);
  expect(signals.symmetryLabels.value).toBe(false);
  expect(signals.symmetryTolerance.value).toBe(0.25);
  expect(linked.query()).toStrictEqual({
    symmetry: '1',
    symmetryLabels: '0',
    symmetryTolerance: '0.25',
  });
  expect(readMolecule3DSettings(signals)).toStrictEqual({
    ...DEFAULT_MOLECULE_3D_SETTINGS,
    showSymmetry: true,
    symmetryLabels: false,
    symmetryTolerance: 0.25,
  });
});

test('a tolerance a link cannot mean is brought back into range', () => {
  const { signal } = createReactiveSystem();
  const signals = molecule3DSymmetrySignals(signal);
  linkedMolecule3DSettings(signals).apply({ symmetryTolerance: '40' });

  expect(signals.symmetryTolerance.value).toBe(0.5);
});

test('a site that keeps no symmetry signal writes none of its parameters', () => {
  const { signal } = createReactiveSystem();
  const signals = molecule3DSettingSignals(signal);
  const params = molecule3DSettingsParams(signals);

  expect(Object.keys(params)).toStrictEqual([
    'representation',
    'sizeFactor',
    'bondSizeFactor',
    'surface',
    'surfaceAlpha',
    'probeRadius',
    'surfaceColoring',
    'surfaceColor',
  ]);
  expect(writePreferencesToSearch('', params)).toBe('');
});

test('the overlay’s own settings are told apart from the model’s', () => {
  expect(
    symmetrySettingsOf({
      ...DEFAULT_MOLECULE_3D_SETTINGS,
      representation: 'spacefill',
      symmetryImproper: true,
      symmetryTolerance: 0.2,
    }),
  ).toStrictEqual({
    showSymmetry: false,
    symmetryAxes: true,
    symmetryMirrors: true,
    symmetryInversion: true,
    symmetryImproper: true,
    symmetryLabels: true,
    symmetryTolerance: 0.2,
  });
});

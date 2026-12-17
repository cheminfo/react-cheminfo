import { expect, test } from 'vitest';

import {
  DEFAULT_MOLECULE_3D_SETTINGS,
  isRepresentationId,
  isSurfaceColoringId,
  normalizeMolecule3DSettings,
  representationSizes,
  resetMolecule3DSettings,
  sameMolecule3DSettings,
} from '../settings.ts';
import { resolveMolecule3DTools } from '../tools.ts';

test('nothing given is the default settings', () => {
  expect(normalizeMolecule3DSettings()).toStrictEqual(
    DEFAULT_MOLECULE_3D_SETTINGS,
  );
});

test('stored settings are repaired rather than dropped', () => {
  expect(
    normalizeMolecule3DSettings({
      representation: 'cartoon' as never,
      sizeFactor: 9,
      bondSizeFactor: 0,
      showSurface: true,
      surfaceAlpha: Number.NaN,
      probeRadius: 0.2,
      surfaceColoring: 'rainbow' as never,
      surfaceColor: 'red',
    }),
  ).toStrictEqual({
    representation: 'ball-and-stick',
    sizeFactor: 2,
    bondSizeFactor: 0.2,
    showSurface: true,
    surfaceAlpha: 0.5,
    probeRadius: 1,
    surfaceColoring: 'uniform',
    surfaceColor: '#94a3b8',
    partialBonds: 'auto',
    partialBondLengths: true,
    showSymmetry: false,
    symmetryAxes: true,
    symmetryMirrors: true,
    symmetryInversion: true,
    symmetryImproper: false,
    symmetryLabels: true,
    symmetryTolerance: 0.1,
  });
});

test('a valid surface colouring is kept', () => {
  expect(
    normalizeMolecule3DSettings({ surfaceColoring: 'polarity' })
      .surfaceColoring,
  ).toBe('polarity');
  expect(isSurfaceColoringId('element')).toBe(true);
  expect(isSurfaceColoringId('hydrophobicity')).toBe(false);
});

test('a valid representation is kept', () => {
  expect(
    normalizeMolecule3DSettings({ representation: 'stick' }),
  ).toStrictEqual({ ...DEFAULT_MOLECULE_3D_SETTINGS, representation: 'stick' });
  expect(isRepresentationId('spacefill')).toBe(true);
  expect(isRepresentationId('cartoon')).toBe(false);
});

test('tools not named stay on', () => {
  expect(resolveMolecule3DTools({ measure: false, spin: false })).toStrictEqual(
    {
      measure: false,
      options: true,
      spin: false,
      surface: true,
      symmetry: true,
      reset: true,
      export: true,
      fullscreen: true,
      help: true,
    },
  );
});

test('a reset returns to the defaults but leaves the surface toggle alone', () => {
  const changed = {
    representation: 'spacefill',
    sizeFactor: 1.6,
    bondSizeFactor: 0.6,
    showSurface: true,
    surfaceAlpha: 0.8,
    probeRadius: 2.2,
    surfaceColoring: 'polarity',
    surfaceColor: '#332288',
    partialBonds: 'on',
    partialBondLengths: false,
    showSymmetry: false,
    symmetryAxes: true,
    symmetryMirrors: true,
    symmetryInversion: true,
    symmetryImproper: false,
    symmetryLabels: true,
    symmetryTolerance: 0.1,
  } as const;

  expect(resetMolecule3DSettings(changed)).toStrictEqual({
    ...DEFAULT_MOLECULE_3D_SETTINGS,
    showSurface: true,
  });

  const siteDefaults = normalizeMolecule3DSettings({ sizeFactor: 0.6 });

  expect(resetMolecule3DSettings(changed, siteDefaults)).toStrictEqual({
    ...siteDefaults,
    showSurface: true,
  });
});

test('settings compare equal only when every field does', () => {
  const settings = DEFAULT_MOLECULE_3D_SETTINGS;

  expect(sameMolecule3DSettings(settings, { ...settings })).toBe(true);
  expect(
    sameMolecule3DSettings(settings, { ...settings, probeRadius: 1.5 }),
  ).toBe(false);
  expect(
    sameMolecule3DSettings(settings, { ...settings, bondSizeFactor: 0.5 }),
  ).toBe(false);
  expect(
    sameMolecule3DSettings(settings, { ...settings, surfaceColor: '#000000' }),
  ).toBe(false);
});

test('a stored partial bond mode is kept when valid, and repaired when not', () => {
  expect(
    normalizeMolecule3DSettings({ partialBonds: 'off' }).partialBonds,
  ).toBe('off');
  expect(
    normalizeMolecule3DSettings({
      partialBonds: 'dashed' as never,
      partialBondLengths: 'yes' as never,
    }),
  ).toStrictEqual(DEFAULT_MOLECULE_3D_SETTINGS);
});

test('settings drawing other partial bonds compare unequal', () => {
  const settings = DEFAULT_MOLECULE_3D_SETTINGS;

  expect(
    sameMolecule3DSettings(settings, { ...settings, partialBonds: 'off' }),
  ).toBe(false);
  expect(
    sameMolecule3DSettings(settings, {
      ...settings,
      partialBondLengths: false,
    }),
  ).toBe(false);
});

test('a picked representation is drawn at the site sizes if it opens on it, the family ones otherwise', () => {
  const sticks = {
    ...DEFAULT_MOLECULE_3D_SETTINGS,
    representation: 'stick',
    sizeFactor: 0.4,
  } as const;

  expect(representationSizes('stick', sticks)).toStrictEqual({
    sizeFactor: 0.4,
    bondSizeFactor: 1,
  });
  expect(representationSizes('ball-and-stick', sticks)).toStrictEqual({
    sizeFactor: 1,
    bondSizeFactor: 1,
  });
  expect(representationSizes('spacefill')).toStrictEqual({
    sizeFactor: 1,
    bondSizeFactor: 1,
  });
});

test('a reset leaves the symmetry toggle alone and returns its options', () => {
  const changed = {
    ...DEFAULT_MOLECULE_3D_SETTINGS,
    showSymmetry: true,
    symmetryAxes: false,
    symmetryImproper: true,
    symmetryLabels: false,
    symmetryTolerance: 0.3,
  };

  expect(resetMolecule3DSettings(changed)).toStrictEqual({
    ...DEFAULT_MOLECULE_3D_SETTINGS,
    showSymmetry: true,
  });
});

test('stored symmetry settings are repaired rather than dropped', () => {
  const repaired = normalizeMolecule3DSettings({
    showSymmetry: 'yes' as never,
    symmetryMirrors: false,
    symmetryLabels: 0 as never,
    symmetryTolerance: 3,
  });

  expect(repaired.showSymmetry).toBe(false);
  expect(repaired.symmetryMirrors).toBe(false);
  expect(repaired.symmetryLabels).toBe(true);
  expect(repaired.symmetryTolerance).toBe(0.5);
  expect(
    normalizeMolecule3DSettings({ symmetryTolerance: Number.NaN })
      .symmetryTolerance,
  ).toBe(0.1);
  expect(
    normalizeMolecule3DSettings({ symmetryTolerance: 0 }).symmetryTolerance,
  ).toBe(0.01);
});

test('settings reading the group at another tolerance compare unequal', () => {
  const settings = DEFAULT_MOLECULE_3D_SETTINGS;

  expect(
    sameMolecule3DSettings(settings, { ...settings, symmetryTolerance: 0.2 }),
  ).toBe(false);
  expect(
    sameMolecule3DSettings(settings, { ...settings, symmetryImproper: true }),
  ).toBe(false);
});

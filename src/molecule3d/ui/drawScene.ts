import type { Molecule3DFile } from '../core/file.ts';
import type { Measurement } from '../core/measurement.ts';
import { showsPartialBonds } from '../core/partialBondMode.ts';
import type { Molecule3DSettings } from '../core/settings.ts';
import { normalizeMolecule3DSettings } from '../core/settings.ts';

import type { Molecule3DViewer } from './viewer.ts';

/** The operations of the viewer a scene is drawn with. */
export type SceneViewer = Pick<
  Molecule3DViewer,
  | 'showMolecule'
  | 'hideMolecule'
  | 'showPartialBonds'
  | 'showSurface'
  | 'showSymmetry'
  | 'hideSymmetry'
  | 'showMeasurements'
  | 'resetCamera'
  | 'setCamera'
>;

/**
 * Draw the whole scene. `showMolecule` empties it, so the partial bonds, the
 * surface, the symmetry elements and the measurements are added after the
 * model, and the camera is framed last, around the elements too. Spacefill
 * draws no bonds, and so no partial ones either.
 * @param viewer - The viewer holding the canvas.
 * @param molfile - What to draw, or `null` to empty the scene.
 * @param settings - How to draw it.
 * @param measurements - What to draw over it.
 * @param frameCamera - How to frame the camera once everything is there:
 * `keep` glides to it along the current direction, `front` jumps to it looking
 * down -z, `none` leaves the camera alone.
 * @returns Nothing; resolves once the scene is complete.
 */
export async function drawScene(
  viewer: SceneViewer,
  molfile: Molecule3DFile | null,
  settings: Molecule3DSettings,
  measurements: readonly Measurement[],
  frameCamera: 'none' | 'keep' | 'front',
): Promise<void> {
  if (molfile === null) {
    await viewer.hideMolecule();
    return;
  }
  const safe = normalizeMolecule3DSettings(settings);
  await viewer.showMolecule(molfile, {
    representation: safe.representation,
    sizeFactor: safe.sizeFactor,
    bondSizeFactor: safe.bondSizeFactor,
  });
  if (
    safe.representation !== 'spacefill' &&
    showsPartialBonds(safe.partialBonds, molfile.format)
  ) {
    await viewer.showPartialBonds({
      representation: safe.representation,
      sizeFactor: safe.sizeFactor,
      bondSizeFactor: safe.bondSizeFactor,
      lengths: safe.partialBondLengths,
    });
  }
  if (safe.showSurface) {
    await viewer.showSurface({
      alpha: safe.surfaceAlpha,
      probeRadius: safe.probeRadius,
      coloring: safe.surfaceColoring,
      color: safe.surfaceColor,
    });
  }
  if (safe.showSymmetry) await drawSymmetry(viewer, safe);
  await viewer.showMeasurements(measurements);
  if (frameCamera === 'keep') await viewer.resetCamera();
  if (frameCamera === 'front') await viewer.resetCamera(0, true);
}

/**
 * Draw the symmetry elements the settings ask for, or take them away.
 * @param viewer - The viewer holding the canvas.
 * @param settings - How to draw them.
 * @returns Nothing; resolves once the canvas shows them as asked.
 */
export async function drawSymmetry(
  viewer: Pick<SceneViewer, 'showSymmetry' | 'hideSymmetry'>,
  settings: Molecule3DSettings,
): Promise<void> {
  if (!settings.showSymmetry) {
    await viewer.hideSymmetry();
    return;
  }
  await viewer.showSymmetry({
    axes: settings.symmetryAxes,
    mirrors: settings.symmetryMirrors,
    inversion: settings.symmetryInversion,
    improper: settings.symmetryImproper,
    labels: settings.symmetryLabels,
    tolerance: settings.symmetryTolerance,
  });
}

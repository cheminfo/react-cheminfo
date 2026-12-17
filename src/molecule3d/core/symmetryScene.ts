/**
 * What the symmetry overlay of the 3D viewer draws, worked out without molstar:
 * the point group of the atoms on screen at the tolerance asked for, and the
 * elements of that group placed about their centroid, where the molecule is.
 */

import type {
  SymmetryDrawing,
  ViewerAtom,
} from '../../crystal3d/core/types.ts';
import type { Vec3 } from '../../crystal3d/core/vec3.ts';
import { addVectors, subtractVectors } from '../../crystal3d/core/vec3.ts';
import type { DetectionResult } from '../../pointGroups/core/detect.ts';
import { detectPointGroup } from '../../pointGroups/core/detect.ts';
import type { ElementLayers } from '../../pointGroups/core/elements.ts';
import {
  atomicExtent,
  linearElements,
  moleculeElements,
} from '../../pointGroups/core/elements.ts';
import { operationNames } from '../../pointGroups/core/operationNames.ts';

import type { Molecule3DSettings } from './settings.ts';

/**
 * The most atoms the overlay searches. A point group belongs to a small
 * molecule: past a few hundred atoms the search costs more than any answer is
 * worth, and a protein has none to give.
 */
export const MAX_SYMMETRY_ATOMS = 200;

/** What the overlay found, as the corner of the viewer reports it. */
export interface SymmetryReport {
  /**
   * The `PointGroup.id` of the atoms, or `null` when they were not searched —
   * too few or too many of them — or the search could not name a group.
   */
  readonly group: string | null;
  /**
   * Whether the operations found form a group at this tolerance. `false`
   * means the tolerance is too loose for this model, and the group a guess.
   */
  readonly closed: boolean;
  /** The tolerance the group was read at, ångström. */
  readonly tolerance: number;
  /** The atoms on screen, for a page that studies them further. */
  readonly atoms: readonly ViewerAtom[];
}

/** The group of a set of atoms, and its elements placed over them. */
export interface MoleculeSymmetry {
  /** What the detector found. */
  readonly detection: DetectionResult;
  /** The elements, about the centroid of the atoms, in their own frame. */
  readonly layers: ElementLayers;
}

/**
 * The point group of the atoms, and its elements where the atoms are.
 * @param atoms - The atoms on screen, Cartesian ångström.
 * @param tolerance - How far an atom may land from the atom it maps onto,
 *   2 Å from the centre.
 * @returns The group and its elements, or `null` for fewer than two atoms or
 *   more than {@link MAX_SYMMETRY_ATOMS}.
 */
export function moleculeSymmetry(
  atoms: readonly ViewerAtom[],
  tolerance: number,
): MoleculeSymmetry | null {
  if (atoms.length < 2 || atoms.length > MAX_SYMMETRY_ATOMS) return null;
  const positions = new Array<Vec3>(atoms.length);
  const elements = new Array<string>(atoms.length);
  for (let index = 0; index < atoms.length; index++) {
    const atom = atoms[index] as ViewerAtom;
    positions[index] = atom.position;
    elements[index] = atom.element;
  }
  const detection = detectPointGroup(positions, elements, tolerance);
  const centre = centroid(positions);
  const centred = new Array<Vec3>(positions.length);
  for (let index = 0; index < positions.length; index++) {
    centred[index] = subtractVectors(positions[index] as Vec3, centre);
  }
  const extent = atomicExtent(centred);
  const layers = Number.isFinite(detection.order)
    ? moleculeElements(
        detection.operations,
        operationNames(detection.operations),
        extent,
      )
    : linearElements(
        detection.principalAxis ?? Z_AXIS,
        detection.group === 'Dinfh',
        extent,
      );
  return { detection, layers: shiftedLayers(layers, centre) };
}

/**
 * The elements of the layers the settings switch on.
 * @param layers - Every element of the group.
 * @param settings - The switches of the overlay.
 * @returns The drawings, axes first, then mirrors, inversion and improper axes.
 */
export function shownDrawings(
  layers: ElementLayers,
  settings: Pick<
    Molecule3DSettings,
    | 'symmetryAxes'
    | 'symmetryMirrors'
    | 'symmetryInversion'
    | 'symmetryImproper'
  >,
): SymmetryDrawing[] {
  const drawings: SymmetryDrawing[] = [];
  if (settings.symmetryAxes) drawings.push(...layers.axes);
  if (settings.symmetryMirrors) drawings.push(...layers.mirrors);
  if (settings.symmetryInversion) drawings.push(...layers.inversion);
  if (settings.symmetryImproper) drawings.push(...layers.improper);
  return drawings;
}

/** Where a linear molecule's axis falls back to when it has a single atom. */
const Z_AXIS: Vec3 = [0, 0, 1];

/**
 * The mean of the positions, every atom weighing the same, as the detector
 * centres them.
 * @param positions - At least one position.
 * @returns The centroid.
 */
function centroid(positions: readonly Vec3[]): Vec3 {
  let x = 0;
  let y = 0;
  let z = 0;
  for (let index = 0; index < positions.length; index++) {
    const [px, py, pz] = positions[index] as Vec3;
    x += px;
    y += py;
    z += pz;
  }
  const count = positions.length;
  return [x / count, y / count, z / count];
}

/**
 * The layers moved by `centre`: the detector works about the origin, and the
 * model is drawn where its file put it.
 * @param layers - The elements about the origin.
 * @param centre - The centroid of the atoms.
 * @returns The elements about the centroid.
 */
function shiftedLayers(layers: ElementLayers, centre: Vec3): ElementLayers {
  return {
    axes: shifted(layers.axes, centre),
    mirrors: shifted(layers.mirrors, centre),
    inversion: shifted(layers.inversion, centre),
    improper: shifted(layers.improper, centre),
  };
}

/**
 * Drawings moved by `centre`, outline included.
 * @param drawings - About the origin.
 * @param centre - What to add to every point.
 * @returns The moved drawings.
 */
function shifted(
  drawings: readonly SymmetryDrawing[],
  centre: Vec3,
): SymmetryDrawing[] {
  const moved = new Array<SymmetryDrawing>(drawings.length);
  for (let index = 0; index < drawings.length; index++) {
    const drawing = drawings[index] as SymmetryDrawing;
    const point = addVectors(drawing.point, centre);
    if (
      (drawing.kind === 'mirror' || drawing.kind === 'glide') &&
      drawing.outline !== undefined
    ) {
      const outline = new Array<Vec3>(drawing.outline.length);
      for (let corner = 0; corner < outline.length; corner++) {
        outline[corner] = addVectors(drawing.outline[corner] as Vec3, centre);
      }
      moved[index] = { ...drawing, point, outline };
    } else {
      moved[index] = { ...drawing, point };
    }
  }
  return moved;
}

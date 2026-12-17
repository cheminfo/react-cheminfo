import { assert, expect, test } from 'vitest';

import type { SymmetryDrawing } from '../../../crystal3d/core/types.ts';
import type { DetectionResult } from '../detect.ts';
import { centreAtoms, detectPointGroup, isLinear } from '../detect.ts';
import type { ElementLayers } from '../elements.ts';
import { atomicExtent, linearElements, moleculeElements } from '../elements.ts';
import { operationsOf } from '../groups.ts';
import { operationNames } from '../operationNames.ts';
import { finitePointGroups } from '../pointGroupTable.ts';

import type { MoleculeAtom } from './molecules.ts';
import {
  BENZENE,
  CARBON_DIOXIDE,
  METHANE,
  WATER,
  elementsOf,
  positionsOf,
} from './molecules.ts';

/** One molecule, read the way a viewer reads it before drawing its elements. */
interface Analysis {
  /** How far the furthest atom sits from the centroid, ångström. */
  readonly extent: number;
  readonly detection: DetectionResult;
  readonly layers: ElementLayers;
}

test('the furthest atom sets the reach', () => {
  expect(atomicExtent([[3, 4, 0]])).toBe(5);
  expect(
    atomicExtent([
      [1, 0, 0],
      [0, 0, -2],
    ]),
  ).toBe(2);
  expect(atomicExtent([])).toBe(0);
});

test('the two planes of water are told apart by name, not by symbol', () => {
  const { layers } = analyse(WATER);

  expect(labelsOf(layers.axes)).toStrictEqual(['C2']);
  expect(labelsOf(layers.mirrors)).toStrictEqual(['σv(yz)', 'σv(xz)']);
  expect(layers.inversion).toStrictEqual([]);
  expect(layers.improper).toStrictEqual([]);
});

test('one axis carries one rod, at the highest order found on it', () => {
  const { layers } = analyse(BENZENE);

  expect(layers.axes).toHaveLength(7);
  expect(labelsOf(layers.axes)).toContain('C6');
  expect(layers.mirrors).toHaveLength(7);
  expect(labelsOf(layers.inversion)).toStrictEqual(['i']);
  // One improper axis: the rod, and the plane it reflects in.
  expect(labelsOf(layers.improper)).toStrictEqual(['S6', '']);
});

test('an improper axis is named where it sits', () => {
  const named: string[] = [];
  for (const drawing of analyse(METHANE).layers.improper) {
    if (drawing.label !== '') named.push(drawing.label);
  }

  expect(named).toStrictEqual(['S4(x)', 'S4(y)', 'S4(z)']);
});

test('a linear molecule with a centre carries the axis, the plane and it', () => {
  const layers = linearElements([0, 0, 1], true, 1.16);

  expect(labelsOf(layers.axes)).toStrictEqual(['C∞']);
  expect(labelsOf(layers.mirrors)).toStrictEqual(['σh']);
  expect(labelsOf(layers.inversion)).toStrictEqual(['i']);
  expect(layers.improper).toStrictEqual([]);
  expect(layers.axes[0]?.id).toBe('axis:linear');
});

test('a linear molecule without one carries the axis alone', () => {
  const layers = linearElements([0, 0, 1], false, 1.16);

  expect(labelsOf(layers.axes)).toStrictEqual(['C∞']);
  expect(layers.mirrors).toStrictEqual([]);
  expect(layers.inversion).toStrictEqual([]);
  expect(layers.improper).toStrictEqual([]);
});

test('carbon dioxide is drawn from the linear elements, not from a list', () => {
  const analysis = analyse(CARBON_DIOXIDE);

  expect(analysis.detection.operations).toStrictEqual([]);
  expect(idsOf(drawingsOf(analysis.layers))).toStrictEqual([
    'axis:linear',
    'plane:linear-h',
    'inversion',
  ]);
});

test('every drawing of every finite group has an id of its own', () => {
  let checked = 0;
  for (const group of finitePointGroups()) {
    const operations = operationsOf(group.id);
    const all = drawingsOf(
      moleculeElements(operations, operationNames(operations), 2),
    );
    const ids = idsOf(all);

    expect([group.id, new Set(ids).size]).toStrictEqual([group.id, ids.length]);

    checked++;
  }

  expect(checked).toBe(51);
});

test('a rod reaches past the atoms it is drawn through', () => {
  const analysis = analyse(BENZENE);

  expect(analysis.extent).toBeCloseTo(1.397 + 1.084, 10);

  let rod: SymmetryDrawing | undefined;
  for (const drawing of analysis.layers.axes) {
    if (drawing.label === 'C6') rod = drawing;
  }
  assert(rod?.kind === 'rotation', 'benzene has no C6 rod');

  expect(rod.length).toBeGreaterThan(2 * analysis.extent);
  expect(rod.order).toBe(6);
  expect(rod.point).toStrictEqual([0, 0, 0]);
});

/**
 * A molecule's group and the elements a viewer draws for it, about its centroid.
 * @param atoms - The molecule.
 * @returns The reach of its atoms, what the detector found, and the layers.
 */
function analyse(atoms: readonly MoleculeAtom[]): Analysis {
  const positions = positionsOf(atoms);
  const elements = elementsOf(atoms);
  const centred = centreAtoms(positions, elements);
  const extent = atomicExtent(positionsOf(centred));
  const detection = detectPointGroup(positions, elements);
  const layers = isLinear(centred)
    ? linearElements(
        detection.principalAxis ?? [0, 0, 1],
        detection.group === 'Dinfh',
        extent,
      )
    : moleculeElements(
        detection.operations,
        operationNames(detection.operations),
        extent,
      );
  return { extent, detection, layers };
}

/**
 * Every drawing of every layer, in the order the scene receives them.
 * @param layers - The four layers.
 * @returns The drawings of the axes, the mirrors, the centre and the improper axes.
 */
function drawingsOf(layers: ElementLayers): SymmetryDrawing[] {
  return [
    ...layers.axes,
    ...layers.mirrors,
    ...layers.inversion,
    ...layers.improper,
  ];
}

/**
 * What the pointer reads on each drawing.
 * @param drawings - The drawings.
 * @returns One label per drawing, in order.
 */
function labelsOf(drawings: readonly SymmetryDrawing[]): string[] {
  const labels = new Array<string>(drawings.length);
  for (let index = 0; index < drawings.length; index++) {
    labels[index] = (drawings[index] as SymmetryDrawing).label;
  }
  return labels;
}

/**
 * The id each drawing is kept under.
 * @param drawings - The drawings.
 * @returns One id per drawing, in order.
 */
function idsOf(drawings: readonly SymmetryDrawing[]): string[] {
  const ids = new Array<string>(drawings.length);
  for (let index = 0; index < drawings.length; index++) {
    ids[index] = (drawings[index] as SymmetryDrawing).id;
  }
  return ids;
}

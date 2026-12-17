/**
 * The symmetry elements drawn over the model: a node of the state tree hanging
 * off the structure, as the partial bonds do.
 *
 * Hanging there, it is worked out again from the structure each time the
 * structure changes — another frame of a trajectory included — and it goes
 * with the molecule when that is replaced. What it found stays on the node,
 * where {@link watchSymmetryReport} reads it for the corner of the viewer.
 */

import type { Structure } from 'molstar/lib/mol-model/structure.js';
import type { PluginContext } from 'molstar/lib/mol-plugin/context.js';
import { PluginStateObject } from 'molstar/lib/mol-plugin-state/objects.js';
import { StateTransformer } from 'molstar/lib/mol-state/index.js';
import { Task } from 'molstar/lib/mol-task/index.js';
import { ParamDefinition as PD } from 'molstar/lib/mol-util/param-definition.js';

import { elementGroups } from '../../crystal3d/core/elementDrawing.ts';
import type { ViewerAtom } from '../../crystal3d/core/types.ts';
import { DEFAULT_TOLERANCE } from '../../pointGroups/core/detect.ts';
import type {
  MoleculeSymmetry,
  SymmetryReport,
} from '../core/symmetryScene.ts';
import { moleculeSymmetry, shownDrawings } from '../core/symmetryScene.ts';

import { MOLECULE_STRUCTURE_REF } from './renderMolecule.ts';
import { structureGeometry } from './structureGeometry.ts';
import type {
  SymmetryShapeProps,
  SymmetryShapeScene,
} from './symmetryShapes.ts';
import {
  SYMMETRY_SHAPE_PROPS,
  createSymmetryRepresentation,
} from './symmetryShapes.ts';
import type { SymmetryStyle } from './viewerTypes.ts';

/** The symmetry node, replaced in place whenever the style changes. */
const SYMMETRY_REF = 'molecule3d-symmetry';

/**
 * Draw the symmetry elements of the molecule on screen, or restyle them.
 * @param plugin - The molstar context.
 * @param style - See {@link SymmetryStyle}.
 * @returns Nothing; resolves once they are on screen.
 */
export async function renderSymmetry(
  plugin: PluginContext,
  style: SymmetryStyle = {},
): Promise<void> {
  if (!plugin.state.data.cells.has(MOLECULE_STRUCTURE_REF)) return;
  const {
    axes = true,
    mirrors = true,
    inversion = true,
    improper = false,
    labels = true,
    tolerance = DEFAULT_TOLERANCE,
  } = style;
  await plugin
    .build()
    .to(MOLECULE_STRUCTURE_REF)
    .applyOrUpdate(SYMMETRY_REF, Symmetry3D, {
      axes,
      mirrors,
      inversion,
      improper,
      labels,
      tolerance,
    })
    .commit();
}

/**
 * Take the symmetry elements away, leaving the model in place.
 * @param plugin - The molstar context.
 * @returns Nothing; resolves once they are gone.
 */
export async function clearSymmetry(plugin: PluginContext): Promise<void> {
  if (!plugin.state.data.cells.has(SYMMETRY_REF)) return;
  await plugin.build().delete(SYMMETRY_REF).commit();
}

/**
 * Follow what the symmetry node found: its group, at what tolerance, and
 * whether it closes.
 * @param plugin - The molstar context.
 * @param listener - Called with the report each time the node is drawn or
 *   redrawn, and with `null` once it is taken away.
 * @returns A function that stops calling the listener.
 */
export function watchSymmetryReport(
  plugin: PluginContext,
  listener: (report: SymmetryReport | null) => void,
): () => void {
  const { events, cells } = plugin.state.data;
  const report = (object: unknown) => {
    const data = (object as { data?: { sourceData?: unknown } }).data;
    const found = data?.sourceData as SymmetryData | undefined;
    listener(found?.report ?? null);
  };
  const subscriptions = [
    events.object.created.subscribe((event) => {
      if (event.ref === SYMMETRY_REF) report(event.obj);
    }),
    events.object.updated.subscribe((event) => {
      if (event.ref === SYMMETRY_REF) report(event.obj);
    }),
    events.object.removed.subscribe((event) => {
      if (event.ref === SYMMETRY_REF) listener(null);
    }),
  ];
  const cell = cells.get(SYMMETRY_REF);
  if (cell?.obj !== undefined) report(cell.obj);
  return () => {
    for (const subscription of subscriptions) subscription.unsubscribe();
  };
}

/** What the node keeps: the structure it read, and what it found there. */
interface SymmetryData extends SymmetryShapeScene {
  readonly structure: Structure;
  readonly symmetry: MoleculeSymmetry | null;
  readonly report: SymmetryReport;
}

const createTransformer = StateTransformer.builderFactory('react-cheminfo');

// Lowercased: molstar's parameter definitions are factories, not constructors.
const { Boolean: booleanParam, Numeric: numericParam } = PD;

const SymmetryParams = {
  axes: booleanParam(true),
  mirrors: booleanParam(true),
  inversion: booleanParam(true),
  improper: booleanParam(false),
  labels: booleanParam(true),
  tolerance: numericParam(DEFAULT_TOLERANCE, {
    min: 0.001,
    max: 1,
    step: 0.001,
  }),
};

type SymmetryParamValues = PD.Values<typeof SymmetryParams>;

/** The structure's symmetry elements, as a representation of their own. */
const Symmetry3D = createTransformer({
  name: 'molecule3d-symmetry-3d',
  display: 'Symmetry elements',
  from: PluginStateObject.Molecule.Structure,
  to: PluginStateObject.Shape.Representation3D,
  params: SymmetryParams,
})({
  canAutoUpdate() {
    return true;
  },
  apply({ a, params }, plugin: PluginContext) {
    return Task.create('Symmetry elements', async (runtime) => {
      const data = symmetryData(a.data, params);
      const repr = createSymmetryRepresentation({
        webgl: plugin.canvas3d?.webgl,
        ...plugin.representation.structure.themes,
      });
      await repr.createOrUpdate(reprProps(params), data).runInContext(runtime);
      return new PluginStateObject.Shape.Representation3D(
        { repr, sourceData: data },
        { label: 'Symmetry elements' },
      );
    });
  },
  update({ a, b, oldParams, newParams }) {
    return Task.create('Symmetry elements', async (runtime) => {
      const previous = b.data.sourceData as SymmetryData;
      // A switch changes what is drawn, not what the atoms are: the search,
      // which is the slow part, is only run again for another frame or
      // another tolerance.
      const known =
        previous.structure === a.data &&
        oldParams.tolerance === newParams.tolerance
          ? previous
          : undefined;
      const data = symmetryData(a.data, newParams, known);
      await b.data.repr
        .createOrUpdate(reprProps(newParams), data)
        .runInContext(runtime);
      b.data.sourceData = data;
      return StateTransformer.UpdateResult.Updated;
    });
  },
});

/**
 * What the node draws and reports for a structure.
 * @param structure - The structure on screen.
 * @param params - The switches and the tolerance.
 * @param known - What an earlier draw found on the same atoms at the same
 *   tolerance, reused rather than searched again.
 * @returns The elements to draw, and the report.
 */
function symmetryData(
  structure: Structure,
  params: SymmetryParamValues,
  known?: SymmetryData,
): SymmetryData {
  const atoms = known?.report.atoms ?? structureAtoms(structure);
  const symmetry =
    known === undefined ? searched(atoms, params.tolerance) : known.symmetry;
  const drawings =
    symmetry === null
      ? []
      : shownDrawings(symmetry.layers, {
          symmetryAxes: params.axes,
          symmetryMirrors: params.mirrors,
          symmetryInversion: params.inversion,
          symmetryImproper: params.improper,
        });
  return {
    structure,
    symmetry,
    groups: elementGroups(drawings),
    report: {
      group: symmetry?.detection.group ?? null,
      closed: symmetry?.detection.closed ?? true,
      tolerance: params.tolerance,
      atoms,
    },
  };
}

/**
 * The group of the atoms, or `null` when the search cannot name one. The
 * elements are drawn over a model, never instead of it: a structure they
 * cannot be read off stays on screen, and the corner says why nothing is drawn.
 * @param atoms - The atoms on screen.
 * @param tolerance - The tolerance asked for, ångström.
 * @returns What the search found.
 */
function searched(
  atoms: readonly ViewerAtom[],
  tolerance: number,
): MoleculeSymmetry | null {
  try {
    return moleculeSymmetry(atoms, tolerance);
  } catch {
    return null;
  }
}

/**
 * The atoms of the structure, at the frame on screen, their symbols written as
 * a file writes them.
 * @param structure - The structure on screen.
 * @returns One atom per atom of the structure.
 */
function structureAtoms(structure: Structure): ViewerAtom[] {
  const { elements, coordinates } = structureGeometry(structure);
  const atoms = new Array<ViewerAtom>(elements.length);
  for (let index = 0; index < elements.length; index++) {
    const symbol = elements[index] ?? '';
    atoms[index] = {
      element: symbol.charAt(0).toUpperCase() + symbol.slice(1).toLowerCase(),
      position: [
        coordinates[index * 3] ?? 0,
        coordinates[index * 3 + 1] ?? 0,
        coordinates[index * 3 + 2] ?? 0,
      ],
    };
  }
  return atoms;
}

/**
 * The props of a draw: the names drawn only when asked for.
 * @param params - The switches.
 * @returns The props.
 */
function reprProps(params: SymmetryParamValues): Partial<SymmetryShapeProps> {
  return {
    ...SYMMETRY_SHAPE_PROPS,
    visuals: params.labels ? ['faces', 'lines', 'names'] : ['faces', 'lines'],
  };
}

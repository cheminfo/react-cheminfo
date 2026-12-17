/**
 * The symmetry elements over the model, as molstar draws them: the planes
 * nearly transparent, the axes, rims and centre solid, and the names on pale
 * cards. They are the crystal viewer's three layers, built from the same shapes,
 * because a stack of mirror planes drawn at one opacity hides the molecule
 * inside it.
 */

import { MeshBuilder } from 'molstar/lib/mol-geo/geometry/mesh/mesh-builder.js';
import { Mesh } from 'molstar/lib/mol-geo/geometry/mesh/mesh.js';
import { TextBuilder } from 'molstar/lib/mol-geo/geometry/text/text-builder.js';
import { Text } from 'molstar/lib/mol-geo/geometry/text/text.js';
import { Shape } from 'molstar/lib/mol-model/shape.js';
import type { RepresentationContext } from 'molstar/lib/mol-repr/representation.js';
import { Representation } from 'molstar/lib/mol-repr/representation.js';
import type { ShapeGetter } from 'molstar/lib/mol-repr/shape/representation.js';
// Lowercased on import: it is a factory, not a constructor.
import { ShapeRepresentation as createShapeRepresentation } from 'molstar/lib/mol-repr/shape/representation.js';
import { Color } from 'molstar/lib/mol-util/color/color.js';
import { MarkerAction } from 'molstar/lib/mol-util/marker-action.js';
import { ParamDefinition as PD } from 'molstar/lib/mol-util/param-definition.js';

import type { ElementGroup } from '../../crystal3d/core/elementDrawing.ts';
import {
  LABEL_CARD_COLOUR,
  LABEL_COLOUR,
} from '../../crystal3d/core/palette.ts';
import type { MeshPrimitive } from '../../crystal3d/core/primitives.ts';
import { addMeshPrimitive } from '../../crystal3d/viewer/meshPrimitives.ts';

/** The elements to draw: one group per element, as `elementGroups` makes them. */
export interface SymmetryShapeScene {
  /** The elements, each with its shapes, its colour and its name. */
  readonly groups: readonly ElementGroup[];
}

// Lowercased: molstar's parameter definitions are factories, not constructors.
const { MultiSelect: multiSelectParam, Numeric: numericParam } = PD;

/** How the elements are drawn. */
export const SymmetryShapeParams = {
  ...Mesh.Params,
  ...Text.Params,
  /** Opacity of a plane: the model is read through every plane that cuts it. */
  faceAlpha: numericParam(0.1, { min: 0, max: 1, step: 0.01 }),
  /** Opacity of the axes, the rims of the planes and the centre. */
  lineAlpha: numericParam(0.9, { min: 0, max: 1, step: 0.01 }),
  visuals: multiSelectParam(
    ['faces', 'lines', 'names'],
    [
      ['faces', 'Planes'],
      ['lines', 'Axes'],
      ['names', 'Names'],
    ],
  ),
};

/** Values of {@link SymmetryShapeParams}. */
export type SymmetryShapeProps = PD.Values<typeof SymmetryShapeParams>;

/**
 * What every draw is given besides the visuals: lit flat, both faces drawn, and
 * the names written on the crystal viewer's cards.
 */
export const SYMMETRY_SHAPE_PROPS: Partial<SymmetryShapeProps> = {
  // A face seen edge-on would otherwise darken to nothing.
  ignoreLight: true,
  doubleSided: true,
  attachment: 'middle-center',
  background: true,
  backgroundMargin: 0.25,
  backgroundColor: Color.fromHexStyle(LABEL_CARD_COLOUR),
  backgroundOpacity: 0.85,
  fontWeight: 'bold',
};

/**
 * The representation drawing the planes, the solid shapes and the names.
 * @param context - molstar's representation context.
 * @returns The representation; `createOrUpdate` it with a
 *   {@link SymmetryShapeScene}.
 */
export function createSymmetryRepresentation(
  context: RepresentationContext,
): Representation<SymmetryShapeScene, typeof SymmetryShapeParams> {
  return Representation.createMulti(
    'Symmetry elements',
    context,
    () => SymmetryShapeParams,
    Representation.StateBuilder,
    {
      faces: () =>
        createShapeRepresentation(facesShape, Mesh.Utils, {
          modifyProps: (props) =>
            props.faceAlpha === undefined
              ? props
              : { ...props, alpha: props.faceAlpha },
        }),
      lines: () =>
        createShapeRepresentation(linesShape, Mesh.Utils, {
          modifyProps: (props) =>
            props.lineAlpha === undefined
              ? props
              : { ...props, alpha: props.lineAlpha },
        }),
      names: () =>
        createShapeRepresentation(namesShape, Text.Utils, {
          modifyState: (state) => ({
            ...state,
            markerActions: MarkerAction.None,
          }),
        }),
    },
  );
}

const facesShape: ShapeGetter<
  SymmetryShapeScene,
  Mesh,
  typeof SymmetryShapeParams
> = (_context, scene, _props, shape) =>
  meshShape('Symmetry planes', scene, true, shape);

const linesShape: ShapeGetter<
  SymmetryShapeScene,
  Mesh,
  typeof SymmetryShapeParams
> = (_context, scene, _props, shape) =>
  meshShape('Symmetry elements', scene, false, shape);

const namesShape: ShapeGetter<
  SymmetryShapeScene,
  Text,
  typeof SymmetryShapeParams
> = (_context, scene, props, shape) => {
  const builder = TextBuilder.create(props, 64, 32, shape?.geometry);
  const inks: Color[] = [];
  const texts: string[] = [];
  const { groups } = scene;
  for (let index = 0; index < groups.length; index++) {
    const group = groups[index] as ElementGroup;
    // Each name in the colour of what it names: the only way a reader pairs
    // the two when six of them cross at the centre.
    const ink = Color.fromHexStyle(group.colour);
    for (const item of group.labels) {
      const [x, y, z] = item.position;
      builder.add(item.text, x, y, z, item.size, item.size, texts.length);
      inks.push(ink);
      texts.push(item.text);
    }
  }
  return Shape.create(
    'Symmetry element names',
    scene,
    builder.getText(),
    (group) => inks[group] ?? FALLBACK_INK,
    () => 1,
    (group) => texts[group] ?? '',
    undefined,
    texts.length,
  );
};

/**
 * One mesh with one group per element, holding either the flat shapes — the
 * planes — or every other one.
 * @param name - What the mesh is called in a picking label.
 * @param scene - The elements.
 * @param flat - Whether the planes are wanted, rather than the solid shapes.
 * @param previous - The shape drawn before, whose buffers are reused.
 * @returns The shape.
 */
function meshShape(
  name: string,
  scene: SymmetryShapeScene,
  flat: boolean,
  previous: Shape<Mesh> | undefined,
): Shape<Mesh> {
  const state = MeshBuilder.createState(4096, 2048, previous?.geometry);
  const { groups } = scene;
  for (let index = 0; index < groups.length; index++) {
    const group = groups[index] as ElementGroup;
    state.currentGroup = index;
    for (const primitive of group.primitives) {
      if (isFlat(primitive) === flat) addMeshPrimitive(state, primitive);
    }
  }
  const mesh = MeshBuilder.getMesh(state);
  Mesh.computeNormals(mesh);
  return Shape.create(
    name,
    scene,
    mesh,
    (group) => colourOf(groups[group]),
    () => 1,
    (group) => groups[group]?.label ?? name,
    undefined,
    groups.length,
  );
}

/**
 * Whether a shape is a plane's face rather than a rod, a rim or a ball.
 * @param primitive - The shape.
 * @returns True for a face or a plate.
 */
function isFlat(primitive: MeshPrimitive): boolean {
  return primitive.shape === 'face' || primitive.shape === 'plate';
}

/**
 * The colour an element is drawn in.
 * @param group - The element, if there is one at that index.
 * @returns Its colour.
 */
function colourOf(group: ElementGroup | undefined): Color {
  return group === undefined ? FALLBACK_INK : Color.fromHexStyle(group.colour);
}

const FALLBACK_INK = Color.fromHexStyle(LABEL_COLOUR);

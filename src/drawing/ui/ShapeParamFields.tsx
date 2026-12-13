/**
 * The fields of the values the shapes selected are made of — a star's points
 * and inner radius, an arrow's shaft and head — shown when every one of them
 * is the same shape of the catalogue. A field shows what is drawn: a value
 * that follows another, and one held within its box, read as they are drawn.
 */

import { FormGroup } from '@blueprintjs/core';
import type { ReactElement } from 'react';

import { useChromeT } from '../../i18n/ui/useT.ts';
import type {
  DrawGraphic,
  DrawShapeGraphic,
  GraphicPatch,
} from '../core/graphics.ts';
import type { ShapeDefinition, ShapeParam } from '../core/shapeCatalog.ts';
import { SHAPES } from '../core/shapeCatalog.ts';
import { resolveShapeValues, shapeParamsWith } from '../core/shapeParams.ts';
import type { Patching } from '../core/shared.ts';

import { SharedNumberInput } from './MixedFields.tsx';
import { shapeParamLabel } from './shapeNames.ts';

/** What {@link ShapeParamFields} needs. */
export interface ShapeParamFieldsProps {
  /** The graphics selected. */
  graphics: readonly DrawGraphic[];
  /** Called with the change every graphic takes, worked out from each. */
  onChange: (patch: Patching<GraphicPatch, DrawGraphic>) => void;
}

/**
 * One field per value of the shape selected: a count as a whole number, a
 * ratio or a coordinate in percent. Shapes that differ on a value show
 * "Mixed", and what is typed is given to all of them.
 * @param props - See {@link ShapeParamFieldsProps}.
 * @returns The fields; nothing unless every graphic is the same shape.
 */
export function ShapeParamFields(
  props: ShapeParamFieldsProps,
): ReactElement | null {
  const { graphics, onChange } = props;
  const t = useChromeT();
  const shapes = sameShapes(graphics);
  const first = shapes?.[0];
  if (!shapes || !first) return null;
  const definition: ShapeDefinition = SHAPES[first.shape];
  return (
    <>
      {definition.params.map((param) => {
        const label = shapeParamLabel(t, param.name);
        const percent = param.kind !== 'count';
        return (
          <FormGroup
            key={param.name}
            label={label}
            labelInfo={percent ? '%' : undefined}
          >
            <SharedNumberInput
              size="small"
              ariaLabel={label}
              objects={shapes}
              read={(graphic) => fieldValue(definition, param, graphic)}
              integer
              min={percent ? Math.round(param.min * 100) : param.min}
              max={percent ? Math.round(param.max * 100) : param.max}
              step={percent ? 5 : 1}
              onChange={(typed) => {
                const value = percent ? typed / 100 : typed;
                onChange((graphic) =>
                  graphic.kind === 'shape'
                    ? {
                        params: shapeParamsWith(graphic, {
                          [param.name]: value,
                        }),
                      }
                    : {},
                );
              }}
            />
          </FormGroup>
        );
      })}
    </>
  );
}

// Every graphic, when all of them are the same shape of the catalogue.
function sameShapes(
  graphics: readonly DrawGraphic[],
): DrawShapeGraphic[] | undefined {
  const shapes: DrawShapeGraphic[] = [];
  for (const graphic of graphics) {
    if (graphic.kind !== 'shape') return undefined;
    if (shapes[0] && shapes[0].shape !== graphic.shape) return undefined;
    shapes.push(graphic);
  }
  return shapes;
}

// A value as its field shows it: as drawn, a count whole and anything else in
// percent.
function fieldValue(
  definition: ShapeDefinition,
  param: ShapeParam,
  graphic: DrawShapeGraphic,
): number {
  const values = resolveShapeValues(definition, graphic.params, graphic);
  const value = values[param.name] ?? param.default;
  return param.kind === 'count' ? value : Math.round(value * 100);
}

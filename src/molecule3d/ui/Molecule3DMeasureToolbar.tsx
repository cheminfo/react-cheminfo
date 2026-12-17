/**
 * The measuring tools of the molecule canvas — distance, angle, dihedral — in
 * a vertical react-science `Toolbar` of their own, with the button removing
 * every measurement.
 */

import { Card } from '@blueprintjs/core';
import type { ReactElement } from 'react';
import { Toolbar } from 'react-science/ui';

import { useChromeT } from '../../i18n/ui/useT.ts';
import type { MeasurementKind } from '../core/measurement.ts';
import {
  MEASUREMENT_ATOM_COUNTS,
  MEASUREMENT_KINDS,
  MEASUREMENT_LABELS,
} from '../core/measurement.ts';

import { ClearMeasurementsIcon, MeasureIcon } from './molecule3dIcons.tsx';
import { TOOLBAR_CARD_STYLE, TOOLBAR_TOOLTIP_PROPS } from './toolbarStyles.ts';

/** Props of {@link Molecule3DMeasureToolbar}. */
export interface Molecule3DMeasureToolbarProps {
  /** The tool picking atoms, or `null` when clicks move the camera. */
  measureKind: MeasurementKind | null;
  /** Called with the tool picked, or `null` when it is picked again. */
  onMeasureKindChange: (kind: MeasurementKind | null) => void;
  /** How many measurements are drawn; none disables the clear button. */
  measurementCount: number;
  /** Remove every measurement. */
  onClearMeasurements: () => void;
}

/**
 * The card of measuring tools.
 * @param props - See {@link Molecule3DMeasureToolbarProps}.
 * @returns The card.
 */
export function Molecule3DMeasureToolbar(
  props: Molecule3DMeasureToolbarProps,
): ReactElement {
  const {
    measureKind,
    onMeasureKindChange,
    measurementCount,
    onClearMeasurements,
  } = props;
  const t = useChromeT();
  return (
    <Card elevation={1} style={TOOLBAR_CARD_STYLE}>
      <Toolbar vertical aria-label={t('molecule3d.measure')}>
        {MEASUREMENT_KINDS.map((kind) => (
          <Toolbar.Item
            key={kind}
            icon={<MeasureIcon kind={kind} />}
            active={measureKind === kind}
            aria-label={t.or(
              `molecule3d.measurement.${kind}`,
              MEASUREMENT_LABELS[kind],
            )}
            tooltip={t('molecule3d.measurementTooltip', {
              what: t.or(
                `molecule3d.measurement.${kind}`,
                MEASUREMENT_LABELS[kind],
              ),
              atoms: MEASUREMENT_ATOM_COUNTS[kind],
            })}
            tooltipProps={TOOLBAR_TOOLTIP_PROPS}
            onClick={() => {
              onMeasureKindChange(measureKind === kind ? null : kind);
            }}
          />
        ))}
        <Toolbar.Item
          icon={<ClearMeasurementsIcon />}
          disabled={measurementCount === 0}
          aria-label={t('molecule3d.clearMeasurements')}
          tooltip={t('molecule3d.clearMeasurements')}
          tooltipProps={TOOLBAR_TOOLTIP_PROPS}
          onClick={onClearMeasurements}
        />
      </Toolbar>
    </Card>
  );
}

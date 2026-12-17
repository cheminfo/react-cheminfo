/**
 * The display options of the molecule viewer, shown in the toolbar's popover:
 * the representation, the size of the atoms and of the bonds, the partial
 * bonds, the surface's opacity, solvent probe and colours, and the symmetry
 * elements, with a button returning them all to the defaults.
 */

import { Button, SegmentedControl } from '@blueprintjs/core';
import type { CSSProperties, ReactElement } from 'react';

import { useChromeT } from '../../i18n/ui/useT.ts';
import { TOKEN } from '../../tokens/core/familyTokens.ts';
import type { Molecule3DFile } from '../core/file.ts';
import type { Molecule3DSettings } from '../core/settings.ts';
import {
  MOLECULE_3D_RANGES,
  REPRESENTATIONS,
  REPRESENTATION_LABELS,
  isRepresentationId,
  representationSizes,
  resetMolecule3DSettings,
  sameMolecule3DSettings,
} from '../core/settings.ts';

import { Molecule3DPartialBonds } from './Molecule3DPartialBonds.tsx';
import { SliderRow } from './Molecule3DSliderRow.tsx';
import { Molecule3DSurfaceColors } from './Molecule3DSurfaceColors.tsx';
import { Molecule3DSymmetryOptions } from './Molecule3DSymmetryOptions.tsx';

/** Props of {@link Molecule3DOptions}. */
export interface Molecule3DOptionsProps {
  settings: Molecule3DSettings;
  onChange: (settings: Molecule3DSettings) => void;
  /** Topological polar surface area in Å², or `null` when unknown. */
  polarSurfaceArea: number | null;
  /** What the reset button returns to; `showSurface` is left as it is. */
  defaults: Molecule3DSettings;
  /**
   * The format of the file on screen, which decides the partial bonds' `auto`;
   * without it the partial bonds are not offered, for a scene that draws none.
   * @default undefined
   */
  format?: Molecule3DFile['format'];
  /**
   * Whether the symmetry elements are offered, for a scene that draws them.
   * @default false
   */
  symmetry?: boolean;
}

/**
 * The options panel.
 * @param props - See {@link Molecule3DOptionsProps}.
 * @returns The panel.
 */
export function Molecule3DOptions(props: Molecule3DOptionsProps): ReactElement {
  const {
    settings,
    onChange,
    polarSurfaceArea,
    defaults,
    format,
    symmetry = false,
  } = props;
  const t = useChromeT();
  const reset = resetMolecule3DSettings(settings, defaults);
  const atDefaults = sameMolecule3DSettings(settings, reset);
  // Spacefill draws no bond, and sticks give bonds and atoms one radius.
  const ballAndStick = settings.representation === 'ball-and-stick';

  return (
    <div style={PANEL_STYLE}>
      <SegmentedControl
        fill
        size="small"
        intent="primary"
        options={REPRESENTATIONS.map((representation) => ({
          value: representation,
          label: t.or(
            `molecule3d.representation.${representation}`,
            REPRESENTATION_LABELS[representation],
          ),
        }))}
        value={settings.representation}
        onValueChange={(value) => {
          if (isRepresentationId(value)) {
            onChange({
              ...settings,
              representation: value,
              ...representationSizes(value, defaults),
            });
          }
        }}
      />
      <div style={GRID_STYLE}>
        <SliderRow
          label={t(ballAndStick ? 'molecule3d.atomSize' : 'molecule3d.size')}
          range={MOLECULE_3D_RANGES.sizeFactor}
          digits={1}
          value={settings.sizeFactor}
          testId="molecule3d-size-value"
          onChange={(sizeFactor) => {
            onChange({ ...settings, sizeFactor });
          }}
        />
        {ballAndStick ? (
          <SliderRow
            label={t('molecule3d.bondSize')}
            range={MOLECULE_3D_RANGES.bondSizeFactor}
            digits={1}
            value={settings.bondSizeFactor}
            testId="molecule3d-bond-size-value"
            onChange={(bondSizeFactor) => {
              onChange({ ...settings, bondSizeFactor });
            }}
          />
        ) : null}
        {format === undefined ? null : (
          <div style={FULL_ROW_STYLE}>
            <Molecule3DPartialBonds
              settings={settings}
              onChange={onChange}
              format={format}
            />
          </div>
        )}
        {settings.showSurface ? null : (
          <span style={SURFACE_OFF_STYLE} data-testid="molecule3d-surface-off">
            {t('molecule3d.surfaceOff')}
            <Button
              variant="minimal"
              size="small"
              intent="primary"
              text={t('molecule3d.showSurface')}
              onClick={() => {
                onChange({ ...settings, showSurface: true });
              }}
            />
          </span>
        )}
        <SliderRow
          label={t('molecule3d.surfaceOpacity')}
          range={MOLECULE_3D_RANGES.surfaceAlpha}
          digits={2}
          value={settings.surfaceAlpha}
          disabled={!settings.showSurface}
          testId="molecule3d-opacity-value"
          onChange={(surfaceAlpha) => {
            onChange({ ...settings, surfaceAlpha });
          }}
        />
        <SliderRow
          label={t('molecule3d.solventProbe')}
          title={t('molecule3d.solventProbeHelp')}
          range={MOLECULE_3D_RANGES.probeRadius}
          digits={1}
          value={settings.probeRadius}
          disabled={!settings.showSurface}
          testId="molecule3d-probe-value"
          onChange={(probeRadius) => {
            onChange({ ...settings, probeRadius });
          }}
        />
      </div>
      <Molecule3DSurfaceColors
        settings={settings}
        onChange={onChange}
        polarSurfaceArea={polarSurfaceArea}
      />
      {symmetry ? (
        <Molecule3DSymmetryOptions settings={settings} onChange={onChange} />
      ) : null}
      <span style={FOOTER_STYLE}>
        {/* A disabled button fires no hover, so the wrapper carries the why. */}
        <span title={atDefaults ? t('molecule3d.atDefaults') : undefined}>
          <Button
            variant="minimal"
            size="small"
            icon="reset"
            text={t('molecule3d.resetSettings')}
            disabled={atDefaults}
            data-testid="molecule3d-reset-settings"
            onClick={() => {
              onChange(reset);
            }}
          />
        </span>
      </span>
    </div>
  );
}

const PANEL_STYLE: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
  width: 300,
  padding: 12,
};

const GRID_STYLE: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'max-content minmax(0, 1fr) 3em',
  alignItems: 'center',
  columnGap: 10,
  rowGap: 6,
};

const FULL_ROW_STYLE: CSSProperties = { gridColumn: '1 / -1' };

/** Spans the grid, between the size and the surface rows it explains. */
const SURFACE_OFF_STYLE: CSSProperties = {
  display: 'flex',
  gridColumn: '1 / -1',
  alignItems: 'center',
  justifyContent: 'space-between',
  color: TOKEN.textMuted,
  fontSize: 12,
};

const FOOTER_STYLE: CSSProperties = { display: 'flex', justifyContent: 'end' };

/**
 * The symmetry section of the options popover: which elements of the point
 * group are drawn, whether they carry their names, and the tolerance the group
 * is read at — a model is never exact, so the group depends on it.
 */

import { Button } from '@blueprintjs/core';
import type { CSSProperties, ReactElement } from 'react';
import { useId } from 'react';

import { useChromeT } from '../../i18n/ui/useT.ts';
import { TOKEN } from '../../tokens/core/familyTokens.ts';
import type { Molecule3DSettings } from '../core/settings.ts';
import { MOLECULE_3D_RANGES } from '../core/settings.ts';

import { SliderRow } from './Molecule3DSliderRow.tsx';

/** Props of {@link Molecule3DSymmetryOptions}. */
export interface Molecule3DSymmetryOptionsProps {
  /** The settings in force. */
  settings: Molecule3DSettings;
  /** Called with the settings once one of them changes. */
  onChange: (settings: Molecule3DSettings) => void;
}

/** The layers, in the order the chips show them, with their catalog keys. */
const LAYERS = [
  { key: 'symmetryAxes', label: 'molecule3d.symmetryAxes' },
  { key: 'symmetryMirrors', label: 'molecule3d.symmetryMirrors' },
  { key: 'symmetryInversion', label: 'molecule3d.symmetryInversion' },
  { key: 'symmetryImproper', label: 'molecule3d.symmetryImproper' },
  { key: 'symmetryLabels', label: 'molecule3d.symmetryLabels' },
] as const;

/**
 * The section. While the elements are hidden it says so, with the button
 * drawing them, and its controls wait greyed out.
 * @param props - See {@link Molecule3DSymmetryOptionsProps}.
 * @returns The section.
 */
export function Molecule3DSymmetryOptions(
  props: Molecule3DSymmetryOptionsProps,
): ReactElement {
  const { settings, onChange } = props;
  const t = useChromeT();
  const shown = settings.showSymmetry;
  const headingId = useId();
  return (
    <div style={SECTION_STYLE} data-testid="molecule3d-symmetry-options">
      <span id={headingId} style={LABEL_STYLE}>
        {t('molecule3d.symmetryElements')}
      </span>
      {shown ? null : (
        <span style={OFF_STYLE} data-testid="molecule3d-symmetry-off">
          {t('molecule3d.symmetryOff')}
          <Button
            variant="minimal"
            size="small"
            intent="primary"
            text={t('molecule3d.showSymmetry')}
            onClick={() => {
              onChange({ ...settings, showSymmetry: true });
            }}
          />
        </span>
      )}
      <div style={CHIPS_STYLE} role="group" aria-labelledby={headingId}>
        {LAYERS.map(({ key, label }) => (
          <Button
            key={key}
            size="small"
            className="toggle-button"
            variant={settings[key] ? 'solid' : 'outlined'}
            intent={settings[key] ? 'primary' : 'none'}
            aria-pressed={settings[key]}
            disabled={!shown}
            text={t(label)}
            onClick={() => {
              onChange({ ...settings, [key]: !settings[key] });
            }}
          />
        ))}
      </div>
      <div style={GRID_STYLE}>
        <SliderRow
          label={t('molecule3d.symmetryTolerance')}
          title={t('molecule3d.symmetryToleranceHelp')}
          range={MOLECULE_3D_RANGES.symmetryTolerance}
          digits={2}
          value={settings.symmetryTolerance}
          disabled={!shown}
          testId="molecule3d-symmetry-tolerance-value"
          onChange={(symmetryTolerance) => {
            onChange({ ...settings, symmetryTolerance });
          }}
        />
      </div>
    </div>
  );
}

const SECTION_STYLE: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
};

const LABEL_STYLE: CSSProperties = { fontSize: 12 };

/** Says the elements are hidden, beside the button drawing them. */
const OFF_STYLE: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  color: TOKEN.textMuted,
  fontSize: 12,
};

const CHIPS_STYLE: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: 4,
};

/** The options panel's own grid, so the slider lines up with the others. */
const GRID_STYLE: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'max-content minmax(0, 1fr) 3em',
  alignItems: 'center',
  columnGap: 10,
};

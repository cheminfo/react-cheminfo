import type { ReactElement } from 'react';
import { useRef } from 'react';

import { MeasuredSlider } from './MeasuredSlider.tsx';

/** The faintest a colour is made, so a colour never turns invisible. */
const MIN_PERCENT = 5;
const STEP_PERCENT = 5;

/** What {@link OpacitySlider} needs. */
export interface OpacitySliderProps {
  /** The opacity, from 0 to 1, or undefined when the objects differ on it. */
  value: number | undefined;
  /** What it is the opacity of, in lower case: `background`, `colour`. */
  label: string;
  /**
   * Called with the opacity as the handle moves.
   * @param opacity - From 0.05 to 1.
   * @param continued - True when the change continues the last one, as a
   * drag goes on: a site records the whole drag as one undo step.
   */
  onChange: (opacity: number, continued: boolean) => void;
  /**
   * Whether it is greyed out.
   * @default false
   */
  disabled?: boolean;
}

/**
 * How opaque a colour is, on a slider beside it, in steps of 5 %. The value is
 * written after it, or "Mixed" while the objects differ.
 * @param props - See {@link OpacitySliderProps}.
 * @returns The slider and its value.
 */
export function OpacitySlider(props: OpacitySliderProps): ReactElement {
  const { value, label, onChange, disabled = false } = props;
  const dragging = useRef(false);
  const percent = Math.round((value ?? 1) * 100);
  return (
    <span className="opacity-slider" title={`Opacity of the ${label}`}>
      <MeasuredSlider
        min={MIN_PERCENT}
        max={100}
        stepSize={STEP_PERCENT}
        labelRenderer={false}
        disabled={disabled}
        value={Math.max(MIN_PERCENT, percent)}
        onChange={(next) => {
          onChange(next / 100, dragging.current);
          dragging.current = true;
        }}
        onRelease={() => {
          dragging.current = false;
        }}
        handleHtmlProps={{ 'aria-label': `Opacity of the ${label}` }}
      />
      <span className="opacity-slider__value">
        {value === undefined ? 'Mixed' : `${percent} %`}
      </span>
    </span>
  );
}

/**
 * One numeric option of the viewer: its label, a slider and the value, as
 * three cells of the options grid, since tick labels would collide.
 */

import { Slider } from '@blueprintjs/core';
import type { CSSProperties, ReactElement } from 'react';

import { formatDecimal } from '../../format/core/numbers.ts';

/** Props of {@link SliderRow}. */
export interface SliderRowProps {
  /** What the slider sets. */
  label: string;
  /**
   * What the label says on hover.
   * @default undefined
   */
  title?: string;
  /** The span and the step of the slider. */
  range: { minimum: number; maximum: number; step: number };
  /** Decimals the value is written with. */
  digits: number;
  /** The value. */
  value: number;
  /**
   * Whether the slider is greyed out.
   * @default false
   */
  disabled?: boolean;
  /** What the value cell is found by in a test. */
  testId: string;
  /** Called with each value the slider passes over. */
  onChange: (value: number) => void;
}

/**
 * Label, slider and value as three grid cells.
 * @param props - See {@link SliderRowProps}.
 * @returns The three cells.
 */
export function SliderRow(props: SliderRowProps): ReactElement {
  return (
    <>
      <span style={LABEL_STYLE} title={props.title}>
        {props.label}
      </span>
      <span style={SLIDER_STYLE}>
        <Slider
          min={props.range.minimum}
          max={props.range.maximum}
          stepSize={props.range.step}
          labelRenderer={false}
          disabled={props.disabled}
          value={props.value}
          onChange={props.onChange}
          handleHtmlProps={{ 'aria-label': props.label }}
        />
      </span>
      <span style={VALUE_STYLE} data-testid={props.testId}>
        {formatDecimal(props.value, props.digits)}
      </span>
    </>
  );
}

const LABEL_STYLE: CSSProperties = { fontSize: 12 };

/** Room on both sides, so the handle is never clipped at either end. */
const SLIDER_STYLE: CSSProperties = { display: 'block', paddingInline: 8 };

const VALUE_STYLE: CSSProperties = {
  fontSize: 12,
  fontVariantNumeric: 'tabular-nums',
  textAlign: 'right',
};

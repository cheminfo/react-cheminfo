import type { ReactElement } from 'react';

import type { RangeBounds, RangeDomain } from '../core/rangeBounds.ts';

import { RangeValue } from './RangeValue.tsx';

/** What the two values of a range slider need. */
export interface RangeValuesProps {
  /**
   * Whether the values run inline in the head of a small slider, joined by a
   * dash, rather than in a row of their own under the track.
   */
  inline: boolean;
  /** The range written: the one dragged to, while a drag lasts. */
  shown: RangeBounds;
  /** The range in force, which a typed value may not cross. */
  value: RangeBounds;
  /** The two ends of the track, shown faint on an open side. */
  domain: RangeDomain;
  /** The quantity the slider bounds, for a screen reader. */
  label: string;
  /** How a number is written. */
  format: (value: number) => string;
  /** What one press of an arrow key adds in a box. */
  step: number;
  /** Whether only whole numbers are wanted. */
  integer: boolean;
  /** Whether the values can be edited. */
  disabled: boolean;
  /** Which value is open for typing, if any. */
  editing: 'min' | 'max' | null;
  /** Open one value for typing, or close it. */
  onEditing: (side: 'min' | 'max' | null) => void;
  /** Keep a typed value; `undefined` opens its side. */
  onType: (side: 'min' | 'max', typed: number | undefined) => void;
}

/**
 * The two ends of a range, each written as a bound or as the faint end of the
 * track, and each a click away from a box to type an exact number into.
 * @param props - See {@link RangeValuesProps}.
 * @returns The two values, in a row or inline.
 */
export function RangeValues(props: RangeValuesProps): ReactElement {
  const { inline, shown, value, domain, label, format, step } = props;
  const { integer, disabled, editing, onEditing, onType } = props;

  function side(which: 'min' | 'max'): ReactElement {
    return (
      <RangeValue
        side={which}
        bound={shown[which]}
        end={which === 'min' ? domain[0] : domain[1]}
        label={label}
        format={format}
        limit={which === 'min' ? value.max : value.min}
        step={step}
        integer={integer}
        disabled={disabled}
        editing={editing === which}
        onEdit={() => onEditing(which)}
        onDone={(typed, cancelled) => {
          onEditing(null);
          if (!cancelled) onType(which, typed);
        }}
      />
    );
  }

  if (!inline) {
    return (
      <div className="range-slider__values">
        {side('min')}
        {side('max')}
      </div>
    );
  }
  return (
    <span className="range-slider__values">
      {side('min')}
      <span className="range-slider__dash" aria-hidden="true">
        –
      </span>
      {side('max')}
    </span>
  );
}

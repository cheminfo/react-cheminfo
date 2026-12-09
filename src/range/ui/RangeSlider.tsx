import { Button, RangeSlider as BlueprintRangeSlider } from '@blueprintjs/core';
import type { ReactElement } from 'react';
import { useState } from 'react';

import { useChromeT } from '../../i18n/ui/useT.ts';
import { numberText } from '../../number/core/numberText.ts';
import { joinClassNames } from '../../shared/ui/joinClassNames.ts';
import type {
  RangeBounds,
  RangeDomain,
  RangeScale,
} from '../core/rangeBounds.ts';
import { OPEN_RANGE, isRangeBounded, sameRange } from '../core/rangeBounds.ts';
import { rangeTrack } from '../core/rangeTrack.ts';

import { RangeHistogram } from './RangeHistogram.tsx';
import { RangeValues } from './RangeValues.tsx';
import { useRangeDrag } from './useRangeDrag.ts';

/** What a `RangeSlider` needs. */
export interface RangeSliderProps {
  /** The quantity bounded, written over the track and read to a screen reader. */
  label: string;
  /**
   * The unit written after the label, e.g. `g/mol`.
   * @default undefined — nothing is written
   */
  unit?: string;
  /**
   * Whether the label and the clear button are written over the track: a row
   * that names its range itself leaves them out.
   * @default true
   */
  heading?: boolean;
  /**
   * The two ends of the track, low first: usually the smallest and largest
   * value the data holds. A handle at an end leaves that side open, so a value
   * past the track is never cut by a filter nobody touched. On a log track
   * both ends must be above zero, or no track is drawn.
   */
  domain: RangeDomain;
  /** The range in force; a `null` side is open. */
  value: RangeBounds;
  /**
   * Called when the range settles: a handle released, a value typed, the range
   * cleared. Never while a handle is being dragged, so a page fetching on it
   * fetches once per gesture.
   */
  onChange: (range: RangeBounds) => void;
  /**
   * Called on every step of a drag, for what is cheap to redraw live — a count,
   * a heatmap computed in the page. Nothing that fetches belongs here.
   * @default undefined
   */
  onPreview?: (range: RangeBounds) => void;
  /**
   * The spacing the handles of a linear track move by, from its low end, and
   * what an arrow key adds in the box a value is typed into. Typed values are
   * not held to it. A log track's handles ignore it: they move by a
   * two-hundredth of the track, an equal ratio wherever they stand.
   * @default 1
   */
  step?: number;
  /**
   * How values are laid along the track. On `'log'` each decade takes the
   * same length, for a quantity spanning several of them — a resistance from
   * 0.1 Ω to 10 MΩ. The domain, the range and typed values stay in real
   * units; a value read off a handle is rounded to three significant figures.
   * @default 'linear'
   */
  scale?: RangeScale;
  /**
   * How much room the slider takes. `'small'` is one line holding the label,
   * the two values and the clear cross, over a histogram the handles ride
   * on — at most 44 px tall, for a stack of filters in a side panel.
   * @default 'regular'
   */
  size?: 'regular' | 'small';
  /**
   * Whether only whole numbers can be typed. A typed decimal is rounded, and so
   * is a value read off a log track.
   * @default false
   */
  integer?: boolean;
  /**
   * How a value is written under the track.
   * @default the number as it is, with no grouping — a year is not `1,990`
   */
  format?: (value: number) => string;
  /**
   * How the values are spread along the track: one count per bin, the bins
   * splitting the track into equal widths — of the logarithm, on a log track.
   * Drawn over the track, the part the handles keep in the brand colour.
   * `rangeHistogramCounts` counts them.
   * @default undefined — no histogram
   */
  histogram?: ArrayLike<number>;
  /** @default false */
  disabled?: boolean;
  /**
   * Whether a bounded range offers a button that opens both sides. A range
   * that always has two ends — a display window — has nothing to clear.
   * @default true
   */
  clearable?: boolean;
  /** @default undefined */
  className?: string;
  /**
   * Value of the `data-testid` attribute of the wrapper.
   * @default undefined
   */
  testId?: string;
}

/**
 * A range picked with two handles, its two values written beside them where a
 * click turns either into a box to type an exact number.
 *
 * The handles are Blueprint's — the keyboard, the touch screen and the
 * screen reader are already handled there — dressed in the family's colours.
 * What this adds is the meaning of an end: a handle parked at the end of the
 * track is an open side, not a bound at the track's end.
 * @param props - See {@link RangeSliderProps}.
 * @returns The label, the track and the two values.
 */
export function RangeSlider(props: RangeSliderProps): ReactElement {
  const { label, unit, domain, value, onChange, onPreview } = props;
  const { step = 1, integer = false, format = numberText } = props;
  const { scale = 'linear', size = 'regular', histogram } = props;
  const { disabled = false, clearable = true, heading = true } = props;
  const { className, testId } = props;
  const t = useChromeT();
  const [editing, setEditing] = useState<'min' | 'max' | null>(null);
  const spacing = step > 0 ? step : 1;
  const small = size === 'small';
  const track = rangeTrack(domain, { scale, step: spacing, integer });
  const { handles, shown, move, release } = useRangeDrag(
    value,
    track,
    onChange,
    onPreview,
  );

  function type(side: 'min' | 'max', typed: number | undefined) {
    const range = { ...value, [side]: typed ?? null };
    if (!sameRange(range, value)) onChange(range);
  }

  const values = (
    <RangeValues
      inline={small}
      shown={shown}
      value={value}
      domain={domain}
      label={label}
      format={format}
      step={spacing}
      integer={integer}
      disabled={disabled}
      editing={editing}
      onEditing={setEditing}
      onType={type}
    />
  );
  // A log track's handles stand on stops, not on values, so the value each
  // one stands for is what a screen reader is given.
  const spoken = (side: 'min' | 'max') =>
    scale === 'log'
      ? {
          'aria-valuetext': format(
            shown[side] ?? domain[side === 'min' ? 0 : 1],
          ),
        }
      : {};
  const fraction = (position: number) =>
    track === null
      ? 0
      : (position - track.ends[0]) / (track.ends[1] - track.ends[0]);
  let clear: ReactElement | null = null;
  if (clearable && isRangeBounded(value) && !disabled) {
    clear = (
      <Button
        className="range-slider__clear"
        variant="minimal"
        size="small"
        icon="cross"
        aria-label={t('range.clear', { label })}
        onClick={() => onChange(OPEN_RANGE)}
      />
    );
  } else if (small && clearable) {
    // Holds the cross's place, so the values beside it do not move.
    clear = <span className="range-slider__clear" aria-hidden="true" />;
  }

  return (
    <div
      className={joinClassNames(
        'range-slider',
        small && 'range-slider--small',
        className,
      )}
      data-testid={testId}
    >
      {heading ? (
        <div className="range-slider__head">
          <span className="range-slider__label">
            {label}
            {unit ? (
              <span className="range-slider__unit"> ({unit})</span>
            ) : null}
          </span>
          {small ? values : null}
          {clear}
        </div>
      ) : null}
      {track === null ? null : (
        <div className="range-slider__track">
          {histogram === undefined ? null : (
            <RangeHistogram
              counts={histogram}
              start={fraction(handles[0])}
              end={fraction(handles[1])}
            />
          )}
          <BlueprintRangeSlider
            min={track.ends[0]}
            max={track.ends[1]}
            stepSize={track.step}
            labelRenderer={false}
            disabled={disabled}
            value={[handles[0], handles[1]]}
            handleHtmlProps={{
              start: {
                'aria-label': t('range.lowest', { label }),
                ...spoken('min'),
              },
              end: {
                'aria-label': t('range.highest', { label }),
                ...spoken('max'),
              },
            }}
            onChange={move}
            onRelease={release}
          />
        </div>
      )}
      {small && heading ? null : values}
    </div>
  );
}

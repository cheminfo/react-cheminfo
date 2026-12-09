import type { IconName } from '@blueprintjs/core';
import { Button, Icon } from '@blueprintjs/core';
import type { ReactElement } from 'react';
import { useState } from 'react';

import type { BoxPadding } from '../core/captionBoxes.ts';
import { CAPTION_BOX_LIMITS } from '../core/captionBoxes.ts';
import type { DrawText } from '../core/captions.ts';

import { SharedNumberInput } from './MixedFields.tsx';

/** One field of the padding: its name, its arrow, and the sides it sets. */
interface PaddingField {
  key: string;
  label: string;
  icon: IconName;
  sides: ReadonlyArray<keyof BoxPadding>;
}

/** The padding as two values: on the sides, and above and below. */
const PAIRED_FIELDS: readonly PaddingField[] = [
  {
    key: 'sides',
    label: 'Side padding',
    icon: 'arrows-horizontal',
    sides: ['left', 'right'],
  },
  {
    key: 'ends',
    label: 'Top/bottom padding',
    icon: 'arrows-vertical',
    sides: ['top', 'bottom'],
  },
];

/**
 * The padding on each side, two to a line: the left and the top under the
 * pair they split, then the right and the bottom.
 */
const SIDE_FIELDS: readonly PaddingField[] = [
  { key: 'left', label: 'Left padding', icon: 'arrow-left', sides: ['left'] },
  { key: 'top', label: 'Top padding', icon: 'arrow-up', sides: ['top'] },
  {
    key: 'right',
    label: 'Right padding',
    icon: 'arrow-right',
    sides: ['right'],
  },
  {
    key: 'bottom',
    label: 'Bottom padding',
    icon: 'arrow-down',
    sides: ['bottom'],
  },
];

/** What {@link CaptionPaddingFields} needs. */
export interface CaptionPaddingFieldsProps {
  /** The captions selected, each with a box. */
  texts: readonly DrawText[];
  /** The padding of a caption's box, its default filled in. */
  paddingOf: (text: DrawText) => BoxPadding;
  /** Called with the sides typed, for every caption. */
  onChange: (sides: Partial<BoxPadding>) => void;
  /**
   * Whether the fields are greyed out: captions without a box.
   * @default false
   */
  disabled?: boolean;
}

/**
 * How far the boxes of the captions selected stand off their text, as small
 * fields: on the sides and above and below, linked in pairs, or, once the
 * chain beside them is broken, on each side apart, two to a line. Boxes
 * whose sides differ open on the four.
 * @param props - See {@link CaptionPaddingFieldsProps}.
 * @returns The fields, and the chain switching between the two.
 */
export function CaptionPaddingFields(
  props: CaptionPaddingFieldsProps,
): ReactElement {
  const { texts, paddingOf, onChange, disabled = false } = props;
  const [eachSide, setEachSide] = useState(() =>
    texts.some((text) => {
      const { top, right, bottom, left } = paddingOf(text);
      return top !== bottom || left !== right;
    }),
  );
  const fields = eachSide ? SIDE_FIELDS : PAIRED_FIELDS;
  const link = eachSide
    ? 'Set the padding in pairs: the sides, then above and below'
    : 'Set the padding of each side apart';
  return (
    <span className="caption-padding">
      {fields.map((field) => (
        <SharedNumberInput
          key={field.key}
          className="caption-box-fields__number"
          size="small"
          buttons={false}
          disabled={disabled}
          ariaLabel={`${field.label}, in points`}
          leftElement={<Icon icon={field.icon} size={12} />}
          rightElement={<span>pt</span>}
          objects={valuesOf(texts, paddingOf, field.sides)}
          read={(value) => value}
          min={CAPTION_BOX_LIMITS.padding.min}
          max={CAPTION_BOX_LIMITS.padding.max}
          step={0.5}
          onChange={(value) => {
            const sides: Partial<BoxPadding> = {};
            for (const side of field.sides) sides[side] = value;
            onChange(sides);
          }}
        />
      ))}
      <Button
        className="caption-padding__link"
        size="small"
        variant="minimal"
        icon={eachSide ? 'unlink' : 'link'}
        disabled={disabled}
        aria-label="Padding of each side apart"
        aria-pressed={eachSide}
        title={link}
        onClick={() => {
          setEachSide(!eachSide);
        }}
      />
    </span>
  );
}

// The padding of every caption on the sides named, one value each.
function valuesOf(
  texts: readonly DrawText[],
  paddingOf: (text: DrawText) => BoxPadding,
  sides: ReadonlyArray<keyof BoxPadding>,
): number[] {
  const values: number[] = [];
  for (const text of texts) {
    const padding = paddingOf(text);
    for (const side of sides) values.push(padding[side]);
  }
  return values;
}

import { FormGroup } from '@blueprintjs/core';
import type { ReactElement } from 'react';
import { useState } from 'react';

import type { BoxPadding } from '../core/captionBoxes.ts';
import { CAPTION_BOX_LIMITS } from '../core/captionBoxes.ts';
import type { DrawText } from '../core/captions.ts';

import { SharedNumberInput, SharedSwitch } from './MixedFields.tsx';

/** One row of the padding: what it is called, and the sides it sets. */
interface PaddingRow {
  key: string;
  label: string;
  sides: ReadonlyArray<keyof BoxPadding>;
}

/** The padding as two values: on the sides, and above and below. */
const PAIRED_ROWS: readonly PaddingRow[] = [
  { key: 'sides', label: 'Side padding', sides: ['left', 'right'] },
  { key: 'ends', label: 'Top/bottom padding', sides: ['top', 'bottom'] },
];

/** The padding on each side, in the order a stylesheet writes them. */
const SIDE_ROWS: readonly PaddingRow[] = [
  { key: 'top', label: 'Top padding', sides: ['top'] },
  { key: 'right', label: 'Right padding', sides: ['right'] },
  { key: 'bottom', label: 'Bottom padding', sides: ['bottom'] },
  { key: 'left', label: 'Left padding', sides: ['left'] },
];

/** What {@link CaptionPaddingFields} needs. */
export interface CaptionPaddingFieldsProps {
  /** The captions selected, each with a box. */
  texts: readonly DrawText[];
  /** The padding of a caption's box, its default filled in. */
  paddingOf: (text: DrawText) => BoxPadding;
  /** Called with the sides typed, for every caption. */
  onChange: (sides: Partial<BoxPadding>) => void;
}

/**
 * How far the boxes of the captions selected stand off their text: on the
 * sides and above and below, or on each side apart, which boxes whose sides
 * differ open on.
 * @param props - See {@link CaptionPaddingFieldsProps}.
 * @returns The fields, and the switch between the two.
 */
export function CaptionPaddingFields(
  props: CaptionPaddingFieldsProps,
): ReactElement {
  const { texts, paddingOf, onChange } = props;
  const [eachSide, setEachSide] = useState(() =>
    texts.some((text) => {
      const { top, right, bottom, left } = paddingOf(text);
      return top !== bottom || left !== right;
    }),
  );
  const rows = eachSide ? SIDE_ROWS : PAIRED_ROWS;
  return (
    <>
      {rows.map((row) => (
        <FormGroup key={row.key} label={row.label} labelInfo="pt">
          <SharedNumberInput
            size="small"
            ariaLabel={`${row.label}, in points`}
            objects={valuesOf(texts, paddingOf, row.sides)}
            read={(value) => value}
            min={CAPTION_BOX_LIMITS.padding.min}
            max={CAPTION_BOX_LIMITS.padding.max}
            step={0.5}
            onChange={(value) => {
              const sides: Partial<BoxPadding> = {};
              for (const side of row.sides) sides[side] = value;
              onChange(sides);
            }}
          />
        </FormGroup>
      ))}
      <SharedSwitch
        label="Padding per side"
        checked={eachSide}
        onChange={setEachSide}
      />
    </>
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

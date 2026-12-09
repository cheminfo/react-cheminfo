import { Button } from '@blueprintjs/core';
import type { ReactElement } from 'react';

import { PALETTE, joinColor, splitColor } from '../core/palette.ts';
import { sharedValue } from '../core/shared.ts';

import { OpacitySlider } from './OpacitySlider.tsx';
import { CustomColorButton, SwatchRow } from './SwatchRow.tsx';

/** The colours the custom picker offers again. */
const PRESETS = PALETTE.map((color) => color.value);

/** What an object without the colour reads as. */
const NONE = 'none';

/** What {@link ColorOpacityRow} needs. */
export interface ColorOpacityRowProps {
  /** The colour of each object, undefined where it has none. */
  colors: ReadonlyArray<string | undefined>;
  /** What the colour paints, capitalised: "Colour", "Fill", "Border". */
  name: string;
  /**
   * The name of a first button taking the colour away, "No fill".
   * @default no such button
   */
  none?: string;
  /**
   * A swatch's name for a screen reader, from its colour's.
   * @default it
   */
  nameOf?: (name: string) => string;
  /**
   * Called with the colour every object takes, from the one it had.
   * @param color - The new colour, from the old one; undefined for none.
   * @param continued - True while the slider is dragged on: a site keeps the
   * whole drag as one undo step.
   */
  onChange: (
    color: (previous: string | undefined) => string | undefined,
    continued: boolean,
  ) => void;
}

/**
 * A colour of the objects selected, on one row: none, a colour of the palette
 * at the opacity each object had, or any other with its own; then, once every
 * object has one, its opacity on a slider. The swatches are painted at the
 * opacity in use, the one in use still pressed, and nothing is pressed or the
 * slider says "Mixed" where the objects differ.
 * @param props - See {@link ColorOpacityRowProps}.
 * @returns The row.
 */
export function ColorOpacityRow(props: ColorOpacityRowProps): ReactElement {
  const { colors, name, none, nameOf, onChange } = props;
  const hex = sharedValue(colors, (color) =>
    color ? splitColor(color).hex : NONE,
  );
  const opacity = sharedValue(colors, opacityOf);
  return (
    <span className="color-opacity-row">
      <SwatchRow
        label={name}
        colors={PALETTE}
        value={hex}
        nameOf={nameOf}
        clip
        opacity={opacity ?? 1}
        leading={
          none ? (
            <Button
              size="small"
              variant="minimal"
              icon="disable"
              active={hex === NONE}
              aria-label={none}
              title={none}
              onClick={() => {
                onChange(() => undefined, false);
              }}
            />
          ) : undefined
        }
        custom={
          <CustomColorButton
            value={sharedValue(colors, (color) => color)}
            presets={PRESETS}
            label={`Another ${name.toLowerCase()}, with its opacity`}
            onPick={(color) => {
              onChange(() => color, false);
            }}
          />
        }
        onPick={(color) => {
          onChange((previous) => joinColor(color, opacityOf(previous)), false);
        }}
      />
      {colors.every(Boolean) ? (
        <OpacitySlider
          label={name.toLowerCase()}
          value={opacity}
          onChange={(next, continued) => {
            onChange(
              (previous) => (previous ? joinColor(previous, next) : undefined),
              continued,
            );
          }}
        />
      ) : null}
    </span>
  );
}

function opacityOf(color: string | undefined): number {
  return color ? splitColor(color).opacity : 1;
}

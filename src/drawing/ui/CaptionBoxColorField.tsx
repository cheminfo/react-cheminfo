import { Button, FormGroup } from '@blueprintjs/core';
import type { ReactElement } from 'react';

import type { CaptionBox } from '../core/captionBoxes.ts';
import type { DrawText } from '../core/captions.ts';
import { PALETTE, joinColor, splitColor } from '../core/palette.ts';
import { sharedValue } from '../core/shared.ts';

import { OpacitySlider } from './OpacitySlider.tsx';
import { CustomColorButton, SwatchRow } from './SwatchRow.tsx';

/** What a caption without that colour reads as. */
const NONE = 'none';

/** What {@link CaptionBoxColorField} needs. */
export interface CaptionBoxColorFieldProps {
  /** The captions selected. */
  texts: readonly DrawText[];
  /**
   * Whether the picker opens next to its button rather than at the end of
   * the page.
   */
  inline: boolean;
  /** What the colour paints: "Fill" or "Border". */
  name: string;
  /** What its "none" button is called. */
  none: string;
  /** The colour read off a caption's box. */
  read: (box: CaptionBox) => string | undefined;
  /**
   * Called with the colour every caption takes, from the one it had.
   * @param color - The new colour, from the old one; undefined for none.
   * @param continued - True while the slider is dragged on.
   */
  onChange: (
    color: (previous: string | undefined) => string | undefined,
    continued?: boolean,
  ) => void;
}

/**
 * A colour of the captions' box, on one row: none, a colour of the palette
 * at the opacity each caption had, or any other with its own; then, once
 * every caption has one, its opacity on a slider. The swatches are painted
 * at the opacity in use, the one in use still pressed.
 * @param props - See {@link CaptionBoxColorFieldProps}.
 * @returns The row.
 */
export function CaptionBoxColorField(
  props: CaptionBoxColorFieldProps,
): ReactElement {
  const { texts, inline, name, none, read, onChange } = props;
  const colors = colorsOf(texts, read);
  const hex = sharedValue(texts, (text) => {
    const color = text.box ? read(text.box) : undefined;
    return color ? splitColor(color).hex : NONE;
  });
  const opacity = sharedValue(colors, opacityOf);
  return (
    <FormGroup label="Colour">
      <span className="caption-box-fields__row">
        <SwatchRow
          label={name}
          colors={PALETTE}
          value={hex}
          nameOf={(color) => `${name} in ${color.toLowerCase()}`}
          clip
          opacity={opacity ?? 1}
          leading={
            <Button
              size="small"
              variant="minimal"
              icon="disable"
              active={hex === NONE}
              aria-label={none}
              title={none}
              onClick={() => {
                onChange(() => undefined);
              }}
            />
          }
          custom={
            <CustomColorButton
              usePortal={!inline}
              value={sharedValue(colors, (color) => color)}
              presets={PALETTE.map((color) => color.value)}
              label={`${name} in another colour, with its opacity`}
              onPick={(color) => {
                onChange(() => color);
              }}
            />
          }
          onPick={(color) => {
            onChange((previous) =>
              joinColor(color, previous ? splitColor(previous).opacity : 1),
            );
          }}
        />
        {colors.every(Boolean) ? (
          <OpacitySlider
            label={name.toLowerCase()}
            value={opacity}
            onChange={(next, continued) => {
              onChange(
                (previous) =>
                  previous
                    ? joinColor(splitColor(previous).hex, next)
                    : undefined,
                continued,
              );
            }}
          />
        ) : null}
      </span>
    </FormGroup>
  );
}

// One colour of every caption's box, undefined where it has none.
function colorsOf(
  texts: readonly DrawText[],
  read: (box: CaptionBox) => string | undefined,
): Array<string | undefined> {
  const colors: Array<string | undefined> = [];
  for (const text of texts) colors.push(text.box ? read(text.box) : undefined);
  return colors;
}

function opacityOf(color: string | undefined): number {
  return color ? splitColor(color).opacity : 1;
}

import { Button, FormGroup } from '@blueprintjs/core';
import type { ReactElement } from 'react';

import type { CaptionBox } from '../core/captionBoxes.ts';
import {
  CAPTION_BOX_LIMITS,
  captionPadding,
  changedCaptionBox,
} from '../core/captionBoxes.ts';
import type { DrawText, TextPatch } from '../core/captions.ts';
import { PALETTE, joinColor, splitColor } from '../core/palette.ts';
import type { Patching } from '../core/shared.ts';
import { sharedValue } from '../core/shared.ts';

import { CaptionPaddingFields } from './CaptionPaddingFields.tsx';
import { DashSelect } from './DashSelect.tsx';
import { SharedNumberInput } from './MixedFields.tsx';
import { CustomColorButton, SwatchRow } from './SwatchRow.tsx';

/** What a caption without that colour reads as. */
const NONE = 'none';

/** What {@link CaptionBoxFields} needs. */
export interface CaptionBoxFieldsProps {
  /** The captions selected. */
  texts: readonly DrawText[];
  /** The drawing style, which a caption and its border fall back on. */
  style: {
    /** The drawing's line width, in points: the width of a border. */
    lineWidth: number;
    /** The size of a caption without its own, in points. */
    captionSize: number;
  };
  /** Called with the change every caption takes, worked out from each. */
  onChange: (patch: Patching<TextPatch, DrawText>) => void;
}

/**
 * The box the captions selected are set in, as a text box is on a slide: the
 * background and the border, each none or a colour with its opacity, then,
 * once every caption has a border, its width and its dashes, and once every
 * one has a box, the corners and how far the box stands off the text: on the
 * sides and above and below, or on each side apart. A field the captions
 * differ on has nothing pressed or says "Mixed".
 * @param props - See {@link CaptionBoxFieldsProps}.
 * @returns The fields.
 */
export function CaptionBoxFields(props: CaptionBoxFieldsProps): ReactElement {
  const { texts, style, onChange } = props;
  const change = (patch: (box: CaptionBox) => Partial<CaptionBox>) => {
    onChange((text) => ({
      box: changedCaptionBox(text.box, patch(text.box ?? {})),
    }));
  };
  const boxed = texts.every((text) => text.box);
  const bordered = texts.every((text) => text.box?.border);
  const paddingOf = (text: DrawText) =>
    captionPadding(text.box ?? {}, text.size ?? style.captionSize);
  return (
    <>
      <BoxColorFields
        texts={texts}
        name="Background"
        none="No background"
        read={(box) => box.fill}
        onChange={(fill) => {
          change((box) => ({ fill: fill(box.fill) }));
        }}
      />
      <BoxColorFields
        texts={texts}
        name="Border"
        none="No border"
        read={(box) => box.border}
        onChange={(border) => {
          change((box) => ({ border: border(box.border) }));
        }}
      />
      {bordered ? (
        <>
          <FormGroup label="Border width" labelInfo="pt">
            <SharedNumberInput
              size="small"
              ariaLabel="Width of the border, in points"
              objects={texts}
              read={(text) => text.box?.borderWidth ?? style.lineWidth}
              min={CAPTION_BOX_LIMITS.borderWidth.min}
              max={CAPTION_BOX_LIMITS.borderWidth.max}
              step={0.1}
              onChange={(borderWidth) => {
                change(() => ({ borderWidth }));
              }}
            />
          </FormGroup>
          <FormGroup label="Border dashes">
            <DashSelect
              label="Dashes of the border"
              value={sharedValue(texts, (text) => text.box?.dashed ?? false)}
              onChange={(dashed) => {
                change(() => ({ dashed: dashed || undefined }));
              }}
            />
          </FormGroup>
        </>
      ) : null}
      {boxed ? (
        <>
          <FormGroup label="Corner radius" labelInfo="pt">
            <SharedNumberInput
              size="small"
              ariaLabel="Radius of the box's corners, in points"
              objects={texts}
              read={(text) => text.box?.radius ?? 0}
              min={CAPTION_BOX_LIMITS.radius.min}
              max={CAPTION_BOX_LIMITS.radius.max}
              step={0.5}
              onChange={(radius) => {
                change(() => ({ radius }));
              }}
            />
          </FormGroup>
          <CaptionPaddingFields
            texts={texts}
            paddingOf={paddingOf}
            onChange={(sides) => {
              onChange((text) => ({
                box: changedCaptionBox(text.box, {
                  padding: { ...paddingOf(text), ...sides },
                }),
              }));
            }}
          />
        </>
      ) : null}
    </>
  );
}

// A colour of the box: none, a colour of the palette at the opacity each
// caption had, or any other with its own; then, once every caption has one,
// its opacity.
function BoxColorFields(props: {
  texts: readonly DrawText[];
  name: string;
  none: string;
  read: (box: CaptionBox) => string | undefined;
  onChange: (
    color: (previous: string | undefined) => string | undefined,
  ) => void;
}): ReactElement {
  const { texts, name, none, read, onChange } = props;
  const colors = colorsOf(texts, read);
  const hex = sharedValue(texts, (text) => {
    const color = text.box ? read(text.box) : undefined;
    return color ? splitColor(color).hex : NONE;
  });
  const lower = name.toLowerCase();
  return (
    <>
      <FormGroup label={name}>
        <SwatchRow
          label={name}
          colors={PALETTE}
          value={hex}
          nameOf={(color) => `${name} in ${color.toLowerCase()}`}
          clip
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
      </FormGroup>
      {colors.every(Boolean) ? (
        <FormGroup label={`${name} opacity`} labelInfo="%">
          <SharedNumberInput
            size="small"
            ariaLabel={`Opacity of the ${lower}, in percent`}
            objects={colors}
            read={percentOf}
            min={5}
            max={100}
            step={5}
            integer
            onChange={(percent) => {
              onChange((previous) =>
                previous
                  ? joinColor(splitColor(previous).hex, percent / 100)
                  : undefined,
              );
            }}
          />
        </FormGroup>
      ) : null}
    </>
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

function percentOf(color: string | undefined): number {
  return Math.round((color ? splitColor(color).opacity : 1) * 100);
}

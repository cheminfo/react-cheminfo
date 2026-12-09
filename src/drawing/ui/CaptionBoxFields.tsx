import { FormGroup, Tab, Tabs } from '@blueprintjs/core';
import type { ReactElement, ReactNode } from 'react';
import { useId, useState } from 'react';

import type { CaptionBox } from '../core/captionBoxes.ts';
import {
  CAPTION_BOX_LIMITS,
  captionPadding,
  changedCaptionBox,
} from '../core/captionBoxes.ts';
import type { DrawText, TextPatch } from '../core/captions.ts';
import type { Patching } from '../core/shared.ts';
import { sharedValue } from '../core/shared.ts';

import { CaptionPaddingFields } from './CaptionPaddingFields.tsx';
import { ColorOpacityRow } from './ColorOpacityRow.tsx';
import { DashSelect } from './DashSelect.tsx';
import { SharedNumberInput } from './MixedFields.tsx';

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
  /**
   * Called with the change every caption takes, worked out from each.
   * @param patch - The change.
   * @param continued - True while a slider is dragged on: the change
   * continues the last one, which a site keeps as one undo step.
   */
  onChange: (patch: Patching<TextPatch, DrawText>, continued?: boolean) => void;
}

/** The two halves of a box, a tab each. */
type BoxPart = 'fill' | 'border';

/**
 * The box the captions selected are set in, as a text box is on a slide, on
 * two tabs of the same height, so the panel never moves as they are switched.
 * Fill: none or a colour with its opacity on a slider, and how far the box
 * stands off the text. Border: none or a colour with its opacity, its width
 * and dashes, and the corners of the box. A field that does not apply yet, a
 * padding before there is a box or a width before there is a border, is
 * greyed out rather than taken away. The tab opened is the fill, or the
 * border of captions that have one and no fill. A field the captions differ
 * on has nothing pressed or says "Mixed".
 * @param props - See {@link CaptionBoxFieldsProps}.
 * @returns The fields.
 */
export function CaptionBoxFields(props: CaptionBoxFieldsProps): ReactElement {
  const { texts, style, onChange } = props;
  const id = useId();
  const [part, setPart] = useState<BoxPart>(() =>
    texts.some((text) => text.box?.fill) ||
    !texts.some((text) => text.box?.border)
      ? 'fill'
      : 'border',
  );
  const change = (
    patch: (box: CaptionBox) => Partial<CaptionBox>,
    continued = false,
  ) => {
    onChange(
      (text) => ({ box: changedCaptionBox(text.box, patch(text.box ?? {})) }),
      continued,
    );
  };
  const boxed = texts.every((text) => text.box);
  const bordered = texts.every((text) => text.box?.border);
  const paddingOf = (text: DrawText) =>
    captionPadding(text.box ?? {}, text.size ?? style.captionSize);
  return (
    <>
      <FormGroup label="Box">
        <Tabs
          id={`caption-box-${id}`}
          className="caption-box-fields__tabs"
          selectedTabId={part}
          onChange={(next) => {
            setPart(next as BoxPart);
          }}
        >
          <Tab id="fill" title="Fill" />
          <Tab id="border" title="Border" />
        </Tabs>
      </FormGroup>
      <div className="caption-box-fields__stack">
        <BoxPartRows shown={part === 'fill'}>
          <FormGroup label="Colour">
            <ColorOpacityRow
              colors={colorsOf(texts, (box) => box.fill)}
              name="Fill"
              none="No fill"
              nameOf={(color) => `Fill in ${color.toLowerCase()}`}
              onChange={(fill, continued) => {
                change((box) => ({ fill: fill(box.fill) }), continued);
              }}
            />
          </FormGroup>
          <FormGroup label="Padding" disabled={!boxed}>
            <CaptionPaddingFields
              texts={texts}
              disabled={!boxed}
              paddingOf={paddingOf}
              onChange={(sides) => {
                onChange((text) => ({
                  box: changedCaptionBox(text.box, {
                    padding: { ...paddingOf(text), ...sides },
                  }),
                }));
              }}
            />
          </FormGroup>
        </BoxPartRows>
        <BoxPartRows shown={part === 'border'}>
          <FormGroup label="Colour">
            <ColorOpacityRow
              colors={colorsOf(texts, (box) => box.border)}
              name="Border"
              none="No border"
              nameOf={(color) => `Border in ${color.toLowerCase()}`}
              onChange={(border, continued) => {
                change((box) => ({ border: border(box.border) }), continued);
              }}
            />
          </FormGroup>
          <FormGroup label="Line" disabled={!bordered}>
            <span className="caption-box-fields__row">
              <SharedNumberInput
                className="caption-box-fields__number"
                size="small"
                buttons={false}
                disabled={!bordered}
                ariaLabel="Width of the border, in points"
                rightElement={<span>pt</span>}
                objects={texts}
                read={(text) => text.box?.borderWidth ?? style.lineWidth}
                min={CAPTION_BOX_LIMITS.borderWidth.min}
                max={CAPTION_BOX_LIMITS.borderWidth.max}
                step={0.1}
                onChange={(borderWidth) => {
                  change(() => ({ borderWidth }));
                }}
              />
              <span className="caption-box-fields__dashes">
                <DashSelect
                  disabled={!bordered}
                  label="Dashes of the border"
                  value={sharedValue(
                    texts,
                    (text) => text.box?.dashed ?? false,
                  )}
                  onChange={(dashed) => {
                    change(() => ({ dashed: dashed || undefined }));
                  }}
                />
              </span>
            </span>
          </FormGroup>
          <FormGroup label="Corners" disabled={!boxed}>
            <SharedNumberInput
              className="caption-box-fields__number"
              size="small"
              buttons={false}
              disabled={!boxed}
              ariaLabel="Radius of the box's corners, in points"
              rightElement={<span>pt</span>}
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
        </BoxPartRows>
      </div>
    </>
  );
}

// The rows of one tab, laid over those of the other so the taller sets the
// height of both; the tab not shown keeps its room, out of sight and reach.
function BoxPartRows(props: {
  shown: boolean;
  children: ReactNode;
}): ReactElement {
  return (
    <div className="caption-box-fields__part" inert={!props.shown}>
      {props.children}
    </div>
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

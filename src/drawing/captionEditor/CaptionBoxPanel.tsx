import { Button } from '@blueprintjs/core';
import type { ReactElement } from 'react';
import { useRef } from 'react';

import type { CaptionBox } from '../core/captionBoxes.ts';
import type { DrawText } from '../core/captions.ts';
import { patchOf } from '../core/shared.ts';
import { CaptionBoxFields } from '../ui/CaptionBoxFields.tsx';

import { keepCaret, keepCaretOutsideFields } from './captionPanels.ts';
import { useToolbarInView } from './toolbarInView.ts';

/** What the box button of a caption's toolbar is given. */
export interface CaptionBoxPanelProps {
  /** The box the caption is set in, undefined for none. */
  box: CaptionBox | undefined;
  /** The size of the caption, in points: the padding falls back on it. */
  size: number;
  /** The drawing's line width, in points: the width of a border. */
  lineWidth: number;
  /**
   * Set the caption in another box, or in none; `continued` is true while a
   * slider is dragged on, so a host can keep the drag as one undo step.
   */
  onBox: (box: CaptionBox | undefined, continued?: boolean) => void;
  /** Whether the panel is open. */
  open: boolean;
  /** Open or close the panel. */
  onOpen: (open: boolean) => void;
}

/**
 * The toolbar's box button, and the panel it opens on the far side of the
 * toolbar from the caption: the background and the border, each with its
 * opacity, the border's width and dashes, the corners and the padding, drawn
 * round the text as they are set. The caret stays in the text unless a field
 * is typed in.
 * @param props - The caption's box, and how to change it.
 * @returns The button, and the panel while it is open.
 */
export function CaptionBoxPanel(props: CaptionBoxPanelProps): ReactElement {
  const { box, size, lineWidth, onBox, open, onOpen } = props;
  const button = useRef<HTMLButtonElement>(null);
  // The panel makes the toolbar taller: it is placed again as it opens.
  useToolbarInView(button);
  // The fields edit captions: this one stands for the caption being typed.
  const caption: DrawText = {
    type: 'text',
    id: 'caption',
    x: 0,
    y: 0,
    text: '',
    size,
  };
  if (box) caption.box = box;
  return (
    <>
      <Button
        ref={button}
        size="small"
        variant="minimal"
        icon="square"
        active={open}
        aria-expanded={open}
        aria-label="Box"
        title="Box: background, border and padding"
        onMouseDown={keepCaret}
        onClick={() => {
          onOpen(!open);
        }}
      />
      {open ? (
        <div
          className="caption-toolbar__panel caption-box-panel form-rows"
          role="group"
          aria-label="Box"
          onMouseDown={keepCaretOutsideFields}
        >
          <CaptionBoxFields
            inline
            texts={[caption]}
            style={{ lineWidth, captionSize: size }}
            onChange={(patch, continued) => {
              onBox(patchOf(patch, caption).box, continued);
            }}
          />
        </div>
      ) : null}
    </>
  );
}

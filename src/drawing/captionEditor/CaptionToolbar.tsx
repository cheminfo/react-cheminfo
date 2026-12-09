import { Button, ButtonGroup, HTMLSelect } from '@blueprintjs/core';
import type { Command } from 'prosemirror-state';
import type { ReactElement } from 'react';
import { useRef, useState } from 'react';

import { NumberInput } from '../../number/ui/NumberInput.tsx';
import type { CaptionBox } from '../core/captionBoxes.ts';
import type { TextAlign } from '../core/captions.ts';
import { CAPTION_SIZE_LIMITS } from '../core/captions.ts';
import type { FontChoice } from '../core/fonts.ts';
import { CAPTION_FONTS } from '../core/fonts.ts';
import { MOD_KEY, shortcutText } from '../core/platform.ts';

import { CaptionBoxPanel } from './CaptionBoxPanel.tsx';
import { CaptionSymbolPalette } from './CaptionSymbolPalette.tsx';
import type { CaptionSelectionStyle } from './captionCommands.ts';
import { setCaptionSize, toggleCaptionMark } from './captionCommands.ts';
import type { CaptionPanel } from './captionPanels.ts';
import { useCloseOnEscape } from './captionPanels.ts';
import { ALIGNMENTS, MARKS } from './captionToolbarChoices.ts';
import { useToolbarInView } from './toolbarInView.ts';

/** What the toolbar of a caption being typed is given. */
export interface CaptionToolbarProps {
  /** The styles of what is selected. */
  selection: CaptionSelectionStyle;
  /** The size of the caption, in points. */
  base: number;
  /** Run a command on the text, and give it the keys back. */
  run: (command: Command, refocus: boolean) => void;
  /** How the lines of the caption line up. */
  align: TextAlign;
  /** The font of the caption, as a CSS font family. */
  family: string;
  /**
   * The fonts offered.
   * @default CAPTION_FONTS
   */
  fonts?: readonly FontChoice[];
  /** Whether the digits and charges of formulas are set automatically. */
  chemical: boolean;
  /** Turn the automatic formulas on or off. */
  onChemical: (chemical: boolean) => void;
  /** Align the caption anew. */
  onAlign: (align: TextAlign) => void;
  /** Set the caption in another font. */
  onFamily: (family: string) => void;
  /**
   * The box the caption is set in, undefined for none.
   * @default undefined
   */
  box?: CaptionBox;
  /**
   * The drawing's line width, in points, which a border falls back on.
   * @default 1
   */
  lineWidth?: number;
  /**
   * Set the caption in another box, or in none; given, the toolbar offers
   * the box. `continued` is true while a slider is dragged on.
   * @default undefined — no box button
   */
  onBox?: (box: CaptionBox | undefined, continued?: boolean) => void;
  /** Keep the caption and close its box, as ⌘Enter does. */
  onDone: () => void;
}

/**
 * The styles of a caption being typed, over the box it is typed in: bold,
 * italic, subscript, superscript, the symbol palette (Greek letters, signs
 * and arrows) and the size of the selection, then the automatic formulas,
 * the font, the alignment and the box of the whole caption, and last the
 * tick that keeps it. Its buttons leave the keys with the text; one panel
 * opens at a time, and Escape closes it before the caption.
 * @param props - The styles of the selection, and how to change them.
 * @returns The toolbar.
 */
export function CaptionToolbar(props: CaptionToolbarProps): ReactElement {
  const {
    selection,
    base,
    run,
    align,
    family,
    fonts = CAPTION_FONTS,
    chemical,
    onChemical,
    onAlign,
    onFamily,
    box,
    lineWidth = 1,
    onBox,
    onDone,
  } = props;
  const [panel, setPanel] = useState<CaptionPanel>();
  const bar = useRef<HTMLDivElement>(null);
  // Placed again after every render, an open panel making it taller.
  useToolbarInView(bar);
  useCloseOnEscape(panel !== undefined, () => {
    setPanel(undefined);
    // A field of the panel may hold the keys: they go back to the text.
    run(() => true, true);
  });
  const toggle = (which: CaptionPanel) => (open: boolean) => {
    setPanel(open ? which : undefined);
  };
  return (
    <div
      ref={bar}
      className="caption-toolbar no-print"
      role="toolbar"
      aria-label="Caption style"
    >
      <ButtonGroup>
        {MARKS.map(({ mark, icon, label, hint }) => (
          <Button
            key={mark}
            size="small"
            variant="minimal"
            icon={icon}
            active={selection.active.has(mark)}
            aria-pressed={selection.active.has(mark)}
            aria-label={label}
            title={`${label}${hint}`}
            onMouseDown={(event) => {
              event.preventDefault();
            }}
            onClick={() => {
              run(toggleCaptionMark(mark), true);
            }}
          />
        ))}
      </ButtonGroup>
      <CaptionSymbolPalette
        family={family}
        latin={selection.latin}
        run={run}
        open={panel === 'symbols'}
        onOpen={toggle('symbols')}
      />
      <div
        className="caption-toolbar__size"
        title={`Size of the selection, in points (${shortcutText(['⇧', MOD_KEY, '>'])} larger, ${shortcutText(['⇧', MOD_KEY, '<'])} smaller)`}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            run(() => true, true);
          }
        }}
      >
        <NumberInput
          ariaLabel="Size of the selection, in points"
          size="small"
          value={selection.size}
          allowEmpty
          placeholder="—"
          min={CAPTION_SIZE_LIMITS.min}
          max={CAPTION_SIZE_LIMITS.max}
          step={1}
          onChange={(value?: number) => {
            if (value !== undefined) run(setCaptionSize(value, base), false);
          }}
        />
        <span className="caption-toolbar__unit">pt</span>
      </div>
      <Button
        size="small"
        variant="minimal"
        text="Auto MF"
        active={chemical}
        aria-pressed={chemical}
        aria-label="Automatic formulas"
        title="Automatic formulas: the digits and charges of CH2Cl2, CDCl3, Ca2+ or SO42- set as subscripts and superscripts. Off, the text stays on its line."
        onMouseDown={(event) => {
          event.preventDefault();
        }}
        onClick={() => {
          onChemical(!chemical);
        }}
      />
      <HTMLSelect
        iconName="caret-down"
        className="caption-toolbar__font"
        minimal
        value={family}
        aria-label="Font of the caption"
        title="Font of the caption"
        options={fonts.map((font) => ({
          value: font.family,
          label: font.name,
        }))}
        onChange={(event) => {
          onFamily(event.currentTarget.value);
        }}
      />
      <ButtonGroup>
        {ALIGNMENTS.map((choice) => (
          <Button
            key={choice.align}
            size="small"
            variant="minimal"
            icon={choice.icon}
            active={align === choice.align}
            aria-pressed={align === choice.align}
            aria-label={choice.title}
            title={choice.title}
            onMouseDown={(event) => {
              event.preventDefault();
            }}
            onClick={() => {
              onAlign(choice.align);
            }}
          />
        ))}
      </ButtonGroup>
      {onBox ? (
        <CaptionBoxPanel
          box={box}
          size={base}
          lineWidth={lineWidth}
          onBox={onBox}
          open={panel === 'box'}
          onOpen={toggle('box')}
        />
      ) : null}
      <Button
        className="caption-toolbar__done"
        size="small"
        variant="minimal"
        intent="primary"
        icon="tick"
        aria-label="Done"
        title={`Done (${shortcutText([MOD_KEY, 'Enter'])}, or click elsewhere). Escape drops the change.`}
        onMouseDown={(event) => {
          event.preventDefault();
        }}
        onClick={onDone}
      />
    </div>
  );
}

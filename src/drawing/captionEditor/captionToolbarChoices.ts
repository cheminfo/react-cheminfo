/**
 * The buttons of a caption's toolbar that come in a row: the styles of the
 * selection, and the alignments of the caption.
 */

import type { IconName } from '@blueprintjs/core';

import type { TextAlign } from '../core/captions.ts';
import { MOD_KEY, shortcutText } from '../core/platform.ts';

import type { CaptionMark } from './captionCommands.ts';

/** The styles the toolbar sets, in its order. */
export const MARKS: ReadonlyArray<{
  mark: CaptionMark;
  icon: IconName;
  label: string;
  /** What the tooltip adds to the label. */
  hint: string;
}> = [
  {
    mark: 'bold',
    icon: 'bold',
    label: 'Bold',
    hint: ` (${shortcutText([MOD_KEY, 'B'])})`,
  },
  {
    mark: 'italic',
    icon: 'italic',
    label: 'Italic',
    hint: ` (${shortcutText([MOD_KEY, 'I'])})`,
  },
  {
    mark: 'sub',
    icon: 'subscript',
    label: 'Subscript',
    hint: ` (${shortcutText([MOD_KEY, '='])})`,
  },
  {
    mark: 'sup',
    icon: 'superscript',
    label: 'Superscript',
    hint: ` (${shortcutText(['⇧', MOD_KEY, '='])})`,
  },
];

/** The alignments of a caption, in the toolbar's order. */
export const ALIGNMENTS: ReadonlyArray<{
  align: TextAlign;
  icon: IconName;
  title: string;
}> = [
  { align: 'left', icon: 'align-left', title: 'Align left' },
  { align: 'center', icon: 'align-center', title: 'Centre' },
  { align: 'right', icon: 'align-right', title: 'Align right' },
];

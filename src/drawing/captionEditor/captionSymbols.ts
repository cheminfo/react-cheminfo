/**
 * The commands of a caption's symbol palette: type a character at the caret,
 * or make the selected letters Greek as the Symbol font does. The characters
 * are the family's, in `symbols/core/symbols.ts`.
 */

import type { Command, EditorState } from 'prosemirror-state';

import { hasLatinLetter, latinToGreek } from '../core/symbolFont.ts';

import { captionSchema } from './captionSchema.ts';

/**
 * Type a character where the caret is, in the styles of what is typed there,
 * in place of the selection.
 * @param symbol - The character.
 * @returns The command.
 */
export function insertCaptionSymbol(symbol: string): Command {
  return (state, dispatch) => {
    dispatch?.(state.tr.insertText(symbol).scrollIntoView());
    return true;
  };
}

/**
 * Make the selected Latin letters Greek, as the Symbol font sets them
 * (a → α, D → Δ), each run keeping its styles. It does nothing when the
 * selection holds no Latin letter.
 * @param state - The editor state.
 * @param dispatch - Where the change goes.
 * @returns Whether a letter was made Greek.
 */
export const greekCaptionSelection: Command = (state, dispatch) => {
  const { from, to, empty } = state.selection;
  if (empty) return false;
  const tr = state.tr;
  state.doc.nodesBetween(from, to, (node, position) => {
    if (!node.text) return;
    const start = Math.max(from, position);
    const end = Math.min(to, position + node.nodeSize);
    const text = node.text.slice(start - position, end - position);
    const greek = latinToGreek(text);
    // A Greek letter is one character, as the Latin one was, so the
    // positions of the runs still to come do not move.
    if (greek !== text) {
      tr.replaceWith(start, end, captionSchema.text(greek, node.marks));
    }
  });
  if (!tr.docChanged) return false;
  dispatch?.(tr.scrollIntoView());
  return true;
};

/**
 * Whether the selection holds a Latin letter, which
 * {@link greekCaptionSelection} would make Greek.
 * @param state - The editor state.
 * @returns Whether it holds one.
 */
export function selectionHasLatinLetter(state: EditorState): boolean {
  const { from, to, empty } = state.selection;
  return !empty && hasLatinLetter(state.doc.textBetween(from, to, '\n', '\n'));
}

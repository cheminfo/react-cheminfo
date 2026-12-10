/**
 * Typing a symbol by its LaTeX name: `\alpha` becomes α as its last letter is
 * typed, and Backspace right after gives `\alpha` back.
 */

import { InputRule, inputRules, undoInputRule } from 'prosemirror-inputrules';
import { keymap } from 'prosemirror-keymap';
import type { Plugin } from 'prosemirror-state';

import { SYMBOL_COMMAND, symbolOfCommand } from '../../symbols/core/symbols.ts';

/**
 * The plugins that turn a typed command into its symbol (`\alpha` → α,
 * `\pm` → ±), from the family's symbol list.
 *
 * - A command the list does not hold stays as it was typed.
 * - Backspace right after the change gives the command back.
 * - `captionKeys` includes them, before the base keymap, which would take
 *   Backspace first.
 * @returns The plugins.
 */
export function symbolInput(): Plugin[] {
  const rule = new InputRule(SYMBOL_COMMAND, (state, match, start, end) => {
    const symbol = symbolOfCommand(match.groups?.command ?? '');
    return symbol === undefined
      ? null
      : state.tr.insertText(symbol, start, end);
  });
  return [inputRules({ rules: [rule] }), keymap({ Backspace: undoInputRule })];
}

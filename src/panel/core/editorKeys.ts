/**
 * The keys every editor of the family answers the same way, read off a key
 * event: undo and redo, and the keys that move the view. A site keeps its own
 * tool and selection keys beside them.
 */

import { focusedControl, keyBelongsTo } from './focusedControl.ts';
import { isEditingField } from './isEditingField.ts';

/** What one of the keys shared by every editor asks for. */
export type EditorKeyAction = 'undo' | 'redo' | 'fit' | 'zoomIn' | 'zoomOut';

/** The parts of a key event the shared keys are read from. */
export interface EditorKeyEvent {
  /** The key, as `KeyboardEvent.key` names it. */
  key: string;
  /** Whether Control is held. */
  ctrlKey: boolean;
  /** Whether Command is held. */
  metaKey: boolean;
  /** Whether Shift is held. */
  shiftKey: boolean;
  /** Whether Alt is held. */
  altKey: boolean;
}

/**
 * Whether a key event belongs to somewhere a key types rather than commands:
 * a field, an editable region, or anything inside a dialog — and, given the
 * key, Space and Enter while a focused control acts on them ({@link
 * keyBelongsTo}): a button, a checkbox, a menu, a link for Enter, a radio, a
 * tab or the option of a single list until it is chosen. After a click on a
 * slider, on the speed already chosen or on the row already selected, Space
 * is the page's: a viewer plays.
 * @param target - What the event was delivered to.
 * @param key - The key, as `KeyboardEvent.key` names it.
 * @default key undefined — only where every key types is asked
 * @returns Whether the page's keys leave it alone.
 */
export function isTypingTarget(
  target: EventTarget | null,
  key?: string,
): boolean {
  if (isEditingField(target)) return true;
  if (!(target instanceof HTMLElement)) return false;
  if (target.closest('[role="dialog"]') !== null) return true;
  if (key !== ' ' && key !== 'Enter') return false;
  return keyBelongsTo(key, focusedControl(target));
}

/**
 * What a key asks of an editor, among the keys every editor shares: Ctrl+Z
 * (Command+Z) undoes, Shift+Ctrl+Z and Ctrl+Y redo, `f` frames the figure,
 * `+` or `=` zooms in and `-` zooms out.
 * @param event - The key event.
 * @returns The action, or undefined for a key the site handles itself.
 */
export function editorKeyAction(
  event: EditorKeyEvent,
): EditorKeyAction | undefined {
  if (event.altKey) return undefined;
  if (event.ctrlKey || event.metaKey) {
    const key = event.key.toLowerCase();
    if (key === 'y') return 'redo';
    if (key === 'z') return event.shiftKey ? 'redo' : 'undo';
    return undefined;
  }
  return VIEW_KEYS[event.key];
}

const VIEW_KEYS: Readonly<Partial<Record<string, EditorKeyAction>>> = {
  f: 'fit',
  '+': 'zoomIn',
  '=': 'zoomIn',
  '-': 'zoomOut',
};

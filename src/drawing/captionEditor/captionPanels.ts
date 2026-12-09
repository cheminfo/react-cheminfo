/**
 * The panels a caption's toolbar opens on the far side of the bar from the
 * caption, the symbols and the box: one at a time, closed by Escape before
 * the caption is.
 */

import type { MouseEvent } from 'react';
import { useEffect } from 'react';

/** The panels of a caption's toolbar. */
export type CaptionPanel = 'symbols' | 'box';

/**
 * Close an open panel on Escape, heard before the caption box hears it, which
 * would drop the caption.
 * @param open - Whether the panel is open.
 * @param close - Close it.
 */
export function useCloseOnEscape(open: boolean, close: () => void): void {
  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      close();
    };
    globalThis.addEventListener('keydown', closeOnEscape, true);
    return () => {
      globalThis.removeEventListener('keydown', closeOnEscape, true);
    };
  }, [open, close]);
}

/**
 * Leave the caret where it is in the text on a press, a disabled button
 * included.
 * @param event - The press.
 */
export function keepCaret(event: MouseEvent): void {
  event.preventDefault();
}

/**
 * Leave the caret in the text on a press anywhere but in a field, which takes
 * the keys to be typed in: a label, a swatch, a slider, the picker's square.
 * Pressed anywhere else, the keys would leave the caption, which closes it.
 * @param event - The press.
 */
export function keepCaretOutsideFields(event: MouseEvent): void {
  const target = event.target;
  if (
    target instanceof HTMLInputElement ||
    target instanceof HTMLSelectElement ||
    target instanceof HTMLTextAreaElement
  ) {
    return;
  }
  event.preventDefault();
}

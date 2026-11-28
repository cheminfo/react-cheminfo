/**
 * A page's shortcuts in layers, read by one listener on the window — after
 * every control's own handlers —, a key offered to each layer in its order
 * until one takes it. Whose key it is (`isTypingTarget`) is asked once,
 * the same way for every layer: a layer reads a key the focused control owns
 * — a text field's typing, a button's Space — only when it says so, and no
 * layer reads a key something else already handled. A stage, its tool, the
 * page's undo and a command palette then never depend on which node of the
 * document happens to hear a key first.
 */

import { useEffect, useEffectEvent } from 'react';

import { isTypingTarget } from '../../panel/core/keyTargets.ts';

/** One layer of a page's shortcuts. */
export interface KeyLayer {
  /** Its place among the layers: a lower one is offered a key first. */
  order: number;
  /**
   * Read a key.
   * @param event - The key.
   * @returns `true` when it took the key, whose default is then prevented.
   */
  onKey: (event: KeyboardEvent) => boolean;
  /**
   * It reads the keys a focused control owns too: a palette's Esc while its
   * own search field has the focus, a shortcut that works anywhere.
   * @default false
   */
  overFocus?: boolean;
}

/** The layers listening, in their order; layers of one order as they came. */
const layers: KeyLayer[] = [];
let listening = false;

/**
 * Add a layer to the page's shortcuts until the returned function is called.
 * @param layer - The layer.
 * @returns The function that takes it away.
 */
export function addKeyLayer(layer: KeyLayer): () => void {
  const after = layers.findIndex((other) => other.order > layer.order);
  layers.splice(after === -1 ? layers.length : after, 0, layer);
  if (!listening && typeof globalThis.addEventListener === 'function') {
    globalThis.addEventListener('keydown', listener);
    listening = true;
  }
  return () => {
    const at = layers.indexOf(layer);
    if (at !== -1) layers.splice(at, 1);
    if (layers.length > 0 || !listening) return;
    globalThis.removeEventListener('keydown', listener);
    listening = false;
  };
}

/**
 * A layer of the page's shortcuts while the component is mounted, reading
 * the latest `onKey` it was given.
 * @param layer - The layer, or `null` while the component reads no key.
 */
export function useKeyLayer(layer: KeyLayer | null): void {
  const read = useEffectEvent((event: KeyboardEvent) =>
    layer === null ? false : layer.onKey(event),
  );
  const order = layer?.order;
  const overFocus = layer?.overFocus ?? false;
  useEffect(() => {
    if (order === undefined) return;
    return addKeyLayer({ order, overFocus, onKey: (event) => read(event) });
  }, [order, overFocus]);
}

/**
 * Offer a key to the layers in their order.
 * @param event - The key.
 * @returns Whether a layer took it.
 */
export function offerKey(event: KeyboardEvent): boolean {
  if (event.defaultPrevented) return false;
  const focused = isTypingTarget(event.target, event.key);
  for (const layer of layers) {
    if (focused && layer.overFocus !== true) continue;
    if (!layer.onKey(event)) continue;
    event.preventDefault();
    return true;
  }
  return false;
}

function listener(event: KeyboardEvent): void {
  offerKey(event);
}

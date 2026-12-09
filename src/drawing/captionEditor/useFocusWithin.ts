import { useRef } from 'react';

/** The handlers telling an element where the keys are. */
export interface FocusWithinHandlers {
  /** Spread on the element: the keys came into it. */
  onFocus: () => void;
  /** Spread on the element: the keys left something in it. */
  onBlur: () => void;
}

/**
 * Hear the keys leave an element and everything React renders in it, a menu
 * or a picker it opens in a portal included, since React hears focus there as
 * inside. A blur counts only once the keys have not come back by the next
 * task, so a remount that takes them away and straight back, or a press that
 * moves them into a portalled menu, keeps the element.
 * @param onLeave - Called once the keys are elsewhere.
 * @returns The handlers to spread on the element.
 */
export function useFocusWithin(onLeave: () => void): FocusWithinHandlers {
  const inside = useRef(false);
  return {
    onFocus: () => {
      inside.current = true;
    },
    onBlur: () => {
      inside.current = false;
      setTimeout(() => {
        if (!inside.current) onLeave();
      }, 0);
    },
  };
}

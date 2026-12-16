/**
 * How a visitor moves around a canvas, the same on every one of ours: the
 * wheel zooms about the point under the pointer — a pinch reaches the page as
 * a wheel with Ctrl held, and zooms the same way — and a drag with the right
 * or the middle button pans, over an item as over empty space. The left
 * button is left to the tools: a press on an item takes it, a drag across
 * empty space selects what it encloses. The browser's own menu is refused over
 * the canvas so the right button is free to pan; a text field keeps its menu.
 * On a tablet two fingers pan and pinch, and once a pen has been used one
 * finger pans while the pen draws (`followTouches`).
 *
 * The listeners are the element's own and attached once: React hears the
 * wheel passively, so the page would scroll under the zoom. They read the
 * camera through a ref refreshed on every commit.
 */

import type { RefObject } from 'react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { followPointer } from '../../hooks/ui/followPointer.ts';
import type { Camera } from '../core/camera.ts';
import { pannedCamera, wheelZoomFactor, zoomAround } from '../core/camera.ts';

import { followTouches, isTextField } from './touchNavigation.ts';

/** What {@link useCanvasNavigation} moves, and where it says so. */
export interface CanvasNavigationOptions {
  /** Where the view looks now; `null` while it is not laid out. */
  camera: Camera | null;
  /**
   * Called with where the view looks next, on every wheel turn, drag step
   * and move of the fingers.
   */
  onCamera: (camera: Camera) => void;
}

/** What {@link useCanvasNavigation} says about the gesture under way. */
export interface CanvasNavigation {
  /** Whether a button is dragging the view, for a grabbing cursor. */
  panning: boolean;
}

/**
 * Zoom a canvas with the wheel and pan it with the right or the middle button,
 * or with the fingers on a tablet.
 * @param ref - The element the canvas fills, which hears the gestures.
 * @param options - See {@link CanvasNavigationOptions}.
 * @returns See {@link CanvasNavigation}.
 */
export function useCanvasNavigation(
  ref: RefObject<HTMLElement | null>,
  options: CanvasNavigationOptions,
): CanvasNavigation {
  const latest = useRef(options);
  useLayoutEffect(() => {
    latest.current = options;
  });
  const [panning, setPanning] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (element === null) return;
    // What ends the pan under way, or `null` while none is.
    let stopPan: (() => void) | null = null;

    function onWheel(event: WheelEvent) {
      const { camera, onCamera } = latest.current;
      if (camera === null || element === null) return;
      event.preventDefault();
      const rect = element.getBoundingClientRect();
      onCamera(
        zoomAround(camera, wheelZoomFactor(event, rect.height), {
          x: event.clientX - rect.left - rect.width / 2,
          y: event.clientY - rect.top - rect.height / 2,
        }),
      );
    }
    function onPointerDown(event: PointerEvent) {
      const { button, target, pointerId } = event;
      if (button !== 1 && button !== 2) return;
      if (stopPan !== null || element === null) return;
      if (isTextField(target) || latest.current.camera === null) return;
      // The middle button would otherwise start the browser's autoscroll.
      event.preventDefault();
      let { clientX: x, clientY: y } = event;
      setPanning(true);
      stopPan = followPointer(element, pointerId, {
        move: (move) => {
          const { camera, onCamera } = latest.current;
          if (camera === null) return;
          onCamera(pannedCamera(camera, move.clientX - x, move.clientY - y));
          x = move.clientX;
          y = move.clientY;
        },
        end: () => {
          stopPan = null;
          setPanning(false);
        },
      });
    }
    function onContextMenu(event: MouseEvent) {
      if (!isTextField(event.target)) event.preventDefault();
    }

    const stopTouches = followTouches(element, () => latest.current);
    element.addEventListener('wheel', onWheel, { passive: false });
    element.addEventListener('pointerdown', onPointerDown);
    element.addEventListener('contextmenu', onContextMenu);
    return () => {
      element.removeEventListener('wheel', onWheel);
      element.removeEventListener('pointerdown', onPointerDown);
      element.removeEventListener('contextmenu', onContextMenu);
      stopTouches();
      stopPan?.();
    };
  }, [ref]);

  return { panning };
}

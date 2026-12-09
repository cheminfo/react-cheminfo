// @vitest-environment jsdom
import { expect, test } from 'vitest';

import { CLICK_SLOP } from '../followPointer.ts';
import { followPressPastSlop } from '../followPressPastSlop.ts';
import { createPointerDrags } from '../pointerDrags.ts';

import { surface } from './captureSurface.ts';

/**
 * A pointer event at a point, as the browser dispatches it.
 * @param type - Its type.
 * @param pointerId - Its pointer.
 * @param clientX - Where it is across.
 * @param clientY - Where it is down.
 * @returns The event.
 */
function at(type: string, pointerId: number, clientX = 0, clientY = 0) {
  return Object.assign(new Event(type), { pointerId, clientX, clientY });
}

/**
 * A press on an element, followed past the slop, with what it told.
 * @param tracked - The pointers the browser tracks.
 * @returns The element, the pointers it holds, what was told and the stop.
 */
function pressed(tracked: readonly number[] = [1]) {
  const { element, held } = surface(tracked);
  const told: string[] = [];
  const stop = followPressPastSlop(
    { currentTarget: element, pointerId: 1, clientX: 10, clientY: 10 },
    {
      move: (event) => told.push(`move ${event.clientX},${event.clientY}`),
      end: (event, how) => told.push(`end ${how} ${event?.type ?? 'none'}`),
    },
  );
  return { element, held, told, stop };
}

test('a press released short of the slop is a click: no move is told, nothing is held, and the page hears it no more', () => {
  const { held, told } = pressed();
  const short = 10 + CLICK_SLOP - 1;
  document.dispatchEvent(at('pointermove', 1, short, 10));
  const heldMeanwhile = held.has(1);
  document.dispatchEvent(at('pointerup', 1, short, 10));
  document.dispatchEvent(at('pointermove', 1, 50, 50));
  document.dispatchEvent(at('pointerup', 1, 50, 50));

  expect([told, heldMeanwhile]).toStrictEqual([
    ['end released pointerup'],
    false,
  ]);
});

test('past the slop the press is captured, the move that crossed it told first, and the drag ends once', () => {
  const { element, held, told } = pressed();
  document.dispatchEvent(at('pointermove', 2, 90, 90));
  document.dispatchEvent(at('pointermove', 1, 10, 10 + CLICK_SLOP));
  const heldWhileDragging = held.has(1);
  element.dispatchEvent(at('pointermove', 1, 20, 30));
  document.dispatchEvent(at('pointermove', 1, 99, 99));
  element.dispatchEvent(at('pointerup', 1, 20, 30));
  element.dispatchEvent(at('pointermove', 1, 40, 40));

  expect([told, heldWhileDragging, held.has(1)]).toStrictEqual([
    ['move 10,13', 'move 20,30', 'end released pointerup'],
    true,
    false,
  ]);
});

test('a press cancelled short of the slop ends cancelled; one whose pointer is gone as it crosses it ends at once, its move untold', () => {
  const cancelled = pressed();
  document.dispatchEvent(at('pointercancel', 1));
  const gone = pressed([]);
  document.dispatchEvent(at('pointermove', 1, 30, 10));

  expect([cancelled.told, gone.told]).toStrictEqual([
    ['end cancelled pointercancel'],
    ['end cancelled none'],
  ]);
});

test('stopping a press tells nothing more, short of the slop or past it, and lets the pointer go', () => {
  const waiting = pressed();
  waiting.stop?.();
  document.dispatchEvent(at('pointermove', 1, 30, 10));
  document.dispatchEvent(at('pointerup', 1, 30, 10));
  const dragging = pressed();
  document.dispatchEvent(at('pointermove', 1, 30, 10));
  dragging.stop?.();
  dragging.element.dispatchEvent(at('pointermove', 1, 40, 10));
  dragging.element.dispatchEvent(at('pointerup', 1, 40, 10));

  expect([waiting.told, dragging.told, dragging.held.has(1)]).toStrictEqual([
    [],
    ['move 30,10'],
    false,
  ]);
});

test('the drags of a surface follow a click until it is released, and the same pointer may press again', () => {
  const { element } = surface([1]);
  const drags = createPointerDrags(followPressPastSlop);
  const press = {
    currentTarget: element,
    pointerId: 1,
    clientX: 0,
    clientY: 0,
  };
  const first = drags.follow(press, { move: () => undefined });
  const during = drags.follows(1);
  document.dispatchEvent(at('pointerup', 1));
  const after = drags.follows(1);
  const again = drags.follow(press, { move: () => undefined });

  expect([first, during, after, again]).toStrictEqual([
    true,
    true,
    false,
    true,
  ]);
});

// @vitest-environment jsdom
import { expect, test } from 'vitest';

import type { PointerDragHandlers } from '../pointerDrag.ts';
import { startPointerDrag } from '../pointerDrag.ts';
import { createPointerDrags } from '../pointerDrags.ts';

import { pointer, surface } from './captureSurface.ts';

/**
 * The drags of a surface, followed by `startPointerDrag`, each telling what
 * it does under the name of its pointer.
 * @param tracked - The pointers the browser tracks.
 * @returns The drags, what each pointer's press does, what they told, and the
 *   pointers the surface holds.
 */
function dragsOn(tracked: readonly number[]) {
  const { element, held } = surface(tracked);
  const drags = createPointerDrags(startPointerDrag);
  const told: string[] = [];
  const follow = (pointerId: number, name = String(pointerId)) =>
    drags.follow(
      { currentTarget: element, pointerId },
      {
        onMove: (event) => told.push(`${name} move ${event.clientX}`),
        onEnd: (how, event) =>
          told.push(`${name} ${how} ${event?.type ?? 'with no event'}`),
      },
    );
  return { element, held, drags, follow, told };
}

test('several pointers are followed at once, each its own moves and end; a pointer whose drag runs is not followed twice', () => {
  const { element, held, drags, follow, told } = dragsOn([1, 2]);
  const started = [follow(1, 'a'), follow(2, 'b'), follow(1, 'again')];
  const during = [drags.count(), drags.follows(1), drags.follows(2), [...held]];
  element.dispatchEvent(pointer('pointermove', 1, 10));
  element.dispatchEvent(pointer('pointermove', 2, 20));
  element.dispatchEvent(pointer('pointerup', 1, 12));
  const after = [drags.count(), drags.follows(1), drags.follows(2), [...held]];
  const next = follow(1, 'c');
  element.dispatchEvent(pointer('pointercancel', 2));
  element.dispatchEvent(pointer('pointermove', 1, 14));

  expect([started, during, after, next, told]).toStrictEqual([
    [true, true, false],
    [2, true, true, [1, 2]],
    [1, false, true, [2]],
    true,
    [
      'a move 10',
      'b move 20',
      'a released pointerup',
      'b cancelled pointercancel',
      'c move 14',
    ],
  ]);
});

test('a pointer already gone ends its drag at once, told before follow returns, and is not followed', () => {
  const { drags, follow, told } = dragsOn([1]);
  told.push(`runs ${follow(7)}`);

  expect([told, drags.count(), drags.follows(7)]).toStrictEqual([
    ['7 cancelled with no event', 'runs false'],
    0,
    false,
  ]);
});

test('cancelling ends every drag that runs, each told cancelled with no event and its pointer let go; its pointer can be followed again', () => {
  const { element, held, drags, follow, told } = dragsOn([1, 2]);
  follow(1);
  follow(2);
  element.dispatchEvent(pointer('pointerup', 2, 5));
  drags.cancel();
  const after = [drags.count(), [...held]];
  element.dispatchEvent(pointer('pointermove', 1, 30));
  element.dispatchEvent(pointer('pointerup', 1, 30));
  const again = follow(1);

  expect([told, after, again, drags.count()]).toStrictEqual([
    ['2 released pointerup', '1 cancelled with no event'],
    [0, []],
    true,
    1,
  ]);
});

test('stopping ends every drag that runs telling nothing, its pointer let go', () => {
  const { element, held, drags, follow, told } = dragsOn([1, 2]);
  follow(1);
  follow(2);
  drags.stop();
  element.dispatchEvent(pointer('pointermove', 1, 30));
  element.dispatchEvent(pointer('pointerup', 2, 30));

  expect([told, drags.count(), [...held]]).toStrictEqual([[], 0, []]);
});

test('a stand-in follows presses no browser makes, its drags handed only what a gesture reads of an event', () => {
  const handlers = new Map<number, PointerDragHandlers<{ clientX: number }>>();
  const stopped: number[] = [];
  const drags = createPointerDrags<{ pointerId: number }, { clientX: number }>(
    (press, told) => {
      handlers.set(press.pointerId, told);
      return () => stopped.push(press.pointerId);
    },
  );
  const moves: number[] = [];
  drags.follow({ pointerId: 4 }, { onMove: (at) => moves.push(at.clientX) });
  handlers.get(4)?.onMove({ clientX: 9 });
  drags.stop();

  expect([moves, stopped, drags.count()]).toStrictEqual([[9], [4], 0]);
});

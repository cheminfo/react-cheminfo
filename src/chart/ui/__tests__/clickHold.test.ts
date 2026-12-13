import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import type { DragBox } from '../../core/dragGeometry.ts';
import {
  DOUBLE_CLICK_DELAY,
  DOUBLE_CLICK_DISTANCE,
  DOUBLE_TAP_DISTANCE,
  createClickHold,
} from '../clickHold.ts';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

/**
 * A press let go where it went down.
 * @param x - Where, across.
 * @param pointerType - What made it, a mouse when left unsaid.
 * @returns The press, as a release reads it.
 */
function pressAt(x: number, pointerType?: string): DragBox {
  return {
    fromX: x,
    fromY: 100,
    toX: x,
    toY: 100,
    ...(pointerType === undefined ? {} : { pointerType }),
  };
}

test('a click is held for the double-click delay, then reported once', () => {
  const hold = createClickHold();
  const told: string[] = [];

  expect(hold.released(pressAt(100))).toBe(false);

  hold.hold(() => told.push('first'));
  vi.advanceTimersByTime(DOUBLE_CLICK_DELAY - 1);

  expect(told).toStrictEqual([]);

  vi.advanceTimersByTime(1);

  expect(told).toStrictEqual(['first']);

  // Its wait is over, so a press on the same spot starts a wait of its own.
  expect(hold.released(pressAt(100))).toBe(false);

  vi.advanceTimersByTime(DOUBLE_CLICK_DELAY);

  expect(told).toStrictEqual(['first']);
});

test('a second click near the first is a double click, and neither is reported', () => {
  const hold = createClickHold();
  const told: string[] = [];

  hold.released(pressAt(100));
  hold.hold(() => told.push('first'));

  expect(hold.released(pressAt(100 + DOUBLE_CLICK_DISTANCE))).toBe(true);

  vi.advanceTimersByTime(2 * DOUBLE_CLICK_DELAY);

  expect(told).toStrictEqual([]);
});

test('thirty units apart is a double tap for a finger and two clicks for a mouse', () => {
  const told: string[] = [];
  const mouse = createClickHold();
  mouse.released(pressAt(100));
  mouse.hold(() => told.push('mouse'));

  expect(mouse.released(pressAt(130))).toBe(false);
  // Told at once: the second click said the first was a single one.
  expect(told).toStrictEqual(['mouse']);

  const finger = createClickHold();
  finger.released(pressAt(100, 'touch'));
  finger.hold(() => told.push('finger'));

  expect(DOUBLE_TAP_DISTANCE).toBe(40);
  expect(finger.released(pressAt(130, 'touch'))).toBe(true);

  vi.advanceTimersByTime(2 * DOUBLE_CLICK_DELAY);

  expect(told).toStrictEqual(['mouse']);
});

test('a drag made while a click is held reports the click first, and is held itself never', () => {
  const hold = createClickHold();
  const told: string[] = [];
  hold.released(pressAt(100));
  hold.hold(() => told.push('click'));

  expect(hold.released({ fromX: 100, fromY: 100, toX: 300, toY: 120 })).toBe(
    false,
  );
  expect(told).toStrictEqual(['click']);
  // Nothing waits on the drag, so a click at its end is a single click.
  expect(hold.released({ fromX: 300, fromY: 120, toX: 300, toY: 120 })).toBe(
    false,
  );
});

test('cancel drops the held click and flush reports it now', () => {
  const hold = createClickHold();
  const told: string[] = [];

  hold.released(pressAt(100));
  hold.hold(() => told.push('dropped'));
  hold.cancel();
  hold.released(pressAt(200));
  hold.hold(() => told.push('flushed'));
  hold.flush();

  expect(told).toStrictEqual(['flushed']);

  vi.advanceTimersByTime(2 * DOUBLE_CLICK_DELAY);

  expect(told).toStrictEqual(['flushed']);

  // Nothing held, so a report is told at once.
  hold.hold(() => told.push('unheld'));

  expect(told).toStrictEqual(['flushed', 'unheld']);
});

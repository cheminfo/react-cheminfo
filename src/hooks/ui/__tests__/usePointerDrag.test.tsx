// @vitest-environment jsdom
import type { ReactElement } from 'react';
import { act } from 'react';
import type { Root } from 'react-dom/client';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { usePointerDrag } from '../usePointerDrag.ts';

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
  told.length = 0;
});

/** What the handle told, each entry naming the render whose handler told it. */
const told: string[] = [];

/**
 * A handle dragged by the pointer, its handlers naming the render they come from.
 * @param props - The render's name, and whether a press starts a drag.
 * @param props.render - The render's name.
 * @param props.enabled - A press starts a drag.
 * @returns The handle.
 */
function Handle(props: { render: string; enabled: boolean }): ReactElement {
  const { render, enabled } = props;
  const { onPointerDown } = usePointerDrag({
    onPress: () => {
      if (enabled) told.push(`${render}: start`);
      return enabled;
    },
    onMove: (event) => told.push(`${render}: move ${event.clientX}`),
    onEnd: () => told.push(`${render}: end`),
  });
  return <span className="handle" onPointerDown={onPointerDown} />;
}

/**
 * A handle telling how its drag ended and where it was let go.
 * @returns The handle.
 */
function Dropped(): ReactElement {
  const { onPointerDown } = usePointerDrag({
    onMove: () => undefined,
    onEnd: (how, event) => told.push(`${how} at ${event?.clientX ?? 'none'}`),
  });
  return <span className="handle" onPointerDown={onPointerDown} />;
}

function draw(render: string, enabled = true): HTMLElement {
  return mount(<Handle render={render} enabled={enabled} />);
}

function mount(handle: ReactElement): HTMLElement {
  act(() => root.render(handle));
  const element = host.querySelector<HTMLElement>('.handle');
  if (element === null) throw new Error('no handle');
  const held = new Set<number>();
  Object.assign(element, {
    setPointerCapture: (id: number) => held.add(id),
    hasPointerCapture: (id: number) => held.has(id),
    releasePointerCapture: (id: number) => held.delete(id),
  });
  return element;
}

function pointer(
  element: Element,
  type: string,
  clientX: number,
  pointerId = 1,
  button = 0,
): void {
  const event = new MouseEvent(type, { bubbles: true, clientX, button });
  Object.defineProperty(event, 'pointerId', { value: pointerId });
  act(() => {
    element.dispatchEvent(event);
  });
}

test('a drag tells the handlers of the latest render, even those of a render after its press', () => {
  const element = draw('first');
  pointer(element, 'pointerdown', 10);
  pointer(element, 'pointermove', 12);
  draw('second');
  pointer(element, 'pointermove', 14);
  pointer(element, 'pointerup', 14);

  expect(told).toStrictEqual([
    'first: start',
    'first: move 12',
    'second: move 14',
    'second: end',
  ]);
});

test('a second pointer pressed during a drag starts nothing, and a press the handle refuses starts nothing', () => {
  const element = draw('one');
  pointer(element, 'pointerdown', 10, 1);
  pointer(element, 'pointerdown', 50, 2);
  pointer(element, 'pointermove', 60, 2);
  pointer(element, 'pointerup', 60, 2);
  pointer(element, 'pointerup', 10, 1);
  draw('off', false);
  pointer(element, 'pointerdown', 10);
  pointer(element, 'pointermove', 20);

  expect(told).toStrictEqual(['one: start', 'one: end']);
});

test('a press of another button than the main one starts nothing, the handle never asked', () => {
  const element = draw('right');
  pointer(element, 'pointerdown', 10, 1, 2);
  pointer(element, 'pointermove', 20);
  pointer(element, 'pointerup', 20);
  pointer(element, 'pointerdown', 30, 1, 0);

  expect(told).toStrictEqual(['right: start']);
});

test('a handle unmounted mid-drag stops following its pointer, telling nothing', () => {
  const element = draw('gone');
  pointer(element, 'pointerdown', 10);
  act(() => root.render(<span />));
  pointer(element, 'pointermove', 30);
  pointer(element, 'pointerup', 30);

  expect(told).toStrictEqual(['gone: start']);
});

test('a drag hands on the event that ended it: the release where it was let go, or the cancel', () => {
  const element = mount(<Dropped />);
  pointer(element, 'pointerdown', 10);
  pointer(element, 'pointerup', 25);
  pointer(element, 'pointerdown', 30);
  pointer(element, 'pointercancel', 0);

  expect(told).toStrictEqual(['released at 25', 'cancelled at 0']);
});

// @vitest-environment jsdom
/**
 * The floor telling its caller that it made the editor's box taller.
 *
 * The editor fits a structure to its box when the structure is loaded, and the
 * floor is written a frame later, so a box the floor raised holds a structure
 * fitted to a shorter one. jsdom lays nothing out: the box measures whatever
 * floor was written on it, or the height it was given, and the resize and frame
 * callbacks are run by hand.
 */

import { act } from 'react';
import type { Root } from 'react-dom/client';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { useToolbarFloor } from '../useToolbarFloor.ts';

import { editor } from './toolbarEditor.ts';

let container: HTMLDivElement;
let observed: Array<() => void>;
let frames: Array<() => void>;
let raises: number;

/** Records what it is told to watch; the test says when a size changed. */
class ResizeProbe {
  readonly #callback: () => void;

  public constructor(callback: () => void) {
    this.#callback = callback;
  }

  public observe(): void {
    observed.push(this.#callback);
  }

  public unobserve(): void {
    // The hook only ever disconnects.
  }

  public disconnect(): void {
    // Nothing is held.
  }
}

beforeEach(() => {
  observed = [];
  frames = [];
  raises = 0;
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('ResizeObserver', ResizeProbe);
  vi.stubGlobal('requestAnimationFrame', (run: () => void) => {
    frames.push(run);
    return frames.length;
  });
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
  container = document.createElement('div');
  document.body.append(container);
});

afterEach(() => {
  container.remove();
  vi.unstubAllGlobals();
});

function Floor(props: { minHeight: number }) {
  const { minHeight } = props;
  const ref = useToolbarFloor({ minHeight, onRaise: () => raises++ });
  return <div ref={ref} data-testid="floor" />;
}

/**
 * Mount the floor in a box measuring what is written on it.
 * @param minHeight - The height asked for.
 * @param height - What the box measures before any floor is written.
 * @returns The root and the box.
 */
function mount(
  minHeight: number,
  height: number,
): { root: Root; box: HTMLElement } {
  const root = createRoot(container);
  act(() => root.render(<Floor minHeight={minHeight} />));
  const box = container.querySelector<HTMLElement>('[data-testid="floor"]');
  if (box === null) throw new Error('the probe drew no box');
  Object.defineProperty(box, 'offsetHeight', {
    get: () => Math.max(height, Number.parseFloat(box.style.minHeight) || 0),
  });
  return { root, box };
}

async function addEditor(box: HTMLElement, toolbarHeight: number) {
  box.append(editor(toolbarHeight).element);
  await act(async () => {
    await Promise.resolve();
  });
}

function resizeAndPaint(): void {
  for (const callback of observed) callback();
  for (const frame of frames.splice(0)) frame();
}

test('a floor that makes the box taller says so, once', async () => {
  const { root, box } = mount(200, 200);
  await addEditor(box, 361);
  resizeAndPaint();

  expect(box.style.minHeight).toBe('363px');
  expect(raises).toBe(1);

  resizeAndPaint();

  expect(raises).toBe(1);

  act(() => root.unmount());
});

test('a box already as tall as the floor is not raised', async () => {
  const { root, box } = mount(200, 400);
  await addEditor(box, 361);
  resizeAndPaint();

  expect(box.style.minHeight).toBe('363px');
  expect(raises).toBe(0);

  act(() => root.unmount());
});

test('a rebuilt editor in a box the floor already raised is not raised again', async () => {
  const { root, box } = mount(200, 200);
  await addEditor(box, 361);
  resizeAndPaint();
  box.replaceChildren();
  await addEditor(box, 361);
  resizeAndPaint();

  expect(raises).toBe(1);

  act(() => root.unmount());
});

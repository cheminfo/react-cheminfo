// @vitest-environment jsdom
/**
 * The editor rebuilding its canvas when the toolbar floor made the box taller
 * than the one the structure was fitted to.
 *
 * jsdom has no layout, so the floor's report is called by hand: the real floor
 * hook runs, and the one thing taken from it is the callback the editor gave it.
 * react-ocl's editors are stood in for by `canvasEditorStandIn.tsx`, which logs
 * each mount and the value it was given.
 */

import { act } from 'react';
import type { Root } from 'react-dom/client';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';

import type { StructureEditorProps } from '../StructureEditor.tsx';
import { StructureEditor } from '../StructureEditor.tsx';
import type {
  ToolbarFloorOptions,
  useToolbarFloor,
} from '../useToolbarFloor.ts';

import { canvas, resetCanvas } from './canvasLog.ts';

const floor = vi.hoisted(() => ({
  raise: undefined as (() => void) | undefined,
}));

vi.mock('react-ocl', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ...(await import('./canvasEditorStandIn.tsx')),
}));

vi.mock('../useToolbarFloor.ts', async (importOriginal) => {
  const original = await importOriginal<{
    useToolbarFloor: typeof useToolbarFloor;
  }>();
  return {
    useToolbarFloor: (options: ToolbarFloorOptions = {}) => {
      floor.raise = options.onRaise;
      return original.useToolbarFloor(options);
    },
  };
});

const ETHANOL = 'CCO';

let host: HTMLDivElement;
let root: Root;

// The canvas and the export button are imported lazily, under one Suspense:
// loaded once here, they arrive within the render that asks for them.
beforeAll(async () => {
  await import('../EditorCanvas.tsx');
  await import('../EditorExportButton.tsx');
});

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  resetCanvas();
  floor.raise = undefined;
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

async function render(props: Partial<StructureEditorProps> = {}) {
  await act(async () => {
    root.render(
      <StructureEditor onChange={() => undefined} debounce={0} {...props} />,
    );
  });
}

async function raise(): Promise<void> {
  await act(async () => {
    floor.raise?.();
  });
}

test('a structure fitted to a box the floor then raised is loaded again', async () => {
  await render({ value: ETHANOL, inputFormat: 'smiles' });
  await raise();

  expect(canvas.mounts).toStrictEqual([
    {
      mode: 'molecule',
      inputFormat: 'smiles',
      inputValue: ETHANOL,
      fragment: false,
    },
    {
      mode: 'molecule',
      inputFormat: 'smiles',
      inputValue: ETHANOL,
      fragment: false,
    },
  ]);
});

test('a canvas already drawn on is left as it is', async () => {
  await render({ value: ETHANOL, inputFormat: 'smiles' });
  act(() => canvas.draw('CCN'));
  await raise();

  expect(canvas.mounts).toHaveLength(1);
});

test('an empty canvas has nothing to fit, so it is not rebuilt', async () => {
  await render();
  await raise();

  expect(canvas.mounts).toHaveLength(1);
});

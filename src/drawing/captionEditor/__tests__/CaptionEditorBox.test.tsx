// @vitest-environment jsdom
/**
 * The box a caption is set in, from its toolbar: offered where the caller
 * asks for it, drawn round the text as it is set, handed back with the
 * caption, and closed by Escape before the caption is.
 */

import { act } from 'react';
import type { Root } from 'react-dom/client';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { CaptionEditor } from '../CaptionEditor.tsx';
import type {
  CaptionEditorProps,
  CaptionEditorResult,
} from '../captionEditorProps.ts';

// jsdom lays out no text, and a command scrolls the caret into view: it is
// measured as an empty box at the origin.
if (!('getClientRects' in Range.prototype)) {
  const empty = { x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0 };
  Object.assign(Range.prototype, {
    getClientRects: () => [],
    getBoundingClientRect: () => ({ ...empty, width: 0, height: 0 }),
  });
}

class StandInObserver {
  public observe(): void {
    // jsdom lays nothing out, so there is no width to report.
  }

  public disconnect(): void {
    // Nothing was observed.
  }
}

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('ResizeObserver', StandInObserver);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => {
    root.unmount();
  });
  host.remove();
  vi.unstubAllGlobals();
});

function open(extra: Partial<CaptionEditorProps>): {
  kept: CaptionEditorResult[];
  closes: () => number;
} {
  const kept: CaptionEditorResult[] = [];
  let closed = 0;
  act(() => {
    root.render(
      <CaptionEditor
        text="reflux"
        size={10}
        family="Arial, Helvetica, sans-serif"
        align="center"
        chemical
        left={120}
        top={80}
        zoom={2}
        onCommit={(result) => {
          kept.push(result);
          return true;
        }}
        onClose={() => {
          closed++;
        }}
        {...extra}
      />,
    );
  });
  return { kept, closes: () => closed };
}

function click(label: string): void {
  const button = host.querySelector(
    `button[aria-label="${CSS.escape(label)}"]`,
  );
  act(() => {
    button?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
}

// The tab of the box's fill or of its border.
function choose(part: string): void {
  const tab = [...host.querySelectorAll('[role="tab"]')].find(
    (candidate) => candidate.textContent === part,
  );
  act(() => {
    tab?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
}

function press(key: string, modifier = false): void {
  const box = host.querySelector('[role="textbox"]');
  act(() => {
    box?.dispatchEvent(
      new KeyboardEvent('keydown', {
        key,
        ctrlKey: modifier,
        metaKey: modifier,
        bubbles: true,
      }),
    );
  });
}

test('the box is offered only where the caller asks for it', () => {
  const kept = open({ box: { fill: '#f0e442' } });
  press('Enter', true);

  expect(host.querySelector('button[aria-label="Box"]')).toBeNull();
  expect(kept.kept).toStrictEqual([
    {
      text: 'reflux',
      align: 'center',
      family: 'Arial, Helvetica, sans-serif',
      chemical: true,
    },
  ]);
});

test('the toolbar sets the box, drawn round the text and handed back', () => {
  const kept = open({ editBox: true, box: { border: '#0072b2' } });
  click('Box');
  // A caption with only a border opens on it.
  choose('Fill');
  click('Fill in yellow');
  const text = host.querySelector<HTMLElement>('.caption-editor__box');

  expect(text?.style.background).toBe('rgb(240, 228, 66)');

  choose('Border');
  click('No border');
  click('Done');

  expect(kept.kept).toStrictEqual([
    {
      text: 'reflux',
      align: 'center',
      family: 'Arial, Helvetica, sans-serif',
      chemical: true,
      box: { fill: '#f0e442' },
    },
  ]);
});

test('a box taken away is handed back as none', () => {
  const kept = open({ editBox: true, box: { fill: '#f0e442' } });
  click('Box');
  click('No fill');
  press('Enter', true);

  expect(kept.kept).toStrictEqual([
    {
      text: 'reflux',
      align: 'center',
      family: 'Arial, Helvetica, sans-serif',
      chemical: true,
      box: undefined,
    },
  ]);
});

test('Escape closes the box panel first, and one panel opens at a time', () => {
  const kept = open({ editBox: true });
  click('Box');

  expect(host.querySelector('.caption-box-panel')).not.toBeNull();

  click('Symbols');

  expect(host.querySelector('.caption-box-panel')).toBeNull();
  expect(host.querySelector('.caption-symbols')).not.toBeNull();

  click('Box');
  press('Escape');

  expect(host.querySelector('.caption-box-panel')).toBeNull();
  expect(kept.closes()).toBe(0);

  press('Escape');

  expect(kept.kept).toStrictEqual([]);
  expect(kept.closes()).toBe(1);
});

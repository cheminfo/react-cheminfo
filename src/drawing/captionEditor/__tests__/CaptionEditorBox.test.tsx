// @vitest-environment jsdom
/**
 * The box a caption is set in, from its toolbar: offered where the host asks
 * for it, every change handed back at once, and its panel closed by Escape
 * before the caption is; and the box drawn round the text while it is typed.
 */

import { act } from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { NoResizeObserver } from '../../../__tests__/dom.ts';
import { host, mountRoot, root, unmountRoot } from '../../../__tests__/root.ts';
import type { CaptionBox } from '../../core/captionBoxes.ts';
import { CaptionEditor } from '../CaptionEditor.tsx';
import type { CaptionToolbarProps } from '../CaptionToolbar.tsx';
import { CaptionToolbar } from '../CaptionToolbar.tsx';

// jsdom lays out no text, and a command scrolls the caret into view: it is
// measured as an empty box at the origin.
if (!('getClientRects' in Range.prototype)) {
  const empty = { x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0 };
  Object.assign(Range.prototype, {
    getClientRects: () => [],
    getBoundingClientRect: () => ({ ...empty, width: 0, height: 0 }),
  });
}

beforeEach(() => {
  mountRoot();
  vi.stubGlobal('ResizeObserver', NoResizeObserver);
});

afterEach(() => {
  unmountRoot();
  vi.unstubAllGlobals();
});

interface Changes {
  boxes: Array<CaptionBox | undefined>;
  continued: boolean[];
  refocused: number;
}

function toolbar(extra: Partial<CaptionToolbarProps>): Changes {
  const changes: Changes = { boxes: [], continued: [], refocused: 0 };
  act(() => {
    root.render(
      <CaptionToolbar
        selection={{ active: new Set(), size: 10, latin: true }}
        base={10}
        run={(_command, refocus) => {
          if (refocus) changes.refocused++;
        }}
        align="center"
        family="Arial, Helvetica, sans-serif"
        chemical
        onChemical={() => undefined}
        onAlign={() => undefined}
        onFamily={() => undefined}
        onBox={(box, continued) => {
          changes.boxes.push(box);
          changes.continued.push(continued ?? false);
        }}
        onDone={() => undefined}
        {...extra}
      />,
    );
  });
  return changes;
}

function click(label: string): void {
  const button = host.querySelector(
    `button[aria-label="${CSS.escape(label)}"]`,
  );
  if (!button) throw new Error(`No button "${label}"`);
  act(() => {
    button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
}

// The tab of the box's fill or of its border.
function choose(part: string): void {
  const tab = [...host.querySelectorAll('[role="tab"]')].find(
    (candidate) => candidate.textContent === part,
  );
  if (!tab) throw new Error(`No tab "${part}"`);
  act(() => {
    tab.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
}

// Escape on the window, as the toolbar hears it; whether it was taken.
function escape(): boolean {
  const event = new KeyboardEvent('keydown', {
    key: 'Escape',
    bubbles: true,
    cancelable: true,
  });
  act(() => {
    globalThis.dispatchEvent(event);
  });
  return event.defaultPrevented;
}

test('the box is offered only where the host asks for it', () => {
  toolbar({ onBox: undefined });

  expect(host.querySelector('button[aria-label="Box"]')).toBeNull();

  toolbar({});

  expect(host.querySelector('button[aria-label="Box"]')).not.toBeNull();
});

test('every change of the box is handed back at once, from the box the caption has', () => {
  const changes = toolbar({ box: { border: '#0072b2' } });
  click('Box');
  // A caption with only a border opens on it.
  choose('Fill');
  click('Fill in yellow');
  choose('Border');
  click('No border');

  expect(changes.boxes).toStrictEqual([
    { fill: '#f0e442', border: '#0072b2' },
    undefined,
  ]);
  expect(changes.continued).toStrictEqual([false, false]);
});

test('Escape closes the box panel first, and one panel opens at a time', () => {
  const changes = toolbar({});
  click('Box');

  expect(host.querySelector('.caption-box-panel')).not.toBeNull();

  click('Symbols');

  expect(host.querySelector('.caption-box-panel')).toBeNull();
  expect(host.querySelector('.caption-symbols')).not.toBeNull();

  click('Box');

  expect(escape()).toBe(true);
  expect(host.querySelector('.caption-box-panel')).toBeNull();
  // The keys go back to the text.
  expect(changes.refocused).toBe(1);
  // With no panel open, Escape is the caption's.
  expect(escape()).toBe(false);
});

test('the box of the caption is drawn round the text while it is typed', () => {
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
        box={{ fill: '#f0e442' }}
        onCommit={() => true}
        onClose={() => undefined}
      />,
    );
  });
  const text = host.querySelector<HTMLElement>('.caption-editor__box');

  expect(text?.style.background).toBe('rgb(240, 228, 66)');
  expect(host.querySelector('button[aria-label="Box"]')).toBeNull();
});

/**
 * What the tests of the caption box fields share: the captions they edit, a
 * root mounted for each test, and what they read and press.
 */

import { act } from 'react';
import type { Root } from 'react-dom/client';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, vi } from 'vitest';

import type { DrawText, TextPatch } from '../../core/captions.ts';
import type { Patching } from '../../core/shared.ts';
import { CaptionBoxFields } from '../CaptionBoxFields.tsx';

export const STYLE = { lineWidth: 0.6, captionSize: 10 };

export const PLAIN: DrawText = {
  type: 'text',
  id: 't1',
  x: 0,
  y: 0,
  text: 'NaOH',
};

export const BOXED: DrawText = {
  type: 'text',
  id: 't2',
  x: 0,
  y: 20,
  text: 'reflux',
  size: 12,
  box: { fill: '#f0e44280', border: '#0072b2' },
};

// What the tab shown holds; the other keeps its room, out of reach.
const SHOWN = '.caption-box-fields__part:not([inert])';

const NUMBERS = `${SHOWN} input:not([type="checkbox"])`;

class StandInObserver {
  public observe(): void {
    // jsdom lays nothing out, so there is no width to report.
  }

  public disconnect(): void {
    // Nothing was observed.
  }
}

/** What a test of the fields does with them. */
export interface FieldsHarness {
  /** Draw the fields for captions, keeping each change and how it came. */
  render: (
    texts: readonly DrawText[],
    patches: Array<Patching<TextPatch, DrawText>>,
    continued?: boolean[],
  ) => void;
  /** The button of that name. */
  button: (label: string) => HTMLButtonElement;
  /** The tab of the box's fill or of its border. */
  tab: (name: string) => HTMLButtonElement;
  /** Open a tab. */
  open: (name: string) => void;
  /** Press a key on the slider of that name. */
  press: (label: string, key: string, type?: string) => void;
  /** What the opacity slider of the tab shown says. */
  opacities: () => string[];
  /** The names of the number boxes of the tab shown. */
  numberLabels: () => Array<string | null>;
  /** What the number boxes of the tab shown hold. */
  numberValues: () => string[];
  /** Which number boxes of the tab shown are greyed out. */
  numbersDisabled: () => boolean[];
}

/**
 * Mount a root for each test of the file, and give the test its tools.
 * @returns The tools.
 */
export function mountFieldsHarness(): FieldsHarness {
  let host = document.createElement('div');
  let root: Root | undefined;

  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.stubGlobal('ResizeObserver', StandInObserver);
    host = document.createElement('div');
    document.body.append(host);
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => {
      root?.unmount();
    });
    host.remove();
    vi.unstubAllGlobals();
  });

  const button = (label: string) => {
    const found = host.querySelector<HTMLButtonElement>(
      `button[aria-label="${CSS.escape(label)}"]`,
    );
    if (!found) throw new Error(`No button "${label}"`);
    return found;
  };

  const tab = (name: string) => {
    for (const found of host.querySelectorAll<HTMLButtonElement>(
      '[role="tab"]',
    )) {
      if (found.textContent === name) return found;
    }
    throw new Error(`No tab "${name}"`);
  };

  return {
    render(texts, patches, continued = []) {
      act(() => {
        root?.render(
          <CaptionBoxFields
            texts={texts}
            style={STYLE}
            onChange={(patch, more) => {
              patches.push(patch);
              continued.push(more ?? false);
            }}
          />,
        );
      });
    },
    button,
    tab,
    open(name) {
      act(() => {
        tab(name).click();
      });
    },
    press(label, key, type = 'keydown') {
      const handle = host.querySelector<HTMLElement>(
        `[role="slider"][aria-label="${CSS.escape(label)}"]`,
      );
      if (!handle) throw new Error(`No slider "${label}"`);
      act(() => {
        handle.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true }));
      });
    },
    opacities() {
      const values: string[] = [];
      for (const value of host.querySelectorAll(
        `${SHOWN} .opacity-slider__value`,
      )) {
        values.push(value.textContent);
      }
      return values;
    },
    numberLabels() {
      const labels: Array<string | null> = [];
      for (const input of host.querySelectorAll(NUMBERS)) {
        labels.push(input.getAttribute('aria-label'));
      }
      return labels;
    },
    numberValues() {
      const values: string[] = [];
      for (const input of host.querySelectorAll<HTMLInputElement>(NUMBERS)) {
        values.push(input.value);
      }
      return values;
    },
    numbersDisabled() {
      const disabled: boolean[] = [];
      for (const input of host.querySelectorAll<HTMLInputElement>(NUMBERS)) {
        disabled.push(input.disabled);
      }
      return disabled;
    },
  };
}

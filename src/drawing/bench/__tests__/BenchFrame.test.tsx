// @vitest-environment jsdom
import { act } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { host, mountRoot, root, unmountRoot } from '../../../__tests__/root.ts';
import type { ElementSize } from '../../../hooks/ui/useResizeObserver.ts';
import type { Camera } from '../../core/camera.ts';
import type { BenchFrameProps } from '../BenchFrame.tsx';
import { BenchFrame } from '../BenchFrame.tsx';

const FIT = { x: 0, y: 0, width: 800, height: 600 };
const SHEET = { x: 0, y: 0, width: 400, height: 300 };
const CAMERA: Camera = { x: 100, y: 50, zoom: 2 };

let resize: ResizeObserverCallback | undefined;

class StandInObserver {
  public constructor(callback: ResizeObserverCallback) {
    resize = callback;
  }

  public observe(): void {
    // The test calls the callback itself.
  }

  public disconnect(): void {
    resize = undefined;
  }
}

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', StandInObserver);
  mountRoot();
  // Capturing the pointer is not something jsdom does: the frame holds it as a
  // browser would, until it lets it go.
  const held = new Set<number>();
  Element.prototype.setPointerCapture = (id: number) => {
    held.add(id);
  };
  Element.prototype.hasPointerCapture = (id: number) => held.has(id);
  Element.prototype.releasePointerCapture = (id: number) => {
    held.delete(id);
  };
});

afterEach(() => {
  unmountRoot();
  vi.unstubAllGlobals();
});

function propsOf(overrides: Partial<BenchFrameProps> = {}): BenchFrameProps {
  return {
    camera: null,
    fit: FIT,
    sheets: null,
    size: { width: 400, height: 300 },
    onSize: () => undefined,
    onCamera: () => undefined,
    svgRef: { current: null },
    label: 'The bench',
    onPressPage: () => undefined,
    children: <rect id="figure" />,
    ...overrides,
  };
}

function markup(overrides: Partial<BenchFrameProps> = {}): string {
  return renderToStaticMarkup(<BenchFrame {...propsOf(overrides)} />);
}

function mount(overrides: Partial<BenchFrameProps> = {}): void {
  act(() => {
    root.render(<BenchFrame {...propsOf(overrides)} />);
  });
}

function element(selector: string): HTMLElement {
  const found = host.querySelector<HTMLElement>(selector);
  if (!found) throw new Error(`nothing matches ${selector}`);
  return found;
}

function pointer(type: string, x: number, y: number, button = 0): Event {
  const event = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: y,
    button,
  }) as MouseEvent & { pointerId: number };
  event.pointerId = 1;
  return event;
}

test('the canvas frames what the page fits until it is measured, and holds the figure', () => {
  expect(markup()).toBe(
    '<div class="bench-frame"><svg class="bench-figure__svg" viewBox="0 0 800 600" role="img" aria-label="The bench"><rect id="figure"></rect></svg></div>',
  );
});

test('a camera frames the part of the canvas in view, around its centre', () => {
  expect(markup({ camera: CAMERA })).toContain('viewBox="0 -25 200 150"');
});

test('the sheets are drawn under the figure, outside it, each with its page number', () => {
  const html = markup({ sheets: [SHEET] });

  expect(html.indexOf('<svg class="bench-figure__sheets"')).toBe(
    '<div class="bench-frame">'.length,
  );
  expect(html).toContain(
    '<svg class="bench-figure__sheets" data-figure="chrome" aria-hidden="true" viewBox="0 0 800 600">',
  );
  expect(html).toContain('>Page 1</text>');
  expect(html.indexOf('bench-figure__sheets')).toBeLessThan(
    html.indexOf('bench-figure__svg'),
  );
});

test('what is drawn under the figure is given the part of the canvas in view and a pixel', () => {
  const html = markup({
    sheets: [SHEET],
    camera: CAMERA,
    under: ({ box, viewBox, pixel }) => (
      <svg
        className="grid"
        data-box={`${box.x} ${box.y}`}
        data-pixel={pixel}
        data-view-box={viewBox}
      />
    ),
  });

  expect(html).toContain(
    '<svg class="grid" data-box="0 -25" data-pixel="0.5" data-view-box="0 -25 200 150"></svg>',
  );
  expect(html.indexOf('bench-figure__sheets')).toBeLessThan(
    html.indexOf('class="grid"'),
  );
  expect(html.indexOf('class="grid"')).toBeLessThan(
    html.indexOf('bench-figure__svg'),
  );
});

test('a pixel is a point until the view is measured', () => {
  const html = markup({
    under: ({ pixel }) => <i data-pixel={pixel} />,
  });

  expect(html).toContain('<i data-pixel="1"></i>');
});

test('the marks and the piece a click would put down are drawn over the figure, outside it', () => {
  const html = markup({
    marks: <g id="marks" />,
    preview: <g id="preview" />,
  });

  expect(html).toContain(
    '<svg class="bench-figure__marks no-print" data-figure="chrome" aria-hidden="true" viewBox="0 0 800 600"><g id="marks"></g></svg>',
  );
  expect(html).toContain(
    '<svg class="bench-figure__preview" data-figure="chrome" aria-hidden="true" viewBox="0 0 800 600"><g id="preview"></g></svg>',
  );
  expect(html.indexOf('bench-figure__svg')).toBeLessThan(
    html.indexOf('bench-figure__marks'),
  );
  expect(html.indexOf('bench-figure__marks')).toBeLessThan(
    html.indexOf('bench-figure__preview'),
  );
});

test('what is drawn over everything comes last, given the same view', () => {
  const html = markup({
    camera: CAMERA,
    marks: <g id="marks" />,
    preview: <g id="preview" />,
    over: ({ viewBox }) => <svg className="rings" viewBox={viewBox} />,
  });

  expect(
    html.endsWith('<svg class="rings" viewBox="0 -25 200 150"></svg></div>'),
  ).toBe(true);
  expect(html.indexOf('bench-figure__preview')).toBeLessThan(
    html.indexOf('class="rings"'),
  );
});

test('the tool in hand adds classes to the frame, and the drawing has a name', () => {
  const html = markup({ className: 'is-text-tool', label: 'The circuit' });

  expect(html).toContain('<div class="bench-frame is-text-tool">');
  expect(html).toContain('aria-label="The circuit"');
});

test('a drawing of pieces the keyboard reaches is a group in the tab order', () => {
  const html = markup({ role: 'group', tabIndex: 0 });

  expect(html).toContain('role="group" aria-label="The bench" tabindex="0"');
});

test('the size of the frame is reported as it is measured', () => {
  const sizes: ElementSize[] = [];
  mount({
    onSize: (size) => {
      sizes.push(size);
    },
  });
  act(() => {
    resize?.(
      [{ contentRect: { width: 640, height: 480 } } as ResizeObserverEntry],
      {} as ResizeObserver,
    );
  });

  expect(sizes).toStrictEqual([{ width: 640, height: 480 }]);
});

test('the drawing is handed to its ref, so a drag reads the pointer in its points', () => {
  const svgRef = { current: null as SVGSVGElement | null };
  mount({ svgRef });

  expect(svgRef.current).toBe(element('.bench-figure__svg'));
});

test('a callback ref is given the drawing too, and let go of it when the frame goes', () => {
  const given: Array<SVGSVGElement | null> = [];
  mount({
    svgRef: (node) => {
      given.push(node);
    },
  });

  expect(given).toStrictEqual([element('.bench-figure__svg')]);

  act(() => {
    root.unmount();
  });

  expect(given).toHaveLength(2);
  expect(given[1]).toBeNull();
});

test('a press is heard by the capture first, then by the bench; a move over it is a hover', () => {
  const heard: string[] = [];
  mount({
    onPressCapture: () => {
      heard.push('capture');
    },
    onPressPage: () => {
      heard.push('page');
    },
    onHover: () => {
      heard.push('hover');
    },
  });
  act(() => {
    element('.bench-figure__svg').dispatchEvent(pointer('pointerdown', 10, 10));
  });
  act(() => {
    element('.bench-figure__svg').dispatchEvent(pointer('pointermove', 12, 12));
  });

  expect(heard).toStrictEqual(['capture', 'page', 'hover']);
});

test('the wheel zooms the view about the pointer', () => {
  const cameras: Camera[] = [];
  mount({
    camera: { x: 0, y: 0, zoom: 2 },
    onCamera: (next) => {
      cameras.push(next);
    },
  });
  element('.bench-frame').getBoundingClientRect = () =>
    new DOMRect(100, 50, 400, 200);
  const wheel = new WheelEvent('wheel', {
    bubbles: true,
    cancelable: true,
    clientX: 300,
    clientY: 150,
    deltaY: -100,
  });
  act(() => {
    element('.bench-frame').dispatchEvent(wheel);
  });

  expect(wheel.defaultPrevented).toBe(true);
  expect(cameras).toHaveLength(1);
  expect(cameras[0]?.zoom).toBeCloseTo(2 * Math.exp(0.2), 12);
});

test('a drag with the right button pans the view, and the frame says so while it lasts', () => {
  const cameras: Camera[] = [];
  mount({
    camera: { x: 0, y: 0, zoom: 2 },
    onCamera: (next) => {
      cameras.push(next);
    },
  });
  act(() => {
    element('.bench-frame').dispatchEvent(pointer('pointerdown', 300, 150, 2));
  });
  act(() => {
    element('.bench-frame').dispatchEvent(pointer('pointermove', 340, 130, 2));
  });

  expect(element('.bench-frame').className).toBe('bench-frame is-panning');

  act(() => {
    element('.bench-frame').dispatchEvent(pointer('pointerup', 340, 130, 2));
  });

  expect(cameras).toStrictEqual([{ x: -20, y: 10, zoom: 2 }]);
  expect(element('.bench-frame').className).toBe('bench-frame');
});

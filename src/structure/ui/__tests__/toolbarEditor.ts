/**
 * An editor as openchemlib builds one, for the tests that look for its toolbar.
 */

/**
 * Build an editor's element: a shadow root holding the toolbar canvas, and the
 * drawing canvas nested deeper.
 * @param height - What the toolbar measures.
 * @returns The editor's element and its toolbar.
 */
export function editor(height = 0): {
  element: HTMLElement;
  toolbar: HTMLCanvasElement;
} {
  const element = document.createElement('div');
  const shadow = element.attachShadow({ mode: 'open' });
  const toolbar = document.createElement('canvas');
  Object.defineProperty(toolbar, 'offsetHeight', { value: height });
  const drawing = document.createElement('div');
  drawing.append(document.createElement('canvas'));
  shadow.append(toolbar, drawing);
  return { element, toolbar };
}

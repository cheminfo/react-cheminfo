/**
 * A presentation property of an SVG element, read as a browser reads it: the
 * element's `style` declaration wins over its attribute, and an inherited
 * property comes from the nearest ancestor that sets it. A property is set as
 * a `style` declaration, which svg2pdf.js reads before a stylesheet of the
 * figure and before an attribute, so it is the one the PDF is drawn with.
 */

/**
 * The value an element sets itself for a property.
 * @param element - The element.
 * @param name - The property, as CSS names it, such as `font-weight`.
 * @returns Its `style` declaration, else its attribute; `undefined` when the
 * element sets neither.
 */
export function ownPresentation(
  element: Element,
  name: string,
): string | undefined {
  const declared = declaredValue(element.getAttribute('style'), name);
  if (declared !== undefined) return declared;
  const attribute = element.getAttribute(name)?.trim();
  return attribute || undefined;
}

/**
 * The value an element has for an inherited property: its own, else its
 * nearest ancestor's.
 * @param element - The element.
 * @param name - The property, as CSS names it, such as `paint-order`.
 * @returns The value; `undefined` when neither it nor an ancestor sets one.
 */
export function inheritedPresentation(
  element: Element,
  name: string,
): string | undefined {
  for (let node: Element | null = element; node; node = node.parentElement) {
    const value = ownPresentation(node, name);
    if (value !== undefined && value !== 'inherit') return value;
  }
  return undefined;
}

/**
 * Set a property as the last declaration of an element's `style`, in place of
 * any it had, as a declaration or as an attribute.
 * @param element - The element, changed in place.
 * @param name - The property, as CSS names it.
 * @param value - Its value.
 */
export function setPresentation(
  element: Element,
  name: string,
  value: string,
): void {
  dropPresentation(element, name);
  const style = element.getAttribute('style');
  const declaration = `${name}: ${value}`;
  element.setAttribute(
    'style',
    style === null ? declaration : `${style}; ${declaration}`,
  );
}

/**
 * Take a property off an element, as an attribute and as a declaration, so
 * that it inherits the property again.
 * @param element - The element, changed in place.
 * @param name - The property, as CSS names it.
 */
export function dropPresentation(element: Element, name: string): void {
  element.removeAttribute(name);
  const style = element.getAttribute('style');
  if (style === null) return;
  const kept: string[] = [];
  // Every other declaration is kept as written, so a `;` inside a `url()`
  // comes back where it was.
  for (const declaration of style.split(';')) {
    if (declaration.trim() !== '' && propertyOf(declaration) !== name) {
      kept.push(declaration);
    }
  }
  const rest = kept.join(';').trim();
  if (rest === '') {
    element.removeAttribute('style');
  } else {
    element.setAttribute('style', rest);
  }
}

function declaredValue(style: string | null, name: string): string | undefined {
  if (!style) return undefined;
  let found: string | undefined;
  // The last declaration of a property wins, as in a browser.
  for (const declaration of style.split(';')) {
    if (propertyOf(declaration) !== name) continue;
    const value = declaration
      .slice(declaration.indexOf(':') + 1)
      .replace(IMPORTANT, '')
      .trim();
    if (value) found = value;
  }
  return found;
}

function propertyOf(declaration: string): string | undefined {
  const colon = declaration.indexOf(':');
  if (colon === -1) return undefined;
  return declaration.slice(0, colon).trim().toLowerCase();
}

const IMPORTANT = /!\s*important\s*$/i;

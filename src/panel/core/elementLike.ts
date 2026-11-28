/**
 * What the key answers (`keyTargets.ts`) read of the element a key is aimed
 * at: what a listener is handed — an element, or the part of one a test
 * stands in with —, its tag, its type, its role, its attributes and the
 * elements it sits in.
 */

/** The part of an element the key answers read. */
export interface ElementLike {
  /** Its tag. */
  tagName?: unknown;
  /** An input's type. */
  type?: unknown;
  /** Whether a field is read-only. */
  readOnly?: unknown;
  /** Whether a checkbox or a radio button is checked. */
  checked?: unknown;
  /** Whether it lies in an editable region, as a browser says. */
  isContentEditable?: unknown;
  /** The element it sits in. */
  parentElement?: unknown;
  /** Reads one of its attributes. */
  getAttribute?: (name: string) => unknown;
}

/**
 * What an event target is, as far as the key answers read it.
 * @param target - The target, or anything standing in for one.
 * @returns It, or `null` when it is no object.
 */
export function elementOf(target: unknown): ElementLike | null {
  return typeof target === 'object' && target !== null ? target : null;
}

/**
 * The nearest of an element and the elements it sits in that passes a test,
 * short of the listener's element.
 * @param element - The element the key is aimed at.
 * @param test - What the element looked for is.
 * @param within - The element listening — neither it nor what it sits in is
 *   looked at —, or `null` for none.
 * @returns The element found, or `null`.
 */
export function nearest(
  element: ElementLike,
  test: (candidate: ElementLike) => boolean,
  within: unknown,
): ElementLike | null {
  for (
    let current: ElementLike | null = element;
    current !== null && current !== within;
    current = elementOf(current.parentElement)
  ) {
    if (test(current)) return current;
  }
  return null;
}

/**
 * The tag of an element, in capitals: an element of an SVG drawing names its
 * own in lower case.
 * @param element - The element.
 * @returns The tag, or `''` for anything that is no element.
 */
export function tagOf(element: ElementLike): string {
  return typeof element.tagName === 'string'
    ? element.tagName.toUpperCase()
    : '';
}

/**
 * The type of an input, in lower case.
 * @param element - The element.
 * @returns The type, or `''` for anything that has none.
 */
export function inputType(element: ElementLike): string {
  return typeof element.type === 'string' ? element.type.toLowerCase() : '';
}

/**
 * The ARIA role an element carries.
 * @param element - The element.
 * @returns The role, or `null` for none.
 */
export function roleOf(element: ElementLike): string | null {
  return attributeOf(element, 'role');
}

/**
 * One attribute of an element.
 * @param element - The element.
 * @param name - The attribute.
 * @returns Its value, or `null` when it has none.
 */
export function attributeOf(element: ElementLike, name: string): string | null {
  if (typeof element.getAttribute !== 'function') return null;
  const value = element.getAttribute(name);
  return typeof value === 'string' ? value : null;
}

/**
 * Whether an element lies in an editable region. A browser says so of every
 * element in one; elsewhere — a test's document — the region's attribute is
 * looked for, up to the island that leaves editing off.
 * @param element - The element.
 * @returns Whether it does.
 */
export function inEditableRegion(element: ElementLike): boolean {
  if (typeof element.isContentEditable === 'boolean') {
    return element.isContentEditable;
  }
  const region = nearest(
    element,
    (candidate) => attributeOf(candidate, 'contenteditable') !== null,
    null,
  );
  return region !== null && EDITABLE_VALUES.has(contentEditable(region));
}

/** The values of `contenteditable` that make a region editable. */
const EDITABLE_VALUES = new Set(['', 'true', 'plaintext-only']);

function contentEditable(element: ElementLike): string {
  return attributeOf(element, 'contenteditable')?.toLowerCase() ?? 'inherit';
}

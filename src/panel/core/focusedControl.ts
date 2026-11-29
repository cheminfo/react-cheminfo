/**
 * Whose Space and Enter it is: the focused control's while it acts on them,
 * the page's otherwise (`isInteractiveTarget`). A button, a checkbox or a
 * menu takes both; a link takes Enter only; a slider takes neither (its keys
 * are the arrows); a radio, a tab and the option of a single list take Space
 * until they are chosen — once chosen, Space does nothing to them, and goes
 * to the page. An option and a tree item leave Enter to their list: WAI-ARIA
 * gives it to the widget, whose activation it is — the entry a list opens.
 */

import type { ElementLike } from './elementLike.ts';
import {
  attributeOf,
  inputType,
  nearest,
  roleOf,
  tagOf,
} from './elementLike.ts';

/** What the focused control is, as far as Space and Enter go. */
export interface FocusedControl {
  /** Its ARIA role, else what the element is: `button`, `link`, `checkbox`, `radio`, `summary`. */
  role: string;
  /** Whether it is already chosen: a checked radio, a selected tab or option. */
  chosen: boolean;
  /** Whether it is an option of a list that takes several, where Space toggles it. */
  multiple: boolean;
}

/**
 * The inputs that are controls rather than fields: nobody types in a checkbox
 * or a radio button, and a page's keys reach them but for the ones they act
 * on.
 */
export const TOGGLE_INPUTS: ReadonlySet<string> = new Set([
  'checkbox',
  'radio',
]);

/**
 * Whether Space or Enter belongs to the focused control rather than to the
 * page.
 * @param key - The key: `' '` or `'Enter'`.
 * @param control - The focused control, or `null` for none.
 * @returns Whether the control keeps the key.
 */
export function keyBelongsTo(
  key: string,
  control: FocusedControl | null,
): boolean {
  if (control === null || control.role === 'slider') return false;
  const { role, chosen, multiple } = control;
  if (key === 'Enter') return !LIST_ITEMS.has(role);
  if (key !== ' ') return false;
  if (role === 'link') return false;
  if (role === 'option') return multiple || !chosen;
  if (role === 'radio' || role === 'tab') return !chosen;
  return true;
}

/** The items a list or a tree walks, whose Enter is the list's activation. */
const LIST_ITEMS: ReadonlySet<string> = new Set(['option', 'treeitem']);

/**
 * The control an element is, or is in, short of the listener's element.
 * @param element - The element the key is aimed at.
 * @param within - The element listening, or `null` for none.
 * @returns The control, or `null`.
 */
export function focusedControl(
  element: ElementLike,
  within: unknown,
): FocusedControl | null {
  const control = nearest(element, isControl, within);
  if (control === null) return null;
  return {
    role: controlRole(control),
    chosen:
      control.checked === true ||
      attributeOf(control, 'aria-checked') === 'true' ||
      attributeOf(control, 'aria-selected') === 'true',
    multiple:
      nearest(
        control,
        (candidate) =>
          attributeOf(candidate, 'aria-multiselectable') === 'true',
        null,
      ) !== null,
  };
}

/** The roles of the controls that may act on Space or Enter. */
const CONTROL_ROLES = new Set([
  'button',
  'link',
  'menuitem',
  'menuitemcheckbox',
  'menuitemradio',
  'checkbox',
  'switch',
  'radio',
  'tab',
  'option',
  'treeitem',
  'combobox',
  'slider',
]);

const CONTROL_TAGS = new Set(['BUTTON', 'A', 'SUMMARY']);

/**
 * Whether an element is a control that may act on Space or Enter: a button,
 * a link, a summary, a checkbox or a radio button, or an element with the
 * role of one.
 * @param element - The element.
 * @returns Whether it is.
 */
function isControl(element: ElementLike): boolean {
  const role = roleOf(element);
  if (role !== null && CONTROL_ROLES.has(role)) return true;
  const tag = tagOf(element);
  if (tag === 'INPUT') return TOGGLE_INPUTS.has(inputType(element));
  return CONTROL_TAGS.has(tag);
}

/**
 * The role of a control: its ARIA role, else what the element is.
 * @param control - The control.
 * @returns The role.
 */
function controlRole(control: ElementLike): string {
  const role = roleOf(control);
  if (role !== null) return role;
  const tag = tagOf(control);
  if (tag === 'INPUT') return inputType(control);
  return tag === 'A' ? 'link' : tag.toLowerCase();
}

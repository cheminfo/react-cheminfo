/**
 * Whose Space and Enter it is: the focused control's while it acts on them,
 * the page's otherwise (`isTypingTarget`). A button, a checkbox or a menu
 * takes both; a link takes Enter only; a slider takes neither (its keys are
 * the arrows); a radio, a tab and the option of a single list take Space
 * until they are chosen — once chosen, Space does nothing to them, and goes
 * to the page.
 */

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
  if (key === 'Enter') return true;
  if (key !== ' ') return false;
  const { role, chosen, multiple } = control;
  if (role === 'link') return false;
  if (role === 'option') return multiple || !chosen;
  if (role === 'radio' || role === 'tab') return !chosen;
  return true;
}

/**
 * The control a focused element is, or is in.
 * @param target - The focused element.
 * @returns The control, or `null`.
 */
export function focusedControl(target: Element): FocusedControl | null {
  const control = target.closest<HTMLElement>(CONTROLS);
  if (control === null) return null;
  const checked = control instanceof HTMLInputElement && control.checked;
  return {
    role: roleOf(control),
    chosen:
      checked ||
      control.getAttribute('aria-checked') === 'true' ||
      control.getAttribute('aria-selected') === 'true',
    multiple: control.closest('[aria-multiselectable="true"]') !== null,
  };
}

// The controls that may act on Space or Enter: checkboxes and radios too,
// which a page's keys reach otherwise (`isEditingField`).
const CONTROLS = [
  'button',
  'a[href]',
  'summary',
  'input[type="checkbox"]',
  'input[type="radio"]',
  '[role="button"]',
  '[role="link"]',
  '[role="menuitem"]',
  '[role="menuitemcheckbox"]',
  '[role="menuitemradio"]',
  '[role="checkbox"]',
  '[role="switch"]',
  '[role="radio"]',
  '[role="tab"]',
  '[role="option"]',
  '[role="treeitem"]',
  '[role="combobox"]',
  '[role="slider"]',
].join(', ');

/**
 * The role of a control: its ARIA role, else what the element is.
 * @param control - The control.
 * @returns The role.
 */
function roleOf(control: HTMLElement): string {
  const role = control.getAttribute('role');
  if (role !== null) return role;
  if (control instanceof HTMLInputElement) return control.type;
  const tag = control.tagName.toLowerCase();
  return tag === 'a' ? 'link' : tag;
}

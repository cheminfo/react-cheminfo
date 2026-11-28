/**
 * Whose key it is: the element's it is aimed at — or the field's or the
 * control's that element sits in —, or the listener's above it: a page's
 * shortcuts, an editor's keys, a list's navigation, a row's activation, a
 * slideshow. Every one of them asks here, so a key is never a field's for one
 * listener and the page's for another:
 *
 * - every key typed in a field is the field's ({@link isEditingField});
 * - the arrows, `PageUp`, `PageDown`, `Home` and `End` are a control's that
 *   moves within itself ({@link ownsNavigationKeys});
 * - Space and Enter are a control's while it acts on them
 *   ({@link isInteractiveTarget}).
 *
 * Each answer reads what a listener is handed — an element, or the part of
 * one a test stands in with: its tag, its type, its role, its attributes and
 * the elements it sits in.
 */

import type { ElementLike } from './elementLike.ts';
import {
  attributeOf,
  elementOf,
  inEditableRegion,
  inputType,
  nearest,
  roleOf,
  tagOf,
} from './elementLike.ts';
import {
  TOGGLE_INPUTS,
  focusedControl,
  keyBelongsTo,
} from './focusedControl.ts';

export type { FocusedControl } from './focusedControl.ts';
export { keyBelongsTo } from './focusedControl.ts';

/** The keys a control moves within itself by: a caret, a value, a choice. */
const NAVIGATION_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'PageUp',
  'PageDown',
  'Home',
  'End',
]);

/**
 * Whether a key aimed at an element belongs to it — or to the field or the
 * control it sits in, short of the listener — rather than to the listener:
 * every key in a field, the arrows and the page keys in a control that moves
 * within itself, Space and Enter in a control that acts on them.
 * @param target - What the key event was delivered to.
 * @param key - The key, as `KeyboardEvent.key` names it.
 * @param within - The element listening: neither it nor what it sits in is
 *   asked whether it acts on the key.
 * @default within undefined — every control the target sits in is asked
 * @returns Whether the listener leaves the key alone.
 */
export function ownsKey(
  target: EventTarget | null | undefined,
  key: string,
  within?: EventTarget | null,
): boolean {
  if (isEditingField(target)) return true;
  if (NAVIGATION_KEYS.has(key)) return ownsNavigationKeys(target);
  return isInteractiveTarget(target, key, within);
}

/**
 * Whether an event belongs to something the user is typing in.
 *
 * An editor listens on the document for shortcuts and for pastes, so both have
 * to keep their hands off every field on the page: an `f` typed into a mass box,
 * a row filter or a sequence field is part of what is being written, not a chart
 * being fitted or a glycan being drawn.
 *
 * A field is a text field, a text area, a select, an editable region, a text
 * box, or a canvas holding the focus — an editor drawn on one, a structure
 * editor's, reads its own keys there, `Delete` and the arrows included. A key
 * aimed at a word of an editable region, or at an option of a select, is the
 * field's too. A checkbox and a radio button are not typed in, nor is a field
 * that is read-only: as with Blueprint's own hotkeys, a page's keys reach them,
 * and each keeps only the keys it acts on ({@link ownsKey}).
 * @param target - What the event was delivered to.
 * @returns Whether it should be left alone.
 */
export function isEditingField(
  target: EventTarget | null | undefined,
): boolean {
  const element = elementOf(target);
  if (element === null) return false;
  if (inEditableRegion(element)) return true;
  const field = isFieldElement(element)
    ? element
    : nearest(element, (candidate) => tagOf(candidate) === 'SELECT', null);
  return field !== null && isTypedIn(field);
}

/**
 * Whether a key event is aimed at somewhere the visitor types: the question
 * {@link isEditingField} answers, under the name the hooks of
 * `react-cheminfo/ui` give it. A keyboard shortcut listening above such a
 * field leaves every key to it.
 * @param target - The `target` of the keyboard event.
 * @returns True when the key belongs to the field.
 */
export function isTextEntryTarget(
  target: EventTarget | null | undefined,
): boolean {
  return isEditingField(target);
}

/**
 * Whether a key event is aimed at a control that reads the arrow keys,
 * `PageUp`, `PageDown`, `Home` and `End` itself: somewhere the visitor types
 * ({@link isEditingField}), a read-only field (its caret moves on them), a
 * radio button (the browser moves its group's choice), a slider, a spin
 * button, a combobox or a scroll bar, or a button whose popup is open
 * (`aria-haspopup` with `aria-expanded="true"`: its list takes the arrows). A
 * list's keyboard navigation listening above such a control leaves the key to
 * it, so choosing in a select or moving a slider inside a list never moves the
 * list's selection. The items of a composite widget — a tab, an option, the
 * radio of a radio group drawn as one — are not such controls: the widget
 * walks them with this same navigation, and a nested one that acts on a key
 * marks it handled (`preventDefault`).
 * @param target - The `target` of the keyboard event.
 * @returns True when the control acts on those keys itself.
 */
export function ownsNavigationKeys(
  target: EventTarget | null | undefined,
): boolean {
  if (isEditingField(target)) return true;
  const element = elementOf(target);
  if (element === null) return false;
  const tag = tagOf(element);
  if (tag === 'INPUT' || tag === 'TEXTAREA') {
    return element.readOnly === true || inputType(element) === 'radio';
  }
  const role = roleOf(element);
  if (role !== null && NAVIGATING_ROLES.has(role)) return true;
  const popup = attributeOf(element, 'aria-haspopup');
  return (
    popup !== null &&
    popup !== 'false' &&
    attributeOf(element, 'aria-expanded') === 'true'
  );
}

/**
 * Whether Space or Enter aimed at an element belongs to the control it is, or
 * sits in, rather than to a handler further up: a button, a checkbox or a
 * menu takes both; a link takes Enter only; a slider takes neither (its keys
 * are the arrows); a radio, a tab and the option of a single list take Space
 * until they are chosen — once chosen, Space does nothing to them, and goes
 * on: after a click on a slider, on the speed already chosen or on the row
 * already selected, a viewer's Space plays.
 * @param target - The `target` of the keyboard event.
 * @param key - The key: `' '` or `'Enter'`; any other is no control's.
 * @param within - The element listening: neither it nor what it sits in is a
 *   control the key could belong to — a row's own handler is not a control
 *   nested in the row.
 * @default key undefined — whether the control acts on either
 * @default within undefined — every control the target sits in is asked
 * @returns True when the control acts on the key itself.
 */
export function isInteractiveTarget(
  target: EventTarget | null | undefined,
  key?: string,
  within?: EventTarget | null,
): boolean {
  const element = elementOf(target);
  if (element === null) return false;
  const control = focusedControl(element, within ?? null);
  if (key !== undefined) return keyBelongsTo(key, control);
  return keyBelongsTo('Enter', control) || keyBelongsTo(' ', control);
}

/**
 * Whether a key event belongs to somewhere a key types rather than commands:
 * a field, an editable region, or anything inside a dialog — and, given the
 * key, a key the focused control owns ({@link ownsKey}): Space and Enter while
 * it acts on them, the arrows and the page keys while it moves within itself.
 * @param target - What the event was delivered to.
 * @param key - The key, as `KeyboardEvent.key` names it.
 * @default key undefined — only where every key types is asked
 * @returns Whether the page's keys leave it alone.
 */
export function isTypingTarget(
  target: EventTarget | null | undefined,
  key?: string,
): boolean {
  if (isEditingField(target)) return true;
  const element = elementOf(target);
  if (element === null) return false;
  if (nearest(element, isDialog, null) !== null) return true;
  return key !== undefined && ownsKey(target, key);
}

/** The roles of a single control that moves its own value on the arrow keys (WAI-ARIA). */
const NAVIGATING_ROLES = new Set([
  'combobox',
  'scrollbar',
  'slider',
  'spinbutton',
]);

/**
 * Whether an element is one a key may be typed into: a field of a form, a
 * canvas, a text box.
 * @param element - The element.
 * @returns Whether it is.
 */
function isFieldElement(element: ElementLike): boolean {
  return FIELD_TAGS.has(tagOf(element)) || roleOf(element) === 'textbox';
}

const FIELD_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT', 'CANVAS']);

/**
 * Whether a field takes every key typed at it.
 * @param field - The field.
 * @returns Whether it does: not a checkbox, a radio or a read-only field.
 */
function isTypedIn(field: ElementLike): boolean {
  const tag = tagOf(field);
  if (tag !== 'INPUT' && tag !== 'TEXTAREA') return true;
  if (field.readOnly === true) return false;
  return tag === 'TEXTAREA' || !TOGGLE_INPUTS.has(inputType(field));
}

function isDialog(element: ElementLike): boolean {
  return roleOf(element) === 'dialog';
}

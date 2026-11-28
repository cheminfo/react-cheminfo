/**
 * Whether an event belongs to something the user is typing in.
 *
 * An editor listens on the document for shortcuts and for pastes, so both have
 * to keep their hands off every field on the page: an `f` typed into a mass box,
 * a row filter or a sequence field is part of what is being written, not a chart
 * being fitted or a glycan being drawn.
 *
 * An editable region is asked as well as the tag, because a rich text box is a
 * `div` and swallowing its keys is the same mistake made less visibly; a key
 * aimed at a word inside it, or at an option inside a select, is the field's
 * too. A checkbox and a radio button are not typed in, nor is a field that is
 * read-only: a page's keys reach them, as Blueprint's own hotkeys do.
 * @param target - What the event was delivered to.
 * @returns Whether it should be left alone.
 */
export function isEditingField(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  if (target.closest(EDITABLE_OR_SELECT) !== null) return true;
  const field = target.closest('input, textarea');
  if (field instanceof HTMLInputElement) {
    return !UNTYPED_INPUTS.has(field.type) && !field.readOnly;
  }
  return field instanceof HTMLTextAreaElement && !field.readOnly;
}

/** An editable region, or a select and the options in it. */
const EDITABLE_OR_SELECT =
  '[contenteditable="true"], [contenteditable=""], select';

/** The inputs nobody types in: a page's keys reach them. */
const UNTYPED_INPUTS = new Set(['checkbox', 'radio']);

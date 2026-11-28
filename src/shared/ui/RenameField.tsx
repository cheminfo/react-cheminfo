import { InputGroup } from '@blueprintjs/core';
import type { CSSProperties, KeyboardEvent, ReactElement } from 'react';
import { useEffect, useRef } from 'react';

/** What {@link RenameField} opens on, and whom it tells. */
export interface RenameFieldProps {
  /** The name before renaming: the field opens on it, selected. */
  name: string;
  /** The field's accessible name: `Name of the category`. */
  label: string;
  /**
   * Called once, when the renaming ends: with the text typed, untrimmed, on
   * Enter or when the field is left; with `null` on Escape, which drops it.
   */
  onDone: (name: string | null) => void;
  /**
   * The field's style.
   * @default undefined — Blueprint's small field
   */
  style?: CSSProperties;
}

/**
 * A name renamed in place: the small field a row's name turns into. It opens
 * focused with the old name selected, so what is typed replaces it, as a
 * rename does everywhere else (a file manager's, a spreadsheet's) and as the
 * caret at its end never does. Enter or leaving the field keeps the text
 * typed; Escape drops it, and stops there, so it closes nothing around the
 * field. Whatever ends it, `onDone` is called once. A name is no prose: the
 * keyboard's spelling, capitals and corrections are off.
 * @param props - See {@link RenameFieldProps}.
 * @returns The field.
 */
export function RenameField(props: RenameFieldProps): ReactElement {
  const { name, label, onDone, style } = props;
  const input = useRef<HTMLInputElement>(null);
  // Enter and Escape end the renaming before the blur that follows them.
  const ended = useRef(false);

  useEffect(() => {
    input.current?.focus();
    input.current?.select();
  }, []);

  function end(typed: string | null) {
    if (ended.current) return;
    ended.current = true;
    onDone(typed);
  }

  function press(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault();
      end(event.currentTarget.value);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      end(null);
    }
  }

  return (
    <InputGroup
      inputRef={input}
      size="small"
      defaultValue={name}
      aria-label={label}
      spellCheck={false}
      autoCapitalize="off"
      autoCorrect="off"
      autoComplete="off"
      style={style}
      onBlur={(event) => end(event.currentTarget.value)}
      onKeyDown={press}
    />
  );
}

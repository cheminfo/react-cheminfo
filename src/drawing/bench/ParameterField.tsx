/**
 * One setting of a piece in the panel: a number typed into a box, a switch, or
 * a choice picked from a list grouped under headings, each with its unit and,
 * where the setting needs one, the question mark that explains it. A number
 * typed outside its bounds stays in the box and goes no further until it is
 * within them or the box is left. A list may be drawn in two rows, with the
 * formula of the choice picked beside it and its note under. The classes are
 * the site's to style: `bench-field`, its
 * `--switch` and `--choice` forms, and `bench-field__label`, `__switch`,
 * `__row`, `__select`, `__formula` and `__note`.
 */

import { HTMLSelect, Switch } from '@blueprintjs/core';
import type { ReactElement, ReactNode } from 'react';
import { Fragment } from 'react';
import { MF } from 'react-mf';

import { HelpIcon } from '../../help/ui/HelpIcon.tsx';
import { NumberInput } from '../../number/ui/NumberInput.tsx';

import type { ParameterChoice, ParameterSpec } from './types.ts';

/** Props of {@link ParameterField}. */
export interface ParameterFieldProps<Audience extends string = string> {
  /** The setting. */
  parameter: ParameterSpec<Audience>;
  /** Its value now. */
  value: number;
  /** Sets it. */
  onChange: (value: number) => void;
  /**
   * The other settings of its piece, for a bound they set.
   * @default undefined — the setting's own bounds
   */
  values?: Readonly<Record<string, number>>;
  /**
   * Whether the list offers the choices of an audience — `undefined` for a
   * choice that names none: one it does not offer is listed only while it is
   * the one picked.
   * @default undefined — every choice is offered
   */
  offers?: (audience: Audience | undefined) => boolean;
  /**
   * Whether a list is drawn in two rows: the list with the formula of the
   * choice picked beside it, drawn by react-mf, and the choice's note under.
   * @default false — the list and its label on one row
   */
  annotated?: boolean;
}

/**
 * A setting, as the panel lists it.
 * @param props - See {@link ParameterFieldProps}.
 * @returns The field.
 */
export function ParameterField<Audience extends string = string>(
  props: ParameterFieldProps<Audience>,
): ReactElement {
  const { parameter, value, onChange, values, offers, annotated } = props;
  const { key, label: name, unit, help: helpText, helpTitle } = parameter;
  const { min, max, maxOf, step, integer, choices, toggle } = parameter;
  const testId = `value-${key}`;
  const help = helpText ? (
    <HelpIcon content={{ title: helpTitle, body: helpText }} label={name} />
  ) : null;
  if (toggle) {
    return (
      <div className="bench-field bench-field--switch">
        <Switch
          className="bench-field__switch"
          label={name}
          checked={value !== 0}
          data-testid={testId}
          onChange={(event) => {
            onChange(event.currentTarget.checked ? 1 : 0);
          }}
        />
        {help}
      </div>
    );
  }
  const label = (
    <span className="bench-field__label">
      {name}
      {unit ? ` (${unit})` : ''}
      {help}
    </span>
  );
  if (choices) {
    const picked = choices.find((choice) => choice.value === value);
    const select = (
      <HTMLSelect
        value={value}
        fill
        aria-label={name}
        data-testid={testId}
        onChange={(event) => {
          onChange(Number(event.currentTarget.value));
        }}
      >
        {options(
          offers
            ? choices.filter(
                (choice) => choice.value === value || offers(choice.audience),
              )
            : choices,
        )}
      </HTMLSelect>
    );
    if (!annotated) {
      return (
        <label className="bench-field">
          {label}
          {select}
        </label>
      );
    }
    return (
      <div className="bench-field bench-field--choice">
        <label className="bench-field__row">
          {label}
          <span className="bench-field__select">
            {select}
            {picked?.formula ? (
              <span className="bench-field__formula" data-testid="formula">
                <MF mf={picked.formula} />
              </span>
            ) : null}
          </span>
        </label>
        {picked?.help ? (
          <p className="bench-field__note">{picked.help}</p>
        ) : null}
      </div>
    );
  }
  const largest =
    maxOf === undefined || values === undefined
      ? max
      : Math.min(max, maxOf(values));
  return (
    <label className="bench-field">
      {label}
      <NumberInput
        value={value}
        min={min}
        max={largest}
        step={step}
        integer={integer}
        size="small"
        fill
        ariaLabel={name}
        testId={testId}
        onChange={(next) => {
          // A number on its way to another — the 0 of 0.47 below a minimum of
          // 0.1 — stays typed; the box brings it within bounds when left.
          if (next >= min && next <= largest) onChange(next);
        }}
      />
    </label>
  );
}

// The options of a list, under the heading of their group when they have one.
function options(choices: readonly ParameterChoice[]): ReactNode[] {
  const runs: Array<{ label: string | undefined; items: ParameterChoice[] }> =
    [];
  for (const choice of choices) {
    const last = runs.at(-1);
    if (last !== undefined && last.label === choice.group) {
      last.items.push(choice);
    } else {
      runs.push({ label: choice.group, items: [choice] });
    }
  }
  return runs.map((run) => {
    const items = run.items.map((choice) => (
      <option key={choice.value} value={choice.value}>
        {choice.label}
      </option>
    ));
    return run.label === undefined ? (
      <Fragment key={`run${run.items[0]?.value}`}>{items}</Fragment>
    ) : (
      <optgroup key={run.label} label={run.label}>
        {items}
      </optgroup>
    );
  });
}

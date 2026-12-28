/**
 * A list of settings under their headings, each shown only when the others
 * call for it and the audience offers it: the settings of a piece, or those of
 * the whole bench. The classes are the site's to style: `bench-settings__group`
 * and `bench-settings__heading`, besides those of {@link ParameterField}.
 */

import type { ReactElement, ReactNode } from 'react';
import { Fragment } from 'react';

import { ParameterField } from './ParameterField.tsx';
import type { ParameterSpec } from './types.ts';
import { visibleGroups } from './visibleGroups.ts';

/** Props of {@link SettingsList}. */
export interface SettingsListProps<Audience extends string = string> {
  /** The settings declared. */
  parameters: ReadonlyArray<ParameterSpec<Audience>>;
  /**
   * The value of a setting, when the piece holds one.
   * @default a setting with no value stands at its initial one
   */
  valueOf: (key: string) => number | undefined;
  /** Sets a setting. */
  onChange: (key: string, value: number) => void;
  /**
   * What follows a setting: the charts of a glass, under its list of
   * materials and above the settings a custom glass adds, so that they never
   * move when those come and go.
   * @default undefined — nothing
   */
  after?: (parameter: ParameterSpec<Audience>) => ReactNode;
  /**
   * Whether an audience is offered: a setting or a choice of an audience that
   * is not is not listed, a choice that is picked excepted.
   * @default undefined — every audience is offered
   */
  offers?: (audience: Audience | undefined) => boolean;
  /**
   * Whether a list of choices is drawn in two rows, with the formula of the
   * choice picked beside it and its note under.
   * @default false
   */
  annotated?: boolean;
}

/**
 * The settings, under their headings.
 * @param props - See {@link SettingsListProps}.
 * @returns The list.
 */
export function SettingsList<Audience extends string = string>(
  props: SettingsListProps<Audience>,
): ReactElement {
  const { parameters, valueOf, onChange, after, offers, annotated } = props;
  const values: Record<string, number> = {};
  for (const parameter of parameters) {
    values[parameter.key] = valueOf(parameter.key) ?? parameter.initial;
  }
  return (
    <>
      {visibleGroups(parameters, values, offers).map((run) => (
        <div
          key={`${run.group}-${run.parameters[0]?.key}`}
          className="bench-settings__group"
        >
          {run.group ? (
            <h4 className="bench-settings__heading">{run.group}</h4>
          ) : null}
          {run.parameters.map((parameter) => (
            <Fragment key={parameter.key}>
              <ParameterField
                parameter={parameter}
                value={values[parameter.key] ?? parameter.initial}
                values={values}
                offers={offers}
                annotated={annotated}
                onChange={(value) => {
                  onChange(parameter.key, value);
                }}
              />
              {after?.(parameter)}
            </Fragment>
          ))}
        </div>
      ))}
    </>
  );
}

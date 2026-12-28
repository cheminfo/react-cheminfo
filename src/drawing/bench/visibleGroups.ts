/**
 * Which settings of a list the panel shows — those the other settings call for
 * and the audience offers — and under which headings.
 */

import { isParameterShown } from './bench.ts';
import type { ParameterSpec } from './types.ts';

/** The settings of a list that sit under one heading. */
export interface SettingsRun<Audience extends string = string> {
  /** Their heading; empty for the settings listed under none. */
  group: string;
  /** The settings, in order. */
  parameters: Array<ParameterSpec<Audience>>;
}

/**
 * The settings of a list that are shown, in runs under their headings: a
 * setting joins the run before it when they share a heading.
 * @param parameters - The settings, in order.
 * @param values - What they are set to.
 * @param offers - Whether an audience is offered: a setting of one that is
 * not is left out.
 * @default offers undefined — every audience is offered
 * @returns The runs, each with its heading.
 */
export function visibleGroups<Audience extends string = string>(
  parameters: ReadonlyArray<ParameterSpec<Audience>>,
  values: Readonly<Record<string, number>>,
  offers?: (audience: Audience | undefined) => boolean,
): Array<SettingsRun<Audience>> {
  const runs: Array<SettingsRun<Audience>> = [];
  for (const parameter of parameters) {
    if (!isParameterShown(parameter, values)) continue;
    if (offers && !offers(parameter.audience)) continue;
    const group = parameter.group ?? '';
    const last = runs.at(-1);
    if (last?.group === group) last.parameters.push(parameter);
    else runs.push({ group, parameters: [parameter] });
  }
  return runs;
}

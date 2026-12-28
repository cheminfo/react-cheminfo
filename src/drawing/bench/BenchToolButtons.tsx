/**
 * The tools at the top of a bench's palette: Select, Lasso and Erase, as on
 * draw, then the tools the bench adds, then Text with the family's text icon.
 * Each tooltip names the tool and its keys, with react-science's
 * `TooltipHelpContent`, as on every editor of the family.
 */

import type { ComponentProps, ReactElement } from 'react';
import { Toolbar, TooltipHelpContent } from 'react-science/ui';

import { EditorToolIcon } from '../ui/EditorToolIcon.tsx';
import { TextToolIcon } from '../ui/TextToolIcon.tsx';

import type { BenchTool, BenchToolId, ToolGesture } from './tools.ts';
import { toolLabel } from './tools.ts';

/** What a toolbar item is drawn with: an icon's name, or an element. */
export type ToolIcon = ComponentProps<typeof Toolbar.Item>['icon'];

/** A tool a bench adds to Select, Lasso, Erase and Text. */
export interface MoreTool<Id extends string> {
  /** Its name, a key of the bench's table of tools. */
  id: Id;
  /** Its icon. */
  icon: ToolIcon;
}

/** Props of {@link BenchToolButtons}. */
export interface BenchToolButtonsProps<More extends string = never> {
  /** Every tool, by name: the words and the keys of the tooltips. */
  tools: Readonly<Record<BenchToolId | More, BenchTool>>;
  /** The tool in hand. */
  tool: BenchToolId | More;
  /** Take a tool in hand. */
  onChoose: (tool: BenchToolId | More) => void;
  /**
   * The tools the bench adds, drawn after Erase and before Text.
   * @default [] — none
   */
  more?: ReadonlyArray<MoreTool<More>>;
  /**
   * Called as Text is taken, before it is chosen: the caption editor starts
   * arriving so the first keys typed are not lost.
   * @default undefined — nothing is called
   */
  onText?: () => void;
  /**
   * Whether a tooltip says what the tool does, beside its name and keys; a
   * bench whose status line says it while the tool is in hand leaves it out.
   * @default true
   */
  describe?: boolean;
}

/**
 * The tools of a bench's palette.
 * @param props - See {@link BenchToolButtonsProps}.
 * @returns Their toolbar.
 */
export function BenchToolButtons<More extends string = never>(
  props: BenchToolButtonsProps<More>,
): ReactElement {
  const { tools, tool, onChoose, more = [], onText, describe = true } = props;
  const item = (
    id: BenchToolId | More,
    icon: ToolIcon,
    before?: () => void,
  ): ReactElement => (
    <Toolbar.Item
      key={id}
      icon={icon}
      active={tool === id}
      tooltip={<BenchToolTooltip tool={tools[id]} describe={describe} />}
      aria-label={toolLabel(tools, id)}
      onClick={() => {
        before?.();
        onChoose(id);
      }}
    />
  );
  return (
    <Toolbar vertical aria-label="Tools">
      {item('select', 'select')}
      {item('lasso', <EditorToolIcon tool="lasso" />)}
      {item('erase', <EditorToolIcon tool="erase" />)}
      {more.map(({ id, icon }) => item(id, icon))}
      {item('text', <TextToolIcon />, onText)}
    </Toolbar>
  );
}

/** Props of {@link BenchToolTooltip}. */
export interface BenchToolTooltipProps {
  /** The tool. */
  tool: BenchTool;
  /**
   * Whether it says what the tool does, beside its name and keys.
   * @default true
   */
  describe?: boolean;
}

/**
 * What a tool's tooltip says: its name and its key, what it does, and the other
 * keys it takes.
 * @param props - See {@link BenchToolTooltipProps}.
 * @returns The tooltip's content.
 */
export function BenchToolTooltip(props: BenchToolTooltipProps): ReactElement {
  const { tool, describe = true } = props;
  const { title, description, key, keyLabel, gestures } = tool;
  return (
    <TooltipHelpContent
      title={title}
      description={describe ? description : undefined}
      shortcuts={[keyLabel ?? key]}
      subTitles={gestures && subTitlesOf(gestures)}
    />
  );
}

function subTitlesOf(gestures: readonly ToolGesture[]): Array<{
  title: string;
  shortcuts: string[];
}> {
  const subTitles = new Array<{ title: string; shortcuts: string[] }>(
    gestures.length,
  );
  for (let index = 0; index < gestures.length; index++) {
    const { title, shortcuts } = gestures[index] as ToolGesture;
    subTitles[index] = { title, shortcuts: [...shortcuts] };
  }
  return subTitles;
}

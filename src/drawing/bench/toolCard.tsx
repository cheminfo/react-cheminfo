import { Icon } from '@blueprintjs/core';
import type { ReactNode } from 'react';

import type { HintCardContent } from '../../guide/ui/HintCard.tsx';
import { EditorToolIcon } from '../ui/EditorToolIcon.tsx';
import { TextToolIcon } from '../ui/TextToolIcon.tsx';

import type { BenchTool, BenchToolId } from './tools.ts';
import { gestureRows, toolCap } from './tools.ts';

/** Each of a bench's own tools' icon, as the palette draws it. */
export const BENCH_TOOL_ICONS: Readonly<Record<BenchToolId, ReactNode>> = {
  select: <Icon icon="select" size={16} />,
  lasso: <EditorToolIcon tool="lasso" />,
  erase: <EditorToolIcon tool="erase" />,
  text: <TextToolIcon />,
};

/**
 * The tool in hand as the Hints panel shows it: its name and icon, its key,
 * what it does and its other gestures.
 * @param tools - Every tool, by name.
 * @param id - The tool in hand.
 * @param icon - Its icon, for a tool the bench adds to Select, Lasso, Erase and
 * Text.
 * @default icon BENCH_TOOL_ICONS[id] — the icon of the palette
 * @returns What the panel draws.
 */
export function benchToolCard<Id extends string>(
  tools: Readonly<Record<Id, BenchTool>>,
  id: Id,
  icon?: ReactNode,
): HintCardContent {
  const { title, description, gestures } = tools[id];
  return {
    title,
    icon: icon ?? BENCH_TOOL_ICONS[id as BenchToolId],
    keys: [toolCap(tools, id)],
    hint: description,
    rows: gestureRows(gestures),
  };
}

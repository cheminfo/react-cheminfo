/**
 * The tools of a bench and their keys, as one table that the palette's
 * tooltips, the Hints panel and the key handler all read, so a key is never
 * documented apart from what it does. The words are the site's; what a table
 * of tools is, the key that takes one and the rows its gestures make in the
 * Hints panel are the same on every bench.
 */

import type { ShortcutRow } from '../../guide/ui/ShortcutList.tsx';

/** The tools that pick items up rather than make them. */
export type PickTool = 'select' | 'lasso' | 'erase';

const PICK_TOOLS: ReadonlySet<string> = new Set(['select', 'lasso', 'erase']);

/** What the pointer does on a bench that writes captions. */
export type BenchToolId = PickTool | 'text';

/** A gesture that does more with the same tool, and its keys. */
export interface ToolGesture<Text = string> {
  /** What it is, e.g. "Over a selected caption". */
  title: Text;
  /** Its keys, as the tooltip shows them. */
  shortcuts: readonly string[];
}

/** What the palette, the tooltips and the key handler know of a tool. */
export interface BenchTool<Text = string> {
  /** Its name. */
  title: Text;
  /** What it does, in a sentence or two. */
  description: Text;
  /** The key that takes it, as `KeyboardEvent.key` reads it, lower case. */
  key: string;
  /**
   * How the key is shown, when it is not the key itself.
   * @default undefined — the key
   */
  keyLabel?: string;
  /**
   * More it does.
   * @default undefined — nothing more
   */
  gestures?: ReadonlyArray<ToolGesture<Text>>;
}

/**
 * Whether a tool picks items up, whatever other tools a bench adds to them.
 * @param tool - The tool.
 * @returns Whether it is Select, Lasso or Erase.
 */
export function isPickTool(tool: string): tool is PickTool {
  return PICK_TOOLS.has(tool);
}

/**
 * The tool a key takes, when no modifier is held.
 * @param tools - Every tool, by name.
 * @param key - `KeyboardEvent.key`, in lower case.
 * @returns The tool, or `undefined`.
 */
export function toolOfKey<Id extends string>(
  tools: Readonly<Record<Id, { key: string }>>,
  key: string,
): Id | undefined {
  for (const id of Object.keys(tools) as Id[]) {
    if (tools[id].key === key) return id;
  }
  return undefined;
}

/**
 * A tool's name with its key, for an accessible label.
 * @param tools - Every tool, by name.
 * @param id - The tool.
 * @returns E.g. "Text (t)".
 */
export function toolLabel<Id extends string>(
  tools: Readonly<Record<Id, BenchTool>>,
  id: Id,
): string {
  const { title, key, keyLabel } = tools[id];
  return `${title} (${keyLabel ?? key})`;
}

/**
 * The cap of the key that takes a tool, as the Hints panel shows it.
 * @param tools - Every tool, by name.
 * @param id - The tool.
 * @returns E.g. "L", or "Esc".
 */
export function toolCap<Id extends string>(
  tools: Readonly<Record<Id, { key: string; keyLabel?: string }>>,
  id: Id,
): string {
  const { key, keyLabel } = tools[id];
  return keyLabel ?? key.toUpperCase();
}

/**
 * A tool's gestures as rows of keys, as the Hints panel lists them: gestures
 * sharing their keys are said on one row, one after the other.
 * @param gestures - The gestures.
 * @default gestures [] — no row
 * @returns One row per set of keys, in the order they first come.
 */
export function gestureRows(
  gestures: readonly ToolGesture[] = [],
): ShortcutRow[] {
  const rows: Array<{ keys: readonly string[]; titles: string[] }> = [];
  const rowOf = new Map<string, number>();
  for (const { title, shortcuts } of gestures) {
    const id = shortcuts.join(' ');
    const index = rowOf.get(id);
    if (index === undefined) {
      rowOf.set(id, rows.length);
      rows.push({ keys: shortcuts, titles: [title] });
    } else {
      rows[index]?.titles.push(lowerFirst(title));
    }
  }
  const shown = new Array<ShortcutRow>(rows.length);
  for (let index = 0; index < rows.length; index++) {
    const { keys, titles } = rows[index] as (typeof rows)[number];
    shown[index] = { keys, label: titles.join('; ') };
  }
  return shown;
}

// A title carried on after another: its first word in lower case, unless it
// is a name in capitals.
function lowerFirst(title: string): string {
  return /^[A-Z][a-z]/u.test(title)
    ? `${title.charAt(0).toLowerCase()}${title.slice(1)}`
    : title;
}

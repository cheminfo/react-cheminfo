import type { DragEvent } from 'react';
import { useMemo, useState } from 'react';

import type { DropTransfer } from '../core/dropTransfer.ts';
import { carriesFilesOrText, readDropTransfer } from '../core/dropTransfer.ts';

import { filesOfDrop } from './filesOfDrop.ts';

/** The handlers spread onto the element that takes the drop, or onto its veil. */
export interface FileDropHandlers {
  /** Light the region as a drag it takes comes in. */
  onDragEnter: (event: DragEvent<HTMLElement>) => void;
  /** Light the region while a drag it takes is over it, never a text selection unless asked. */
  onDragOver: (event: DragEvent<HTMLElement>) => void;
  /** Clear the outline once the drag has left the region. */
  onDragLeave: (event: DragEvent<HTMLElement>) => void;
  /** Read the drop, unless an inner region took it. */
  onDrop: (event: DragEvent<HTMLElement>) => void;
}

/** A region that takes a drop: whether one is over it, and its handlers. */
export interface FileDrop {
  /** Whether something the region takes is being dragged over it right now. */
  over: boolean;
  /**
   * Spread onto the element that takes the drop. Alone, they take the whole
   * drag — a region that marks itself rather than raising a veil: crossing
   * its children never reads as leaving it, and a drag one of its children
   * takes itself (an inner region) is that child's.
   */
  handlers: FileDropHandlers;
  /**
   * Spread onto the veil drawn while `over` (`DropOverlay`). It covers the
   * region and takes every drag event from then on, so moving across the
   * controls underneath never reads as leaving, and leaving the veil is
   * leaving.
   */
  overlayHandlers: FileDropHandlers;
}

/** What a drop target takes. */
export interface DropTargetOptions {
  /**
   * Whether text is taken as well as files, so a target that cannot use text
   * raises no veil over a drag holding only text.
   * @default true
   */
  takesText?: boolean;
  /**
   * Whether a dropped folder is walked, so the files inside it are handed
   * over, each named by its path in the drop. The walk ends after the drop
   * event, so such a drop is handed over once it has; every other drop is
   * handed over at once. Off, a folder is one empty file.
   * @default false
   */
  walksFolders?: boolean;
  /**
   * Told why a dropped folder could not be walked, after the drop's own list
   * of files was handed over in its place — once taken, when `onDrop` takes
   * them asynchronously.
   * @default undefined — not told
   */
  onUnread?: (reason: Error) => void;
}

/** Where a drop goes: taken at once, or once its promise settles. */
export type TakeDrop = (transfer: DropTransfer) => void | Promise<void>;

/**
 * Make a region take a dropped file.
 *
 * A browser handed a file it was not asked about navigates to it, which throws
 * away the page the visitor was working on. So the whole tool takes the drop,
 * not only the panel that advertises it: someone dragging a spreadsheet aims at
 * the figure they want it drawn on.
 * @param onFile - Called with the first file dropped.
 * @returns Whether a file is over the region, and the handlers to spread on it.
 */
export function useFileDrop(onFile: (file: File) => void): FileDrop {
  const onDrop = useMemo(() => firstFile(onFile), [onFile]);
  return useDropTarget(onDrop, FILES_ONLY);
}

/**
 * Take files, or text, dropped on a region: the veil it raises while a drag
 * is over it, the drop read, a dropped folder walked when asked.
 * @param onDrop - Where the drop goes; `undefined` takes none.
 * @param options - See {@link DropTargetOptions}.
 * @returns Whether a drag is over the region, and the handlers to put on it
 * and on its veil.
 */
export function useDropTarget(
  onDrop: TakeDrop | undefined,
  options: DropTargetOptions = {},
): FileDrop {
  const { takesText = true, walksFolders = false, onUnread } = options;
  const [over, setOver] = useState(false);
  const handlers = useMemo(
    () =>
      onDrop === undefined
        ? IDLE
        : dropTargetHandlers(onDrop, setOver, {
            takesText,
            walksFolders,
            onUnread,
          }),
    [onDrop, onUnread, takesText, walksFolders],
  );
  return { over: onDrop !== undefined && over, ...handlers };
}

/**
 * The handlers of a region taking the first file dropped, built apart from
 * React so that the rule deciding which of two nested regions takes an event
 * is a plain function.
 * @param onFile - Called with the first file dropped.
 * @param setOver - Told whether a file is over this region.
 * @returns The handlers to spread on the element.
 */
export function fileDropHandlers(
  onFile: (file: File) => void,
  setOver: (over: boolean) => void,
): FileDropHandlers {
  return dropTargetHandlers(firstFile(onFile), setOver, FILES_ONLY).handlers;
}

/**
 * The handlers of a drop target and of its veil, built apart from React.
 *
 * One region sits inside another — the panel that advertises the drop, inside
 * the tool that also takes it — and an event travels from the inner one
 * outwards, so the region that takes it first is the one the pointer is on.
 * An outer region that sees an event another region took reads no drop and
 * lights no outline of its own, which is what keeps a dropped file parsed
 * once and one outline lit at a time; an event its own veil took is still its
 * own on the way up.
 * @param onDrop - Where the drop goes.
 * @param setOver - Told whether a drag is over this region.
 * @param options - See {@link DropTargetOptions}.
 * @returns The handlers of the region and of its veil.
 */
export function dropTargetHandlers(
  onDrop: TakeDrop,
  setOver: (over: boolean) => void,
  options: DropTargetOptions = {},
): Pick<FileDrop, 'handlers' | 'overlayHandlers'> {
  const { takesText = true, walksFolders = false, onUnread } = options;
  const region = {};
  const carried = (types: readonly string[]): boolean =>
    takesText ? carriesFilesOrText(types) : types.includes('Files');
  // Whether the region takes the drag, claiming it for itself: an event
  // another region took, or another handler already handled, is theirs.
  const accept = (event: DragEvent<HTMLElement>): boolean => {
    const holder = taken.get(event.nativeEvent);
    if (holder !== undefined) return holder === region;
    if (event.defaultPrevented || !carried(event.dataTransfer.types)) {
      return false;
    }
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
    taken.set(event.nativeEvent, region);
    return true;
  };
  // A drop is read once: by the innermost region, or by a region's veil
  // before the region itself hears it on the way up. Files dropped on the
  // region are never the browser's, even when none can be read: handed a
  // file it was not asked about, a browser navigates to it. Text with nothing
  // in it is left alone.
  const take = (event: DragEvent<HTMLElement>): void => {
    setOver(false);
    if (taken.has(event.nativeEvent) || event.defaultPrevented) return;
    taken.set(event.nativeEvent, region);
    if (event.dataTransfer.types.includes('Files')) event.preventDefault();
    if (walksFolders && holdsFolder(event.dataTransfer)) {
      void handOverFolders(event.dataTransfer, onDrop, onUnread);
      return;
    }
    const transfer = readDropTransfer(event.dataTransfer);
    if (transfer === null) return;
    event.preventDefault();
    void onDrop(transfer);
  };
  return {
    handlers: {
      onDragEnter: (event) => {
        if (accept(event)) setOver(true);
      },
      onDragOver: (event) => {
        // A drag the region never takes — a text selection, unless asked —
        // leaves its outline alone, so selecting a number to copy it works.
        if (!carried(event.dataTransfer.types)) return;
        setOver(accept(event));
      },
      onDragLeave: (event) => {
        // Crossing into a child fires a leave on the parent, so only a drag
        // that has actually left the region counts.
        if (!within(event.currentTarget, event.relatedTarget)) setOver(false);
      },
      onDrop: take,
    },
    overlayHandlers: {
      onDragEnter: (event) => {
        accept(event);
      },
      onDragOver: (event) => {
        accept(event);
      },
      onDragLeave: (event) => {
        if (event.target === event.currentTarget) setOver(false);
      },
      onDrop: take,
    },
  };
}

/** Which region took a drag event or a drop: the innermost one to see it. */
const taken = new WeakMap<object, object>();

/** A region that takes nothing: its handlers leave every drag to the page. */
const IDLE: Pick<FileDrop, 'handlers' | 'overlayHandlers'> = {
  handlers: {
    onDragEnter: noop,
    onDragOver: noop,
    onDragLeave: noop,
    onDrop: noop,
  },
  overlayHandlers: {
    onDragEnter: noop,
    onDragOver: noop,
    onDragLeave: noop,
    onDrop: noop,
  },
};

/** A region taking files, never text, its folders unwalked. */
const FILES_ONLY: DropTargetOptions = { takesText: false };

function noop(): void {
  // Nothing is taken.
}

/**
 * The taker of the first file a drop holds.
 * @param onFile - Called with it.
 * @returns What a drop target hands its drops.
 */
function firstFile(onFile: (file: File) => void): TakeDrop {
  return (transfer) => {
    if (transfer.kind !== 'files') return;
    const [file] = transfer.files;
    if (file !== undefined) onFile(file);
  };
}

/**
 * Whether a drag going to another element stays inside the region: the
 * child it moves onto, or the veil the region raised, is still the region.
 * @param region - The region.
 * @param to - Where the drag goes, `null` out of the page.
 * @returns Whether it stays.
 */
function within(
  region: HTMLElement,
  to: EventTarget | null | undefined,
): boolean {
  return isNode(to) && region.contains(to);
}

/**
 * Whether what a drag moves to is a node of the page: an element, rather
 * than nothing at all out of the page.
 * @param target - The event's `relatedTarget`, which an event the page did
 *   not move between two nodes may leave unset.
 * @returns Whether it is a node.
 */
function isNode(target: EventTarget | null | undefined): target is Node {
  return typeof target === 'object' && target !== null && 'nodeType' in target;
}

/** The part of a drop that tells whether one of its items is a folder. */
interface FolderSource {
  /**
   * What was dropped, each item giving its file or folder entry.
   * @default undefined — read as no folder
   */
  readonly items?: Iterable<{
    webkitGetAsEntry?: () => { readonly isDirectory: boolean } | null;
  }>;
}

function holdsFolder(transfer: FolderSource): boolean {
  if (transfer.items === undefined) return false;
  for (const item of transfer.items) {
    if (item.webkitGetAsEntry?.()?.isDirectory) return true;
  }
  return false;
}

// `filesOfDrop` settles every drop: the folders' files, or the drop's own list
// with the reason a folder could not be walked.
async function handOverFolders(
  transfer: DataTransfer,
  onDrop: TakeDrop,
  onUnread: ((reason: Error) => void) | undefined,
): Promise<void> {
  const { files, unread } = await filesOfDrop(transfer);
  await onDrop({ kind: 'files', files });
  if (unread !== undefined) onUnread?.(unread);
}

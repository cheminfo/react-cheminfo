/**
 * Keep the tab and the canonical link in step with the page on screen.
 *
 * The server, or the build that wrote one file per address, already titled the
 * page it handed out; this is what a move inside the app changes, and what a
 * crawler that renders the page reads afterwards. Reading the address, looking
 * it up in the route table and writing the head happen together here, so a site
 * says only where its address is read and how a change to it is noticed.
 */

import { subscribeToMessages } from '../../i18n/core/session.ts';

import { writeDocumentMeta } from './documentMeta.ts';
import type { PageMetaOptions } from './pageMeta.ts';
import { pageDocumentMeta } from './pageMeta.ts';

/** Where a site's address is read, and how a change to it is noticed. */
export interface StartDocumentMetaOptions extends Omit<
  PageMetaOptions,
  'url' | 'image'
> {
  /**
   * The address on screen, query string included: a path, or the absolute
   * address read off the page. It is read again on every write, so a `follow`
   * that tracks what it reads — a signals `effect` — notices the next page.
   */
  url: () => string;
  /**
   * How a change of page is noticed: `effect` from `@preact/signals-react`
   * follows whichever signals `url` reads and hands back the function that
   * stops it. The head is also written again when the words of another
   * language arrive, since a table that is a function of the language names its
   * routes in them. Left out, the head is written once, which is what a site
   * calling this from its own `popstate` handler wants.
   * @default undefined — the head is written once
   */
  follow?: (write: () => void) => () => void;
}

/**
 * Write the head of the page on screen, and keep it in step as the page
 * changes.
 *
 * Nothing happens where there is no document — a prerender script, a unit test
 * of the route table — so this is safe to call from a module either of them
 * imports.
 * @param options - The site, its routes, where its address is read and how a
 * change to it is noticed.
 * @returns The function that stops following, which does nothing when nothing
 * was followed.
 * @throws {Error} When the site answers no route, or names an origin that is
 * not an absolute address.
 */
export function startDocumentMeta(
  options: StartDocumentMetaOptions,
): () => void {
  if (typeof document === 'undefined') return stopNothing;

  // Every option passes through, so one PageMetaOptions gains reaches
  // pageDocumentMeta without being named here.
  const { url, follow, ...page } = options;

  const write = (): void => {
    writeDocumentMeta(pageDocumentMeta({ ...page, url: url() }));
  };

  if (follow === undefined) {
    write();
    return stopNothing;
  }
  const stopFollowing = follow(write);
  const stopMessages = subscribeToMessages(write);
  return () => {
    stopFollowing();
    stopMessages();
  };
}

function stopNothing(): void {
  // Nothing was followed, so there is nothing to stop.
}

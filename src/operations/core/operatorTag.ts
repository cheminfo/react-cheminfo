import { escapeAttribute } from '../../share/core/escape.ts';

/**
 * Write the tag that tells a page its server has an operator to sign in.
 * @param api - Where the operator's routes are, from the site's own root.
 * @returns The tag, for the head of every page the server hands out.
 */
export function operatorTag(api: string): string {
  return `<meta name="cheminfo:operator" content="${escapeAttribute(api)}" />`;
}

/**
 * Read where the operator's routes are, `/v1/admin`, off the page.
 *
 * - Only the server of a site writes the tag, so on a static host and on the
 *   dev server the answer is `undefined`: offer no sign-in there.
 * - Nothing is fetched to know it.
 *
 *   const api = operatorApi();
 *   const accounts = api === undefined ? undefined
 *     : createAccountSession(createAccountsClient(withBase(api)));
 * @param page - The page.
 * @returns The address, from the site's own root, or `undefined`.
 */
export function operatorApi(
  page: Pick<Document, 'querySelector'> | undefined = globalThis.document,
): string | undefined {
  const tag = page?.querySelector('meta[name="cheminfo:operator"]');
  return tag?.getAttribute('content') ?? undefined;
}

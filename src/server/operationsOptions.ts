import type { ServerEnvironment } from './config.ts';

/** What an operator is given on a site: see `operations` of `toolSiteServer`. */
export interface SiteOperationsOptions {
  /**
   * The folder the server writes in, `data`:
   *
   * - `sqlite/accounts.sqlite`, the accounts, and `sqlite/session.key`;
   * - `sqlite/monitor.sqlite`, the requests, the usage and the access rules;
   * - `logs`, every request and every line logged, kept for good.
   *
   * One server at a time writes in it.
   */
  dataDirectory: string;
  /**
   * Where `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `COOKIE_SECRET`, `ADMIN_TOKEN`,
   * `ADMIN_SIGN_IN_LIMIT` and `MONITOR_TOKEN` are read.
   * @default process.env
   */
  env?: ServerEnvironment;
  /**
   * The operator's pages, by the first segment of their address. The home page
   * is served there and at every address below, for the site to draw them.
   * @default ['system', 'accounts']
   */
  pages?: readonly string[];
}

/** Where the operator's routes are, from the site's own root. */
export const OPERATOR_API = '/v1/admin';

/** The operator's pages of a site that names none. */
export const OPERATOR_PAGES: readonly string[] = ['system', 'accounts'];

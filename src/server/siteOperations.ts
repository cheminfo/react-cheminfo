import { dirname, join } from 'node:path';

import type { FastifyInstance, FastifyServerOptions } from 'fastify';

import { siteById } from '../ecosystem/core/lookup.ts';
import type { SiteId } from '../ecosystem/core/sites.ts';

import type { SiteOperationsOptions } from './operationsOptions.ts';
import { OPERATOR_API } from './operationsOptions.ts';
import { sessionKey } from './sessionKey.ts';

/** What {@link openOperations} answers. */
export interface SiteOperations {
  /** The `logger` option of Fastify, writing to the logs and the store too. */
  logger: FastifyServerOptions['logger'];
  /**
   * Register the operator's routes, then the API, watched.
   *
   * Call it on the root instance, before any other route.
   */
  register: (
    app: FastifyInstance,
    registerApi: (scope: FastifyInstance) => void | Promise<void>,
  ) => Promise<void>;
}

/**
 * Prepare the sign-in, the request logs, the monitoring, the usage figures and
 * the access rules of a site.
 *
 * `fastify-apache-logs`, `service-accounts-backend` and
 * `service-monitor-backend` are optional peers: a site that has an operator
 * installs them.
 * @param siteId - The site.
 * @param options - Where its files are, and its environment.
 * @param logger - How Fastify logs; `false` keeps no line at all.
 * @returns The logger to build Fastify with, and what registers the routes.
 */
export async function openOperations(
  siteId: SiteId,
  options: SiteOperationsOptions,
  logger: FastifyServerOptions['logger'],
): Promise<SiteOperations> {
  const [logs, accounting, monitoring] = await Promise.all([
    import('fastify-apache-logs'),
    import('service-accounts-backend'),
    import('service-monitor-backend'),
  ]);
  const { dataDirectory, env = process.env } = options;
  const logsDirectory = join(dataDirectory, 'logs');
  const lines = logs.serviceLog({ directory: logsDirectory });
  const sink = new monitoring.LogSink();
  const openMonitor = monitoring.monitorStoreOpener(
    monitoring.monitorStorePath(dataDirectory),
  );
  const accountsFile = accounting.accountStorePath(dataDirectory);
  const openAccounts = accounting.accountStoreOpener(accountsFile);

  async function register(
    app: FastifyInstance,
    registerApi: (scope: FastifyInstance) => void | Promise<void>,
  ): Promise<void> {
    const monitor = await openMonitor();
    const accountStore = await openAccounts();
    const heartbeat = monitoring.startHeartbeat({
      store: monitor,
      role: 'server',
      sink,
    });
    // The first hook registered on the root is the last one run: the requests
    // still waiting are written before the stores close.
    app.addHook('onClose', async () => {
      heartbeat.stop();
      sink.detach();
      monitor.close();
      accountStore.close();
      await lines.close();
    });
    logs.apacheLogs(app, { directory: logsDirectory });

    const config = accounting.readAccountConfig(env);
    const accounts = await accounting.createServiceAccounts({
      ...config,
      store: accountStore,
      cookieName: `${siteId}_operator`,
      purpose: `${siteById(siteId).host} operator session`,
      cookieSecret:
        config.cookieSecret ??
        (await sessionKey(join(dirname(accountsFile), 'session.key'))),
    });
    await accounts.createFirstAdmin(app.log, env);

    await app.register(accounts.routes, { prefix: OPERATOR_API });
    await app.register(
      async (guarded) => {
        accounts.protect(guarded);
        await guarded.register(monitoring.serviceMonitorPlugin, {
          prefix: '/monitor',
          store: monitor,
          dataDirectory,
          accessChangeConfig: { accountRole: 'write' },
          accessChanger: (request) => request.signedInAccount?.username ?? null,
        });
      },
      { prefix: OPERATOR_API },
    );
    // Outside the rules, so a probe is never refused.
    monitoring.registerServerHealth(app, {
      store: monitor,
      token: env.MONITOR_TOKEN,
      dataDirectory,
    });
    // Outside the rules, so a client they refuse still reads why.
    monitoring.registerAccessStatus(app, {
      store: monitor,
      path: '/v1/access/status',
    });
    await app.register(async (scope) => {
      monitoring.guardAccess(scope, {
        store: monitor,
        exempt: async (request) => (await accounts.signedIn(request)) !== null,
      });
      monitoring.recordRequests(scope, { store: monitor, logsDirectory });
      await registerApi(scope);
    });
  }

  return {
    logger: loggerTo(logger, [sink, lines]),
    register,
  };
}

/** What takes the lines of a logger, one JSON object each. */
interface LineStream {
  write: (line: string) => unknown;
}

/**
 * The same logger, whose lines also go to other streams.
 * @param logger - The logger; an object keeps its options.
 * @param streams - What takes every line, after the logger's own stream or
 *   the standard output.
 * @returns The logger, or `false` for none.
 */
function loggerTo(
  logger: FastifyServerOptions['logger'],
  streams: readonly LineStream[],
): FastifyServerOptions['logger'] {
  if (logger === false) return false;
  const options = typeof logger === 'object' ? logger : {};
  const output: LineStream = options.stream ?? process.stdout;
  return {
    name: 'server',
    ...options,
    stream: {
      write: (line) => {
        output.write(line);
        for (const stream of streams) stream.write(line);
      },
    },
  };
}

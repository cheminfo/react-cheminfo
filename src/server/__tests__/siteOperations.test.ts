import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { FastifyInstance } from 'fastify';
import { MonitorStore, monitorStorePath } from 'service-monitor-backend';
import { afterEach, beforeEach, expect, test } from 'vitest';

import { readServerConfig } from '../config.ts';
import type { ToolSiteServerOptions } from '../toolSiteServer.ts';
import { toolSiteServer } from '../toolSiteServer.ts';

const OPERATOR = { authorization: 'Bearer token-of-the-tests' };
const TAG = '<meta name="cheminfo:operator" content="/v1/admin" />';
const CREDENTIALS = { username: 'admin', password: 'first password' };

let directory: string;
let dataDirectory: string;
let printed: string;

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'site-operations-'));
  dataDirectory = join(directory, 'data');
  printed = '';
  mkdirSync(join(directory, 'dist', 'fr'), { recursive: true });
  writeFileSync(join(directory, 'dist', 'index.html'), page('Home'));
  writeFileSync(join(directory, 'dist', 'fr', 'index.html'), page('Accueil'));
});

afterEach(() => {
  rmSync(directory, { recursive: true, force: true });
});

function server(
  env: Record<string, string> = {},
  logger: ToolSiteServerOptions['logger'] = false,
): Promise<FastifyInstance> {
  return toolSiteServer({
    siteId: 'equilibrium',
    config: readServerConfig(
      {},
      {
        siteId: 'equilibrium',
        port: 10_602,
        root: join(directory, 'dist'),
      },
    ),
    logger,
    version: '2.3.4',
    operations: {
      dataDirectory,
      env: {
        NODE_ENV: 'production',
        ADMIN_PASSWORD: CREDENTIALS.password,
        ADMIN_TOKEN: 'token-of-the-tests',
        ...env,
      },
    },
    registerApi: (api) => {
      api.get('/v1/tools', () => ({ tools: [] }));
    },
  });
}

async function signIn(app: FastifyInstance, credentials = CREDENTIALS) {
  const response = await app.inject({
    method: 'POST',
    url: '/v1/admin/login',
    payload: credentials,
  });
  const [cookie] = response.cookies;
  return { response, cookies: { [cookie?.name ?? '']: cookie?.value ?? '' } };
}

test('the first administrator signs in, and a session outlives a restart', async () => {
  const app = await server();
  const refused = await app.inject('/v1/admin/monitor/status');
  const wrong = await signIn(app, { username: 'admin', password: 'wrong' });
  const { response, cookies } = await signIn(app);
  const status = await app.inject({ url: '/v1/admin/monitor/status', cookies });

  expect([refused.statusCode, wrong.response.statusCode]).toStrictEqual([
    401, 401,
  ]);
  expect(response.json()).toStrictEqual({
    signedIn: true,
    username: 'admin',
    role: 'admin',
  });
  expect(response.cookies[0]?.name).toBe('equilibrium_operator');
  expect(status.statusCode).toBe(200);

  await app.close();
  const restarted = await server({ ADMIN_PASSWORD: 'another password' });
  const session = await restarted.inject({
    url: '/v1/admin/session',
    cookies,
  });
  const again = await signIn(restarted);
  await restarted.close();

  expect(session.json().signedIn).toBe(true);
  expect(again.response.statusCode).toBe(200);
});

test('everybody is served until a rule refuses them, and an operator always is', async () => {
  const app = await server();
  const { cookies } = await signIn(app);
  const blocked = { url: '/v1/tools', remoteAddress: '192.0.2.7' };
  const before = await app.inject(blocked);
  const added = await app.inject({
    method: 'POST',
    url: '/v1/admin/monitor/access/rules',
    headers: OPERATOR,
    payload: {
      kind: 'addresses',
      label: 'Refused',
      addresses: ['192.0.2.7'],
      routes: [{ route: null, policy: 'block' }],
    },
  });
  const after = await app.inject(blocked);
  const other = await app.inject({ url: '/v1/tools' });
  const operator = await app.inject({ ...blocked, cookies });
  const status = await app.inject({ ...blocked, url: '/v1/access/status' });
  const home = await app.inject({ ...blocked, url: '/' });
  await app.close();

  expect(added.statusCode).toBe(201);
  expect([before.statusCode, after.statusCode]).toStrictEqual([200, 403]);
  expect([other.statusCode, operator.statusCode]).toStrictEqual([200, 200]);
  expect([status.statusCode, home.statusCode]).toStrictEqual([200, 200]);
});

test('closing writes the requests and the lines still waiting', async () => {
  const stream = {
    write: (line: string) => {
      printed += line;
    },
  };
  const app = await server({}, { stream });
  await app.inject('/v1/tools?q=1');
  await app.inject('/');
  app.log.info('a line of the site');
  await app.close();

  const access = readFileSync(join(dataDirectory, 'logs/http/access_log'));
  const service = readFileSync(
    join(dataDirectory, 'logs/service/service_log'),
    'utf8',
  );
  const store = await MonitorStore.open(monitorStorePath(dataDirectory));
  const { requests } = store.requests.page({ limit: 10 });
  const { logs } = store.queryLogs({ text: 'line of the site', limit: 100 });
  store.close();

  expect(access.toString().match(/"GET \S+/g)).toStrictEqual([
    '"GET /v1/tools?q=1',
    '"GET /',
  ]);
  expect([requests.length, requests[0]?.route]).toStrictEqual([1, '/v1/tools']);
  expect(service).toContain('"msg":"a line of the site"');
  expect(printed).toContain('"msg":"a line of the site"');
  expect([logs.length, logs[0]?.message]).toStrictEqual([
    1,
    'a line of the site',
  ]);
  expect(readdirSync(join(dataDirectory, 'sqlite'))).toStrictEqual([
    'accounts.sqlite',
    'monitor.sqlite',
    'session.key',
  ]);
});

test('every page names the sign-in, and the operator’s pages are not indexed', async () => {
  const app = await server();
  const urls = ['/', '/system', '/system/logs', '/accounts/', '/fr/system'];
  const asked: Array<Promise<unknown>> = [];
  for (const url of [...urls, '/other']) asked.push(read(app, url));
  const answers = await Promise.all(asked);
  await app.close();

  expect(answers).toStrictEqual([
    [200, undefined, page('Home', TAG)],
    [200, 'noindex', page('Home', TAG)],
    [200, 'noindex', page('Home', TAG)],
    [200, 'noindex', page('Home', TAG)],
    [200, 'noindex', page('Accueil', TAG)],
    [404, undefined, 'Not found'],
  ]);
});

test('a setting that cannot be read stops the server', async () => {
  await expect(server({ ADMIN_SIGN_IN_LIMIT: 'many' })).rejects.toThrow(
    'ADMIN_SIGN_IN_LIMIT is "many"',
  );
});

async function read(app: FastifyInstance, url: string): Promise<unknown> {
  const { statusCode, headers, body } = await app.inject({ url });
  return [statusCode, headers['x-robots-tag'], body];
}

function page(title: string, tag = ''): string {
  const head = tag === '' ? '' : `${tag}\n`;
  return `<!doctype html><html><head><title>${title}</title>${head}</head></html>`;
}

test('/health says ok to a probe, and how the server is doing to the token', async () => {
  const app = await server({ MONITOR_TOKEN: 'token-of-the-monitor' });
  const probe = await app.inject('/health');
  const wrong = await app.inject({ url: '/health', headers: OPERATOR });
  const read = await app.inject({
    url: '/health',
    headers: { authorization: 'Bearer token-of-the-monitor' },
  });
  await app.close();

  expect([probe.statusCode, probe.json()]).toStrictEqual([
    200,
    { status: 'ok' },
  ]);
  expect(wrong.statusCode).toBe(401);
  expect(read.statusCode).toBe(200);
  expect(Object.keys(read.json()).toSorted()).toContain('host');
});

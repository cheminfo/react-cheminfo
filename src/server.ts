export type { StaticSiteOptions } from './server/staticSite.ts';
export { staticSite } from './server/staticSite.ts';
export type {
  ServerConfig,
  ServerConfigOptions,
  ServerEnvironment,
  SiteAnswerAddressOptions,
} from './server/config.ts';
export {
  readHttpAddress,
  readServerConfig,
  siteAnswerAddresses,
} from './server/config.ts';
export type { ReadEnvNumberOptions } from './server/envNumber.ts';
export { readEnvNumber } from './server/envNumber.ts';
export type { HealthRouteOptions } from './server/healthRoute.ts';
export { healthRoute } from './server/healthRoute.ts';
export type { ListenSiteOptions } from './server/listenSite.ts';
export { listenSite } from './server/listenSite.ts';
export type { SiteOperationsOptions } from './server/operationsOptions.ts';
export type { OperatorPages } from './server/operatorPages.ts';
export {
  openchemlibResourcesPath,
  readOpenchemlibResources,
} from './server/openchemlibResources.ts';
export { readRepositoryVersion } from './server/repositoryVersion.ts';
export { readRouteTable } from './server/routeTable.ts';
export { spaSite } from './server/spaSite.ts';
export type {
  SpaPage,
  SpaSiteOptions,
  SpaStructuredData,
} from './server/spaSiteOptions.ts';
export type {
  ToolSiteContext,
  ToolSiteServerOptions,
} from './server/toolSiteServer.ts';
export { startToolServer, toolSiteServer } from './server/toolSiteServer.ts';
export { parseTrustProxy } from './server/trustProxy.ts';
export type { FastifyTyped } from './server/types.ts';
export type {
  AnswerAddresses,
  AnswerAddressesInput,
} from './server/answerAddresses.ts';
export {
  answerAddresses,
  joinAddress,
  viewOrigins,
} from './server/answerAddresses.ts';
export type { CardMetaOptions, PageAnswer } from './server/cardMeta.ts';
export { cardMeta, pageAnswer } from './server/cardMeta.ts';
export type { SiteViewOptions } from './server/siteView.ts';
export { siteView } from './server/siteView.ts';
export type {
  SiteToolRoutesOptions,
  SiteToolView,
} from './server/siteToolRoutes.ts';
export { siteToolRoutes, siteViewUri } from './server/siteToolRoutes.ts';

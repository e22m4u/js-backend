import {IncomingMessage, ServerResponse} from 'node:http';
import {Service, ServiceContainer} from '@e22m4u/js-service';
import {TrieRouterCorsOptions} from '@e22m4u/js-trie-router-cors';
import {RouterHook, RouterHookType} from '@e22m4u/js-trie-router';
import {Repository, DatasourceDefinition} from '@e22m4u/js-repository';

import type {
  ApplicationHook,
  ApplicationHookType,
} from './application-hook-registry.js';

import {
  ModelDefinition,
  OperationHook,
  RouteDeclaration,
  ResourceDefinition,
  StaticRouteDefinition,
} from './types.js';

export type ApplicationOptions = {
  basePath?: string;
  staticBaseDir?: string;
  /**
   * Request body bytes limit (defaults to 512 KB, `0` means no limit).
   */
  requestBodyBytesLimit?: number;
  /**
   * Media types whose body is not parsed (defaults to an empty list).
   * A given list is the complete set of ignored media types; bodies of
   * other types without a parser get the `415` status.
   */
  ignoredMediaTypes?: string[];
  openApi?:
    | boolean
    | {
        info?: Record<string, unknown>;
        path?: string;
        [key: string]: unknown;
      };
  /**
   * CORS: `true` enables it with the `{origin: true}` options,
   * an Object is passed to `TrieRouterCors` as is, `false` disables it.
   * CORS is applied in `handleRequest` before static routes and the router,
   * so it covers static files as well.
   */
  cors?: boolean | TrieRouterCorsOptions;
  preHandler?: OperationHook | OperationHook[];
  postHandler?: OperationHook | OperationHook[];
  autoload?:
    | string
    | {
        boot?: string;
        datasources?: string;
        models?: string;
        resources?: string;
        routes?: string;
        modules?: string;
      };
};

export declare class Application extends Service {
  constructor(container: ServiceContainer);
  constructor(container: ServiceContainer, options: ApplicationOptions);
  constructor(options?: ApplicationOptions);
  /**
   * Declares a datasource. The `adapter` option selects an adapter by name:
   * built-in `memory` or an installed external package
   * `@e22m4u/js-repository-<name>-adapter` (for example `mongodb`).
   */
  defineDatasource(datasourceDef: DatasourceDefinition): this;
  defineModel(modelDefinition: ModelDefinition): this;
  defineResource(resourceDefinition: ResourceDefinition): this;
  defineRoute(routeDefinition: RouteDeclaration): this;
  defineStaticRoute(staticRouteDefinition: StaticRouteDefinition): this;
  addHook(type: ApplicationHookType, hook: ApplicationHook): this;
  addHook(type: RouterHookType, hook: RouterHook): this;
  build(): Promise<this>;
  getRepository(modelName: string): Repository;
  handleRequest(
    request: IncomingMessage,
    response: ServerResponse,
  ): Promise<void>;
}

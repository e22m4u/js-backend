import {IncomingMessage, ServerResponse} from 'node:http';

import {Repository, DatasourceDefinition} from '@e22m4u/js-repository';

import {
  ModelDefinition,
  OperationHook,
  RouteDeclaration,
  ResourceDefinition,
} from './types.js';

export type ApplicationOptions = {
  basePath?: string;
  openApi?:
    | boolean
    | {
        info?: Record<string, unknown>;
        path?: string;
      };
  preHandler?: OperationHook | OperationHook[];
  postHandler?: OperationHook | OperationHook[];
  autoload?:
    | string
    | {
        datasources?: string;
        models?: string;
        resources?: string;
        routes?: string;
      };
};

export declare class Application {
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
  build(): Promise<this>;
  getRepository(modelName: string): Repository;
  handleRequest(
    request: IncomingMessage,
    response: ServerResponse,
  ): Promise<void>;
}

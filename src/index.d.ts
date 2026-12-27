import {IncomingMessage, ServerResponse} from 'node:http';

import {
  DataType,
  RelationType,
  Repository,
  InvalidArgumentError,
  ModelDefinition as RepositoryModelDefinition,
  DatasourceDefinition,
} from '@e22m4u/js-repository';

import {RequestContext, TrieRouter} from '@e22m4u/js-trie-router';

export {DataType, RelationType, Repository, InvalidArgumentError};

export type {RequestContext};

export type FilterClause = {
  where?: Record<string, unknown>;
  include?: unknown;
  fields?: string | string[];
  order?: string | string[];
  limit?: number;
  skip?: number;
};

export type ModelDefinition = RepositoryModelDefinition & {
  hidden?: string[];
  readOnly?: string[];
};

export type OperationHook = (ctx: RequestContext, data?: any) => any;

export type OperationDeclaration = {
  method: string;
  path: string;
  status?: number;
  description?: string;
  params?: Record<string, unknown>;
  query?: Record<string, unknown>;
  body?: unknown;
  returns?: unknown;
  preHandler?: OperationHook | OperationHook[];
  postHandler?: OperationHook | OperationHook[];
  handler: (ctx: RequestContext) => any;
};

export type ResourceDefinition = {
  model?: string;
  path?: string;
  expose?: string[];
  operations?: Record<string, OperationDeclaration>;
};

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

export type BuiltinOperations = {
  find: (ctx: RequestContext) => Promise<any>;
  findById: (ctx: RequestContext) => Promise<any>;
  count: (ctx: RequestContext) => Promise<{count: number}>;
  create: (ctx: RequestContext) => Promise<any>;
  patchById: (ctx: RequestContext) => Promise<any>;
  replaceById: (ctx: RequestContext) => Promise<any>;
  deleteById: (ctx: RequestContext) => Promise<undefined>;
};

export declare const operations: BuiltinOperations;

export declare class NotFoundError extends Error {
  statusCode: 404;
  constructor(message?: string);
}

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
  build(): Promise<this>;
  getRepository(modelName: string): Repository;
  setRepositoryCtor(ctor: typeof Repository): this;
  getRouter(): TrieRouter;
  handleRequest(
    request: IncomingMessage,
    response: ServerResponse,
  ): Promise<void>;
}

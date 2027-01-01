import {RequestContext} from '@e22m4u/js-trie-router';
import {ModelDefinition as RepositoryModelDefinition} from '@e22m4u/js-repository';

export type {StaticRouteDefinition} from '@e22m4u/js-http-static-router';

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
  params?: Record<string, unknown>;
  query?: Record<string, unknown>;
  body?: unknown;
  returns?: unknown;
  /**
   * OpenAPI metadata of the operation: `false` excludes it from the document,
   * an Object is shallowly merged over the generated operation description
   * (`true` is equal to the default generated description).
   */
  openApi?: boolean | Record<string, unknown>;
  preHandler?: OperationHook | OperationHook[];
  postHandler?: OperationHook | OperationHook[];
  handler: (ctx: RequestContext) => any;
};

export type OperationOverrides = Record<string, Partial<OperationDeclaration>>;

export type RouteDeclaration = {
  method: string;
  path: string;
  params?: Record<string, unknown>;
  query?: Record<string, unknown>;
  body?: unknown;
  /**
   * OpenAPI metadata of the route: without this option the route is not
   * included in the document, `true` includes the generated description,
   * an Object is shallowly merged over it, `false` excludes the route.
   */
  openApi?: boolean | Record<string, unknown>;
  preHandler?: OperationHook | OperationHook[];
  postHandler?: OperationHook | OperationHook[];
  handler: (ctx: RequestContext) => any;
};

export type ResourceDefinition = {
  model?: string;
  path?: string;
  expose?: string[];
  operations?: Record<string, OperationDeclaration>;
  overrides?: OperationOverrides;
  preHandler?: OperationHook | OperationHook[];
  postHandler?: OperationHook | OperationHook[];
};

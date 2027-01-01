import {RequestContext} from '@e22m4u/js-trie-router';

export type BuiltInOperations = {
  find: (ctx: RequestContext) => Promise<any>;
  findById: (ctx: RequestContext) => Promise<any>;
  count: (ctx: RequestContext) => Promise<{count: number}>;
  create: (ctx: RequestContext) => Promise<any>;
  patchById: (ctx: RequestContext) => Promise<any>;
  replaceById: (ctx: RequestContext) => Promise<any>;
  deleteById: (ctx: RequestContext) => Promise<undefined>;
};

export declare const operations: BuiltInOperations;

import {processModelRefTree} from './process-model-ref-tree.js';

/**
 * Создать локальный хук удаления readOnly-свойств из body и query.
 *
 * @param {object|undefined} bodyTree
 * @param {object|undefined} queryTree
 * @returns {Function|undefined}
 */
export function createRemoveReadOnlyHook(bodyTree, queryTree) {
  if (!bodyTree && !queryTree) {
    return undefined;
  }
  return function removeReadOnly(ctx) {
    if (bodyTree && ctx.body != null) {
      ctx.body = processModelRefTree(ctx.body, bodyTree, 'readOnly', ctx);
    }
    if (queryTree && ctx.query != null) {
      ctx.query = processModelRefTree(ctx.query, queryTree, 'readOnly', ctx);
    }
  };
}

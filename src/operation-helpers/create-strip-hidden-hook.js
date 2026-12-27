import {processModelRefTree} from './process-model-ref-tree.js';

/**
 * Создать локальный хук удаления hidden-свойств из результата handler-а.
 *
 * @param {object|undefined} returnsTree
 * @returns {Function|undefined}
 */
export function createStripHiddenHook(returnsTree) {
  if (!returnsTree) {
    return undefined;
  }
  return function stripHidden(ctx, data) {
    if (data === undefined) {
      return data;
    }
    return processModelRefTree(data, returnsTree, 'hidden', ctx);
  };
}

import {
  getWhereFromContext,
  getModelNameFromContext,
  getRepositoryFromContext,
} from './context-helpers.js';

/**
 * Посчитать количество записей модели.
 *
 * @param {import('@e22m4u/js-trie-router').RequestContext} ctx
 * @returns {Promise<{count: number}>}
 */
export async function count(ctx) {
  const modelName = getModelNameFromContext(ctx);
  const repository = getRepositoryFromContext(ctx, modelName);
  const result = await repository.count(getWhereFromContext(ctx));
  return {count: result};
}

import {
  getFilterFromContext,
  getModelNameFromContext,
  getRepositoryFromContext,
} from './context-helpers.js';

/**
 * Найти записи модели.
 *
 * @param {import('@e22m4u/js-trie-router').RequestContext} ctx
 * @returns {Promise<object[]>}
 */
export async function find(ctx) {
  const modelName = getModelNameFromContext(ctx);
  const repository = getRepositoryFromContext(ctx, modelName);
  return repository.find(getFilterFromContext(ctx));
}

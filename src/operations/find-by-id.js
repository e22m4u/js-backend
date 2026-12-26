import {
  getFilterFromContext,
  getModelNameFromContext,
  getRepositoryFromContext,
  mapNotFoundError,
} from './context-helpers.js';

/**
 * Найти запись модели по идентификатору.
 *
 * @param {import('@e22m4u/js-trie-router').RequestContext} ctx
 * @returns {Promise<object>}
 */
export async function findById(ctx) {
  const modelName = getModelNameFromContext(ctx);
  const repository = getRepositoryFromContext(ctx, modelName);
  const id = ctx.params?.id;
  try {
    return await repository.findById(id, getFilterFromContext(ctx));
  } catch (error) {
    throw mapNotFoundError(error, modelName, id);
  }
}

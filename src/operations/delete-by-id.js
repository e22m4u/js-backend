import {NotFoundError} from '../errors/not-found-error.js';

import {
  mapNotFoundError,
  getModelNameFromContext,
  getRepositoryFromContext,
} from './context-helpers.js';

/**
 * Удалить запись модели по идентификатору.
 *
 * @param {import('@e22m4u/js-trie-router').RequestContext} ctx
 * @returns {Promise<undefined>}
 */
export async function deleteById(ctx) {
  const modelName = getModelNameFromContext(ctx);
  const repository = getRepositoryFromContext(ctx, modelName);
  const id = ctx.params?.id;
  let deleted;
  try {
    deleted = await repository.deleteById(id);
  } catch (error) {
    throw mapNotFoundError(error, modelName, id);
  }
  if (!deleted) {
    throw new NotFoundError(
      `Model "${modelName}" with id ${JSON.stringify(id)} was not found.`,
    );
  }
  return undefined;
}

/**
 * Создать декларацию операции deleteById.
 *
 * @param {object} modelInfo
 * @returns {object}
 */
export function deleteByIdOperation(modelInfo) {
  return {
    method: 'DELETE',
    path: '/:id',
    params: {
      id: {type: modelInfo.pkDataType},
    },
    status: 204,
    handler: deleteById,
  };
}

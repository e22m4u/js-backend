import {DataType} from '@e22m4u/js-repository';
import {FILTER_CLAUSE_MODEL_NAME} from '../models/filter-clause.js';

import {
  mapNotFoundError,
  getFilterFromContext,
  getModelNameFromContext,
  getRepositoryFromContext,
} from './context-helpers.js';

/**
 * Частично обновить запись модели по идентификатору.
 *
 * @param {import('@e22m4u/js-trie-router').RequestContext} ctx
 * @returns {Promise<object>}
 */
export async function patchById(ctx) {
  const modelName = getModelNameFromContext(ctx);
  const repository = getRepositoryFromContext(ctx, modelName);
  const id = ctx.params?.id;
  try {
    return await repository.patchById(id, ctx.body, getFilterFromContext(ctx));
  } catch (error) {
    throw mapNotFoundError(error, modelName, id);
  }
}

/**
 * Создать декларацию операции patchById.
 *
 * @param {object} modelInfo
 * @returns {object}
 */
export function patchByIdOperation(modelInfo) {
  return {
    method: 'PATCH',
    path: '/:id',
    params: {
      id: {type: modelInfo.pkDataType},
    },
    query: {
      filter: {
        type: DataType.OBJECT,
        model: FILTER_CLAUSE_MODEL_NAME,
      },
    },
    body: `${modelInfo.name}Partial`,
    returns: modelInfo.name,
    handler: patchById,
  };
}

import {DataType} from '@e22m4u/js-repository';
import {FILTER_CLAUSE_MODEL_NAME} from '../models/filter-clause.js';

import {
  getFilterFromContext,
  getModelNameFromContext,
  getRepositoryFromContext,
} from './context-helpers.js';

/**
 * Создать запись модели.
 *
 * @param {import('@e22m4u/js-trie-router').RequestContext} ctx
 * @returns {Promise<object>}
 */
export async function create(ctx) {
  const modelName = getModelNameFromContext(ctx);
  const repository = getRepositoryFromContext(ctx, modelName);
  return repository.create(ctx.body, getFilterFromContext(ctx));
}

/**
 * Создать декларацию операции create.
 *
 * @param {object} modelInfo
 * @returns {object}
 */
export function createOperation(modelInfo) {
  return {
    method: 'POST',
    path: '/',
    status: 201,
    query: {
      filter: {
        type: DataType.OBJECT,
        model: FILTER_CLAUSE_MODEL_NAME,
      },
    },
    body: modelInfo.name,
    returns: modelInfo.name,
    handler: create,
  };
}

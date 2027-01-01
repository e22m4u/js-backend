import {DataType} from '@e22m4u/js-repository';
import {FILTER_CLAUSE_MODEL_NAME} from '../models/filter-clause.js';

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

/**
 * Создать декларацию операции find.
 *
 * @param {object} modelInfo
 * @returns {object}
 */
export function findOperation(modelInfo) {
  return {
    method: 'GET',
    path: '/',
    query: {
      filter: {
        type: DataType.OBJECT,
        model: FILTER_CLAUSE_MODEL_NAME,
      },
    },
    returns: [modelInfo.name],
    handler: find,
  };
}

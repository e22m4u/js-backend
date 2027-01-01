import {DataType} from '@e22m4u/js-repository';
import {WHERE_CLAUSE_MODEL_NAME} from '../models/where-clause.js';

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

/**
 * Создать декларацию операции count.
 *
 * @returns {object}
 */
export function countOperation() {
  return {
    method: 'GET',
    path: '/count',
    query: {
      where: {
        type: DataType.OBJECT,
        model: WHERE_CLAUSE_MODEL_NAME,
      },
    },
    returns: {
      count: {
        type: DataType.NUMBER,
        required: true,
        'x-js-type': 'integer',
      },
    },
    handler: count,
  };
}

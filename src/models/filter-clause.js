import {DataType} from '@e22m4u/js-repository';

/**
 * Имя встроенной модели фильтра.
 *
 * @type {string}
 */
export const FILTER_CLAUSE_MODEL_NAME = 'filterClause';

/**
 * Встроенная модель фильтра запроса.
 *
 * @type {object}
 */
export const filterClauseModel = {
  name: FILTER_CLAUSE_MODEL_NAME,
  properties: {
    where: {type: DataType.OBJECT},
    include: {
      type: DataType.ANY,
      'x-js-anyOf': [
        {type: 'string'},
        {
          type: 'array',
          items: {type: 'string'},
        },
        {type: 'object'},
        {
          type: 'array',
          items: {type: 'object'},
        },
      ],
    },
    fields: {
      type: DataType.ANY,
      'x-js-anyOf': [
        {type: 'string'},
        {
          type: 'array',
          items: {type: 'string'},
        },
      ],
    },
    order: {
      type: DataType.ANY,
      'x-js-anyOf': [
        {type: 'string'},
        {
          type: 'array',
          items: {type: 'string'},
        },
      ],
    },
    limit: {type: DataType.NUMBER},
    skip: {type: DataType.NUMBER},
  },
};

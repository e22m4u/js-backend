import {NotFoundError} from '../errors/not-found-error.js';
import {DatabaseSchema, InvalidArgumentError} from '@e22m4u/js-repository';

/**
 * Получить имя модели из контекста запроса.
 *
 * @param {import('@e22m4u/js-trie-router').RequestContext} ctx
 * @returns {string}
 */
export function getModelNameFromContext(ctx) {
  const modelName = ctx?.meta?.resource?.model;
  if (!modelName || typeof modelName !== 'string') {
    throw new InvalidArgumentError(
      'Built-in operation requires the route meta.resource.model.',
    );
  }
  return modelName;
}

/**
 * Получить репозиторий модели из контейнера запроса.
 *
 * @param {import('@e22m4u/js-trie-router').RequestContext} ctx
 * @param {string} modelName
 * @returns {import('@e22m4u/js-repository').Repository}
 */
export function getRepositoryFromContext(ctx, modelName) {
  return ctx.container.get(DatabaseSchema).getRepository(modelName);
}

/**
 * Получить значение filter из query контекста.
 *
 * Handler не разбирает и не проверяет filter: это делает встроенная
 * валидация TrieRouterJsonSchema. Значение передаётся в репозиторий как есть.
 *
 * @param {import('@e22m4u/js-trie-router').RequestContext} ctx
 * @returns {*}
 */
export function getFilterFromContext(ctx) {
  const query = ctx?.query;
  if (!query || typeof query !== 'object') {
    return undefined;
  }
  return query.filter;
}

/**
 * Получить значение where из query контекста.
 *
 * Handler не разбирает и не проверяет where: это делает встроенная
 * валидация TrieRouterJsonSchema. Значение передаётся в репозиторий как есть.
 *
 * @param {import('@e22m4u/js-trie-router').RequestContext} ctx
 * @returns {*}
 */
export function getWhereFromContext(ctx) {
  const query = ctx?.query;
  if (!query || typeof query !== 'object') {
    return undefined;
  }
  return query.where;
}

/**
 * Преобразовать ошибку "не найдено" репозитория в NotFoundError.
 *
 * @param {*} error
 * @param {string} modelName
 * @param {*} id
 * @returns {*}
 */
export function mapNotFoundError(error, modelName, id) {
  if (
    error instanceof InvalidArgumentError &&
    /does not exist|not found/i.test(error.message)
  ) {
    return new NotFoundError(
      `Model "${modelName}" with id ${JSON.stringify(id)} was not found.`,
    );
  }
  return error;
}

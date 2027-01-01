/**
 * Допустимые HTTP-методы операции или маршрута.
 *
 * @type {string[]}
 */
export const OPERATION_HTTP_METHODS = [
  'GET',
  'HEAD',
  'POST',
  'PUT',
  'PATCH',
  'DELETE',
  'OPTIONS',
  'TRACE',
];

/**
 * Допустимые поля декларации операции.
 *
 * @type {string[]}
 */
export const OPERATION_OPTION_NAMES = [
  'method',
  'path',
  'status',
  'description',
  'params',
  'query',
  'body',
  'returns',
  'preHandler',
  'postHandler',
  'handler',
];

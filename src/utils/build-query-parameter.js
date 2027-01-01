/**
 * Проверить, является ли схема объектом или массивом.
 *
 * @param {object} schema
 * @returns {boolean}
 */
function isJsonContentSchema(schema) {
  if (!schema || typeof schema !== 'object') {
    return false;
  }
  if (schema.$ref) {
    return true;
  }
  return schema.type === 'object' || schema.type === 'array';
}

/**
 * Сформировать OpenAPI-параметр query.
 *
 * Скалярные значения описываются через "schema", а объекты, массивы и
 * ссылки на модели - через "content['application/json'].schema".
 *
 * @param {string} name
 * @param {object} schema
 * @param {boolean} [required]
 * @returns {object}
 */
export function buildQueryParameter(name, schema, required = false) {
  if (isJsonContentSchema(schema)) {
    return {
      name,
      in: 'query',
      required,
      content: {
        'application/json': {schema},
      },
    };
  }
  return {
    name,
    in: 'query',
    required,
    schema,
  };
}

/**
 * Собрать jsonSchema для метаданных маршрута.
 *
 * @param {object} schemas
 * @returns {object|undefined}
 */
export function createRouteJsonSchema(schemas) {
  const jsonSchema = {};
  if (schemas.paramsSchema) {
    jsonSchema.params = schemas.paramsSchema;
  }
  if (schemas.querySchema) {
    jsonSchema.query = schemas.querySchema;
  }
  if (schemas.bodySchema) {
    jsonSchema.body = schemas.bodySchema;
  }
  return Object.keys(jsonSchema).length > 0 ? jsonSchema : undefined;
}

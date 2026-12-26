import {cloneDeep} from '@e22m4u/js-repository';

/**
 * Построить пример значения по JSON Schema.
 *
 * @param {object} schema
 * @param {Function|undefined} resolveRef
 * @param {Set<string>} seenRefs
 * @returns {*}
 */
function buildEmptyExampleValue(schema, resolveRef, seenRefs) {
  if (!schema || typeof schema !== 'object' || Array.isArray(schema)) {
    return '';
  }
  if (schema.$ref) {
    if (seenRefs.has(schema.$ref) || typeof resolveRef !== 'function') {
      return {};
    }
    const resolved = resolveRef(schema.$ref);
    if (!resolved) {
      return {};
    }
    const nextSeenRefs = new Set(seenRefs);
    nextSeenRefs.add(schema.$ref);
    return buildEmptyExampleValue(resolved, resolveRef, nextSeenRefs);
  }
  if (Array.isArray(schema.examples) && schema.examples.length > 0) {
    return cloneDeep(schema.examples[0]);
  }
  if (schema.default !== undefined) {
    return cloneDeep(schema.default);
  }
  const type = Array.isArray(schema.type) ? schema.type[0] : schema.type;
  if (type === 'array' || (!type && schema.items)) {
    return [];
  }
  if (
    type === 'object' ||
    (!type && schema.properties && typeof schema.properties === 'object')
  ) {
    const result = {};
    const properties = schema.properties || {};
    for (const [propertyName, propertySchema] of Object.entries(properties)) {
      result[propertyName] = buildEmptyExampleValue(
        propertySchema,
        resolveRef,
        seenRefs,
      );
    }
    return result;
  }
  switch (type) {
    case 'string':
      return '';
    case 'number':
    case 'integer':
      return 0;
    case 'boolean':
      return false;
    default:
      return '';
  }
}

/**
 * Проставить examples для указанной схемы.
 *
 * @param {object} schema
 * @param {Function|undefined} resolveRef
 */
function setExamples(schema, resolveRef) {
  if (!schema || typeof schema !== 'object' || Array.isArray(schema)) {
    return;
  }
  if (schema.examples === undefined) {
    schema.examples = [buildEmptyExampleValue(schema, resolveRef, new Set())];
  }
}

/**
 * Проставить examples в OpenAPI-копии схемы.
 *
 * Режим "propertiesOnly" используется для компонентов и inline-схем тела:
 * examples ставятся прямым свойствам схемы, а не корню объекта.
 *
 * @param {object} schema
 * @param {object} [options]
 * @param {Function} [options.resolveRef]
 * @param {boolean} [options.propertiesOnly]
 * @returns {object}
 */
export function buildEmptyExample(schema, options = {}) {
  if (!schema || typeof schema !== 'object' || Array.isArray(schema)) {
    return schema;
  }
  const {resolveRef, propertiesOnly = false} = options;
  if (propertiesOnly) {
    const properties = schema.properties;
    if (properties && typeof properties === 'object') {
      for (const propertySchema of Object.values(properties)) {
        setExamples(propertySchema, resolveRef);
      }
    }
  } else {
    setExamples(schema, resolveRef);
  }
  return schema;
}

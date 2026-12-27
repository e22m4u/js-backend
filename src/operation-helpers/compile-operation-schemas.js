import {isPlainObject} from '../utils/is-plain-object.js';

/**
 * Получить схему скалярного типа через общий маппинг свойств.
 *
 * @param {import('../schema-generator.js').ResourceSchemaGenerator} generator
 * @param {string} dataType
 * @returns {object}
 */
function mapScalarTypeToSchema(generator, dataType) {
  return generator.genSchemaFromProperties({value: dataType}).properties.value;
}

/**
 * Скомпилировать объявление корневого значения (body/returns) в JSON Schema.
 *
 * @param {string|object|string[]|undefined} declaration
 * @param {string} context
 * @param {import('../schema-generator.js').ResourceSchemaGenerator} generator
 * @param {Function} resolveReference
 * @returns {object|undefined}
 */
function compileRootSchema(declaration, context, generator, resolveReference) {
  if (declaration === undefined) {
    return undefined;
  }
  if (typeof declaration === 'string') {
    const resolved = resolveReference(declaration, context);
    if (resolved) {
      return {$ref: resolved.refName};
    }
    return mapScalarTypeToSchema(generator, declaration);
  }
  if (Array.isArray(declaration)) {
    return {
      type: 'array',
      items: compileRootSchema(
        declaration[0],
        context,
        generator,
        resolveReference,
      ),
    };
  }
  return generator.genSchemaFromProperties(declaration, {
    refFactory: reference => {
      const resolved = resolveReference(reference, context);
      return {$ref: resolved ? resolved.refName : reference};
    },
  });
}

/**
 * Скомпилировать схему объекта по карте свойств операции.
 *
 * @param {object} propertyMap
 * @param {string} context
 * @param {import('../schema-generator.js').ResourceSchemaGenerator} generator
 * @param {Function} resolveReference
 * @param {string[]} [requiredProperties]
 * @returns {object}
 */
function compilePropertyMapSchema(
  propertyMap,
  context,
  generator,
  resolveReference,
  requiredProperties = undefined,
) {
  const options = {
    refFactory: reference => {
      const resolved = resolveReference(reference, context);
      return {$ref: resolved ? resolved.refName : reference};
    },
  };
  if (requiredProperties !== undefined) {
    options.requiredProperties = requiredProperties;
  }
  return generator.genSchemaFromProperties(propertyMap, options);
}

/**
 * Скомпилировать схемы и деревья ссылок операции.
 *
 * @param {object} operationDef
 * @param {string[]} pathParamNames
 * @param {import('../schema-generator.js').ResourceSchemaGenerator} generator
 * @param {Function} resolveReference
 * @returns {object}
 */
export function compileOperationSchemas(
  operationDef,
  pathParamNames,
  generator,
  resolveReference,
) {
  const result = {
    paramsSchema: undefined,
    querySchema: undefined,
    bodySchema: undefined,
    returnsSchema: undefined,
    bodyTree: undefined,
    queryTree: undefined,
    returnsTree: undefined,
  };
  if (operationDef.params !== undefined) {
    result.paramsSchema = compilePropertyMapSchema(
      operationDef.params,
      'params',
      generator,
      resolveReference,
      pathParamNames,
    );
  }
  if (operationDef.query !== undefined) {
    result.querySchema = compilePropertyMapSchema(
      operationDef.query,
      'query',
      generator,
      resolveReference,
    );
  }
  if (operationDef.body !== undefined) {
    result.bodySchema = compileRootSchema(
      operationDef.body,
      'body',
      generator,
      resolveReference,
    );
  }
  if (operationDef.returns !== undefined) {
    result.returnsSchema = compileRootSchema(
      operationDef.returns,
      'returns',
      generator,
      resolveReference,
    );
  }
  if (operationDef.query !== undefined) {
    result.queryTree = compilePropertyRefTree(
      operationDef.query,
      'query',
      resolveReference,
    );
  }
  if (operationDef.body !== undefined) {
    result.bodyTree = compileRootRefTree(
      operationDef.body,
      'body',
      resolveReference,
    );
  }
  if (operationDef.returns !== undefined) {
    result.returnsTree = compileRootRefTree(
      operationDef.returns,
      'returns',
      resolveReference,
    );
  }
  return result;
}

/**
 * Построить дерево ссылок на модели по карте свойств.
 *
 * @param {object} propertyMap
 * @param {string} context
 * @param {Function} resolveReference
 * @returns {object|undefined}
 */
function compilePropertyRefTree(propertyMap, context, resolveReference) {
  const properties = {};
  for (const [propName, propDef] of Object.entries(propertyMap)) {
    if (!isPlainObject(propDef)) {
      continue;
    }
    if (propDef.model !== undefined) {
      const resolved = resolveReference(propDef.model, context);
      if (resolved) {
        properties[propName] = {type: 'model', model: resolved.model};
      }
    } else if (propDef.itemModel !== undefined) {
      const resolved = resolveReference(propDef.itemModel, context);
      if (resolved) {
        properties[propName] = {
          type: 'array',
          items: {type: 'model', model: resolved.model},
        };
      }
    }
  }
  if (Object.keys(properties).length === 0) {
    return undefined;
  }
  return {type: 'object', properties};
}

/**
 * Построить дерево ссылок на модели для корневого значения (body/returns).
 *
 * @param {string|object|string[]|undefined} declaration
 * @param {string} context
 * @param {Function} resolveReference
 * @returns {object|undefined}
 */
function compileRootRefTree(declaration, context, resolveReference) {
  if (declaration === undefined) {
    return undefined;
  }
  if (typeof declaration === 'string') {
    const resolved = resolveReference(declaration, context);
    if (resolved) {
      return {type: 'model', model: resolved.model};
    }
    return undefined;
  }
  if (Array.isArray(declaration)) {
    const itemTree = compileRootRefTree(
      declaration[0],
      context,
      resolveReference,
    );
    if (!itemTree) {
      return undefined;
    }
    return {type: 'array', items: itemTree};
  }
  return compilePropertyRefTree(declaration, context, resolveReference);
}

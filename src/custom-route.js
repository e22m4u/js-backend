import {
  InvalidArgumentError,
  ModelDefinitionUtils,
  PropertiesDefinitionValidator,
  RelationType,
  singularize,
} from '@e22m4u/js-repository';

import {ModelMetaRegistry} from './model-meta-registry.js';

/**
 * Допустимые HTTP-методы операции.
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
 * Проверить, что значение является plain-объектом.
 *
 * @param {*} value
 * @returns {boolean}
 */
function isPlainObject(value) {
  return Boolean(
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    value !== null,
  );
}

/**
 * Проверить относительный путь операции или абсолютный путь ресурса.
 *
 * @param {*} value
 * @param {string} optionName
 */
export function validatePathOption(value, optionName) {
  if (!value || typeof value !== 'string') {
    throw new InvalidArgumentError(
      'Option %v must be a non-empty String, but %v was given.',
      optionName,
      value,
    );
  }
  if (!value.startsWith('/')) {
    throw new InvalidArgumentError(
      'Option %v must start with "/", but %v was given.',
      optionName,
      value,
    );
  }
  if (value.length > 1 && value.endsWith('/')) {
    throw new InvalidArgumentError(
      'Option %v must not have a trailing "/", but %v was given.',
      optionName,
      value,
    );
  }
  if (value.includes('?') || value.includes('#')) {
    throw new InvalidArgumentError(
      'Option %v must be a path without query or hash, but %v was given.',
      optionName,
      value,
    );
  }
}

/**
 * Извлечь имена параметров из пути операции.
 *
 * @param {string} path
 * @param {string} operationName
 * @returns {string[]}
 */
export function extractPathParamNames(path, operationName) {
  const names = [];
  for (const segment of path.split('/')) {
    if (!segment.startsWith(':')) {
      continue;
    }
    const name = segment.slice(1);
    if (!name || !/^[A-Za-z0-9_]+$/.test(name)) {
      throw new InvalidArgumentError(
        'Operation %v has an invalid path parameter %v.',
        operationName,
        segment,
      );
    }
    names.push(name);
  }
  return names;
}

/**
 * Проверить список локальных хуков операции.
 *
 * @param {*} value
 * @param {string} optionName
 * @param {string} operationName
 */
function validateHooksOption(value, optionName, operationName) {
  if (value === undefined) {
    return;
  }
  if (typeof value === 'function') {
    return;
  }
  if (!Array.isArray(value)) {
    throw new InvalidArgumentError(
      'Option %v of the operation %v must be a Function or an Array, ' +
        'but %v was given.',
      optionName,
      operationName,
      value,
    );
  }
  value.forEach((hook, index) => {
    if (typeof hook !== 'function') {
      throw new InvalidArgumentError(
        'Element %d of the option %v of the operation %v must be ' +
          'a Function, but %v was given.',
        index,
        optionName,
        operationName,
        hook,
      );
    }
  });
}

/**
 * Проверить карту свойств группы операции.
 *
 * @param {object} propertyMap
 * @param {string} groupName
 * @param {string} operationName
 * @param {object|undefined} container
 */
function validatePropertyMap(propertyMap, groupName, operationName, container) {
  const validator = container
    ? container.get(PropertiesDefinitionValidator)
    : undefined;
  const storageKeys = ['primaryKey', 'columnName', 'columnType', 'unique'];
  for (const [propertyName, propertyDef] of Object.entries(propertyMap)) {
    if (propertyDef && typeof propertyDef === 'object') {
      storageKeys.forEach(storageKey => {
        if (storageKey in propertyDef) {
          throw new InvalidArgumentError(
            'Option %v of the property %v in the operation %v ' +
              'must not be provided in %v.',
            storageKey,
            propertyName,
            operationName,
            groupName,
          );
        }
      });
    }
    if (validator && typeof validator._validateProperty === 'function') {
      validator._validateProperty(operationName, propertyName, propertyDef);
    }
    if (groupName === 'params') {
      const propertyType =
        typeof propertyDef === 'string' ? propertyDef : propertyDef?.type;
      if (
        propertyType === 'object' ||
        propertyDef?.model ||
        propertyDef?.itemModel ||
        propertyDef?.itemType === 'object'
      ) {
        throw new InvalidArgumentError(
          'Property %v of the operation %v in "params" must have ' +
            'a scalar type or an array of scalar types.',
          propertyName,
          operationName,
        );
      }
    }
  }
}

/**
 * Проверить корневое объявление body/returns.
 *
 * @param {*} value
 * @param {string} optionName
 * @param {string} operationName
 */
function validateRootDeclaration(value, optionName, operationName) {
  if (value === undefined) {
    return;
  }
  if (typeof value === 'string') {
    if (!value) {
      throw new InvalidArgumentError(
        'Option %v of the operation %v must be a non-empty String, ' +
          'an Object or an Array, but %v was given.',
        optionName,
        operationName,
        value,
      );
    }
    return;
  }
  if (isPlainObject(value)) {
    return;
  }
  if (Array.isArray(value) && value.length === 1) {
    const item = value[0];
    if ((typeof item === 'string' && item) || isPlainObject(item)) {
      return;
    }
  }
  throw new InvalidArgumentError(
    'Option %v of the operation %v must be a non-empty String, ' +
      'an Object or an Array with a single item, but %v was given.',
    optionName,
    operationName,
    value,
  );
}

/**
 * Проверить декларацию пользовательской операции локально.
 *
 * @param {string} operationName
 * @param {object} operationDef
 * @param {object} [container]
 */
export function validateOperationDeclaration(
  operationName,
  operationDef,
  container = undefined,
) {
  if (!operationName || typeof operationName !== 'string') {
    throw new InvalidArgumentError(
      'Operation name must be a non-empty String, but %v was given.',
      operationName,
    );
  }
  if (!isPlainObject(operationDef)) {
    throw new InvalidArgumentError(
      'Operation %v must be an Object, but %v was given.',
      operationName,
      operationDef,
    );
  }
  const {method, path} = operationDef;
  if (!method || typeof method !== 'string') {
    throw new InvalidArgumentError(
      'Operation %v requires the option "method" to be a non-empty String, ' +
        'but %v was given.',
      operationName,
      method,
    );
  }
  if (!OPERATION_HTTP_METHODS.includes(method.toUpperCase())) {
    throw new InvalidArgumentError(
      'Option "method" of the operation %v must be one of HTTP methods: %l, ' +
        'but %v was given.',
      operationName,
      OPERATION_HTTP_METHODS,
      method,
    );
  }
  if (path === undefined) {
    throw new InvalidArgumentError(
      'Operation %v requires the option "path".',
      operationName,
    );
  }
  validatePathOption(path, 'path');
  if (typeof operationDef.handler !== 'function') {
    throw new InvalidArgumentError(
      'Operation %v requires the option "handler" to be a Function, ' +
        'but %v was given.',
      operationName,
      operationDef.handler,
    );
  }
  if (operationDef.status !== undefined) {
    if (
      !Number.isInteger(operationDef.status) ||
      operationDef.status < 200 ||
      operationDef.status > 299
    ) {
      throw new InvalidArgumentError(
        'Option "status" of the operation %v must be an Integer from 200 ' +
          'to 299, but %v was given.',
        operationName,
        operationDef.status,
      );
    }
    if (operationDef.status === 204 && operationDef.returns !== undefined) {
      throw new InvalidArgumentError(
        'Operation %v with status 204 must not have "returns".',
        operationName,
      );
    }
  }
  validateHooksOption(operationDef.preHandler, 'preHandler', operationName);
  validateHooksOption(operationDef.postHandler, 'postHandler', operationName);
  if (
    operationDef.params !== undefined &&
    !isPlainObject(operationDef.params)
  ) {
    throw new InvalidArgumentError(
      'Option "params" of the operation %v must be an Object, ' +
        'but %v was given.',
      operationName,
      operationDef.params,
    );
  }
  if (operationDef.query !== undefined && !isPlainObject(operationDef.query)) {
    throw new InvalidArgumentError(
      'Option "query" of the operation %v must be an Object, ' +
        'but %v was given.',
      operationName,
      operationDef.query,
    );
  }
  if (
    operationDef.description !== undefined &&
    typeof operationDef.description !== 'string'
  ) {
    throw new InvalidArgumentError(
      'Option "description" of the operation %v must be a String, ' +
        'but %v was given.',
      operationName,
      operationDef.description,
    );
  }
  if (operationDef.params !== undefined) {
    validatePropertyMap(
      operationDef.params,
      'params',
      operationName,
      container,
    );
  }
  if (operationDef.query !== undefined) {
    validatePropertyMap(operationDef.query, 'query', operationName, container);
  }
  if (isPlainObject(operationDef.body)) {
    validatePropertyMap(operationDef.body, 'body', operationName, container);
  }
  if (isPlainObject(operationDef.returns)) {
    validatePropertyMap(
      operationDef.returns,
      'returns',
      operationName,
      container,
    );
  }
  validateRootDeclaration(operationDef.body, 'body', operationName);
  validateRootDeclaration(operationDef.returns, 'returns', operationName);
  const pathParamNames = extractPathParamNames(path, operationName);
  const paramsDef = operationDef.params || {};
  pathParamNames.forEach(paramName => {
    if (!Object.prototype.hasOwnProperty.call(paramsDef, paramName)) {
      throw new InvalidArgumentError(
        'Operation %v has a path parameter %v that is not declared in ' +
          '"params".',
        operationName,
        paramName,
      );
    }
  });
}

/**
 * Обернуть handler операции, чтобы выставить объявленный статус ответа.
 *
 * @param {Function} handler
 * @param {number|undefined} status
 * @returns {Function}
 */
export function wrapHandlerWithStatus(handler, status) {
  if (status === undefined) {
    return handler;
  }
  return async ctx => {
    const data = await handler(ctx);
    ctx.response.statusCode = status;
    if (status === 204 || data == null) {
      if (!ctx.response.writableEnded) {
        ctx.response.end();
      }
      return undefined;
    }
    return data;
  };
}

/**
 * Получить схему скалярного типа через общий маппинг свойств.
 *
 * @param {import('./schema-generator.js').ResourceSchemaGenerator} generator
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
 * @param {import('./schema-generator.js').ResourceSchemaGenerator} generator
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
 * @param {import('./schema-generator.js').ResourceSchemaGenerator} generator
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
 * @param {import('./schema-generator.js').ResourceSchemaGenerator} generator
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
export function compilePropertyRefTree(propertyMap, context, resolveReference) {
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
export function compileRootRefTree(declaration, context, resolveReference) {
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

/**
 * Построить дерево ссылок на модель для связи.
 *
 * @param {object} relDef
 * @param {string} relationName
 * @param {object} value
 * @param {ModelMetaRegistry} metaRegistry
 * @returns {object|undefined}
 */
function createRelationRefTree(relDef, relationName, value, metaRegistry) {
  let targetModel = relDef.model;
  if (!targetModel && relDef.polymorphic) {
    const discriminator =
      relDef.discriminator ?? `${singularize(relationName)}Type`;
    targetModel = value[discriminator];
  }
  if (typeof targetModel !== 'string' || !metaRegistry.has(targetModel)) {
    return undefined;
  }
  if (
    relDef.type === RelationType.HAS_MANY ||
    relDef.type === RelationType.REFERENCES_MANY
  ) {
    return {type: 'array', items: {type: 'model', model: targetModel}};
  }
  if (
    relDef.type === RelationType.BELONGS_TO ||
    relDef.type === RelationType.HAS_ONE
  ) {
    return {type: 'model', model: targetModel};
  }
  return undefined;
}

/**
 * Обработать значение по дереву ссылок на модели.
 *
 * @param {*} value
 * @param {object} tree
 * @param {string} metaKey
 * @param {import('@e22m4u/js-trie-router').RequestContext} ctx
 * @returns {*}
 */
function processModelRefTree(value, tree, metaKey, ctx) {
  if (tree.type === 'array') {
    if (!Array.isArray(value)) {
      return value;
    }
    return value.map(item =>
      processModelRefTree(item, tree.items, metaKey, ctx),
    );
  }
  if (tree.type === 'object') {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return value;
    }
    for (const [propName, childTree] of Object.entries(tree.properties)) {
      if (Object.prototype.hasOwnProperty.call(value, propName)) {
        value[propName] = processModelRefTree(
          value[propName],
          childTree,
          metaKey,
          ctx,
        );
      }
    }
    return value;
  }
  // tree.type === 'model'
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return value;
  }
  const metaRegistry = ctx.container.get(ModelMetaRegistry);
  const utils = ctx.container.get(ModelDefinitionUtils);
  const relationsDef = utils.getRelationsDefinitionInBaseModelHierarchy(
    tree.model,
  );
  const relationTrees = [];
  for (const [relName, relDef] of Object.entries(relationsDef)) {
    if (!Object.prototype.hasOwnProperty.call(value, relName)) {
      continue;
    }
    if (!isPlainObject(relDef)) {
      continue;
    }
    const relationTree = createRelationRefTree(
      relDef,
      relName,
      value,
      metaRegistry,
    );
    if (relationTree) {
      relationTrees.push([relName, relationTree]);
    }
  }
  const propertyNames = metaRegistry.get(tree.model)[metaKey];
  if (Array.isArray(propertyNames)) {
    propertyNames.forEach(propertyName => {
      delete value[propertyName];
    });
  }
  const propsDef = utils.getPropertiesDefinitionInBaseModelHierarchy(
    tree.model,
  );
  for (const [propName, propDef] of Object.entries(propsDef)) {
    if (!Object.prototype.hasOwnProperty.call(value, propName)) {
      continue;
    }
    if (!isPlainObject(propDef)) {
      continue;
    }
    if (propDef.model !== undefined) {
      value[propName] = processModelRefTree(
        value[propName],
        {type: 'model', model: propDef.model},
        metaKey,
        ctx,
      );
    } else if (propDef.itemModel !== undefined) {
      value[propName] = processModelRefTree(
        value[propName],
        {type: 'array', items: {type: 'model', model: propDef.itemModel}},
        metaKey,
        ctx,
      );
    }
  }
  for (const [relName, relationTree] of relationTrees) {
    if (!Object.prototype.hasOwnProperty.call(value, relName)) {
      continue;
    }
    value[relName] = processModelRefTree(
      value[relName],
      relationTree,
      metaKey,
      ctx,
    );
  }
  return value;
}

/**
 * Создать локальный хук удаления readOnly-свойств из body и query.
 *
 * @param {object|undefined} bodyTree
 * @param {object|undefined} queryTree
 * @returns {Function|undefined}
 */
export function createRemoveReadOnlyHook(bodyTree, queryTree) {
  if (!bodyTree && !queryTree) {
    return undefined;
  }
  return function removeReadOnly(ctx) {
    if (bodyTree && ctx.body != null) {
      ctx.body = processModelRefTree(ctx.body, bodyTree, 'readOnly', ctx);
    }
    if (queryTree && ctx.query != null) {
      ctx.query = processModelRefTree(ctx.query, queryTree, 'readOnly', ctx);
    }
  };
}

/**
 * Создать локальный хук удаления hidden-свойств из результата handler-а.
 *
 * @param {object|undefined} returnsTree
 * @returns {Function|undefined}
 */
export function createStripHiddenHook(returnsTree) {
  if (!returnsTree) {
    return undefined;
  }
  return function stripHidden(ctx, data) {
    if (data === undefined) {
      return data;
    }
    return processModelRefTree(data, returnsTree, 'hidden', ctx);
  };
}

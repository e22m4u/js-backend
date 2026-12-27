import {STATUS_CODES} from 'node:http';
import {pluralize} from './utils/pluralize.js';
import {operations} from './operations/index.js';
import {ResourceRegistry} from './resource-registry.js';
import {ResourceSchemaGenerator} from './schema-generator.js';
import {buildEmptyExample} from './utils/build-empty-example.js';
import {loadAutoload, validateAutoloadOption} from './autoload.js';
import {validatePathOption} from './utils/validate-path-option.js';
import {buildQueryParameter} from './utils/build-query-parameter.js';
import {TrieRouterJsonSchema} from '@e22m4u/js-trie-router-json-schema';
import {createStripHiddenHook} from './operation-helpers/create-strip-hidden-hook.js';
import {extractPathParamNames} from './operation-helpers/extract-path-param-names.js';
import {wrapHandlerWithStatus} from './operation-helpers/wrap-handler-with-status.js';
import {compileOperationSchemas} from './operation-helpers/compile-operation-schemas.js';
import {createRemoveReadOnlyHook} from './operation-helpers/create-remove-read-only-hook.js';
import {validateRouteDeclaration} from './operation-helpers/validate-route-declaration.js';
import {validateOperationDeclaration} from './operation-helpers/validate-operation-declaration.js';

import {
  ModelMetaRegistry,
  normalizePropertyList,
} from './model-meta-registry.js';

import {
  joinPaths,
  applyBasePath,
  normalizePath,
} from './utils/apply-base-path.js';

import {
  OADocumentBuilder,
  TrieRouterOpenApi,
} from '@e22m4u/js-trie-router-openapi';

import {
  TrieRouter,
  RouterHookType,
  RouterErrorSender,
} from '@e22m4u/js-trie-router';

import {
  DataType,
  cloneDeep,
  AdapterLoader,
  DatabaseSchema,
  DefinitionRegistry,
  RepositoryRegistry,
  InvalidArgumentError,
  ModelDefinitionUtils,
} from '@e22m4u/js-repository';

/**
 * Имена встроенных операций в порядке публикации по умолчанию.
 *
 * @type {string[]}
 */
const BUILTIN_OPERATION_NAMES = [
  'find',
  'findById',
  'count',
  'create',
  'patchById',
  'replaceById',
  'deleteById',
];

/**
 * Описания встроенных операций.
 *
 * @type {object}
 */
const BUILTIN_OPERATION_SPECS = {
  find: {
    method: 'GET',
    path: '/',
    queryFilter: true,
    returns: 'array',
  },
  findById: {
    method: 'GET',
    path: '/:id',
    hasId: true,
    queryFilter: true,
    returns: 'model',
    notFound: true,
  },
  count: {
    method: 'GET',
    path: '/count',
    queryWhere: true,
    returns: 'count',
  },
  create: {
    method: 'POST',
    path: '/',
    queryFilter: true,
    body: 'input',
    returns: 'model',
    status: 201,
  },
  patchById: {
    method: 'PATCH',
    path: '/:id',
    hasId: true,
    queryFilter: true,
    body: 'partialInput',
    returns: 'model',
    notFound: true,
  },
  replaceById: {
    method: 'PUT',
    path: '/:id',
    hasId: true,
    queryFilter: true,
    body: 'input',
    returns: 'model',
    notFound: true,
  },
  deleteById: {
    method: 'DELETE',
    path: '/:id',
    hasId: true,
    status: 204,
    notFound: true,
  },
};

/**
 * Суффиксы компонентов модели.
 *
 * @type {string[]}
 */
const MODEL_COMPONENT_SUFFIXES = ['', 'Input', 'PartialInput'];

/**
 * Схема фильтра запроса.
 *
 * @returns {object}
 */
function createFilterSchema() {
  return {
    type: 'object',
    properties: {
      where: {type: 'object'},
      include: {
        anyOf: [
          {type: 'string'},
          {type: 'array', items: {type: 'string'}},
          {type: 'object'},
        ],
      },
      fields: {
        anyOf: [{type: 'string'}, {type: 'array', items: {type: 'string'}}],
      },
      order: {
        anyOf: [{type: 'string'}, {type: 'array', items: {type: 'string'}}],
      },
      limit: {type: 'number'},
      skip: {type: 'number'},
    },
  };
}

/**
 * Схема условия where запроса.
 *
 * @returns {object}
 */
function createWhereSchema() {
  return {type: 'object'};
}

/**
 * Схема ответа операции count.
 *
 * @returns {object}
 */
function createCountResponseSchema() {
  return {
    type: 'object',
    properties: {
      count: {type: 'integer'},
    },
    required: ['count'],
  };
}

/**
 * Получить имя проекции тела встроенной операции.
 *
 * @param {object} modelInfo
 * @param {object} spec
 * @returns {string}
 */
function getBuiltinBodyRefName(modelInfo, spec) {
  return spec.body === 'partialInput'
    ? `${modelInfo.name}PartialInput`
    : `${modelInfo.name}Input`;
}

/**
 * Нормализовать basePath.
 *
 * @param {*} value
 * @returns {string}
 */
function normalizeBasePathOption(value) {
  if (value === undefined) {
    return '';
  }
  if (typeof value !== 'string') {
    throw new InvalidArgumentError(
      'Option "basePath" must be a String, but %v was given.',
      value,
    );
  }
  if (!value || value === '/') {
    return '';
  }
  if (!value.startsWith('/')) {
    throw new InvalidArgumentError(
      'Option "basePath" must start with "/", but %v was given.',
      value,
    );
  }
  if (value.includes('?') || value.includes('#')) {
    throw new InvalidArgumentError(
      'Option "basePath" must be a path without query or hash, ' +
        'but %v was given.',
      value,
    );
  }
  const normalized = normalizePath(value);
  return normalized === '/' ? '' : normalized;
}

/**
 * Нормализовать опцию openApi.
 *
 * @param {*} value
 * @returns {{enabled: boolean, path: string, document: object|undefined}}
 */
function normalizeOpenApiOption(value) {
  if (value === undefined || value === false) {
    return {enabled: false, path: '/openapi.json', document: undefined};
  }
  if (value === true) {
    return {enabled: true, path: '/openapi.json', document: undefined};
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new InvalidArgumentError(
      'Option "openApi" must be a Boolean or an Object, but %v was given.',
      value,
    );
  }
  const docPath = value.path === undefined ? '/openapi.json' : value.path;
  validatePathOption(docPath, 'openApi.path');
  let document;
  if (value.info !== undefined) {
    if (
      !value.info ||
      typeof value.info !== 'object' ||
      Array.isArray(value.info)
    ) {
      throw new InvalidArgumentError(
        'Option "openApi.info" must be an Object, but %v was given.',
        value.info,
      );
    }
    document = {info: cloneDeep(value.info)};
  }
  return {enabled: true, path: docPath, document};
}

/**
 * Нормализовать список глобальных хуков.
 *
 * @param {*} value
 * @param {string} optionName
 * @returns {Function[]}
 */
function normalizeHooksOption(value, optionName) {
  if (value === undefined) {
    return [];
  }
  if (typeof value === 'function') {
    return [value];
  }
  if (!Array.isArray(value)) {
    throw new InvalidArgumentError(
      'Option %v must be a Function or an Array of Functions, ' +
        'but %v was given.',
      optionName,
      value,
    );
  }
  value.forEach((hook, index) => {
    if (typeof hook !== 'function') {
      throw new InvalidArgumentError(
        'Element %d of the option %v must be a Function, but %v was given.',
        index,
        optionName,
        hook,
      );
    }
  });
  return value.slice();
}

/**
 * Получить имя свойства первичного ключа модели.
 *
 * @param {string} modelName
 * @param {object} modelDef
 * @param {object} propsDef
 * @param {ModelDefinitionUtils} modelUtils
 * @returns {string|undefined}
 */
function getPrimaryKeyPropertyName(modelName, modelDef, propsDef, modelUtils) {
  if (modelDef.datasource) {
    return modelUtils.getPrimaryKeyAsPropertyName(modelName);
  }
  const entry = Object.entries(propsDef).find(
    ([, propDef]) =>
      propDef && typeof propDef === 'object' && propDef.primaryKey,
  );
  return entry ? entry[0] : undefined;
}

/**
 * Получить тип данных первичного ключа модели.
 *
 * Явный первичный ключ сохраняет объявленный тип (включая DataType.ANY).
 * Неявный первичный ключ уточняется у предзагруженного адаптера.
 *
 * @param {string} modelName
 * @param {string|undefined} pkName
 * @param {Record<string, any>} propsDef
 * @param {ModelDefinitionUtils} modelUtils
 * @returns {string}
 */
function resolvePrimaryKeyDataType(modelName, pkName, propsDef, modelUtils) {
  if (!pkName) {
    return DataType.ANY;
  }
  if (Object.prototype.hasOwnProperty.call(propsDef, pkName)) {
    return modelUtils.getDataTypeFromPropertyDefinition(propsDef[pkName]);
  }
  return (
    modelUtils.getDataTypeByPropertyName(modelName, pkName) || DataType.ANY
  );
}

/**
 * Схема параметра первичного ключа по типу данных.
 *
 * @param {string} dataType
 * @returns {object}
 */
function createPrimaryKeySchema(dataType) {
  switch (dataType) {
    case DataType.STRING:
      return {type: 'string'};
    case DataType.NUMBER:
      return {type: 'number'};
    case DataType.BOOLEAN:
      return {type: 'boolean'};
    case DataType.ARRAY:
      return {type: 'array'};
    case DataType.OBJECT:
      return {type: 'object'};
    case DataType.ANY:
      return {};
    default:
      return {type: dataType};
  }
}

/**
 * Преобразовать внутренние $ref в ссылки на компоненты OpenAPI.
 *
 * @param {*} node
 */
function convertRefsToOpenApi(node) {
  if (Array.isArray(node)) {
    node.forEach(convertRefsToOpenApi);
    return;
  }
  if (!node || typeof node !== 'object') {
    return;
  }
  for (const [key, value] of Object.entries(node)) {
    if (key === '$ref' && typeof value === 'string' && !value.startsWith('#')) {
      node[key] = `#/components/schemas/${value}`;
    } else {
      convertRefsToOpenApi(value);
    }
  }
}

/**
 * Создать OpenAPI-копию JSON Schema.
 *
 * @param {object} schema
 * @returns {object}
 */
function createOpenApiSchemaCopy(schema) {
  const copy = cloneDeep(schema);
  convertRefsToOpenApi(copy);
  return copy;
}

/**
 * Проставить examples в inline-схеме тела/ответа.
 *
 * @param {object} schema
 * @param {Function} resolveRef
 */
function applyInlineSchemaExamples(schema, resolveRef) {
  if (!schema || typeof schema !== 'object' || schema.$ref) {
    return;
  }
  if (schema.type === 'array' && schema.items) {
    applyInlineSchemaExamples(schema.items, resolveRef);
    return;
  }
  if (schema.properties) {
    buildEmptyExample(schema, {resolveRef, propertiesOnly: true});
  }
}

/**
 * Проставить examples в OpenAPI-метаданные операции.
 *
 * @param {object} openApi
 * @param {Function} resolveRef
 */
function applyOpenApiOperationExamples(openApi, resolveRef) {
  if (!openApi || typeof openApi !== 'object') {
    return;
  }
  if (Array.isArray(openApi.parameters)) {
    openApi.parameters.forEach(parameter => {
      if (parameter.schema) {
        buildEmptyExample(parameter.schema, {resolveRef});
      }
      if (parameter.content && typeof parameter.content === 'object') {
        Object.values(parameter.content).forEach(media => {
          if (media && media.schema) {
            buildEmptyExample(media.schema, {resolveRef});
          }
        });
      }
    });
  }
  if (
    openApi.requestBody &&
    openApi.requestBody.content &&
    typeof openApi.requestBody.content === 'object'
  ) {
    Object.values(openApi.requestBody.content).forEach(media => {
      if (media && media.schema) {
        applyInlineSchemaExamples(media.schema, resolveRef);
      }
    });
  }
  if (openApi.responses && typeof openApi.responses === 'object') {
    Object.values(openApi.responses).forEach(response => {
      if (
        response &&
        response.content &&
        typeof response.content === 'object'
      ) {
        Object.values(response.content).forEach(media => {
          if (media && media.schema) {
            applyInlineSchemaExamples(media.schema, resolveRef);
          }
        });
      }
    });
  }
}

/**
 * Получить OpenAPI-ссылку на компонент.
 *
 * @param {string} name
 * @returns {{$ref: string}}
 */
function componentRef(name) {
  return {$ref: `#/components/schemas/${name}`};
}

/**
 * Получить описание HTTP-статуса.
 *
 * @param {number} statusCode
 * @returns {string}
 */
function getStatusDescription(statusCode) {
  return STATUS_CODES[statusCode] || String(statusCode);
}

/**
 * Значения DataType для проверки корневых ссылок операций.
 *
 * @type {Set<string>}
 */
const DATA_TYPE_VALUES = new Set(Object.values(DataType));

/**
 * Разрешить ссылку на модель в декларации операции или маршрута.
 *
 * Возвращает имя модели и имя базовой проекции для ссылки, либо undefined
 * для скалярного типа DataType. Некорректные ссылки приводят к ошибке.
 *
 * @param {string} reference
 * @param {string} context
 * @param {DefinitionRegistry} definitionRegistry
 * @param {string} declarationLabel
 * @returns {{model: string, refName: string}|undefined}
 */
function resolveOperationModelReference(
  reference,
  context,
  definitionRegistry,
  declarationLabel,
) {
  if (typeof reference !== 'string' || !reference) {
    return undefined;
  }
  if (definitionRegistry.hasModel(reference)) {
    return {
      model: reference,
      refName: context === 'returns' ? reference : `${reference}Input`,
    };
  }
  const partialSuffix = 'Partial';
  if (reference.endsWith(partialSuffix)) {
    const baseName = reference.slice(0, -partialSuffix.length);
    if (definitionRegistry.hasModel(baseName)) {
      if (context === 'body') {
        return {model: baseName, refName: `${baseName}PartialInput`};
      }
      throw new InvalidArgumentError(
        'Partial model reference %v is not allowed in %v of the %v.',
        reference,
        context,
        declarationLabel,
      );
    }
  }
  if (DATA_TYPE_VALUES.has(reference)) {
    return undefined;
  }
  throw new InvalidArgumentError(
    'Unknown model reference %v in %v of the %v.',
    reference,
    context,
    declarationLabel,
  );
}

/**
 * Проверить ссылку на модель в декларации операции.
 *
 * @param {string} reference
 * @param {string} context
 * @param {DefinitionRegistry} definitionRegistry
 * @param {string} operationLabel
 */
function validateOperationModelReference(
  reference,
  context,
  definitionRegistry,
  operationLabel,
) {
  resolveOperationModelReference(
    reference,
    context,
    definitionRegistry,
    operationLabel,
  );
}

/**
 * Проверить ссылки на модели в карте свойств операции.
 *
 * @param {object} propertyMap
 * @param {string} context
 * @param {DefinitionRegistry} definitionRegistry
 * @param {string} operationLabel
 */
function validateOperationPropertyReferences(
  propertyMap,
  context,
  definitionRegistry,
  operationLabel,
) {
  if (
    !propertyMap ||
    typeof propertyMap !== 'object' ||
    Array.isArray(propertyMap)
  ) {
    return;
  }
  for (const propDef of Object.values(propertyMap)) {
    if (!propDef || typeof propDef !== 'object' || Array.isArray(propDef)) {
      continue;
    }
    if (propDef.model !== undefined) {
      validateOperationModelReference(
        propDef.model,
        context,
        definitionRegistry,
        operationLabel,
      );
    }
    if (propDef.itemModel !== undefined) {
      validateOperationModelReference(
        propDef.itemModel,
        context,
        definitionRegistry,
        operationLabel,
      );
    }
  }
}

/**
 * Проверить корневую ссылку body/returns.
 *
 * @param {*} declaration
 * @param {string} context
 * @param {DefinitionRegistry} definitionRegistry
 * @param {string} operationLabel
 */
function validateOperationRootReference(
  declaration,
  context,
  definitionRegistry,
  operationLabel,
) {
  if (declaration === undefined) {
    return;
  }
  if (typeof declaration === 'string') {
    validateOperationModelReference(
      declaration,
      context,
      definitionRegistry,
      operationLabel,
    );
    return;
  }
  if (Array.isArray(declaration)) {
    declaration.forEach(item => {
      if (typeof item === 'string') {
        validateOperationModelReference(
          item,
          context,
          definitionRegistry,
          operationLabel,
        );
      } else {
        validateOperationPropertyReferences(
          item,
          context,
          definitionRegistry,
          operationLabel,
        );
      }
    });
    return;
  }
  validateOperationPropertyReferences(
    declaration,
    context,
    definitionRegistry,
    operationLabel,
  );
}

/**
 * Проверить ссылки на модели в операции.
 *
 * @param {object} operationDef
 * @param {string} operationLabel
 * @param {DefinitionRegistry} definitionRegistry
 */
function validateOperationModelReferences(
  operationDef,
  operationLabel,
  definitionRegistry,
) {
  if (operationDef.query !== undefined) {
    validateOperationPropertyReferences(
      operationDef.query,
      'query',
      definitionRegistry,
      operationLabel,
    );
  }
  validateOperationRootReference(
    operationDef.body,
    'body',
    definitionRegistry,
    operationLabel,
  );
  validateOperationRootReference(
    operationDef.returns,
    'returns',
    definitionRegistry,
    operationLabel,
  );
}

/**
 * Application.
 */
export class Application {
  /**
   * Trie router.
   *
   * @type {TrieRouter}
   * @private
   */
  _router;

  /**
   * Service container owned by the router.
   *
   * @type {import('@e22m4u/js-service').ServiceContainer}
   * @private
   */
  _container;

  /**
   * Database schema service.
   *
   * @type {DatabaseSchema}
   * @private
   */
  _databaseSchema;

  /**
   * Model metadata registry.
   *
   * @type {ModelMetaRegistry}
   * @private
   */
  _modelMetaRegistry;

  /**
   * Resource registry.
   *
   * @type {ResourceRegistry}
   * @private
   */
  _resourceRegistry;

  /**
   * Custom route definitions declared by defineRoute.
   *
   * @type {object[]}
   * @private
   */
  _routeDefinitions = [];

  /**
   * Base path.
   *
   * @type {string}
   * @private
   */
  _basePath = '';

  /**
   * OpenAPI options.
   *
   * @type {{enabled: boolean, path: string, document: object|undefined}}
   * @private
   */
  _openApi = {enabled: false, path: '/openapi.json', document: undefined};

  /**
   * Autoload option.
   *
   * @type {string|object|undefined}
   * @private
   */
  _autoload;

  /**
   * Build started flag (configuration is fixed).
   *
   * @type {boolean}
   * @private
   */
  _buildStarted = false;

  /**
   * Build in progress flag.
   *
   * @type {boolean}
   * @private
   */
  _building = false;

  /**
   * Build completed flag.
   *
   * @type {boolean}
   * @private
   */
  _built = false;

  /**
   * Internal build promise.
   *
   * @type {Promise<Application>|undefined}
   * @private
   */
  _buildPromise;

  /**
   * Constructor.
   *
   * @param {object} [options]
   */
  constructor(options = {}) {
    if (options === undefined) {
      options = {};
    }
    if (!options || typeof options !== 'object' || Array.isArray(options)) {
      throw new InvalidArgumentError(
        'Parameter "options" must be an Object, but %v was given.',
        options,
      );
    }
    const basePath = normalizeBasePathOption(options.basePath);
    const openApi = normalizeOpenApiOption(options.openApi);
    const preHandlers = normalizeHooksOption(options.preHandler, 'preHandler');
    const postHandlers = normalizeHooksOption(
      options.postHandler,
      'postHandler',
    );
    validateAutoloadOption(options.autoload);

    this._basePath = basePath;
    this._openApi = openApi;
    this._autoload = options.autoload;

    this._router = new TrieRouter();
    this._container = this._router.container;
    this._container.set(TrieRouter, this._router);
    this._databaseSchema = this._container.get(DatabaseSchema);
    this._container.get(RepositoryRegistry);
    this._modelMetaRegistry = new ModelMetaRegistry();
    this._resourceRegistry = new ResourceRegistry();
    this._container.set(ModelMetaRegistry, this._modelMetaRegistry);
    this._container.set(ResourceRegistry, this._resourceRegistry);

    preHandlers.forEach(hook => {
      this._router.addHook(RouterHookType.PRE_HANDLER, hook);
    });
    postHandlers.forEach(hook => {
      this._router.addHook(RouterHookType.POST_HANDLER, hook);
    });

    if (!this._container.has(TrieRouterJsonSchema)) {
      this._container.use(TrieRouterJsonSchema);
    }
    if (openApi.enabled && !this._container.has(TrieRouterOpenApi)) {
      const openApiOptions = openApi.document
        ? {document: openApi.document}
        : undefined;
      this._container.use(TrieRouterOpenApi, openApiOptions);
    }
    if (openApi.enabled) {
      this._router.defineRoute({
        method: 'GET',
        path: openApi.path,
        handler: () => this._container.get(OADocumentBuilder).build(),
        meta: {openApi: false},
      });
    }
    this.handleRequest = this.handleRequest.bind(this);
  }

  /**
   * Define datasource.
   *
   * @param {object} datasourceDef
   * @returns {this}
   */
  defineDatasource(datasourceDef) {
    this._assertConfigMutable();
    return this._defineDatasource(datasourceDef);
  }

  /**
   * Define model.
   *
   * @param {object} modelDefinition
   * @returns {this}
   */
  defineModel(modelDefinition) {
    this._assertConfigMutable();
    return this._defineModel(modelDefinition);
  }

  /**
   * Define resource.
   *
   * @param {object} resourceDefinition
   * @returns {this}
   */
  defineResource(resourceDefinition) {
    this._assertConfigMutable();
    return this._defineResource(resourceDefinition);
  }

  /**
   * Define custom route.
   *
   * @param {object} routeDefinition
   * @returns {this}
   */
  defineRoute(routeDefinition) {
    this._assertConfigMutable();
    return this._defineRoute(routeDefinition);
  }

  /**
   * Get repository.
   *
   * @param {string} modelName
   * @returns {import('@e22m4u/js-repository').Repository}
   */
  getRepository(modelName) {
    return this._databaseSchema.getRepository(modelName);
  }

  /**
   * Handle HTTP request.
   *
   * @param {import('http').IncomingMessage} request
   * @param {import('http').ServerResponse} response
   * @returns {Promise<void>}
   */
  async handleRequest(request, response) {
    if (!this._built) {
      const error = new InvalidArgumentError(
        'Application is not built. Call and await app.build() ' +
          'before handling requests.',
      );
      this._router.getService(RouterErrorSender).send(request, response, error);
      return;
    }
    return this._router.handleRequest(request, response);
  }

  /**
   * Check that configuration is still mutable.
   *
   * @private
   */
  _assertConfigMutable() {
    if (this._buildStarted) {
      throw new InvalidArgumentError(
        'Application configuration is fixed after build() has been started.',
      );
    }
  }

  /**
   * Define datasource (internal).
   *
   * @param {object} datasourceDef
   * @returns {this}
   * @private
   */
  _defineDatasource(datasourceDef) {
    this._databaseSchema.defineDatasource(datasourceDef);
    return this;
  }

  /**
   * Define model (internal).
   *
   * @param {object} modelDefinition
   * @returns {this}
   * @private
   */
  _defineModel(modelDefinition) {
    if (
      !modelDefinition ||
      typeof modelDefinition !== 'object' ||
      Array.isArray(modelDefinition)
    ) {
      throw new InvalidArgumentError(
        'Model definition must be an Object, but %v was given.',
        modelDefinition,
      );
    }
    const {
      hidden: hiddenDef,
      readOnly: readOnlyDef,
      ...modelDef
    } = modelDefinition;
    const hidden = normalizePropertyList(modelDef.name, 'hidden', hiddenDef);
    const readOnly = normalizePropertyList(
      modelDef.name,
      'readOnly',
      readOnlyDef,
    );
    this._databaseSchema.defineModel(modelDef);
    this._modelMetaRegistry.set(modelDef.name, {hidden, readOnly});
    return this;
  }

  /**
   * Define resource (internal).
   *
   * @param {object} resourceDefinition
   * @returns {this}
   * @private
   */
  _defineResource(resourceDefinition) {
    if (
      !resourceDefinition ||
      typeof resourceDefinition !== 'object' ||
      Array.isArray(resourceDefinition)
    ) {
      throw new InvalidArgumentError(
        'Resource definition must be an Object, but %v was given.',
        resourceDefinition,
      );
    }
    const {
      model: modelDef,
      path: pathDef,
      expose,
      operations: opsDef,
    } = resourceDefinition;
    let modelName;
    if (modelDef !== undefined) {
      if (typeof modelDef !== 'string' || !modelDef) {
        throw new InvalidArgumentError(
          'Option "model" of the resource must be a non-empty String, ' +
            'but %v was given.',
          modelDef,
        );
      }
      if (this._resourceRegistry.hasModelResource(modelDef)) {
        throw new InvalidArgumentError(
          'Resource for the model %v is already defined.',
          modelDef,
        );
      }
      modelName = modelDef;
    }
    let resourcePath = pathDef;
    if (resourcePath === undefined) {
      if (modelName === undefined) {
        throw new InvalidArgumentError(
          'Resource without "model" requires the option "path".',
        );
      }
      resourcePath = `/${pluralize(modelName)}`;
    }
    validatePathOption(resourcePath, 'path');
    if (opsDef !== undefined) {
      if (!opsDef || typeof opsDef !== 'object' || Array.isArray(opsDef)) {
        throw new InvalidArgumentError(
          'Option "operations" of the resource must be an Object, ' +
            'but %v was given.',
          opsDef,
        );
      }
    }
    if (modelName === undefined) {
      if (opsDef === undefined) {
        throw new InvalidArgumentError(
          'Resource without "model" requires the option "operations".',
        );
      }
      if (Object.keys(opsDef).length === 0) {
        throw new InvalidArgumentError(
          'Option "operations" of the resource without "model" ' +
            'must not be empty.',
        );
      }
    }
    if (opsDef) {
      for (const [operationName, operationDef] of Object.entries(opsDef)) {
        validateOperationDeclaration(
          operationName,
          operationDef,
          this._container,
        );
      }
    }
    const allowedOperationNames = new Set();
    if (modelName !== undefined) {
      BUILTIN_OPERATION_NAMES.forEach(name => {
        allowedOperationNames.add(name);
      });
    }
    if (opsDef) {
      Object.keys(opsDef).forEach(name => {
        allowedOperationNames.add(name);
      });
    }
    if (expose !== undefined) {
      if (!Array.isArray(expose)) {
        throw new InvalidArgumentError(
          'Option "expose" of the resource must be an Array, ' +
            'but %v was given.',
          expose,
        );
      }
      expose.forEach((name, index) => {
        if (!name || typeof name !== 'string') {
          throw new InvalidArgumentError(
            'Element %d of the option "expose" must be a non-empty String, ' +
              'but %v was given.',
            index,
            name,
          );
        }
        if (!allowedOperationNames.has(name)) {
          throw new InvalidArgumentError(
            'Resource exposes an unknown operation %v.',
            name,
          );
        }
      });
    }
    const resourceDef = {path: resourcePath};
    if (modelName !== undefined) {
      resourceDef.model = modelName;
    }
    if (expose !== undefined) {
      resourceDef.expose = cloneDeep(expose);
    }
    if (opsDef !== undefined) {
      resourceDef.operations = cloneDeep(opsDef);
    }
    if (modelName !== undefined) {
      this._resourceRegistry.addModelResource(resourceDef);
    } else {
      this._resourceRegistry.addCustomResource(resourceDef);
    }
    return this;
  }

  /**
   * Define custom route (internal).
   *
   * @param {object} routeDefinition
   * @returns {this}
   * @private
   */
  _defineRoute(routeDefinition) {
    validateRouteDeclaration(routeDefinition, this._container);
    this._routeDefinitions.push(cloneDeep(routeDefinition));
    return this;
  }

  /**
   * Build application.
   *
   * @returns {Promise<this>}
   */
  build() {
    if (this._built) {
      return this._buildPromise || Promise.resolve(this);
    }
    if (this._buildPromise) {
      return this._buildPromise;
    }
    this._buildStarted = true;
    this._building = true;
    this._buildPromise = this._buildAsync();
    return this._buildPromise;
  }

  /**
   * Build application asynchronously.
   *
   * @returns {Promise<this>}
   * @private
   */
  async _buildAsync() {
    try {
      const autoloadApp = this._createAutoloadAppFacade();
      await loadAutoload(this._autoload, autoloadApp);
      await this._container
        .get(AdapterLoader)
        .preloadCtorsByRegisteredDatasources();
      const plan = this._createBuildPlan();
      this._applyBuildPlan(plan);
      this._built = true;
      this._building = false;
      return this;
    } catch (error) {
      this._building = false;
      this._buildPromise = undefined;
      throw error;
    }
  }

  /**
   * Create facade used by autoload declaration modules.
   *
   * @returns {object}
   * @private
   */
  _createAutoloadAppFacade() {
    return {
      defineDatasource: datasourceDef => this._defineDatasource(datasourceDef),
      defineModel: modelDefinition => this._defineModel(modelDefinition),
      defineResource: resourceDefinition =>
        this._defineResource(resourceDefinition),
      defineRoute: routeDefinition => this._defineRoute(routeDefinition),
      getRepository: modelName => this.getRepository(modelName),
    };
  }

  /**
   * Apply build plan.
   *
   * @param {object} plan
   * @private
   */
  _applyBuildPlan(plan) {
    if (this._container.has(TrieRouterJsonSchema)) {
      const validator = this._container.get(TrieRouterJsonSchema);
      plan.schemas.forEach(schemaDef => {
        validator.defineSchema({$id: schemaDef.id, ...schemaDef.schema});
      });
    }
    if (this._openApi.enabled && this._container.has(OADocumentBuilder)) {
      const builder = this._container.get(OADocumentBuilder);
      plan.openApiComponents.forEach(componentDef => {
        builder.defineSchemaComponent(componentDef.name, componentDef.schema);
      });
    }
    plan.routes.forEach(routeDef => {
      this._router.defineRoute(routeDef);
    });
  }

  /**
   * Create build plan.
   *
   * @returns {{schemas: object[], openApiComponents: object[], routes: object[]}}
   * @private
   */
  _createBuildPlan() {
    const modelInfos = this._createModelInfos();
    this._validateComponentNames(modelInfos);
    const definitionRegistry = this._container.get(DefinitionRegistry);
    this._validateModelResources(definitionRegistry);
    this._validateOperationReferences(definitionRegistry);
    const openApiData = this._createOpenApiComponents(modelInfos);
    const schemas = [];
    modelInfos.forEach(modelInfo => {
      schemas.push({
        id: modelInfo.name,
        schema: cloneDeep(modelInfo.outputSchema),
      });
      schemas.push({
        id: `${modelInfo.name}Input`,
        schema: cloneDeep(modelInfo.inputSchema),
      });
      schemas.push({
        id: `${modelInfo.name}PartialInput`,
        schema: cloneDeep(modelInfo.partialSchema),
      });
    });
    const routes = this._createRoutesPlan(modelInfos, openApiData);
    return {
      schemas,
      openApiComponents: openApiData.list,
      routes,
    };
  }

  /**
   * Create model infos with projections.
   *
   * @returns {object[]}
   * @private
   */
  _createModelInfos() {
    const definitionRegistry = this._container.get(DefinitionRegistry);
    const modelUtils = this._container.get(ModelDefinitionUtils);
    const generator = this._container.get(ResourceSchemaGenerator);
    const modelInfos = [];
    for (const modelName of definitionRegistry.getModelNames()) {
      const modelDef = definitionRegistry.getModel(modelName);
      const propsDef =
        modelUtils.getPropertiesDefinitionInBaseModelHierarchy(modelName);
      const meta = this._modelMetaRegistry.get(modelName);
      for (const propertyName of [...meta.hidden, ...meta.readOnly]) {
        if (!Object.prototype.hasOwnProperty.call(propsDef, propertyName)) {
          throw new InvalidArgumentError(
            'Model %v does not have a property %v.',
            modelName,
            propertyName,
          );
        }
      }
      for (const [propertyName, propDef] of Object.entries(propsDef)) {
        if (!propDef || typeof propDef !== 'object') {
          continue;
        }
        if (propDef.model && !definitionRegistry.hasModel(propDef.model)) {
          throw new InvalidArgumentError(
            'Property %v of the model %v references an unknown model %v.',
            propertyName,
            modelName,
            propDef.model,
          );
        }
        if (
          propDef.itemModel &&
          !definitionRegistry.hasModel(propDef.itemModel)
        ) {
          throw new InvalidArgumentError(
            'Property %v of the model %v references an unknown model %v.',
            propertyName,
            modelName,
            propDef.itemModel,
          );
        }
      }
      const relDefs =
        modelUtils.getRelationsDefinitionInBaseModelHierarchy(modelName);
      for (const [relName, relDef] of Object.entries(relDefs)) {
        if (
          relDef &&
          relDef.model &&
          !definitionRegistry.hasModel(relDef.model)
        ) {
          throw new InvalidArgumentError(
            'Relation %v of the model %v references an unknown model %v.',
            relName,
            modelName,
            relDef.model,
          );
        }
      }
      const pkName = getPrimaryKeyPropertyName(
        modelName,
        modelDef,
        propsDef,
        modelUtils,
      );
      const pkDataType = resolvePrimaryKeyDataType(
        modelName,
        pkName,
        propsDef,
        modelUtils,
      );
      const pkSchema = createPrimaryKeySchema(pkDataType);
      const hidden = meta.hidden;
      const readOnly = meta.readOnly;
      const inputExcluded = Array.from(
        new Set([...hidden, ...readOnly, ...(pkName ? [pkName] : [])]),
      );
      const outputSchema = generator.genSchema(modelName, {
        excludeProperties: hidden,
        refFactory: ref => ({$ref: ref}),
      });
      const inputSchema = generator.genSchema(modelName, {
        excludeProperties: inputExcluded,
        refFactory: ref => ({$ref: `${ref}Input`}),
      });
      const partialSchema = generator.genSchema(modelName, {
        excludeProperties: inputExcluded,
        refFactory: ref => ({$ref: `${ref}PartialInput`}),
      });
      delete partialSchema.required;
      modelInfos.push({
        name: modelName,
        modelDef,
        propsDef,
        pkName,
        pkSchema,
        hidden,
        readOnly,
        outputSchema,
        inputSchema,
        partialSchema,
      });
    }
    return modelInfos;
  }

  /**
   * Validate component names conflicts.
   *
   * @param {object[]} modelInfos
   * @private
   */
  _validateComponentNames(modelInfos) {
    const usedNames = new Map();
    modelInfos.forEach(modelInfo => {
      MODEL_COMPONENT_SUFFIXES.forEach(suffix => {
        const name = `${modelInfo.name}${suffix}`;
        if (usedNames.has(name)) {
          throw new InvalidArgumentError(
            'Component name %v conflicts between the models %v and %v. ' +
              'A model name with the "Partial" suffix conflicts with ' +
              'a partial projection.',
            name,
            usedNames.get(name),
            modelInfo.name,
          );
        }
        if (this._openApi.enabled && !/^[a-zA-Z0-9.\-_]+$/.test(name)) {
          throw new InvalidArgumentError(
            'Component name %v contains invalid characters.',
            name,
          );
        }
        usedNames.set(name, modelInfo.name);
      });
    });
  }

  /**
   * Validate model resources.
   *
   * @param {DefinitionRegistry} definitionRegistry
   * @private
   */
  _validateModelResources(definitionRegistry) {
    for (const resource of this._resourceRegistry.getModelResources()) {
      if (!definitionRegistry.hasModel(resource.model)) {
        throw new InvalidArgumentError(
          'Resource references an unknown model %v.',
          resource.model,
        );
      }
      const modelDef = definitionRegistry.getModel(resource.model);
      if (!modelDef.datasource) {
        throw new InvalidArgumentError(
          'Model %v must have a datasource to be exposed as a resource.',
          resource.model,
        );
      }
    }
  }

  /**
   * Validate custom operation model references.
   *
   * @param {DefinitionRegistry} definitionRegistry
   * @private
   */
  _validateOperationReferences(definitionRegistry) {
    const resources = [
      ...this._resourceRegistry.getModelResources(),
      ...this._resourceRegistry.getCustomResources(),
    ];
    resources.forEach(resource => {
      const operationsDef = resource.operations || {};
      Object.entries(operationsDef).forEach(([operationName, operationDef]) => {
        const operationLabel = resource.model
          ? `${resource.model}.${operationName}`
          : `${resource.path}.${operationName}`;
        validateOperationModelReferences(
          operationDef,
          `operation ${operationLabel}`,
          definitionRegistry,
        );
      });
    });
    this._routeDefinitions.forEach(routeDef => {
      validateOperationModelReferences(
        routeDef,
        this._getRouteLabel(routeDef),
        definitionRegistry,
      );
    });
  }

  /**
   * Create OpenAPI components for all models.
   *
   * @param {object[]} modelInfos
   * @returns {{components: Map<string, object>, list: object[], resolveRef: Function|undefined}}
   * @private
   */
  _createOpenApiComponents(modelInfos) {
    if (!this._openApi.enabled) {
      return {components: new Map(), list: [], resolveRef: undefined};
    }
    const components = new Map();
    modelInfos.forEach(modelInfo => {
      components.set(
        modelInfo.name,
        createOpenApiSchemaCopy(modelInfo.outputSchema),
      );
      components.set(
        `${modelInfo.name}Input`,
        createOpenApiSchemaCopy(modelInfo.inputSchema),
      );
      components.set(
        `${modelInfo.name}PartialInput`,
        createOpenApiSchemaCopy(modelInfo.partialSchema),
      );
    });
    const resolveRef = ref => {
      if (typeof ref !== 'string') {
        return undefined;
      }
      const prefix = '#/components/schemas/';
      if (!ref.startsWith(prefix)) {
        return undefined;
      }
      return components.get(ref.slice(prefix.length));
    };
    const list = [];
    for (const [name, schema] of components) {
      buildEmptyExample(schema, {resolveRef, propertiesOnly: true});
      list.push({name, schema});
    }
    return {components, list, resolveRef};
  }

  /**
   * Create routes plan and check duplicates before mutations.
   *
   * @param {object[]} modelInfos
   * @param {object} openApiData
   * @returns {object[]}
   * @private
   */
  _createRoutesPlan(modelInfos, openApiData) {
    const modelInfoByName = new Map(
      modelInfos.map(modelInfo => [modelInfo.name, modelInfo]),
    );
    const routeDefs = [];
    const routeKeys = new Map();
    if (this._openApi.enabled) {
      const docPath = normalizePath(this._openApi.path);
      routeKeys.set(`GET ${docPath}`, 'the OpenAPI document');
    }
    const registerRoute = (routeDef, ownerLabel) => {
      const method = routeDef.method.toUpperCase();
      const key = `${method} ${normalizePath(routeDef.path)}`;
      const existingOwner = routeKeys.get(key);
      if (existingOwner) {
        throw new InvalidArgumentError(
          'Route %v %v conflicts with %v. Change the route or select the ' +
            'required operation name in expose.',
          method,
          routeDef.path,
          existingOwner,
        );
      }
      routeKeys.set(key, ownerLabel);
      routeDefs.push(routeDef);
    };
    for (const resource of this._resourceRegistry.getModelResources()) {
      const modelInfo = modelInfoByName.get(resource.model);
      this._planModelResourceRoutes(
        resource,
        modelInfo,
        registerRoute,
        openApiData,
      );
    }
    for (const resource of this._resourceRegistry.getCustomResources()) {
      this._planCustomResourceRoutes(resource, registerRoute, openApiData);
    }
    this._routeDefinitions.forEach(routeDef => {
      this._planRoute(routeDef, registerRoute);
    });
    return routeDefs;
  }

  /**
   * Get effective operation names of a resource.
   *
   * @param {object} resource
   * @param {string[]} builtinNames
   * @returns {string[]}
   * @private
   */
  _getEffectiveOperationNames(resource, builtinNames) {
    const operationsDef = resource.operations || {};
    if (resource.expose !== undefined) {
      return Array.from(new Set(resource.expose));
    }
    if (builtinNames.length > 0) {
      return [
        ...builtinNames,
        ...Object.keys(operationsDef).filter(
          name => !builtinNames.includes(name),
        ),
      ];
    }
    return Object.keys(operationsDef);
  }

  /**
   * Get resource label for error messages.
   *
   * @param {object} resource
   * @returns {string}
   * @private
   */
  _getResourceLabel(resource) {
    return resource.model !== undefined
      ? `model ${resource.model}`
      : resource.path;
  }

  /**
   * Create route meta.resource.
   *
   * @param {object} resource
   * @returns {object}
   * @private
   */
  _createResourceMeta(resource) {
    const meta = {path: resource.path};
    if (resource.model !== undefined) {
      meta.model = resource.model;
    }
    return meta;
  }

  /**
   * Plan model resource routes.
   *
   * @param {object} resource
   * @param {object} modelInfo
   * @param {Function} registerRoute
   * @param {object} openApiData
   * @private
   */
  _planModelResourceRoutes(resource, modelInfo, registerRoute, openApiData) {
    const operationsDef = resource.operations || {};
    const operationNames = this._getEffectiveOperationNames(
      resource,
      BUILTIN_OPERATION_NAMES,
    );
    operationNames.forEach(operationName => {
      if (Object.prototype.hasOwnProperty.call(operationsDef, operationName)) {
        this._planCustomOperation(
          resource,
          operationName,
          operationsDef[operationName],
          registerRoute,
          openApiData,
        );
        return;
      }
      const spec = BUILTIN_OPERATION_SPECS[operationName];
      if (spec) {
        this._planBuiltinOperation(
          resource,
          modelInfo,
          operationName,
          spec,
          registerRoute,
          openApiData,
        );
      }
    });
  }

  /**
   * Plan model-less resource routes.
   *
   * @param {object} resource
   * @param {Function} registerRoute
   * @param {object} openApiData
   * @private
   */
  _planCustomResourceRoutes(resource, registerRoute, openApiData) {
    const operationsDef = resource.operations || {};
    const operationNames = this._getEffectiveOperationNames(resource, []);
    operationNames.forEach(operationName => {
      if (Object.prototype.hasOwnProperty.call(operationsDef, operationName)) {
        this._planCustomOperation(
          resource,
          operationName,
          operationsDef[operationName],
          registerRoute,
          openApiData,
        );
      }
    });
  }

  /**
   * Create JSON Schema meta for a built-in operation.
   *
   * @param {object} modelInfo
   * @param {object} spec
   * @returns {object|undefined}
   * @private
   */
  _createBuiltinJsonSchema(modelInfo, spec) {
    const jsonSchema = {};
    if (spec.hasId) {
      jsonSchema.params = {
        type: 'object',
        properties: {id: cloneDeep(modelInfo.pkSchema)},
        required: ['id'],
      };
    }
    if (spec.queryFilter || spec.queryWhere) {
      const properties = {};
      if (spec.queryFilter) {
        properties.filter = createFilterSchema();
      }
      if (spec.queryWhere) {
        properties.where = createWhereSchema();
      }
      jsonSchema.query = {
        type: 'object',
        properties,
      };
    }
    if (spec.body) {
      jsonSchema.body = {$ref: getBuiltinBodyRefName(modelInfo, spec)};
    }
    return Object.keys(jsonSchema).length > 0 ? jsonSchema : undefined;
  }

  /**
   * Create OpenAPI meta for a built-in operation.
   *
   * @param {object} modelInfo
   * @param {string} operationName
   * @param {object} spec
   * @param {string} routePath
   * @returns {object}
   * @private
   */
  _createBuiltinOpenApiOperation(modelInfo, operationName, spec, routePath) {
    const parameters = [];
    if (spec.hasId) {
      parameters.push({
        name: 'id',
        in: 'path',
        required: true,
        schema: cloneDeep(modelInfo.pkSchema),
      });
    }
    if (spec.queryFilter) {
      parameters.push(buildQueryParameter('filter', createFilterSchema()));
    }
    if (spec.queryWhere) {
      parameters.push(buildQueryParameter('where', createWhereSchema()));
    }
    const responseStatus = spec.status === undefined ? 200 : spec.status;
    const response = {description: getStatusDescription(responseStatus)};
    if (spec.returns === 'model') {
      response.content = {
        'application/json': {schema: componentRef(modelInfo.name)},
      };
    } else if (spec.returns === 'array') {
      response.content = {
        'application/json': {
          schema: {type: 'array', items: componentRef(modelInfo.name)},
        },
      };
    } else if (spec.returns === 'count') {
      response.content = {
        'application/json': {schema: createCountResponseSchema()},
      };
    }
    const responses = {[String(responseStatus)]: response};
    if (spec.notFound) {
      responses['404'] = {description: getStatusDescription(404)};
    }
    const openApi = {
      tags: [modelInfo.name],
      summary: `${spec.method} ${routePath}`,
      responses,
    };
    if (parameters.length > 0) {
      openApi.parameters = parameters;
    }
    if (spec.body) {
      openApi.requestBody = {
        required: true,
        content: {
          'application/json': {
            schema: componentRef(getBuiltinBodyRefName(modelInfo, spec)),
          },
        },
      };
    }
    return openApi;
  }

  /**
   * Plan a built-in operation route.
   *
   * @param {object} resource
   * @param {object} modelInfo
   * @param {string} operationName
   * @param {object} spec
   * @param {Function} registerRoute
   * @param {object} openApiData
   * @private
   */
  _planBuiltinOperation(
    resource,
    modelInfo,
    operationName,
    spec,
    registerRoute,
    openApiData,
  ) {
    const relativePath = joinPaths(resource.path, spec.path);
    const routePath = normalizePath(
      applyBasePath(this._basePath, relativePath),
    );
    const handler = wrapHandlerWithStatus(
      operations[operationName],
      spec.status,
    );
    const meta = {resource: this._createResourceMeta(resource)};
    const builtinJsonSchema = this._createBuiltinJsonSchema(modelInfo, spec);
    if (builtinJsonSchema) {
      meta.jsonSchema = builtinJsonSchema;
    }
    if (this._openApi.enabled) {
      const openApi = this._createBuiltinOpenApiOperation(
        modelInfo,
        operationName,
        spec,
        routePath,
      );
      applyOpenApiOperationExamples(openApi, openApiData.resolveRef);
      meta.openApi = openApi;
    }
    const bodyTree = spec.body
      ? {type: 'model', model: modelInfo.name}
      : undefined;
    let returnsTree;
    if (spec.returns === 'model') {
      returnsTree = {type: 'model', model: modelInfo.name};
    } else if (spec.returns === 'array') {
      returnsTree = {
        type: 'array',
        items: {type: 'model', model: modelInfo.name},
      };
    }
    const routeDef = {method: spec.method, path: routePath, handler, meta};
    const removeReadOnly = createRemoveReadOnlyHook(bodyTree, undefined);
    if (removeReadOnly) {
      routeDef.preHandler = removeReadOnly;
    }
    const stripHidden = createStripHiddenHook(returnsTree);
    if (stripHidden) {
      routeDef.postHandler = stripHidden;
    }
    registerRoute(
      routeDef,
      `the operation ${operationName} of the resource ` +
        `${this._getResourceLabel(resource)}`,
    );
  }

  /**
   * Create OpenAPI meta for a custom operation.
   *
   * @param {object} resource
   * @param {string} method
   * @param {string} routePath
   * @param {object} operationDef
   * @param {object} schemas
   * @param {object} openApiData
   * @returns {object}
   * @private
   */
  _createCustomOpenApiOperation(
    resource,
    method,
    routePath,
    operationDef,
    schemas,
    openApiData,
  ) {
    const status =
      operationDef.status === undefined ? 200 : operationDef.status;
    const response = {description: getStatusDescription(status)};
    if (schemas.returnsSchema && status !== 204) {
      response.content = {
        'application/json': {
          schema: createOpenApiSchemaCopy(schemas.returnsSchema),
        },
      };
    }
    const openApi = {
      tags: [resource.model || resource.path],
      summary: `${method} ${routePath}`,
      responses: {[String(status)]: response},
    };
    if (operationDef.description !== undefined) {
      openApi.description = operationDef.description;
    }
    const parameters = [];
    if (schemas.paramsSchema) {
      Object.entries(schemas.paramsSchema.properties).forEach(
        ([paramName, paramSchema]) => {
          parameters.push({
            name: paramName,
            in: 'path',
            required: true,
            schema: createOpenApiSchemaCopy(paramSchema),
          });
        },
      );
    }
    if (schemas.querySchema) {
      Object.entries(schemas.querySchema.properties).forEach(
        ([paramName, paramSchema]) => {
          const propDef = operationDef.query[paramName];
          const required = Boolean(
            propDef && typeof propDef === 'object' && propDef.required,
          );
          parameters.push(
            buildQueryParameter(
              paramName,
              createOpenApiSchemaCopy(paramSchema),
              required,
            ),
          );
        },
      );
    }
    if (parameters.length > 0) {
      openApi.parameters = parameters;
    }
    if (schemas.bodySchema) {
      openApi.requestBody = {
        required: true,
        content: {
          'application/json': {
            schema: createOpenApiSchemaCopy(schemas.bodySchema),
          },
        },
      };
    }
    applyOpenApiOperationExamples(openApi, openApiData.resolveRef);
    return openApi;
  }

  /**
   * Plan a user operation route.
   *
   * @param {object} resource
   * @param {string} operationName
   * @param {object} operationDef
   * @param {Function} registerRoute
   * @param {object} openApiData
   * @private
   */
  _planCustomOperation(
    resource,
    operationName,
    operationDef,
    registerRoute,
    openApiData,
  ) {
    const method = operationDef.method.toUpperCase();
    const relativePath = joinPaths(resource.path, operationDef.path);
    const routePath = normalizePath(
      applyBasePath(this._basePath, relativePath),
    );
    const definitionRegistry = this._container.get(DefinitionRegistry);
    const operationLabel = resource.model
      ? `${resource.model}.${operationName}`
      : `${resource.path}.${operationName}`;
    const generator = this._container.get(ResourceSchemaGenerator);
    const resolveReference = (reference, context) =>
      resolveOperationModelReference(
        reference,
        context,
        definitionRegistry,
        `operation ${operationLabel}`,
      );
    const pathParamNames = extractPathParamNames(
      operationDef.path,
      `operation ${operationName}`,
    );
    const schemas = compileOperationSchemas(
      operationDef,
      pathParamNames,
      generator,
      resolveReference,
    );
    const handler = wrapHandlerWithStatus(
      operationDef.handler,
      operationDef.status,
    );
    const meta = {resource: this._createResourceMeta(resource)};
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
    if (Object.keys(jsonSchema).length > 0) {
      meta.jsonSchema = jsonSchema;
    }
    if (this._openApi.enabled) {
      meta.openApi = this._createCustomOpenApiOperation(
        resource,
        method,
        routePath,
        operationDef,
        schemas,
        openApiData,
      );
    }
    const routeDef = {method, path: routePath, handler, meta};
    const preHandlers = [];
    const removeReadOnly = createRemoveReadOnlyHook(
      schemas.bodyTree,
      schemas.queryTree,
    );
    if (removeReadOnly) {
      preHandlers.push(removeReadOnly);
    }
    if (operationDef.preHandler !== undefined) {
      preHandlers.push(...[operationDef.preHandler].flat());
    }
    if (preHandlers.length > 0) {
      routeDef.preHandler = preHandlers;
    }
    const postHandlers = [];
    if (operationDef.postHandler !== undefined) {
      postHandlers.push(...[operationDef.postHandler].flat());
    }
    const stripHidden = createStripHiddenHook(schemas.returnsTree);
    if (stripHidden) {
      postHandlers.push(stripHidden);
    }
    if (postHandlers.length > 0) {
      routeDef.postHandler = postHandlers;
    }
    registerRoute(
      routeDef,
      `the operation ${operationName} of the resource ` +
        `${this._getResourceLabel(resource)}`,
    );
  }

  /**
   * Get custom route label for error messages.
   *
   * @param {object} routeDef
   * @returns {string}
   * @private
   */
  _getRouteLabel(routeDef) {
    return `route ${routeDef.method.toUpperCase()} ${routeDef.path}`;
  }

  /**
   * Plan a custom route declared by defineRoute.
   *
   * @param {object} routeDef
   * @param {Function} registerRoute
   * @private
   */
  _planRoute(routeDef, registerRoute) {
    const method = routeDef.method.toUpperCase();
    const routePath = normalizePath(routeDef.path);
    const routeLabel = this._getRouteLabel(routeDef);
    const definitionRegistry = this._container.get(DefinitionRegistry);
    const generator = this._container.get(ResourceSchemaGenerator);
    const resolveReference = (reference, context) =>
      resolveOperationModelReference(
        reference,
        context,
        definitionRegistry,
        routeLabel,
      );
    const pathParamNames = extractPathParamNames(routeDef.path, routeLabel);
    const schemas = compileOperationSchemas(
      routeDef,
      pathParamNames,
      generator,
      resolveReference,
    );
    const plannedRouteDef = {
      method,
      path: routePath,
      handler: routeDef.handler,
    };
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
    if (Object.keys(jsonSchema).length > 0) {
      plannedRouteDef.meta = {jsonSchema};
    }
    const removeReadOnly = createRemoveReadOnlyHook(
      schemas.bodyTree,
      schemas.queryTree,
    );
    if (removeReadOnly) {
      plannedRouteDef.preHandler = [removeReadOnly];
    }
    registerRoute(plannedRouteDef, 'the route declared by defineRoute');
  }
}

import {builtInModels} from './models/index.js';
import {ResourceRegistry} from './resource-registry.js';
import {isPlainObject} from './utils/is-plain-object.js';
import {TrieRouterCors} from '@e22m4u/js-trie-router-cors';
import {ResourceSchemaGenerator} from './schema-generator.js';
import {HttpStaticRouter} from '@e22m4u/js-http-static-router';
import {Service, isServiceContainer} from '@e22m4u/js-service';
import {buildEmptyExample} from './utils/build-empty-example.js';
import {loadAutoload, validateAutoloadOption} from './autoload.js';
import {buildQueryParameter} from './utils/build-query-parameter.js';
import {builtInOperations} from './operations/built-in-operations.js';
import {TrieRouterJsonSchema} from '@e22m4u/js-trie-router-json-schema';
import {createRouteHooks} from './operation-helpers/create-route-hooks.js';
import {createStripHiddenHook} from './operation-helpers/create-strip-hidden-hook.js';
import {extractPathParamNames} from './operation-helpers/extract-path-param-names.js';
import {wrapHandlerWithStatus} from './operation-helpers/wrap-handler-with-status.js';
import {createRouteJsonSchema} from './operation-helpers/create-route-json-schema.js';
import {compileOperationSchemas} from './operation-helpers/compile-operation-schemas.js';
import {validateRouteDeclaration} from './operation-helpers/validate-route-declaration.js';
import {validateStaticRouteDeclaration} from './utils/validate-static-route-declaration.js';
import {createRemoveReadOnlyHook} from './operation-helpers/create-remove-read-only-hook.js';
import {normalizeResourceDefinition} from './application-helpers/normalize-resource-definition.js';
import {validateOperationDeclaration} from './operation-helpers/validate-operation-declaration.js';

import {
  ApplicationHookType,
  ApplicationHookRegistry,
  APPLICATION_HOOK_TYPES,
} from './application-hook-registry.js';

import {
  normalizeCorsOption,
  normalizeHooksOption,
  normalizeOpenApiOption,
  normalizeBasePathOption,
  normalizeIgnoredMediaTypesOption,
  normalizeRequestBodyBytesLimitOption,
} from './application-helpers/normalize-option-helpers.js';

import {
  getStatusDescription,
  createOpenApiSchemaCopy,
  applyOpenApiOperationExamples,
  applyOpenApiOperationOverride,
} from './application-helpers/openapi-helpers.js';

import {
  resolveOperationModelReference,
  validateOperationModelReferences,
} from './application-helpers/operation-reference-helpers.js';

import {
  createPrimaryKeySchema,
  getPrimaryKeyPropertyName,
  resolvePrimaryKeyDataType,
} from './application-helpers/primary-key-helpers.js';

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
  cloneDeep,
  AdapterLoader,
  DatabaseSchema,
  DefinitionRegistry,
  InvalidArgumentError,
  ModelDefinitionUtils,
} from '@e22m4u/js-repository';

/**
 * Суффиксы компонентов модели.
 *
 * @type {string[]}
 */
const MODEL_COMPONENT_SUFFIXES = ['', 'Input', 'PartialInput'];

/**
 * Application.
 */
export class Application extends Service {
  /**
   * Trie router.
   *
   * @type {TrieRouter}
   * @private
   */
  _router;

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
   * Application hook registry.
   *
   * @type {ApplicationHookRegistry}
   * @private
   */
  _applicationHookRegistry;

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
   * @param {import('@e22m4u/js-service').ServiceContainer|object} [containerOrOptions]
   * @param {object} [options]
   */
  constructor(containerOrOptions, options) {
    if (isServiceContainer(containerOrOptions)) {
      super(containerOrOptions);
    } else if (containerOrOptions !== undefined) {
      super();
      options = containerOrOptions;
    } else {
      super();
    }
    if (options === undefined) {
      options = {};
    }
    if (!isPlainObject(options)) {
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
    const requestBodyBytesLimit = normalizeRequestBodyBytesLimitOption(
      options.requestBodyBytesLimit,
    );
    const ignoredMediaTypes = normalizeIgnoredMediaTypesOption(
      options.ignoredMediaTypes,
    );
    const cors = normalizeCorsOption(options.cors);

    // иначе `app.getService(Application)` создаст
    // второй экземпляр вместо возврата текущего
    this.setService(Application, this);

    this._basePath = basePath;
    this._openApi = openApi;
    this._autoload = options.autoload;

    this._router = this.getService(TrieRouter, {
      requestBodyBytesLimit,
      ignoredMediaTypes,
    });
    this._databaseSchema = this.getService(DatabaseSchema);
    this._modelMetaRegistry = this.getService(ModelMetaRegistry);
    this._resourceRegistry = this.getService(ResourceRegistry);
    this._applicationHookRegistry = this.getService(ApplicationHookRegistry);
    if (options.staticBaseDir === undefined) {
      this.getService(HttpStaticRouter);
    } else {
      this.getService(HttpStaticRouter, {baseDir: options.staticBaseDir});
    }

    builtInModels.forEach(modelDef => {
      this._defineModel(cloneDeep(modelDef));
    });
    preHandlers.forEach(hook => {
      this.addHook(RouterHookType.PRE_HANDLER, hook);
    });
    postHandlers.forEach(hook => {
      this.addHook(RouterHookType.POST_HANDLER, hook);
    });

    if (!this.hasService(TrieRouterJsonSchema)) {
      this.useService(TrieRouterJsonSchema);
    }
    if (openApi.enabled && !this.hasService(TrieRouterOpenApi)) {
      const openApiOptions = openApi.document
        ? {document: openApi.document}
        : undefined;
      this.useService(TrieRouterOpenApi, openApiOptions);
    }
    if (openApi.enabled) {
      this._router.defineRoute({
        method: 'GET',
        path: openApi.path,
        handler: () => this.getService(OADocumentBuilder).build(),
        meta: {openApi: false},
      });
    }
    if (cors.enabled) {
      // предварительно зарегистрированный сервис мог включить хук
      // маршрутизатора, тогда CORS применялся бы к запросам дважды,
      // поэтому конфликт опции и ручной регистрации запрещается
      if (this.hasService(TrieRouterCors)) {
        throw new InvalidArgumentError(
          'Service "TrieRouterCors" is already registered in the container, ' +
            'so the option "cors" cannot be used. Remove the manual ' +
            'registration or disable the option.',
        );
      }
      // CORS применяется методом applyCors в handleRequest приложения
      // до статических маршрутов, поэтому хук маршрутизатора отключается,
      // чтобы не применять CORS к запросам повторно
      this.useService(TrieRouterCors, {
        ...cors.options,
        noHookRegistration: true,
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
   * Define static route.
   *
   * @param {object} staticRouteDefinition
   * @returns {this}
   */
  defineStaticRoute(staticRouteDefinition) {
    this._assertConfigMutable();
    return this._defineStaticRoute(staticRouteDefinition);
  }

  /**
   * Add hook.
   *
   * @param {string} type
   * @param {Function} hook
   * @returns {this}
   */
  addHook(type, hook) {
    if (APPLICATION_HOOK_TYPES.includes(type)) {
      if (this._built) {
        throw new InvalidArgumentError(
          'Application hook %v cannot be added after build() ' +
            'has been completed.',
          type,
        );
      }
      this._applicationHookRegistry.addHook(type, hook);
      return this;
    }
    this._router.addHook(type, hook);
    return this;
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
    if (this.hasService(TrieRouterCors)) {
      try {
        const interrupted = await this.getService(TrieRouterCors).applyCors(
          request,
          response,
        );
        if (interrupted === true) {
          return;
        }
      } catch (error) {
        this._router
          .getService(RouterErrorSender)
          .send(request, response, error);
        return;
      }
    }
    if (!this._built) {
      const error = new InvalidArgumentError(
        'Application is not built. Call and await app.build() ' +
          'before handling requests.',
      );
      this._router.getService(RouterErrorSender).send(request, response, error);
      return;
    }
    const fileSent = await this.getService(HttpStaticRouter).handleRequest(
      request,
      response,
    );
    if (fileSent) {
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
    if (!isPlainObject(modelDefinition)) {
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
    const resourceDef = normalizeResourceDefinition(
      resourceDefinition,
      this._resourceRegistry,
      this.container,
    );
    if (resourceDef.model !== undefined) {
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
    validateRouteDeclaration(routeDefinition, this.container);
    this._routeDefinitions.push(cloneDeep(routeDefinition));
    return this;
  }

  /**
   * Define static route (internal).
   *
   * @param {object} staticRouteDefinition
   * @returns {this}
   * @private
   */
  _defineStaticRoute(staticRouteDefinition) {
    validateStaticRouteDeclaration(staticRouteDefinition);
    this.getService(HttpStaticRouter).defineRoute(staticRouteDefinition);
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
      await this.getService(
        AdapterLoader,
      ).preloadCtorsByRegisteredDatasources();
      const plan = this._createBuildPlan();
      this._applyBuildPlan(plan);
      this._built = true;
      await this._applicationHookRegistry.invokeHooks(
        ApplicationHookType.AFTER_BUILD,
        this,
      );
      this._building = false;
      return this;
    } catch (error) {
      this._building = false;
      this._built = false;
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
      defineStaticRoute: staticRouteDefinition =>
        this._defineStaticRoute(staticRouteDefinition),
      addHook: (type, hook) => this.addHook(type, hook),
      getRepository: modelName => this.getRepository(modelName),
      getService: (ctor, ...args) => this.getService(ctor, ...args),
      getRegisteredService: (ctor, ...args) =>
        this.getRegisteredService(ctor, ...args),
      hasService: ctor => this.hasService(ctor),
      addService: (ctor, ...args) => this.addService(ctor, ...args),
      useService: (ctor, ...args) => this.useService(ctor, ...args),
      setService: (ctor, service) => this.setService(ctor, service),
    };
  }

  /**
   * Apply build plan.
   *
   * @param {object} plan
   * @private
   */
  _applyBuildPlan(plan) {
    if (this.hasService(TrieRouterJsonSchema)) {
      const validator = this.getService(TrieRouterJsonSchema);
      plan.schemas.forEach(schemaDef => {
        validator.defineSchema({$id: schemaDef.id, ...schemaDef.schema});
      });
    }
    if (this._openApi.enabled && this.hasService(OADocumentBuilder)) {
      const builder = this.getService(OADocumentBuilder);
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
    const definitionRegistry = this.getService(DefinitionRegistry);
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
    const definitionRegistry = this.getService(DefinitionRegistry);
    const modelUtils = this.getService(ModelDefinitionUtils);
    const generator = this.getService(ResourceSchemaGenerator);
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
        pkDataType,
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
        validateOperationModelReferences(
          operationDef,
          `operation ${this._getOperationLabel(resource, operationName)}`,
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
      this._planResourceRoutes(resource, modelInfo, registerRoute, openApiData);
    }
    for (const resource of this._resourceRegistry.getCustomResources()) {
      this._planResourceRoutes(resource, undefined, registerRoute, openApiData);
    }
    this._routeDefinitions.forEach(routeDef => {
      this._planRoute(routeDef, registerRoute, openApiData);
    });
    return routeDefs;
  }

  /**
   * Get effective operation names of a resource.
   *
   * @param {object} resource
   * @param {string[]} builtInNames
   * @returns {string[]}
   * @private
   */
  _getEffectiveOperationNames(resource, builtInNames) {
    const operationsDef = resource.operations || {};
    if (resource.expose !== undefined) {
      return Array.from(new Set(resource.expose));
    }
    if (builtInNames.length > 0) {
      return [
        ...builtInNames,
        ...Object.keys(operationsDef).filter(
          name => !builtInNames.includes(name),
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
   * Get operation label for error messages.
   *
   * @param {object} resource
   * @param {string} operationName
   * @returns {string}
   * @private
   */
  _getOperationLabel(resource, operationName) {
    return resource.model
      ? `${resource.model}.${operationName}`
      : `${resource.path}.${operationName}`;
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
   * Plan resource routes.
   *
   * @param {object} resource
   * @param {object|undefined} modelInfo
   * @param {Function} registerRoute
   * @param {object} openApiData
   * @private
   */
  _planResourceRoutes(resource, modelInfo, registerRoute, openApiData) {
    const operationsDef = resource.operations || {};
    const builtInNames = modelInfo ? Object.keys(builtInOperations) : [];
    const operationNames = this._getEffectiveOperationNames(
      resource,
      builtInNames,
    );
    operationNames.forEach(operationName => {
      let operationDef;
      if (Object.prototype.hasOwnProperty.call(operationsDef, operationName)) {
        operationDef = operationsDef[operationName];
      } else if (modelInfo) {
        const createOperationDef = builtInOperations[operationName];
        if (createOperationDef) {
          operationDef = createOperationDef(modelInfo);
        }
      }
      if (!operationDef) {
        return;
      }
      const effectiveOperationDef = this._applyOperationOverride(
        resource,
        operationName,
        operationDef,
      );
      this._planOperation(
        resource,
        operationName,
        effectiveOperationDef,
        registerRoute,
        openApiData,
      );
    });
  }

  /**
   * Apply a partial override to an operation declaration.
   *
   * @param {object} resource
   * @param {string} operationName
   * @param {object} operationDef
   * @returns {object}
   * @private
   */
  _applyOperationOverride(resource, operationName, operationDef) {
    const overridesDef = resource.overrides;
    if (
      !overridesDef ||
      !Object.prototype.hasOwnProperty.call(overridesDef, operationName)
    ) {
      return operationDef;
    }
    const effectiveOperationDef = {
      ...operationDef,
      ...overridesDef[operationName],
    };
    validateOperationDeclaration(
      operationName,
      effectiveOperationDef,
      this.container,
    );
    return effectiveOperationDef;
  }

  /**
   * Create OpenAPI meta for an operation.
   *
   * @param {object|undefined} resource
   * @param {string} method
   * @param {string} routePath
   * @param {object} operationDef
   * @param {object} schemas
   * @param {object} openApiData
   * @returns {object}
   * @private
   */
  _createOperationOpenApi(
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
    const openApi = {};
    if (resource) {
      openApi.tags = [resource.model || resource.path];
    }
    openApi.summary = `${method} ${routePath}`;
    openApi.responses = {[String(status)]: response};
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
   * Compile schemas of an operation declaration.
   *
   * @param {object} operationDef
   * @param {string} declarationLabel
   * @param {string} pathLabel
   * @returns {object}
   * @private
   */
  _compileOperationSchemas(operationDef, declarationLabel, pathLabel) {
    const definitionRegistry = this.getService(DefinitionRegistry);
    const generator = this.getService(ResourceSchemaGenerator);
    const resolveReference = (reference, context) =>
      resolveOperationModelReference(
        reference,
        context,
        definitionRegistry,
        declarationLabel,
      );
    const pathParamNames = extractPathParamNames(operationDef.path, pathLabel);
    return compileOperationSchemas(
      operationDef,
      pathParamNames,
      generator,
      resolveReference,
    );
  }

  /**
   * Plan an operation route.
   *
   * @param {object} resource
   * @param {string} operationName
   * @param {object} operationDef
   * @param {Function} registerRoute
   * @param {object} openApiData
   * @private
   */
  _planOperation(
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
    const operationLabel = this._getOperationLabel(resource, operationName);
    const schemas = this._compileOperationSchemas(
      operationDef,
      `operation ${operationLabel}`,
      `operation ${operationName}`,
    );
    const handler = wrapHandlerWithStatus(
      operationDef.handler,
      operationDef.status,
    );
    const meta = {resource: this._createResourceMeta(resource)};
    const jsonSchema = createRouteJsonSchema(schemas);
    if (jsonSchema) {
      meta.jsonSchema = jsonSchema;
    }
    if (this._openApi.enabled) {
      const baseOpenApi = this._createOperationOpenApi(
        resource,
        method,
        routePath,
        operationDef,
        schemas,
        openApiData,
      );
      const operationOpenApi = applyOpenApiOperationOverride(
        baseOpenApi,
        operationDef.openApi,
      );
      if (operationOpenApi !== undefined) {
        meta.openApi = operationOpenApi;
      }
    }
    const hooks = createRouteHooks({
      removeReadOnly: createRemoveReadOnlyHook(
        schemas.bodyTree,
        schemas.queryTree,
      ),
      stripHidden: createStripHiddenHook(schemas.returnsTree),
      preHandlers: [resource.preHandler, operationDef.preHandler],
      postHandlers: [operationDef.postHandler, resource.postHandler],
    });
    const routeDef = {method, path: routePath, handler, meta, ...hooks};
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
   * @param {object} openApiData
   * @private
   */
  _planRoute(routeDef, registerRoute, openApiData) {
    const method = routeDef.method.toUpperCase();
    const routePath = normalizePath(routeDef.path);
    const routeLabel = this._getRouteLabel(routeDef);
    const schemas = this._compileOperationSchemas(
      routeDef,
      routeLabel,
      routeLabel,
    );
    const jsonSchema = createRouteJsonSchema(schemas);
    const hooks = createRouteHooks({
      removeReadOnly: createRemoveReadOnlyHook(
        schemas.bodyTree,
        schemas.queryTree,
      ),
      preHandlers: [routeDef.preHandler],
      postHandlers: [routeDef.postHandler],
    });
    const plannedRouteDef = {
      method,
      path: routePath,
      handler: routeDef.handler,
      ...hooks,
    };
    const meta = {};
    if (jsonSchema) {
      meta.jsonSchema = jsonSchema;
    }
    if (
      this._openApi.enabled &&
      routeDef.openApi !== undefined &&
      routeDef.openApi !== false
    ) {
      const baseOpenApi = this._createOperationOpenApi(
        undefined,
        method,
        routePath,
        routeDef,
        schemas,
        openApiData,
      );
      const routeOpenApi = applyOpenApiOperationOverride(
        baseOpenApi,
        routeDef.openApi,
      );
      if (routeOpenApi !== undefined) {
        meta.openApi = routeOpenApi;
      }
    }
    if (Object.keys(meta).length > 0) {
      plannedRouteDef.meta = meta;
    }
    registerRoute(plannedRouteDef, 'the route declared by defineRoute');
  }
}

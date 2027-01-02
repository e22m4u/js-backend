"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.js
var index_exports = {};
__export(index_exports, {
  Application: () => Application,
  ApplicationHookRegistry: () => ApplicationHookRegistry,
  ApplicationHookType: () => ApplicationHookType,
  DataType: () => import_js_repository32.DataType,
  FILTER_CLAUSE_MODEL_NAME: () => FILTER_CLAUSE_MODEL_NAME,
  InvalidArgumentError: () => import_js_repository32.InvalidArgumentError,
  ModelMetaRegistry: () => ModelMetaRegistry,
  NotFoundError: () => NotFoundError,
  RelationType: () => import_js_repository32.RelationType,
  Repository: () => import_js_repository32.Repository,
  ResourceRegistry: () => ResourceRegistry,
  RouterHookType: () => import_js_trie_router2.RouterHookType,
  Service: () => import_js_service5.Service,
  ServiceContainer: () => import_js_service5.ServiceContainer,
  TrieRouterCors: () => import_js_trie_router_cors2.TrieRouterCors,
  WHERE_CLAUSE_MODEL_NAME: () => WHERE_CLAUSE_MODEL_NAME,
  operations: () => operations
});
module.exports = __toCommonJS(index_exports);

// src/models/where-clause.js
var WHERE_CLAUSE_MODEL_NAME = "whereClause";
var whereClauseModel = {
  name: WHERE_CLAUSE_MODEL_NAME,
  properties: {}
};

// src/models/filter-clause.js
var import_js_repository = require("@e22m4u/js-repository");
var FILTER_CLAUSE_MODEL_NAME = "filterClause";
var filterClauseModel = {
  name: FILTER_CLAUSE_MODEL_NAME,
  properties: {
    where: { type: import_js_repository.DataType.OBJECT },
    include: {
      type: import_js_repository.DataType.ANY,
      "x-js-anyOf": [
        { type: "string" },
        {
          type: "array",
          items: { type: "string" }
        },
        { type: "object" },
        {
          type: "array",
          items: { type: "object" }
        }
      ]
    },
    fields: {
      type: import_js_repository.DataType.ANY,
      "x-js-anyOf": [
        { type: "string" },
        {
          type: "array",
          items: { type: "string" }
        }
      ]
    },
    order: {
      type: import_js_repository.DataType.ANY,
      "x-js-anyOf": [
        { type: "string" },
        {
          type: "array",
          items: { type: "string" }
        }
      ]
    },
    limit: { type: import_js_repository.DataType.NUMBER },
    skip: { type: import_js_repository.DataType.NUMBER }
  }
};

// src/models/index.js
var builtInModels = [filterClauseModel, whereClauseModel];

// src/resource-registry.js
var import_js_service = require("@e22m4u/js-service");
var ResourceRegistry = class extends import_js_service.Service {
  static {
    __name(this, "ResourceRegistry");
  }
  /**
   * Model resources by model name.
   *
   * @type {Map<string, object>}
   * @private
   */
  _modelResources = /* @__PURE__ */ new Map();
  /**
   * Model-less resources.
   *
   * @type {object[]}
   * @private
   */
  _customResources = [];
  /**
   * Check whether a model resource is already defined.
   *
   * @param {string} modelName
   * @returns {boolean}
   */
  hasModelResource(modelName) {
    return this._modelResources.has(modelName);
  }
  /**
   * Add a model resource.
   *
   * @param {object} resourceDef
   * @returns {this}
   */
  addModelResource(resourceDef) {
    this._modelResources.set(resourceDef.model, resourceDef);
    return this;
  }
  /**
   * Add a model-less resource.
   *
   * @param {object} resourceDef
   * @returns {this}
   */
  addCustomResource(resourceDef) {
    this._customResources.push(resourceDef);
    return this;
  }
  /**
   * Get a model resource.
   *
   * @param {string} modelName
   * @returns {object|undefined}
   */
  getModelResource(modelName) {
    return this._modelResources.get(modelName);
  }
  /**
   * Get all model resources.
   *
   * @returns {object[]}
   */
  getModelResources() {
    return Array.from(this._modelResources.values());
  }
  /**
   * Get all model-less resources.
   *
   * @returns {object[]}
   */
  getCustomResources() {
    return this._customResources.slice();
  }
};

// src/utils/is-plain-object.js
function isPlainObject(value) {
  return Boolean(
    value && typeof value === "object" && !Array.isArray(value) && value !== null
  );
}
__name(isPlainObject, "isPlainObject");

// src/application.js
var import_js_trie_router_cors = require("@e22m4u/js-trie-router-cors");

// src/schema-generator.js
var import_js_repository2 = require("@e22m4u/js-repository");
var import_js_repository_json_schema = require("@e22m4u/js-repository-json-schema");
var ResourceSchemaGenerator = class extends import_js_repository_json_schema.JsonSchemaGenerator {
  static {
    __name(this, "ResourceSchemaGenerator");
  }
  /**
   * Сгенерировать JSON Schema объекта по карте свойств.
   *
   * @param   {object}   propertiesDef                    Карта определений свойств.
   * @param   {object}   [options]                        Опции генерации.
   * @param   {string[]} [options.excludeProperties]      Свойства для исключения.
   * @param   {Function} [options.refFactory]             Функция для создания $ref.
   * @param   {string}   [options.defaultPrimaryKeyType]  Тип первичного ключа по умолчанию.
   * @param   {string[]} [options.requiredProperties]     Свойства, обязательные независимо от определения.
   * @returns {object}                                    JSON Schema объекта.
   */
  genSchemaFromProperties(propertiesDef, options = {}) {
    if (!propertiesDef || typeof propertiesDef !== "object" || Array.isArray(propertiesDef)) {
      throw new import_js_repository2.InvalidArgumentError(
        'Parameter "propertiesDef" must be an Object, but %v was given.',
        propertiesDef
      );
    }
    if (options === null || typeof options !== "object" || Array.isArray(options)) {
      throw new import_js_repository2.InvalidArgumentError(
        'Parameter "options" must be an Object, but %v was given.',
        options
      );
    }
    this._validateOptions(options);
    const opts = this._normalizeOptions({ ...this._options, ...options });
    const requiredProperties = Array.isArray(options.requiredProperties) ? options.requiredProperties : [];
    const schema = {
      type: "object",
      properties: {}
    };
    const requiredFields = [];
    for (const [propName, propDef] of Object.entries(propertiesDef)) {
      if (opts.excludeProperties.includes(propName)) {
        continue;
      }
      schema.properties[propName] = this._mapPropertyToSchema(propDef, opts);
      const isRequired = requiredProperties.includes(propName) || Boolean(propDef && typeof propDef === "object" && propDef.required);
      if (isRequired && !requiredFields.includes(propName)) {
        requiredFields.push(propName);
      }
    }
    if (requiredFields.length > 0) {
      schema.required = requiredFields;
    }
    return schema;
  }
};

// src/application.js
var import_js_http_static_router = require("@e22m4u/js-http-static-router");
var import_js_service4 = require("@e22m4u/js-service");

// src/utils/build-empty-example.js
var import_js_repository3 = require("@e22m4u/js-repository");
function buildEmptyExampleValue(schema, resolveRef, seenRefs) {
  if (!schema || typeof schema !== "object" || Array.isArray(schema)) {
    return "";
  }
  if (schema.$ref) {
    if (seenRefs.has(schema.$ref) || typeof resolveRef !== "function") {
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
    return (0, import_js_repository3.cloneDeep)(schema.examples[0]);
  }
  if (schema.default !== void 0) {
    return (0, import_js_repository3.cloneDeep)(schema.default);
  }
  const type = Array.isArray(schema.type) ? schema.type[0] : schema.type;
  if (type === "array" || !type && schema.items) {
    return [];
  }
  if (type === "object" || !type && schema.properties && typeof schema.properties === "object") {
    const result = {};
    const properties = schema.properties || {};
    for (const [propertyName, propertySchema] of Object.entries(properties)) {
      result[propertyName] = buildEmptyExampleValue(
        propertySchema,
        resolveRef,
        seenRefs
      );
    }
    return result;
  }
  switch (type) {
    case "string":
      return "";
    case "number":
    case "integer":
      return 0;
    case "boolean":
      return false;
    default:
      return "";
  }
}
__name(buildEmptyExampleValue, "buildEmptyExampleValue");
function setExamples(schema, resolveRef) {
  if (!schema || typeof schema !== "object" || Array.isArray(schema)) {
    return;
  }
  if (schema.examples === void 0) {
    schema.examples = [buildEmptyExampleValue(schema, resolveRef, /* @__PURE__ */ new Set())];
  }
}
__name(setExamples, "setExamples");
function buildEmptyExample(schema, options = {}) {
  if (!schema || typeof schema !== "object" || Array.isArray(schema)) {
    return schema;
  }
  const { resolveRef, propertiesOnly = false } = options;
  if (propertiesOnly) {
    const properties = schema.properties;
    if (properties && typeof properties === "object") {
      for (const propertySchema of Object.values(properties)) {
        setExamples(propertySchema, resolveRef);
      }
    }
  } else {
    setExamples(schema, resolveRef);
  }
  return schema;
}
__name(buildEmptyExample, "buildEmptyExample");

// src/autoload.js
var import_node_path = __toESM(require("node:path"), 1);
var import_promises = __toESM(require("node:fs/promises"), 1);
var import_js_autoload = require("@e22m4u/js-autoload");
var import_js_repository4 = require("@e22m4u/js-repository");
var AUTOLOAD_SUBDIRS = [
  "boot",
  "datasources",
  "models",
  "resources",
  "routes"
];
var AUTOLOAD_MODULES_DIR = "modules";
var MODULE_DECLARATION_SUFFIXES = {
  boot: "boot",
  datasources: "datasource",
  models: "model",
  resources: "resource",
  routes: "routes"
};
var DECLARATION_EXTENSIONS = [".js", ".mjs", ".cjs"];
var NEAR_MISS_SUFFIXES = createNearMissSuffixMap();
var AUTOLOAD_OPTION_KEYS = [...AUTOLOAD_SUBDIRS, AUTOLOAD_MODULES_DIR];
function compareNames(a, b) {
  return a.localeCompare(b, void 0, { numeric: true, sensitivity: "base" });
}
__name(compareNames, "compareNames");
function validateAutoloadOption(value) {
  if (value === void 0) {
    return;
  }
  if (typeof value === "string") {
    if (!value) {
      throw new import_js_repository4.InvalidArgumentError(
        'Option "autoload" must be a non-empty String or an Object, but %v was given.',
        value
      );
    }
    return;
  }
  if (!value || typeof value !== "object" || Array.isArray(value) || value instanceof String) {
    throw new import_js_repository4.InvalidArgumentError(
      'Option "autoload" must be a non-empty String or an Object, but %v was given.',
      value
    );
  }
  for (const [key, dirPath] of Object.entries(value)) {
    if (!AUTOLOAD_OPTION_KEYS.includes(key)) {
      throw new import_js_repository4.InvalidArgumentError(
        'Option "autoload" has an unknown key %v.',
        key
      );
    }
    if (dirPath === void 0) {
      continue;
    }
    if (!dirPath || typeof dirPath !== "string") {
      throw new import_js_repository4.InvalidArgumentError(
        "Option %v must be a non-empty String, but %v was given.",
        `autoload.${key}`,
        dirPath
      );
    }
  }
}
__name(validateAutoloadOption, "validateAutoloadOption");
async function checkDirectory(dirPath, optionLabel) {
  let stat;
  try {
    stat = await import_promises.default.stat(dirPath);
  } catch (error) {
    if (error && error.code === "ENOENT") {
      if (optionLabel) {
        throw new import_js_repository4.InvalidArgumentError(
          "Option %v must be an existing directory, but %v was given.",
          optionLabel,
          dirPath
        );
      }
      return false;
    }
    throw error;
  }
  if (!stat.isDirectory()) {
    if (optionLabel) {
      throw new import_js_repository4.InvalidArgumentError(
        "Option %v must be a directory, but %v was given.",
        optionLabel,
        dirPath
      );
    }
    return false;
  }
  return true;
}
__name(checkDirectory, "checkDirectory");
function createDeclarationFilter(suffix) {
  const fileSuffixes = DECLARATION_EXTENSIONS.map((ext) => `.${suffix}${ext}`);
  return (filePath) => {
    const fileName = import_node_path.default.basename(filePath);
    return fileSuffixes.some((fileSuffix) => fileName.endsWith(fileSuffix));
  };
}
__name(createDeclarationFilter, "createDeclarationFilter");
function createNearMissSuffixMap() {
  const nearMissSuffixes = /* @__PURE__ */ new Map();
  for (const suffix of Object.values(MODULE_DECLARATION_SUFFIXES)) {
    const wrongSuffix = suffix.endsWith("s") ? suffix.slice(0, -1) : `${suffix}s`;
    nearMissSuffixes.set(wrongSuffix, suffix);
  }
  return nearMissSuffixes;
}
__name(createNearMissSuffixMap, "createNearMissSuffixMap");
async function validateModuleSuffixes(moduleDir) {
  const entries = await import_promises.default.readdir(moduleDir, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isFile()) {
      continue;
    }
    const ext = import_node_path.default.extname(entry.name).toLowerCase();
    if (!DECLARATION_EXTENSIONS.includes(ext)) {
      continue;
    }
    const name = entry.name.slice(0, -ext.length);
    for (const [wrongSuffix, suffix] of NEAR_MISS_SUFFIXES) {
      if (!name.endsWith(`.${wrongSuffix}`)) {
        continue;
      }
      const filePath = import_node_path.default.join(moduleDir, entry.name);
      throw new import_js_repository4.InvalidArgumentError(
        "File %v has the suffix %v, but module declarations must use the suffix %v instead.",
        filePath,
        `.${wrongSuffix}${ext}`,
        `.${suffix}${ext}`
      );
    }
  }
}
__name(validateModuleSuffixes, "validateModuleSuffixes");
async function getModuleDirs(modulesDir) {
  const entries = await import_promises.default.readdir(modulesDir, { withFileTypes: true });
  return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort(compareNames).map((name) => import_node_path.default.join(modulesDir, name));
}
__name(getModuleDirs, "getModuleDirs");
async function loadModulePhase(moduleDirs, phase, app) {
  if (!moduleDirs.length) {
    return;
  }
  const suffix = MODULE_DECLARATION_SUFFIXES[phase];
  const filter = createDeclarationFilter(suffix);
  for (const moduleDir of moduleDirs) {
    await (0, import_js_autoload.invokeFromDir)({ dirPath: moduleDir, filter }, app);
  }
}
__name(loadModulePhase, "loadModulePhase");
async function loadAutoload(autoload, app) {
  if (autoload === void 0) {
    return;
  }
  const isRootAutoload = typeof autoload === "string";
  let modulesDir;
  if (isRootAutoload) {
    await checkDirectory(autoload, "autoload");
    const candidate = import_node_path.default.join(autoload, AUTOLOAD_MODULES_DIR);
    if (await checkDirectory(candidate, void 0)) {
      modulesDir = candidate;
    }
  } else if (autoload[AUTOLOAD_MODULES_DIR] !== void 0) {
    const dirPath = autoload[AUTOLOAD_MODULES_DIR];
    await checkDirectory(dirPath, `autoload.${AUTOLOAD_MODULES_DIR}`);
    modulesDir = dirPath;
  }
  const moduleDirs = modulesDir ? await getModuleDirs(modulesDir) : [];
  for (const moduleDir of moduleDirs) {
    await validateModuleSuffixes(moduleDir);
  }
  for (const phase of AUTOLOAD_SUBDIRS) {
    if (isRootAutoload) {
      const dirPath = import_node_path.default.join(autoload, phase);
      if (await checkDirectory(dirPath, void 0)) {
        await (0, import_js_autoload.invokeFromDir)(dirPath, app);
      }
    } else if (autoload[phase] !== void 0) {
      const dirPath = autoload[phase];
      await checkDirectory(dirPath, `autoload.${phase}`);
      await (0, import_js_autoload.invokeFromDir)(dirPath, app);
    }
    await loadModulePhase(moduleDirs, phase, app);
  }
}
__name(loadAutoload, "loadAutoload");

// src/utils/build-query-parameter.js
function isJsonContentSchema(schema) {
  if (!schema || typeof schema !== "object") {
    return false;
  }
  if (schema.$ref) {
    return true;
  }
  return schema.type === "object" || schema.type === "array";
}
__name(isJsonContentSchema, "isJsonContentSchema");
function buildQueryParameter(name, schema, required = false) {
  if (isJsonContentSchema(schema)) {
    return {
      name,
      in: "query",
      required,
      content: {
        "application/json": { schema }
      }
    };
  }
  return {
    name,
    in: "query",
    required,
    schema
  };
}
__name(buildQueryParameter, "buildQueryParameter");

// src/operations/find.js
var import_js_repository6 = require("@e22m4u/js-repository");

// src/errors/not-found-error.js
var NotFoundError = class extends Error {
  static {
    __name(this, "NotFoundError");
  }
  /**
   * Constructor.
   *
   * @param {string} [message]
   */
  constructor(message = "Not Found") {
    super(message);
    this.name = "NotFoundError";
    this.statusCode = 404;
  }
};

// src/operations/context-helpers.js
var import_js_repository5 = require("@e22m4u/js-repository");
function getModelNameFromContext(ctx) {
  const modelName = ctx?.meta?.resource?.model;
  if (!modelName || typeof modelName !== "string") {
    throw new import_js_repository5.InvalidArgumentError(
      "Built-in operation requires the route meta.resource.model."
    );
  }
  return modelName;
}
__name(getModelNameFromContext, "getModelNameFromContext");
function getRepositoryFromContext(ctx, modelName) {
  return ctx.container.get(import_js_repository5.DatabaseSchema).getRepository(modelName);
}
__name(getRepositoryFromContext, "getRepositoryFromContext");
function getFilterFromContext(ctx) {
  const query = ctx?.query;
  if (!query || typeof query !== "object") {
    return void 0;
  }
  return query.filter;
}
__name(getFilterFromContext, "getFilterFromContext");
function getWhereFromContext(ctx) {
  const query = ctx?.query;
  if (!query || typeof query !== "object") {
    return void 0;
  }
  return query.where;
}
__name(getWhereFromContext, "getWhereFromContext");
function mapNotFoundError(error, modelName, id) {
  if (error instanceof import_js_repository5.InvalidArgumentError && /does not exist|not found/i.test(error.message)) {
    return new NotFoundError(
      `Model "${modelName}" with id ${JSON.stringify(id)} was not found.`
    );
  }
  return error;
}
__name(mapNotFoundError, "mapNotFoundError");

// src/operations/find.js
async function find(ctx) {
  const modelName = getModelNameFromContext(ctx);
  const repository = getRepositoryFromContext(ctx, modelName);
  return repository.find(getFilterFromContext(ctx));
}
__name(find, "find");
function findOperation(modelInfo) {
  return {
    method: "GET",
    path: "/",
    query: {
      filter: {
        type: import_js_repository6.DataType.OBJECT,
        model: FILTER_CLAUSE_MODEL_NAME
      }
    },
    returns: [modelInfo.name],
    handler: find
  };
}
__name(findOperation, "findOperation");

// src/operations/count.js
var import_js_repository7 = require("@e22m4u/js-repository");
async function count(ctx) {
  const modelName = getModelNameFromContext(ctx);
  const repository = getRepositoryFromContext(ctx, modelName);
  const result = await repository.count(getWhereFromContext(ctx));
  return { count: result };
}
__name(count, "count");
function countOperation() {
  return {
    method: "GET",
    path: "/count",
    query: {
      where: {
        type: import_js_repository7.DataType.OBJECT,
        model: WHERE_CLAUSE_MODEL_NAME
      }
    },
    returns: {
      count: {
        type: import_js_repository7.DataType.NUMBER,
        required: true,
        "x-js-type": "integer"
      }
    },
    handler: count
  };
}
__name(countOperation, "countOperation");

// src/operations/create.js
var import_js_repository8 = require("@e22m4u/js-repository");
async function create(ctx) {
  const modelName = getModelNameFromContext(ctx);
  const repository = getRepositoryFromContext(ctx, modelName);
  return repository.create(ctx.body, getFilterFromContext(ctx));
}
__name(create, "create");
function createOperation(modelInfo) {
  return {
    method: "POST",
    path: "/",
    status: 201,
    query: {
      filter: {
        type: import_js_repository8.DataType.OBJECT,
        model: FILTER_CLAUSE_MODEL_NAME
      }
    },
    body: modelInfo.name,
    returns: modelInfo.name,
    handler: create
  };
}
__name(createOperation, "createOperation");

// src/operations/find-by-id.js
var import_js_repository9 = require("@e22m4u/js-repository");
async function findById(ctx) {
  const modelName = getModelNameFromContext(ctx);
  const repository = getRepositoryFromContext(ctx, modelName);
  const id = ctx.params?.id;
  try {
    return await repository.findById(id, getFilterFromContext(ctx));
  } catch (error) {
    throw mapNotFoundError(error, modelName, id);
  }
}
__name(findById, "findById");
function findByIdOperation(modelInfo) {
  return {
    method: "GET",
    path: "/:id",
    params: {
      id: { type: modelInfo.pkDataType }
    },
    query: {
      filter: {
        type: import_js_repository9.DataType.OBJECT,
        model: FILTER_CLAUSE_MODEL_NAME
      }
    },
    returns: modelInfo.name,
    handler: findById
  };
}
__name(findByIdOperation, "findByIdOperation");

// src/operations/patch-by-id.js
var import_js_repository10 = require("@e22m4u/js-repository");
async function patchById(ctx) {
  const modelName = getModelNameFromContext(ctx);
  const repository = getRepositoryFromContext(ctx, modelName);
  const id = ctx.params?.id;
  try {
    return await repository.patchById(id, ctx.body, getFilterFromContext(ctx));
  } catch (error) {
    throw mapNotFoundError(error, modelName, id);
  }
}
__name(patchById, "patchById");
function patchByIdOperation(modelInfo) {
  return {
    method: "PATCH",
    path: "/:id",
    params: {
      id: { type: modelInfo.pkDataType }
    },
    query: {
      filter: {
        type: import_js_repository10.DataType.OBJECT,
        model: FILTER_CLAUSE_MODEL_NAME
      }
    },
    body: `${modelInfo.name}Partial`,
    returns: modelInfo.name,
    handler: patchById
  };
}
__name(patchByIdOperation, "patchByIdOperation");

// src/operations/delete-by-id.js
async function deleteById(ctx) {
  const modelName = getModelNameFromContext(ctx);
  const repository = getRepositoryFromContext(ctx, modelName);
  const id = ctx.params?.id;
  let deleted;
  try {
    deleted = await repository.deleteById(id);
  } catch (error) {
    throw mapNotFoundError(error, modelName, id);
  }
  if (!deleted) {
    throw new NotFoundError(
      `Model "${modelName}" with id ${JSON.stringify(id)} was not found.`
    );
  }
  return void 0;
}
__name(deleteById, "deleteById");
function deleteByIdOperation(modelInfo) {
  return {
    method: "DELETE",
    path: "/:id",
    params: {
      id: { type: modelInfo.pkDataType }
    },
    status: 204,
    handler: deleteById
  };
}
__name(deleteByIdOperation, "deleteByIdOperation");

// src/operations/replace-by-id.js
var import_js_repository11 = require("@e22m4u/js-repository");
async function replaceById(ctx) {
  const modelName = getModelNameFromContext(ctx);
  const repository = getRepositoryFromContext(ctx, modelName);
  const id = ctx.params?.id;
  try {
    return await repository.replaceById(
      id,
      ctx.body,
      getFilterFromContext(ctx)
    );
  } catch (error) {
    throw mapNotFoundError(error, modelName, id);
  }
}
__name(replaceById, "replaceById");
function replaceByIdOperation(modelInfo) {
  return {
    method: "PUT",
    path: "/:id",
    params: {
      id: { type: modelInfo.pkDataType }
    },
    query: {
      filter: {
        type: import_js_repository11.DataType.OBJECT,
        model: FILTER_CLAUSE_MODEL_NAME
      }
    },
    body: modelInfo.name,
    returns: modelInfo.name,
    handler: replaceById
  };
}
__name(replaceByIdOperation, "replaceByIdOperation");

// src/operations/built-in-operations.js
var builtInOperations = {
  find: findOperation,
  findById: findByIdOperation,
  count: countOperation,
  create: createOperation,
  patchById: patchByIdOperation,
  replaceById: replaceByIdOperation,
  deleteById: deleteByIdOperation
};

// src/application.js
var import_js_trie_router_json_schema = require("@e22m4u/js-trie-router-json-schema");

// src/operation-helpers/create-route-hooks.js
function appendHooks(target, value) {
  if (value === void 0) {
    return;
  }
  target.push(...[value].flat());
}
__name(appendHooks, "appendHooks");
function createRouteHooks(options) {
  const {
    removeReadOnly,
    stripHidden,
    preHandlers = [],
    postHandlers = []
  } = options;
  const pre = [];
  if (removeReadOnly) {
    pre.push(removeReadOnly);
  }
  preHandlers.forEach((value) => appendHooks(pre, value));
  const post = [];
  postHandlers.forEach((value) => appendHooks(post, value));
  if (stripHidden) {
    post.push(stripHidden);
  }
  const hooks = {};
  if (pre.length > 0) {
    hooks.preHandler = pre;
  }
  if (post.length > 0) {
    hooks.postHandler = post;
  }
  return hooks;
}
__name(createRouteHooks, "createRouteHooks");

// src/model-meta-registry.js
var import_js_service2 = require("@e22m4u/js-service");
var import_js_repository12 = require("@e22m4u/js-repository");
function normalizePropertyList(modelName, optionName, value) {
  if (value === void 0) {
    return [];
  }
  if (!Array.isArray(value)) {
    throw new import_js_repository12.InvalidArgumentError(
      "Option %v of the model %v must be an Array, but %v was given.",
      optionName,
      modelName,
      value
    );
  }
  const result = [];
  const seen = /* @__PURE__ */ new Set();
  value.forEach((propertyName, index) => {
    if (!propertyName || typeof propertyName !== "string") {
      throw new import_js_repository12.InvalidArgumentError(
        "Element %d of the option %v of the model %v must be a non-empty String, but %v was given.",
        index,
        optionName,
        modelName,
        propertyName
      );
    }
    if (seen.has(propertyName)) {
      throw new import_js_repository12.InvalidArgumentError(
        "Option %v of the model %v has a duplicate property %v.",
        optionName,
        modelName,
        propertyName
      );
    }
    seen.add(propertyName);
    result.push(propertyName);
  });
  return result;
}
__name(normalizePropertyList, "normalizePropertyList");
var ModelMetaRegistry = class extends import_js_service2.Service {
  static {
    __name(this, "ModelMetaRegistry");
  }
  /**
   * Metadata by model name.
   *
   * @type {Map<string, {hidden: string[], readOnly: string[]}>}
   * @private
   */
  _meta = /* @__PURE__ */ new Map();
  /**
   * Save metadata for a model.
   *
   * @param {string} modelName
   * @param {{hidden?: string[], readOnly?: string[]}} meta
   * @returns {this}
   */
  set(modelName, meta = {}) {
    this._meta.set(modelName, {
      hidden: (0, import_js_repository12.cloneDeep)(meta.hidden ?? []),
      readOnly: (0, import_js_repository12.cloneDeep)(meta.readOnly ?? [])
    });
    return this;
  }
  /**
   * Get metadata for a model.
   *
   * @param {string} modelName
   * @returns {{hidden: string[], readOnly: string[]}}
   */
  get(modelName) {
    const meta = this._meta.get(modelName);
    if (!meta) {
      return { hidden: [], readOnly: [] };
    }
    return meta;
  }
  /**
   * Check metadata existence.
   *
   * @param {string} modelName
   * @returns {boolean}
   */
  has(modelName) {
    return this._meta.has(modelName);
  }
};

// src/operation-helpers/process-model-ref-tree.js
var import_js_repository13 = require("@e22m4u/js-repository");
function createRelationRefTree(relDef, relationName, value, metaRegistry) {
  let targetModel = relDef.model;
  if (!targetModel && relDef.polymorphic) {
    const discriminator = relDef.discriminator ?? `${(0, import_js_repository13.singularize)(relationName)}Type`;
    targetModel = value[discriminator];
  }
  if (typeof targetModel !== "string" || !metaRegistry.has(targetModel)) {
    return void 0;
  }
  if (relDef.type === import_js_repository13.RelationType.HAS_MANY || relDef.type === import_js_repository13.RelationType.REFERENCES_MANY) {
    return { type: "array", items: { type: "model", model: targetModel } };
  }
  if (relDef.type === import_js_repository13.RelationType.BELONGS_TO || relDef.type === import_js_repository13.RelationType.HAS_ONE) {
    return { type: "model", model: targetModel };
  }
  return void 0;
}
__name(createRelationRefTree, "createRelationRefTree");
function processModelRefTree(value, tree, metaKey, ctx) {
  if (tree.type === "array") {
    if (!Array.isArray(value)) {
      return value;
    }
    return value.map(
      (item) => processModelRefTree(item, tree.items, metaKey, ctx)
    );
  }
  if (tree.type === "object") {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      return value;
    }
    for (const [propName, childTree] of Object.entries(tree.properties)) {
      if (Object.prototype.hasOwnProperty.call(value, propName)) {
        value[propName] = processModelRefTree(
          value[propName],
          childTree,
          metaKey,
          ctx
        );
      }
    }
    return value;
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return value;
  }
  const metaRegistry = ctx.container.get(ModelMetaRegistry);
  const utils = ctx.container.get(import_js_repository13.ModelDefinitionUtils);
  const relationsDef = utils.getRelationsDefinitionInBaseModelHierarchy(
    tree.model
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
      metaRegistry
    );
    if (relationTree) {
      relationTrees.push([relName, relationTree]);
    }
  }
  const propertyNames = metaRegistry.get(tree.model)[metaKey];
  if (Array.isArray(propertyNames)) {
    propertyNames.forEach((propertyName) => {
      delete value[propertyName];
    });
  }
  const propsDef = utils.getPropertiesDefinitionInBaseModelHierarchy(
    tree.model
  );
  for (const [propName, propDef] of Object.entries(propsDef)) {
    if (!Object.prototype.hasOwnProperty.call(value, propName)) {
      continue;
    }
    if (!isPlainObject(propDef)) {
      continue;
    }
    if (propDef.model !== void 0) {
      value[propName] = processModelRefTree(
        value[propName],
        { type: "model", model: propDef.model },
        metaKey,
        ctx
      );
    } else if (propDef.itemModel !== void 0) {
      value[propName] = processModelRefTree(
        value[propName],
        { type: "array", items: { type: "model", model: propDef.itemModel } },
        metaKey,
        ctx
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
      ctx
    );
  }
  return value;
}
__name(processModelRefTree, "processModelRefTree");

// src/operation-helpers/create-strip-hidden-hook.js
function createStripHiddenHook(returnsTree) {
  if (!returnsTree) {
    return void 0;
  }
  return /* @__PURE__ */ __name(function stripHidden(ctx, data) {
    if (data === void 0) {
      return data;
    }
    return processModelRefTree(data, returnsTree, "hidden", ctx);
  }, "stripHidden");
}
__name(createStripHiddenHook, "createStripHiddenHook");

// src/operation-helpers/extract-path-param-names.js
var import_js_repository14 = require("@e22m4u/js-repository");
function extractPathParamNames(path2, declarationLabel) {
  const names = [];
  for (const segment of path2.split("/")) {
    if (!segment.startsWith(":")) {
      continue;
    }
    const name = segment.slice(1);
    if (!name || !/^[A-Za-z0-9_]+$/.test(name)) {
      throw new import_js_repository14.InvalidArgumentError(
        "%v has an invalid path parameter %v.",
        declarationLabel,
        segment
      );
    }
    names.push(name);
  }
  return names;
}
__name(extractPathParamNames, "extractPathParamNames");

// src/operation-helpers/wrap-handler-with-status.js
function wrapHandlerWithStatus(handler, status) {
  if (status === void 0) {
    return handler;
  }
  return async (ctx) => {
    const data = await handler(ctx);
    ctx.response.statusCode = status;
    if (status === 204 || data == null) {
      if (!ctx.response.writableEnded) {
        ctx.response.end();
      }
      return void 0;
    }
    return data;
  };
}
__name(wrapHandlerWithStatus, "wrapHandlerWithStatus");

// src/operation-helpers/create-route-json-schema.js
function createRouteJsonSchema(schemas) {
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
  return Object.keys(jsonSchema).length > 0 ? jsonSchema : void 0;
}
__name(createRouteJsonSchema, "createRouteJsonSchema");

// src/operation-helpers/compile-operation-schemas.js
function mapScalarTypeToSchema(generator, dataType) {
  return generator.genSchemaFromProperties({ value: dataType }).properties.value;
}
__name(mapScalarTypeToSchema, "mapScalarTypeToSchema");
function compileRootSchema(declaration, context, generator, resolveReference) {
  if (declaration === void 0) {
    return void 0;
  }
  if (typeof declaration === "string") {
    const resolved = resolveReference(declaration, context);
    if (resolved) {
      return { $ref: resolved.refName };
    }
    return mapScalarTypeToSchema(generator, declaration);
  }
  if (Array.isArray(declaration)) {
    return {
      type: "array",
      items: compileRootSchema(
        declaration[0],
        context,
        generator,
        resolveReference
      )
    };
  }
  return generator.genSchemaFromProperties(declaration, {
    refFactory: /* @__PURE__ */ __name((reference) => {
      const resolved = resolveReference(reference, context);
      return { $ref: resolved ? resolved.refName : reference };
    }, "refFactory")
  });
}
__name(compileRootSchema, "compileRootSchema");
function compilePropertyMapSchema(propertyMap, context, generator, resolveReference, requiredProperties = void 0) {
  const options = {
    refFactory: /* @__PURE__ */ __name((reference) => {
      const resolved = resolveReference(reference, context);
      return { $ref: resolved ? resolved.refName : reference };
    }, "refFactory")
  };
  if (requiredProperties !== void 0) {
    options.requiredProperties = requiredProperties;
  }
  return generator.genSchemaFromProperties(propertyMap, options);
}
__name(compilePropertyMapSchema, "compilePropertyMapSchema");
function compileOperationSchemas(operationDef, pathParamNames, generator, resolveReference) {
  const result = {
    paramsSchema: void 0,
    querySchema: void 0,
    bodySchema: void 0,
    returnsSchema: void 0,
    bodyTree: void 0,
    queryTree: void 0,
    returnsTree: void 0
  };
  if (operationDef.params !== void 0) {
    result.paramsSchema = compilePropertyMapSchema(
      operationDef.params,
      "params",
      generator,
      resolveReference,
      pathParamNames
    );
  }
  if (operationDef.query !== void 0) {
    result.querySchema = compilePropertyMapSchema(
      operationDef.query,
      "query",
      generator,
      resolveReference
    );
  }
  if (operationDef.body !== void 0) {
    result.bodySchema = compileRootSchema(
      operationDef.body,
      "body",
      generator,
      resolveReference
    );
  }
  if (operationDef.returns !== void 0) {
    result.returnsSchema = compileRootSchema(
      operationDef.returns,
      "returns",
      generator,
      resolveReference
    );
  }
  if (operationDef.query !== void 0) {
    result.queryTree = compilePropertyRefTree(
      operationDef.query,
      "query",
      resolveReference
    );
  }
  if (operationDef.body !== void 0) {
    result.bodyTree = compileRootRefTree(
      operationDef.body,
      "body",
      resolveReference
    );
  }
  if (operationDef.returns !== void 0) {
    result.returnsTree = compileRootRefTree(
      operationDef.returns,
      "returns",
      resolveReference
    );
  }
  return result;
}
__name(compileOperationSchemas, "compileOperationSchemas");
function compilePropertyRefTree(propertyMap, context, resolveReference) {
  const properties = {};
  for (const [propName, propDef] of Object.entries(propertyMap)) {
    if (!isPlainObject(propDef)) {
      continue;
    }
    if (propDef.model !== void 0) {
      const resolved = resolveReference(propDef.model, context);
      if (resolved) {
        properties[propName] = { type: "model", model: resolved.model };
      }
    } else if (propDef.itemModel !== void 0) {
      const resolved = resolveReference(propDef.itemModel, context);
      if (resolved) {
        properties[propName] = {
          type: "array",
          items: { type: "model", model: resolved.model }
        };
      }
    }
  }
  if (Object.keys(properties).length === 0) {
    return void 0;
  }
  return { type: "object", properties };
}
__name(compilePropertyRefTree, "compilePropertyRefTree");
function compileRootRefTree(declaration, context, resolveReference) {
  if (declaration === void 0) {
    return void 0;
  }
  if (typeof declaration === "string") {
    const resolved = resolveReference(declaration, context);
    if (resolved) {
      return { type: "model", model: resolved.model };
    }
    return void 0;
  }
  if (Array.isArray(declaration)) {
    const itemTree = compileRootRefTree(
      declaration[0],
      context,
      resolveReference
    );
    if (!itemTree) {
      return void 0;
    }
    return { type: "array", items: itemTree };
  }
  return compilePropertyRefTree(declaration, context, resolveReference);
}
__name(compileRootRefTree, "compileRootRefTree");

// src/operation-helpers/validate-route-declaration.js
var import_js_repository20 = require("@e22m4u/js-repository");

// src/operation-helpers/validate-property-map.js
var import_js_repository15 = require("@e22m4u/js-repository");
function validatePropertyMap(propertyMap, groupName, declarationLabel, container) {
  const validator = container ? container.get(import_js_repository15.PropertiesDefinitionValidator) : void 0;
  const storageKeys = ["primaryKey", "columnName", "columnType", "unique"];
  for (const [propertyName, propertyDef] of Object.entries(propertyMap)) {
    if (propertyDef && typeof propertyDef === "object") {
      storageKeys.forEach((storageKey) => {
        if (storageKey in propertyDef) {
          throw new import_js_repository15.InvalidArgumentError(
            "Option %v of the property %v in the %v must not be provided in %v.",
            storageKey,
            propertyName,
            declarationLabel,
            groupName
          );
        }
      });
    }
    if (validator && typeof validator._validateProperty === "function") {
      validator._validateProperty(declarationLabel, propertyName, propertyDef);
    }
    if (groupName === "params") {
      const propertyType = typeof propertyDef === "string" ? propertyDef : propertyDef?.type;
      if (propertyType === "object" || propertyDef?.model || propertyDef?.itemModel || propertyDef?.itemType === "object") {
        throw new import_js_repository15.InvalidArgumentError(
          'Property %v of the %v in "params" must have a scalar type or an array of scalar types.',
          propertyName,
          declarationLabel
        );
      }
    }
  }
}
__name(validatePropertyMap, "validatePropertyMap");

// src/utils/validate-path-option.js
var import_js_repository16 = require("@e22m4u/js-repository");
function validatePathOption(value, optionName) {
  if (!value || typeof value !== "string") {
    throw new import_js_repository16.InvalidArgumentError(
      "Option %v must be a non-empty String, but %v was given.",
      optionName,
      value
    );
  }
  if (!value.startsWith("/")) {
    throw new import_js_repository16.InvalidArgumentError(
      'Option %v must start with "/", but %v was given.',
      optionName,
      value
    );
  }
  if (value.length > 1 && value.endsWith("/")) {
    throw new import_js_repository16.InvalidArgumentError(
      'Option %v must not have a trailing "/", but %v was given.',
      optionName,
      value
    );
  }
  if (value.includes("?") || value.includes("#")) {
    throw new import_js_repository16.InvalidArgumentError(
      "Option %v must be a path without query or hash, but %v was given.",
      optionName,
      value
    );
  }
}
__name(validatePathOption, "validatePathOption");

// src/utils/validate-hooks-option.js
var import_js_repository17 = require("@e22m4u/js-repository");
function validateHooksOption(value, optionName, declarationLabel) {
  if (value === void 0) {
    return;
  }
  if (typeof value === "function") {
    return;
  }
  if (!Array.isArray(value)) {
    throw new import_js_repository17.InvalidArgumentError(
      "Option %v of the %v must be a Function or an Array, but %v was given.",
      optionName,
      declarationLabel,
      value
    );
  }
  value.forEach((hook, index) => {
    if (typeof hook !== "function") {
      throw new import_js_repository17.InvalidArgumentError(
        "Element %d of the option %v of the %v must be a Function, but %v was given.",
        index,
        optionName,
        declarationLabel,
        hook
      );
    }
  });
}
__name(validateHooksOption, "validateHooksOption");

// src/operation-helpers/validate-root-declaration.js
var import_js_repository18 = require("@e22m4u/js-repository");
function validateRootDeclaration(value, optionName, declarationLabel) {
  if (value === void 0) {
    return;
  }
  if (typeof value === "string") {
    if (!value) {
      throw new import_js_repository18.InvalidArgumentError(
        "Option %v of the %v must be a non-empty String, an Object or an Array, but %v was given.",
        optionName,
        declarationLabel,
        value
      );
    }
    return;
  }
  if (isPlainObject(value)) {
    return;
  }
  if (Array.isArray(value) && value.length === 1) {
    const item = value[0];
    if (typeof item === "string" && item || isPlainObject(item)) {
      return;
    }
  }
  throw new import_js_repository18.InvalidArgumentError(
    "Option %v of the %v must be a non-empty String, an Object or an Array with a single item, but %v was given.",
    optionName,
    declarationLabel,
    value
  );
}
__name(validateRootDeclaration, "validateRootDeclaration");

// src/utils/validate-openapi-option.js
var import_js_repository19 = require("@e22m4u/js-repository");
function validateOpenApiOption(value, optionName, declarationLabel) {
  if (value === void 0 || typeof value === "boolean") {
    return;
  }
  if (!isPlainObject(value)) {
    throw new import_js_repository19.InvalidArgumentError(
      "Option %v of the %v must be a Boolean or an Object, but %v was given.",
      optionName,
      declarationLabel,
      value
    );
  }
}
__name(validateOpenApiOption, "validateOpenApiOption");

// src/operation-helpers/operation-declaration-constants.js
var OPERATION_HTTP_METHODS = [
  "GET",
  "HEAD",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
  "OPTIONS",
  "TRACE"
];
var OPERATION_OPTION_NAMES = [
  "method",
  "path",
  "status",
  "params",
  "query",
  "body",
  "returns",
  "openApi",
  "preHandler",
  "postHandler",
  "handler"
];

// src/operation-helpers/validate-route-declaration.js
var ROUTE_OPTION_NAMES = [
  "method",
  "path",
  "params",
  "query",
  "body",
  "openApi",
  "preHandler",
  "postHandler",
  "handler"
];
function validateRouteDeclaration(routeDefinition, container = void 0) {
  if (!isPlainObject(routeDefinition)) {
    throw new import_js_repository20.InvalidArgumentError(
      "Route definition must be an Object, but %v was given.",
      routeDefinition
    );
  }
  for (const optionName of Object.keys(routeDefinition)) {
    if (!ROUTE_OPTION_NAMES.includes(optionName)) {
      throw new import_js_repository20.InvalidArgumentError(
        "Option %v is not supported in the route definition.",
        optionName
      );
    }
  }
  const { method, path: path2 } = routeDefinition;
  if (!method || typeof method !== "string") {
    throw new import_js_repository20.InvalidArgumentError(
      'Route requires the option "method" to be a non-empty String, but %v was given.',
      method
    );
  }
  if (!OPERATION_HTTP_METHODS.includes(method.toUpperCase())) {
    throw new import_js_repository20.InvalidArgumentError(
      'Option "method" of the route must be one of HTTP methods: %l, but %v was given.',
      OPERATION_HTTP_METHODS,
      method
    );
  }
  if (path2 === void 0) {
    throw new import_js_repository20.InvalidArgumentError('Route requires the option "path".');
  }
  validatePathOption(path2, "path");
  const routeLabel = `${method.toUpperCase()} ${path2}`;
  const declarationLabel = `route ${routeLabel}`;
  if (typeof routeDefinition.handler !== "function") {
    throw new import_js_repository20.InvalidArgumentError(
      'Route %v requires the option "handler" to be a Function, but %v was given.',
      routeLabel,
      routeDefinition.handler
    );
  }
  validateHooksOption(
    routeDefinition.preHandler,
    "preHandler",
    declarationLabel
  );
  validateHooksOption(
    routeDefinition.postHandler,
    "postHandler",
    declarationLabel
  );
  validateOpenApiOption(routeDefinition.openApi, "openApi", declarationLabel);
  if (routeDefinition.params !== void 0 && !isPlainObject(routeDefinition.params)) {
    throw new import_js_repository20.InvalidArgumentError(
      'Option "params" of the route %v must be an Object, but %v was given.',
      routeLabel,
      routeDefinition.params
    );
  }
  if (routeDefinition.query !== void 0 && !isPlainObject(routeDefinition.query)) {
    throw new import_js_repository20.InvalidArgumentError(
      'Option "query" of the route %v must be an Object, but %v was given.',
      routeLabel,
      routeDefinition.query
    );
  }
  if (routeDefinition.params !== void 0) {
    validatePropertyMap(
      routeDefinition.params,
      "params",
      declarationLabel,
      container
    );
  }
  if (routeDefinition.query !== void 0) {
    validatePropertyMap(
      routeDefinition.query,
      "query",
      declarationLabel,
      container
    );
  }
  if (isPlainObject(routeDefinition.body)) {
    validatePropertyMap(
      routeDefinition.body,
      "body",
      declarationLabel,
      container
    );
  }
  validateRootDeclaration(routeDefinition.body, "body", declarationLabel);
  const pathParamNames = extractPathParamNames(path2, declarationLabel);
  const paramsDef = routeDefinition.params || {};
  pathParamNames.forEach((paramName) => {
    if (!Object.prototype.hasOwnProperty.call(paramsDef, paramName)) {
      throw new import_js_repository20.InvalidArgumentError(
        'Route %v has a path parameter %v that is not declared in "params".',
        routeLabel,
        paramName
      );
    }
  });
}
__name(validateRouteDeclaration, "validateRouteDeclaration");

// src/utils/validate-static-route-declaration.js
var import_js_repository21 = require("@e22m4u/js-repository");
var STATIC_ROUTE_OPTION_NAMES = ["urlPath", "fsPath"];
function validateStaticRouteDeclaration(staticRouteDefinition) {
  if (!isPlainObject(staticRouteDefinition)) {
    return;
  }
  for (const optionName of Object.keys(staticRouteDefinition)) {
    if (!STATIC_ROUTE_OPTION_NAMES.includes(optionName)) {
      throw new import_js_repository21.InvalidArgumentError(
        "Option %v is not supported in the static route definition.",
        optionName
      );
    }
  }
}
__name(validateStaticRouteDeclaration, "validateStaticRouteDeclaration");

// src/operation-helpers/create-remove-read-only-hook.js
function createRemoveReadOnlyHook(bodyTree, queryTree) {
  if (!bodyTree && !queryTree) {
    return void 0;
  }
  return /* @__PURE__ */ __name(function removeReadOnly(ctx) {
    if (bodyTree && ctx.body != null) {
      ctx.body = processModelRefTree(ctx.body, bodyTree, "readOnly", ctx);
    }
    if (queryTree && ctx.query != null) {
      ctx.query = processModelRefTree(ctx.query, queryTree, "readOnly", ctx);
    }
  }, "removeReadOnly");
}
__name(createRemoveReadOnlyHook, "createRemoveReadOnlyHook");

// src/application-helpers/normalize-resource-definition.js
var import_js_repository25 = require("@e22m4u/js-repository");

// src/utils/pluralize.js
var singularExceptions = [
  /access$/i,
  /address$/i,
  /alias$/i,
  /bonus$/i,
  /boss$/i,
  /bus$/i,
  /business$/i,
  /canvas$/i,
  /class$/i,
  /cross$/i,
  /dress$/i,
  /focus$/i,
  /gas$/i,
  /glass$/i,
  /kiss$/i,
  /lens$/i,
  /loss$/i,
  /pass$/i,
  /plus$/i,
  /process$/i,
  /status$/i,
  /success$/i,
  /virus$/i
];
function pluralize(input) {
  if (!input || typeof input !== "string") {
    return input;
  }
  if (/s$/i.test(input) && !singularExceptions.some((re) => re.test(input))) {
    return input;
  }
  const lastChar = input.slice(-1);
  const isLastCharUpper = lastChar === lastChar.toUpperCase() && lastChar !== lastChar.toLowerCase();
  if (/(s|x|z|ch|sh)$/i.test(input)) {
    return input + (isLastCharUpper ? "ES" : "es");
  }
  if (/[^aeiou]y$/i.test(input)) {
    return input.slice(0, -1) + (isLastCharUpper ? "IES" : "ies");
  }
  return input + (isLastCharUpper ? "S" : "s");
}
__name(pluralize, "pluralize");

// src/operation-helpers/validate-operation-declaration.js
var import_js_repository23 = require("@e22m4u/js-repository");

// src/operation-helpers/validate-operation-optional-options.js
var import_js_repository22 = require("@e22m4u/js-repository");
function validateOperationOptionalOptions(operationDef, operationName, declarationLabel, container) {
  if (operationDef.status !== void 0) {
    if (!Number.isInteger(operationDef.status) || operationDef.status < 200 || operationDef.status > 299) {
      throw new import_js_repository22.InvalidArgumentError(
        'Option "status" of the %v must be an Integer from 200 to 299, but %v was given.',
        declarationLabel,
        operationDef.status
      );
    }
    if (operationDef.status === 204 && operationDef.returns !== void 0) {
      throw new import_js_repository22.InvalidArgumentError(
        'Operation %v with status 204 must not have "returns".',
        operationName
      );
    }
  }
  validateHooksOption(operationDef.preHandler, "preHandler", declarationLabel);
  validateHooksOption(
    operationDef.postHandler,
    "postHandler",
    declarationLabel
  );
  if (operationDef.params !== void 0 && !isPlainObject(operationDef.params)) {
    throw new import_js_repository22.InvalidArgumentError(
      'Option "params" of the %v must be an Object, but %v was given.',
      declarationLabel,
      operationDef.params
    );
  }
  if (operationDef.query !== void 0 && !isPlainObject(operationDef.query)) {
    throw new import_js_repository22.InvalidArgumentError(
      'Option "query" of the %v must be an Object, but %v was given.',
      declarationLabel,
      operationDef.query
    );
  }
  if (operationDef.params !== void 0) {
    validatePropertyMap(
      operationDef.params,
      "params",
      declarationLabel,
      container
    );
  }
  if (operationDef.query !== void 0) {
    validatePropertyMap(
      operationDef.query,
      "query",
      declarationLabel,
      container
    );
  }
  if (isPlainObject(operationDef.body)) {
    validatePropertyMap(operationDef.body, "body", declarationLabel, container);
  }
  if (isPlainObject(operationDef.returns)) {
    validatePropertyMap(
      operationDef.returns,
      "returns",
      declarationLabel,
      container
    );
  }
  validateRootDeclaration(operationDef.body, "body", declarationLabel);
  validateRootDeclaration(operationDef.returns, "returns", declarationLabel);
  validateOpenApiOption(operationDef.openApi, "openApi", declarationLabel);
}
__name(validateOperationOptionalOptions, "validateOperationOptionalOptions");

// src/operation-helpers/validate-operation-declaration.js
function validateOperationDeclaration(operationName, operationDef, container = void 0) {
  if (!operationName || typeof operationName !== "string") {
    throw new import_js_repository23.InvalidArgumentError(
      "Operation name must be a non-empty String, but %v was given.",
      operationName
    );
  }
  if (!isPlainObject(operationDef)) {
    throw new import_js_repository23.InvalidArgumentError(
      "Operation %v must be an Object, but %v was given.",
      operationName,
      operationDef
    );
  }
  for (const optionName of Object.keys(operationDef)) {
    if (!OPERATION_OPTION_NAMES.includes(optionName)) {
      throw new import_js_repository23.InvalidArgumentError(
        "Option %v is not supported in the operation %v.",
        optionName,
        operationName
      );
    }
  }
  const declarationLabel = `operation ${operationName}`;
  const { method, path: path2 } = operationDef;
  if (!method || typeof method !== "string") {
    throw new import_js_repository23.InvalidArgumentError(
      'Operation %v requires the option "method" to be a non-empty String, but %v was given.',
      operationName,
      method
    );
  }
  if (!OPERATION_HTTP_METHODS.includes(method.toUpperCase())) {
    throw new import_js_repository23.InvalidArgumentError(
      'Option "method" of the operation %v must be one of HTTP methods: %l, but %v was given.',
      operationName,
      OPERATION_HTTP_METHODS,
      method
    );
  }
  if (path2 === void 0) {
    throw new import_js_repository23.InvalidArgumentError(
      'Operation %v requires the option "path".',
      operationName
    );
  }
  validatePathOption(path2, "path");
  if (typeof operationDef.handler !== "function") {
    throw new import_js_repository23.InvalidArgumentError(
      'Operation %v requires the option "handler" to be a Function, but %v was given.',
      operationName,
      operationDef.handler
    );
  }
  validateOperationOptionalOptions(
    operationDef,
    operationName,
    declarationLabel,
    container
  );
  const pathParamNames = extractPathParamNames(path2, declarationLabel);
  const paramsDef = operationDef.params || {};
  pathParamNames.forEach((paramName) => {
    if (!Object.prototype.hasOwnProperty.call(paramsDef, paramName)) {
      throw new import_js_repository23.InvalidArgumentError(
        'Operation %v has a path parameter %v that is not declared in "params".',
        operationName,
        paramName
      );
    }
  });
}
__name(validateOperationDeclaration, "validateOperationDeclaration");

// src/operation-helpers/validate-operation-override-declaration.js
var import_js_repository24 = require("@e22m4u/js-repository");
function validateOperationOverrideDeclaration(operationName, overrideDef, container = void 0) {
  if (!operationName || typeof operationName !== "string") {
    throw new import_js_repository24.InvalidArgumentError(
      "Operation name must be a non-empty String, but %v was given.",
      operationName
    );
  }
  if (!isPlainObject(overrideDef)) {
    throw new import_js_repository24.InvalidArgumentError(
      "Override of the operation %v must be an Object, but %v was given.",
      operationName,
      overrideDef
    );
  }
  for (const optionName of Object.keys(overrideDef)) {
    if (!OPERATION_OPTION_NAMES.includes(optionName)) {
      throw new import_js_repository24.InvalidArgumentError(
        "Option %v is not supported in the override of the operation %v.",
        optionName,
        operationName
      );
    }
  }
  const declarationLabel = `operation ${operationName}`;
  const { method, path: path2, handler } = overrideDef;
  if (method !== void 0) {
    if (!method || typeof method !== "string") {
      throw new import_js_repository24.InvalidArgumentError(
        'Operation %v requires the option "method" to be a non-empty String, but %v was given.',
        operationName,
        method
      );
    }
    if (!OPERATION_HTTP_METHODS.includes(method.toUpperCase())) {
      throw new import_js_repository24.InvalidArgumentError(
        'Option "method" of the operation %v must be one of HTTP methods: %l, but %v was given.',
        operationName,
        OPERATION_HTTP_METHODS,
        method
      );
    }
  }
  if (path2 !== void 0) {
    validatePathOption(path2, "path");
  }
  if (handler !== void 0 && typeof handler !== "function") {
    throw new import_js_repository24.InvalidArgumentError(
      'Option "handler" of the operation %v must be a Function, but %v was given.',
      operationName,
      handler
    );
  }
  validateOperationOptionalOptions(
    overrideDef,
    operationName,
    declarationLabel,
    container
  );
}
__name(validateOperationOverrideDeclaration, "validateOperationOverrideDeclaration");

// src/application-helpers/normalize-resource-definition.js
var RESOURCE_OPTION_NAMES = [
  "model",
  "path",
  "expose",
  "operations",
  "overrides",
  "preHandler",
  "postHandler"
];
function normalizeResourceDefinition(resourceDefinition, resourceRegistry, container) {
  if (!isPlainObject(resourceDefinition)) {
    throw new import_js_repository25.InvalidArgumentError(
      "Resource definition must be an Object, but %v was given.",
      resourceDefinition
    );
  }
  for (const optionName of Object.keys(resourceDefinition)) {
    if (!RESOURCE_OPTION_NAMES.includes(optionName)) {
      throw new import_js_repository25.InvalidArgumentError(
        "Option %v is not supported in the resource definition.",
        optionName
      );
    }
  }
  const {
    model: modelDef,
    path: pathDef,
    expose,
    operations: opsDef,
    overrides: overridesDef,
    preHandler,
    postHandler
  } = resourceDefinition;
  let modelName;
  if (modelDef !== void 0) {
    if (typeof modelDef !== "string" || !modelDef) {
      throw new import_js_repository25.InvalidArgumentError(
        'Option "model" of the resource must be a non-empty String, but %v was given.',
        modelDef
      );
    }
    if (resourceRegistry.hasModelResource(modelDef)) {
      throw new import_js_repository25.InvalidArgumentError(
        "Resource for the model %v is already defined.",
        modelDef
      );
    }
    modelName = modelDef;
  }
  let resourcePath = pathDef;
  if (resourcePath === void 0) {
    if (modelName === void 0) {
      throw new import_js_repository25.InvalidArgumentError(
        'Resource without "model" requires the option "path".'
      );
    }
    resourcePath = `/${pluralize(modelName)}`;
  }
  validatePathOption(resourcePath, "path");
  validateHooksOption(preHandler, "preHandler", "resource");
  validateHooksOption(postHandler, "postHandler", "resource");
  if (opsDef !== void 0 && !isPlainObject(opsDef)) {
    throw new import_js_repository25.InvalidArgumentError(
      'Option "operations" of the resource must be an Object, but %v was given.',
      opsDef
    );
  }
  if (overridesDef !== void 0 && !isPlainObject(overridesDef)) {
    throw new import_js_repository25.InvalidArgumentError(
      'Option "overrides" of the resource must be an Object, but %v was given.',
      overridesDef
    );
  }
  if (modelName === void 0) {
    if (opsDef === void 0) {
      throw new import_js_repository25.InvalidArgumentError(
        'Resource without "model" requires the option "operations".'
      );
    }
    if (Object.keys(opsDef).length === 0) {
      throw new import_js_repository25.InvalidArgumentError(
        'Option "operations" of the resource without "model" must not be empty.'
      );
    }
  }
  if (opsDef) {
    for (const [operationName, operationDef] of Object.entries(opsDef)) {
      validateOperationDeclaration(operationName, operationDef, container);
    }
  }
  const allowedOperationNames = /* @__PURE__ */ new Set();
  if (modelName !== void 0) {
    Object.keys(builtInOperations).forEach((name) => {
      allowedOperationNames.add(name);
    });
  }
  if (opsDef) {
    Object.keys(opsDef).forEach((name) => {
      allowedOperationNames.add(name);
    });
  }
  if (overridesDef) {
    for (const [operationName, overrideDef] of Object.entries(overridesDef)) {
      if (!allowedOperationNames.has(operationName)) {
        throw new import_js_repository25.InvalidArgumentError(
          "Resource overrides an unknown operation %v.",
          operationName
        );
      }
      validateOperationOverrideDeclaration(
        operationName,
        overrideDef,
        container
      );
    }
  }
  if (expose !== void 0) {
    if (!Array.isArray(expose)) {
      throw new import_js_repository25.InvalidArgumentError(
        'Option "expose" of the resource must be an Array, but %v was given.',
        expose
      );
    }
    expose.forEach((name, index) => {
      if (!name || typeof name !== "string") {
        throw new import_js_repository25.InvalidArgumentError(
          'Element %d of the option "expose" must be a non-empty String, but %v was given.',
          index,
          name
        );
      }
      if (!allowedOperationNames.has(name)) {
        throw new import_js_repository25.InvalidArgumentError(
          "Resource exposes an unknown operation %v.",
          name
        );
      }
    });
  }
  const resourceDef = { path: resourcePath };
  if (modelName !== void 0) {
    resourceDef.model = modelName;
  }
  if (expose !== void 0) {
    resourceDef.expose = (0, import_js_repository25.cloneDeep)(expose);
  }
  if (opsDef !== void 0) {
    resourceDef.operations = (0, import_js_repository25.cloneDeep)(opsDef);
  }
  if (overridesDef !== void 0) {
    resourceDef.overrides = (0, import_js_repository25.cloneDeep)(overridesDef);
  }
  if (preHandler !== void 0) {
    resourceDef.preHandler = (0, import_js_repository25.cloneDeep)(preHandler);
  }
  if (postHandler !== void 0) {
    resourceDef.postHandler = (0, import_js_repository25.cloneDeep)(postHandler);
  }
  return resourceDef;
}
__name(normalizeResourceDefinition, "normalizeResourceDefinition");

// src/application-hook-registry.js
var import_js_service3 = require("@e22m4u/js-service");
var import_js_repository26 = require("@e22m4u/js-repository");
var ApplicationHookType = {
  AFTER_BUILD: "afterBuild"
};
var APPLICATION_HOOK_TYPES = Object.values(ApplicationHookType);
var ApplicationHookRegistry = class extends import_js_service3.Service {
  static {
    __name(this, "ApplicationHookRegistry");
  }
  /**
   * Hooks.
   *
   * @type {Map<string, Function[]>}
   * @private
   */
  _hooks = /* @__PURE__ */ new Map();
  /**
   * Add hook.
   *
   * @param {string} type
   * @param {Function} hook
   * @returns {this}
   */
  addHook(type, hook) {
    this._assertSupportedType(type);
    if (!hook || typeof hook !== "function") {
      throw new import_js_repository26.InvalidArgumentError(
        "Application hook %v must be a Function, but %v was given.",
        type,
        hook
      );
    }
    const hooks = this._hooks.get(type) || [];
    hooks.push(hook);
    this._hooks.set(type, hooks);
    return this;
  }
  /**
   * Has hook.
   *
   * @param {string} type
   * @param {Function} hook
   * @returns {boolean}
   */
  hasHook(type, hook) {
    this._assertSupportedType(type);
    if (!hook || typeof hook !== "function") {
      throw new import_js_repository26.InvalidArgumentError(
        "Application hook %v must be a Function, but %v was given.",
        type,
        hook
      );
    }
    const hooks = this._hooks.get(type) || [];
    return hooks.indexOf(hook) > -1;
  }
  /**
   * Get hooks.
   *
   * @param {string} type
   * @returns {Function[]}
   */
  getHooks(type) {
    this._assertSupportedType(type);
    return this._hooks.get(type) || [];
  }
  /**
   * Invoke hooks sequentially.
   *
   * @param {string} type
   * @param {...*} args
   * @returns {Promise<void>}
   */
  async invokeHooks(type, ...args) {
    const hooks = this.getHooks(type).slice();
    for (const hook of hooks) {
      await hook(...args);
    }
  }
  /**
   * Assert that the hook type is supported.
   *
   * @param {*} type
   * @private
   */
  _assertSupportedType(type) {
    if (!type || typeof type !== "string") {
      throw new import_js_repository26.InvalidArgumentError(
        "Hook type is required, but %v was given.",
        type
      );
    }
    if (!APPLICATION_HOOK_TYPES.includes(type)) {
      throw new import_js_repository26.InvalidArgumentError("Hook type %v is not supported.", type);
    }
  }
};

// src/application-helpers/normalize-option-helpers.js
var import_js_repository27 = require("@e22m4u/js-repository");

// src/utils/apply-base-path.js
function normalizePath(path2) {
  if (!path2) {
    return "/";
  }
  const normalized = path2.replace(/\/+/g, "/");
  if (normalized.length > 1 && normalized.endsWith("/")) {
    return normalized.slice(0, -1);
  }
  return normalized.startsWith("/") ? normalized : `/${normalized}`;
}
__name(normalizePath, "normalizePath");
function joinPaths(...parts) {
  const joined = parts.filter((part) => part != null && part !== "").join("/");
  return normalizePath(joined);
}
__name(joinPaths, "joinPaths");
function applyBasePath(basePath, path2) {
  if (!basePath) {
    return normalizePath(path2);
  }
  return joinPaths(basePath, path2);
}
__name(applyBasePath, "applyBasePath");

// src/application-helpers/normalize-option-helpers.js
var DEFAULT_REQUEST_BODY_BYTES_LIMIT = 512 * 1024;
var DEFAULT_IGNORED_MEDIA_TYPES = [
  "application/octet-stream",
  "multipart/form-data"
];
function normalizeBasePathOption(value) {
  if (value === void 0) {
    return "";
  }
  if (typeof value !== "string") {
    throw new import_js_repository27.InvalidArgumentError(
      'Option "basePath" must be a String, but %v was given.',
      value
    );
  }
  if (!value || value === "/") {
    return "";
  }
  if (!value.startsWith("/")) {
    throw new import_js_repository27.InvalidArgumentError(
      'Option "basePath" must start with "/", but %v was given.',
      value
    );
  }
  if (value.includes("?") || value.includes("#")) {
    throw new import_js_repository27.InvalidArgumentError(
      'Option "basePath" must be a path without query or hash, but %v was given.',
      value
    );
  }
  const normalized = normalizePath(value);
  return normalized === "/" ? "" : normalized;
}
__name(normalizeBasePathOption, "normalizeBasePathOption");
function normalizeOpenApiOption(value) {
  if (value === void 0 || value === false) {
    return { enabled: false, path: "/openapi.json", document: void 0 };
  }
  if (value === true) {
    return { enabled: true, path: "/openapi.json", document: void 0 };
  }
  if (!isPlainObject(value)) {
    throw new import_js_repository27.InvalidArgumentError(
      'Option "openApi" must be a Boolean or an Object, but %v was given.',
      value
    );
  }
  const { path: rawDocPath, ...rawDocument } = value;
  const docPath = rawDocPath === void 0 ? "/openapi.json" : rawDocPath;
  validatePathOption(docPath, "openApi.path");
  if (value.info !== void 0 && !isPlainObject(value.info)) {
    throw new import_js_repository27.InvalidArgumentError(
      'Option "openApi.info" must be an Object, but %v was given.',
      value.info
    );
  }
  const document = Object.fromEntries(
    Object.entries(rawDocument).filter(
      ([, fieldValue]) => fieldValue !== void 0
    )
  );
  const hasDocumentFields = Object.keys(document).length > 0;
  return {
    enabled: true,
    path: docPath,
    document: hasDocumentFields ? (0, import_js_repository27.cloneDeep)(document) : void 0
  };
}
__name(normalizeOpenApiOption, "normalizeOpenApiOption");
function normalizeCorsOption(value) {
  if (value === void 0 || value === false) {
    return { enabled: false, options: void 0 };
  }
  if (value === true) {
    return { enabled: true, options: { origin: true } };
  }
  if (!isPlainObject(value)) {
    throw new import_js_repository27.InvalidArgumentError(
      'Option "cors" must be a Boolean or an Object, but %v was given.',
      value
    );
  }
  return { enabled: true, options: value };
}
__name(normalizeCorsOption, "normalizeCorsOption");
function normalizeHooksOption(value, optionName) {
  if (value === void 0) {
    return [];
  }
  if (typeof value === "function") {
    return [value];
  }
  if (!Array.isArray(value)) {
    throw new import_js_repository27.InvalidArgumentError(
      "Option %v must be a Function or an Array of Functions, but %v was given.",
      optionName,
      value
    );
  }
  value.forEach((hook, index) => {
    if (typeof hook !== "function") {
      throw new import_js_repository27.InvalidArgumentError(
        "Element %d of the option %v must be a Function, but %v was given.",
        index,
        optionName,
        hook
      );
    }
  });
  return value.slice();
}
__name(normalizeHooksOption, "normalizeHooksOption");
function normalizeRequestBodyBytesLimitOption(value) {
  if (value === void 0) {
    return DEFAULT_REQUEST_BODY_BYTES_LIMIT;
  }
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new import_js_repository27.InvalidArgumentError(
      'Option "requestBodyBytesLimit" must be a positive Number or 0, but %v was given.',
      value
    );
  }
  return value;
}
__name(normalizeRequestBodyBytesLimitOption, "normalizeRequestBodyBytesLimitOption");
function normalizeIgnoredMediaTypesOption(value) {
  if (value === void 0) {
    return DEFAULT_IGNORED_MEDIA_TYPES.slice();
  }
  if (!Array.isArray(value)) {
    throw new import_js_repository27.InvalidArgumentError(
      'Option "ignoredMediaTypes" must be an Array of Strings, but %v was given.',
      value
    );
  }
  const mediaTypes = DEFAULT_IGNORED_MEDIA_TYPES.slice();
  value.forEach((mediaType, index) => {
    if (typeof mediaType !== "string" || mediaType === "") {
      throw new import_js_repository27.InvalidArgumentError(
        'Element %d of the option "ignoredMediaTypes" must be a non-empty String, but %v was given.',
        index,
        mediaType
      );
    }
    const mediaTypeLc = mediaType.toLowerCase();
    if (!mediaTypes.includes(mediaTypeLc)) {
      mediaTypes.push(mediaTypeLc);
    }
  });
  return mediaTypes;
}
__name(normalizeIgnoredMediaTypesOption, "normalizeIgnoredMediaTypesOption");

// src/application-helpers/openapi-helpers.js
var import_node_http = require("node:http");
var import_js_repository28 = require("@e22m4u/js-repository");
function convertRefsToOpenApi(node) {
  if (Array.isArray(node)) {
    node.forEach(convertRefsToOpenApi);
    return;
  }
  if (!node || typeof node !== "object") {
    return;
  }
  for (const [key, value] of Object.entries(node)) {
    if (key === "$ref" && typeof value === "string" && !value.startsWith("#")) {
      node[key] = `#/components/schemas/${value}`;
    } else {
      convertRefsToOpenApi(value);
    }
  }
}
__name(convertRefsToOpenApi, "convertRefsToOpenApi");
function createOpenApiSchemaCopy(schema) {
  const copy = (0, import_js_repository28.cloneDeep)(schema);
  convertRefsToOpenApi(copy);
  return copy;
}
__name(createOpenApiSchemaCopy, "createOpenApiSchemaCopy");
function applyInlineSchemaExamples(schema, resolveRef) {
  if (!schema || typeof schema !== "object" || schema.$ref) {
    return;
  }
  if (schema.type === "array" && schema.items) {
    applyInlineSchemaExamples(schema.items, resolveRef);
    return;
  }
  if (schema.properties) {
    buildEmptyExample(schema, { resolveRef, propertiesOnly: true });
  }
}
__name(applyInlineSchemaExamples, "applyInlineSchemaExamples");
function applyOpenApiOperationExamples(openApi, resolveRef) {
  if (!openApi || typeof openApi !== "object") {
    return;
  }
  if (Array.isArray(openApi.parameters)) {
    openApi.parameters.forEach((parameter) => {
      if (parameter.schema) {
        buildEmptyExample(parameter.schema, { resolveRef });
      }
      if (parameter.content && typeof parameter.content === "object") {
        Object.values(parameter.content).forEach((media) => {
          if (media && media.schema) {
            buildEmptyExample(media.schema, { resolveRef });
          }
        });
      }
    });
  }
  if (openApi.requestBody && openApi.requestBody.content && typeof openApi.requestBody.content === "object") {
    Object.values(openApi.requestBody.content).forEach((media) => {
      if (media && media.schema) {
        applyInlineSchemaExamples(media.schema, resolveRef);
      }
    });
  }
  if (openApi.responses && typeof openApi.responses === "object") {
    Object.values(openApi.responses).forEach((response) => {
      if (response && response.content && typeof response.content === "object") {
        Object.values(response.content).forEach((media) => {
          if (media && media.schema) {
            applyInlineSchemaExamples(media.schema, resolveRef);
          }
        });
      }
    });
  }
}
__name(applyOpenApiOperationExamples, "applyOpenApiOperationExamples");
function applyOpenApiOperationOverride(operation, override) {
  if (override === void 0 || override === true) {
    return operation;
  }
  if (override === false) {
    return void 0;
  }
  return { ...operation, ...(0, import_js_repository28.cloneDeep)(override) };
}
__name(applyOpenApiOperationOverride, "applyOpenApiOperationOverride");
function getStatusDescription(statusCode) {
  return import_node_http.STATUS_CODES[statusCode] || String(statusCode);
}
__name(getStatusDescription, "getStatusDescription");

// src/application-helpers/operation-reference-helpers.js
var import_js_repository29 = require("@e22m4u/js-repository");
var DATA_TYPE_VALUES = new Set(Object.values(import_js_repository29.DataType));
function resolveOperationModelReference(reference, context, definitionRegistry, declarationLabel) {
  if (typeof reference !== "string" || !reference) {
    return void 0;
  }
  if (definitionRegistry.hasModel(reference)) {
    return {
      model: reference,
      refName: context === "returns" ? reference : `${reference}Input`
    };
  }
  const partialSuffix = "Partial";
  if (reference.endsWith(partialSuffix)) {
    const baseName = reference.slice(0, -partialSuffix.length);
    if (definitionRegistry.hasModel(baseName)) {
      if (context === "body") {
        return { model: baseName, refName: `${baseName}PartialInput` };
      }
      throw new import_js_repository29.InvalidArgumentError(
        "Partial model reference %v is not allowed in %v of the %v.",
        reference,
        context,
        declarationLabel
      );
    }
  }
  if (DATA_TYPE_VALUES.has(reference)) {
    return void 0;
  }
  throw new import_js_repository29.InvalidArgumentError(
    "Unknown model reference %v in %v of the %v.",
    reference,
    context,
    declarationLabel
  );
}
__name(resolveOperationModelReference, "resolveOperationModelReference");
function validateOperationPropertyReferences(propertyMap, context, definitionRegistry, operationLabel) {
  if (!propertyMap || typeof propertyMap !== "object" || Array.isArray(propertyMap)) {
    return;
  }
  for (const propDef of Object.values(propertyMap)) {
    if (!propDef || typeof propDef !== "object" || Array.isArray(propDef)) {
      continue;
    }
    if (propDef.model !== void 0) {
      resolveOperationModelReference(
        propDef.model,
        context,
        definitionRegistry,
        operationLabel
      );
    }
    if (propDef.itemModel !== void 0) {
      resolveOperationModelReference(
        propDef.itemModel,
        context,
        definitionRegistry,
        operationLabel
      );
    }
  }
}
__name(validateOperationPropertyReferences, "validateOperationPropertyReferences");
function validateOperationRootReference(declaration, context, definitionRegistry, operationLabel) {
  if (declaration === void 0) {
    return;
  }
  if (typeof declaration === "string") {
    resolveOperationModelReference(
      declaration,
      context,
      definitionRegistry,
      operationLabel
    );
    return;
  }
  if (Array.isArray(declaration)) {
    declaration.forEach((item) => {
      if (typeof item === "string") {
        resolveOperationModelReference(
          item,
          context,
          definitionRegistry,
          operationLabel
        );
      } else {
        validateOperationPropertyReferences(
          item,
          context,
          definitionRegistry,
          operationLabel
        );
      }
    });
    return;
  }
  validateOperationPropertyReferences(
    declaration,
    context,
    definitionRegistry,
    operationLabel
  );
}
__name(validateOperationRootReference, "validateOperationRootReference");
function validateOperationModelReferences(operationDef, operationLabel, definitionRegistry) {
  if (operationDef.query !== void 0) {
    validateOperationPropertyReferences(
      operationDef.query,
      "query",
      definitionRegistry,
      operationLabel
    );
  }
  validateOperationRootReference(
    operationDef.body,
    "body",
    definitionRegistry,
    operationLabel
  );
  validateOperationRootReference(
    operationDef.returns,
    "returns",
    definitionRegistry,
    operationLabel
  );
}
__name(validateOperationModelReferences, "validateOperationModelReferences");

// src/application-helpers/primary-key-helpers.js
var import_js_repository30 = require("@e22m4u/js-repository");
function getPrimaryKeyPropertyName(modelName, modelDef, propsDef, modelUtils) {
  if (modelDef.datasource) {
    return modelUtils.getPrimaryKeyAsPropertyName(modelName);
  }
  const entry = Object.entries(propsDef).find(
    ([, propDef]) => propDef && typeof propDef === "object" && propDef.primaryKey
  );
  return entry ? entry[0] : void 0;
}
__name(getPrimaryKeyPropertyName, "getPrimaryKeyPropertyName");
function resolvePrimaryKeyDataType(modelName, pkName, propsDef, modelUtils) {
  if (!pkName) {
    return import_js_repository30.DataType.ANY;
  }
  if (Object.prototype.hasOwnProperty.call(propsDef, pkName)) {
    return modelUtils.getDataTypeFromPropertyDefinition(propsDef[pkName]);
  }
  return modelUtils.getDataTypeByPropertyName(modelName, pkName) || import_js_repository30.DataType.ANY;
}
__name(resolvePrimaryKeyDataType, "resolvePrimaryKeyDataType");
function createPrimaryKeySchema(dataType) {
  switch (dataType) {
    case import_js_repository30.DataType.STRING:
      return { type: "string" };
    case import_js_repository30.DataType.NUMBER:
      return { type: "number" };
    case import_js_repository30.DataType.BOOLEAN:
      return { type: "boolean" };
    case import_js_repository30.DataType.ARRAY:
      return { type: "array" };
    case import_js_repository30.DataType.OBJECT:
      return { type: "object" };
    case import_js_repository30.DataType.ANY:
      return {};
    default:
      return { type: dataType };
  }
}
__name(createPrimaryKeySchema, "createPrimaryKeySchema");

// src/application.js
var import_js_trie_router_openapi = require("@e22m4u/js-trie-router-openapi");
var import_js_trie_router = require("@e22m4u/js-trie-router");
var import_js_repository31 = require("@e22m4u/js-repository");
var MODEL_COMPONENT_SUFFIXES = ["", "Input", "PartialInput"];
var Application = class _Application extends import_js_service4.Service {
  static {
    __name(this, "Application");
  }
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
  _basePath = "";
  /**
   * OpenAPI options.
   *
   * @type {{enabled: boolean, path: string, document: object|undefined}}
   * @private
   */
  _openApi = { enabled: false, path: "/openapi.json", document: void 0 };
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
    if ((0, import_js_service4.isServiceContainer)(containerOrOptions)) {
      super(containerOrOptions);
    } else if (containerOrOptions !== void 0) {
      super();
      options = containerOrOptions;
    } else {
      super();
    }
    if (options === void 0) {
      options = {};
    }
    if (!isPlainObject(options)) {
      throw new import_js_repository31.InvalidArgumentError(
        'Parameter "options" must be an Object, but %v was given.',
        options
      );
    }
    const basePath = normalizeBasePathOption(options.basePath);
    const openApi = normalizeOpenApiOption(options.openApi);
    const preHandlers = normalizeHooksOption(options.preHandler, "preHandler");
    const postHandlers = normalizeHooksOption(
      options.postHandler,
      "postHandler"
    );
    validateAutoloadOption(options.autoload);
    const requestBodyBytesLimit = normalizeRequestBodyBytesLimitOption(
      options.requestBodyBytesLimit
    );
    const ignoredMediaTypes = normalizeIgnoredMediaTypesOption(
      options.ignoredMediaTypes
    );
    const cors = normalizeCorsOption(options.cors);
    this.setService(_Application, this);
    this._basePath = basePath;
    this._openApi = openApi;
    this._autoload = options.autoload;
    this._router = this.getService(import_js_trie_router.TrieRouter, {
      requestBodyBytesLimit,
      ignoredMediaTypes
    });
    this._databaseSchema = this.getService(import_js_repository31.DatabaseSchema);
    this._modelMetaRegistry = this.getService(ModelMetaRegistry);
    this._resourceRegistry = this.getService(ResourceRegistry);
    this._applicationHookRegistry = this.getService(ApplicationHookRegistry);
    if (options.staticBaseDir === void 0) {
      this.getService(import_js_http_static_router.HttpStaticRouter);
    } else {
      this.getService(import_js_http_static_router.HttpStaticRouter, { baseDir: options.staticBaseDir });
    }
    builtInModels.forEach((modelDef) => {
      this._defineModel((0, import_js_repository31.cloneDeep)(modelDef));
    });
    preHandlers.forEach((hook) => {
      this.addHook(import_js_trie_router.RouterHookType.PRE_HANDLER, hook);
    });
    postHandlers.forEach((hook) => {
      this.addHook(import_js_trie_router.RouterHookType.POST_HANDLER, hook);
    });
    if (!this.hasService(import_js_trie_router_json_schema.TrieRouterJsonSchema)) {
      this.useService(import_js_trie_router_json_schema.TrieRouterJsonSchema);
    }
    if (openApi.enabled && !this.hasService(import_js_trie_router_openapi.TrieRouterOpenApi)) {
      const openApiOptions = openApi.document ? { document: openApi.document } : void 0;
      this.useService(import_js_trie_router_openapi.TrieRouterOpenApi, openApiOptions);
    }
    if (openApi.enabled) {
      this._router.defineRoute({
        method: "GET",
        path: openApi.path,
        handler: /* @__PURE__ */ __name(() => this.getService(import_js_trie_router_openapi.OADocumentBuilder).build(), "handler"),
        meta: { openApi: false }
      });
    }
    if (cors.enabled) {
      if (this.hasService(import_js_trie_router_cors.TrieRouterCors)) {
        throw new import_js_repository31.InvalidArgumentError(
          'Service "TrieRouterCors" is already registered in the container, so the option "cors" cannot be used. Remove the manual registration or disable the option.'
        );
      }
      this.useService(import_js_trie_router_cors.TrieRouterCors, {
        ...cors.options,
        noHookRegistration: true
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
        throw new import_js_repository31.InvalidArgumentError(
          "Application hook %v cannot be added after build() has been completed.",
          type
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
    if (this.hasService(import_js_trie_router_cors.TrieRouterCors)) {
      try {
        const interrupted = await this.getService(import_js_trie_router_cors.TrieRouterCors).applyCors(
          request,
          response
        );
        if (interrupted === true) {
          return;
        }
      } catch (error) {
        this._router.getService(import_js_trie_router.RouterErrorSender).send(request, response, error);
        return;
      }
    }
    if (!this._built) {
      const error = new import_js_repository31.InvalidArgumentError(
        "Application is not built. Call and await app.build() before handling requests."
      );
      this._router.getService(import_js_trie_router.RouterErrorSender).send(request, response, error);
      return;
    }
    const fileSent = await this.getService(import_js_http_static_router.HttpStaticRouter).handleRequest(
      request,
      response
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
      throw new import_js_repository31.InvalidArgumentError(
        "Application configuration is fixed after build() has been started."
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
      throw new import_js_repository31.InvalidArgumentError(
        "Model definition must be an Object, but %v was given.",
        modelDefinition
      );
    }
    const {
      hidden: hiddenDef,
      readOnly: readOnlyDef,
      ...modelDef
    } = modelDefinition;
    const hidden = normalizePropertyList(modelDef.name, "hidden", hiddenDef);
    const readOnly = normalizePropertyList(
      modelDef.name,
      "readOnly",
      readOnlyDef
    );
    this._databaseSchema.defineModel(modelDef);
    this._modelMetaRegistry.set(modelDef.name, { hidden, readOnly });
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
      this.container
    );
    if (resourceDef.model !== void 0) {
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
    this._routeDefinitions.push((0, import_js_repository31.cloneDeep)(routeDefinition));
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
    this.getService(import_js_http_static_router.HttpStaticRouter).defineRoute(staticRouteDefinition);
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
        import_js_repository31.AdapterLoader
      ).preloadCtorsByRegisteredDatasources();
      const plan = this._createBuildPlan();
      this._applyBuildPlan(plan);
      this._built = true;
      await this._applicationHookRegistry.invokeHooks(
        ApplicationHookType.AFTER_BUILD,
        this
      );
      this._building = false;
      return this;
    } catch (error) {
      this._building = false;
      this._built = false;
      this._buildPromise = void 0;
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
      defineDatasource: /* @__PURE__ */ __name((datasourceDef) => this._defineDatasource(datasourceDef), "defineDatasource"),
      defineModel: /* @__PURE__ */ __name((modelDefinition) => this._defineModel(modelDefinition), "defineModel"),
      defineResource: /* @__PURE__ */ __name((resourceDefinition) => this._defineResource(resourceDefinition), "defineResource"),
      defineRoute: /* @__PURE__ */ __name((routeDefinition) => this._defineRoute(routeDefinition), "defineRoute"),
      defineStaticRoute: /* @__PURE__ */ __name((staticRouteDefinition) => this._defineStaticRoute(staticRouteDefinition), "defineStaticRoute"),
      addHook: /* @__PURE__ */ __name((type, hook) => this.addHook(type, hook), "addHook"),
      getRepository: /* @__PURE__ */ __name((modelName) => this.getRepository(modelName), "getRepository"),
      getService: /* @__PURE__ */ __name((ctor, ...args) => this.getService(ctor, ...args), "getService"),
      getRegisteredService: /* @__PURE__ */ __name((ctor, ...args) => this.getRegisteredService(ctor, ...args), "getRegisteredService"),
      hasService: /* @__PURE__ */ __name((ctor) => this.hasService(ctor), "hasService"),
      addService: /* @__PURE__ */ __name((ctor, ...args) => this.addService(ctor, ...args), "addService"),
      useService: /* @__PURE__ */ __name((ctor, ...args) => this.useService(ctor, ...args), "useService"),
      setService: /* @__PURE__ */ __name((ctor, service) => this.setService(ctor, service), "setService")
    };
  }
  /**
   * Apply build plan.
   *
   * @param {object} plan
   * @private
   */
  _applyBuildPlan(plan) {
    if (this.hasService(import_js_trie_router_json_schema.TrieRouterJsonSchema)) {
      const validator = this.getService(import_js_trie_router_json_schema.TrieRouterJsonSchema);
      plan.schemas.forEach((schemaDef) => {
        validator.defineSchema({ $id: schemaDef.id, ...schemaDef.schema });
      });
    }
    if (this._openApi.enabled && this.hasService(import_js_trie_router_openapi.OADocumentBuilder)) {
      const builder = this.getService(import_js_trie_router_openapi.OADocumentBuilder);
      plan.openApiComponents.forEach((componentDef) => {
        builder.defineSchemaComponent(componentDef.name, componentDef.schema);
      });
    }
    plan.routes.forEach((routeDef) => {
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
    const definitionRegistry = this.getService(import_js_repository31.DefinitionRegistry);
    this._validateModelResources(definitionRegistry);
    this._validateOperationReferences(definitionRegistry);
    const openApiData = this._createOpenApiComponents(modelInfos);
    const schemas = [];
    modelInfos.forEach((modelInfo) => {
      schemas.push({
        id: modelInfo.name,
        schema: (0, import_js_repository31.cloneDeep)(modelInfo.outputSchema)
      });
      schemas.push({
        id: `${modelInfo.name}Input`,
        schema: (0, import_js_repository31.cloneDeep)(modelInfo.inputSchema)
      });
      schemas.push({
        id: `${modelInfo.name}PartialInput`,
        schema: (0, import_js_repository31.cloneDeep)(modelInfo.partialSchema)
      });
    });
    const routes = this._createRoutesPlan(modelInfos, openApiData);
    return {
      schemas,
      openApiComponents: openApiData.list,
      routes
    };
  }
  /**
   * Create model infos with projections.
   *
   * @returns {object[]}
   * @private
   */
  _createModelInfos() {
    const definitionRegistry = this.getService(import_js_repository31.DefinitionRegistry);
    const modelUtils = this.getService(import_js_repository31.ModelDefinitionUtils);
    const generator = this.getService(ResourceSchemaGenerator);
    const modelInfos = [];
    for (const modelName of definitionRegistry.getModelNames()) {
      const modelDef = definitionRegistry.getModel(modelName);
      const propsDef = modelUtils.getPropertiesDefinitionInBaseModelHierarchy(modelName);
      const meta = this._modelMetaRegistry.get(modelName);
      for (const propertyName of [...meta.hidden, ...meta.readOnly]) {
        if (!Object.prototype.hasOwnProperty.call(propsDef, propertyName)) {
          throw new import_js_repository31.InvalidArgumentError(
            "Model %v does not have a property %v.",
            modelName,
            propertyName
          );
        }
      }
      for (const [propertyName, propDef] of Object.entries(propsDef)) {
        if (!propDef || typeof propDef !== "object") {
          continue;
        }
        if (propDef.model && !definitionRegistry.hasModel(propDef.model)) {
          throw new import_js_repository31.InvalidArgumentError(
            "Property %v of the model %v references an unknown model %v.",
            propertyName,
            modelName,
            propDef.model
          );
        }
        if (propDef.itemModel && !definitionRegistry.hasModel(propDef.itemModel)) {
          throw new import_js_repository31.InvalidArgumentError(
            "Property %v of the model %v references an unknown model %v.",
            propertyName,
            modelName,
            propDef.itemModel
          );
        }
      }
      const relDefs = modelUtils.getRelationsDefinitionInBaseModelHierarchy(modelName);
      for (const [relName, relDef] of Object.entries(relDefs)) {
        if (relDef && relDef.model && !definitionRegistry.hasModel(relDef.model)) {
          throw new import_js_repository31.InvalidArgumentError(
            "Relation %v of the model %v references an unknown model %v.",
            relName,
            modelName,
            relDef.model
          );
        }
      }
      const pkName = getPrimaryKeyPropertyName(
        modelName,
        modelDef,
        propsDef,
        modelUtils
      );
      const pkDataType = resolvePrimaryKeyDataType(
        modelName,
        pkName,
        propsDef,
        modelUtils
      );
      const pkSchema = createPrimaryKeySchema(pkDataType);
      const hidden = meta.hidden;
      const readOnly = meta.readOnly;
      const inputExcluded = Array.from(
        /* @__PURE__ */ new Set([...hidden, ...readOnly, ...pkName ? [pkName] : []])
      );
      const outputSchema = generator.genSchema(modelName, {
        excludeProperties: hidden,
        refFactory: /* @__PURE__ */ __name((ref) => ({ $ref: ref }), "refFactory")
      });
      const inputSchema = generator.genSchema(modelName, {
        excludeProperties: inputExcluded,
        refFactory: /* @__PURE__ */ __name((ref) => ({ $ref: `${ref}Input` }), "refFactory")
      });
      const partialSchema = generator.genSchema(modelName, {
        excludeProperties: inputExcluded,
        refFactory: /* @__PURE__ */ __name((ref) => ({ $ref: `${ref}PartialInput` }), "refFactory")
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
        partialSchema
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
    const usedNames = /* @__PURE__ */ new Map();
    modelInfos.forEach((modelInfo) => {
      MODEL_COMPONENT_SUFFIXES.forEach((suffix) => {
        const name = `${modelInfo.name}${suffix}`;
        if (usedNames.has(name)) {
          throw new import_js_repository31.InvalidArgumentError(
            'Component name %v conflicts between the models %v and %v. A model name with the "Partial" suffix conflicts with a partial projection.',
            name,
            usedNames.get(name),
            modelInfo.name
          );
        }
        if (this._openApi.enabled && !/^[a-zA-Z0-9.\-_]+$/.test(name)) {
          throw new import_js_repository31.InvalidArgumentError(
            "Component name %v contains invalid characters.",
            name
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
        throw new import_js_repository31.InvalidArgumentError(
          "Resource references an unknown model %v.",
          resource.model
        );
      }
      const modelDef = definitionRegistry.getModel(resource.model);
      if (!modelDef.datasource) {
        throw new import_js_repository31.InvalidArgumentError(
          "Model %v must have a datasource to be exposed as a resource.",
          resource.model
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
      ...this._resourceRegistry.getCustomResources()
    ];
    resources.forEach((resource) => {
      const operationsDef = resource.operations || {};
      Object.entries(operationsDef).forEach(([operationName, operationDef]) => {
        validateOperationModelReferences(
          operationDef,
          `operation ${this._getOperationLabel(resource, operationName)}`,
          definitionRegistry
        );
      });
    });
    this._routeDefinitions.forEach((routeDef) => {
      validateOperationModelReferences(
        routeDef,
        this._getRouteLabel(routeDef),
        definitionRegistry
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
      return { components: /* @__PURE__ */ new Map(), list: [], resolveRef: void 0 };
    }
    const components = /* @__PURE__ */ new Map();
    modelInfos.forEach((modelInfo) => {
      components.set(
        modelInfo.name,
        createOpenApiSchemaCopy(modelInfo.outputSchema)
      );
      components.set(
        `${modelInfo.name}Input`,
        createOpenApiSchemaCopy(modelInfo.inputSchema)
      );
      components.set(
        `${modelInfo.name}PartialInput`,
        createOpenApiSchemaCopy(modelInfo.partialSchema)
      );
    });
    const resolveRef = /* @__PURE__ */ __name((ref) => {
      if (typeof ref !== "string") {
        return void 0;
      }
      const prefix = "#/components/schemas/";
      if (!ref.startsWith(prefix)) {
        return void 0;
      }
      return components.get(ref.slice(prefix.length));
    }, "resolveRef");
    const list = [];
    for (const [name, schema] of components) {
      buildEmptyExample(schema, { resolveRef, propertiesOnly: true });
      list.push({ name, schema });
    }
    return { components, list, resolveRef };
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
      modelInfos.map((modelInfo) => [modelInfo.name, modelInfo])
    );
    const routeDefs = [];
    const routeKeys = /* @__PURE__ */ new Map();
    if (this._openApi.enabled) {
      const docPath = normalizePath(this._openApi.path);
      routeKeys.set(`GET ${docPath}`, "the OpenAPI document");
    }
    const registerRoute = /* @__PURE__ */ __name((routeDef, ownerLabel) => {
      const method = routeDef.method.toUpperCase();
      const key = `${method} ${normalizePath(routeDef.path)}`;
      const existingOwner = routeKeys.get(key);
      if (existingOwner) {
        throw new import_js_repository31.InvalidArgumentError(
          "Route %v %v conflicts with %v. Change the route or select the required operation name in expose.",
          method,
          routeDef.path,
          existingOwner
        );
      }
      routeKeys.set(key, ownerLabel);
      routeDefs.push(routeDef);
    }, "registerRoute");
    for (const resource of this._resourceRegistry.getModelResources()) {
      const modelInfo = modelInfoByName.get(resource.model);
      this._planResourceRoutes(resource, modelInfo, registerRoute, openApiData);
    }
    for (const resource of this._resourceRegistry.getCustomResources()) {
      this._planResourceRoutes(resource, void 0, registerRoute, openApiData);
    }
    this._routeDefinitions.forEach((routeDef) => {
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
    if (resource.expose !== void 0) {
      return Array.from(new Set(resource.expose));
    }
    if (builtInNames.length > 0) {
      return [
        ...builtInNames,
        ...Object.keys(operationsDef).filter(
          (name) => !builtInNames.includes(name)
        )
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
    return resource.model !== void 0 ? `model ${resource.model}` : resource.path;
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
    return resource.model ? `${resource.model}.${operationName}` : `${resource.path}.${operationName}`;
  }
  /**
   * Create route meta.resource.
   *
   * @param {object} resource
   * @returns {object}
   * @private
   */
  _createResourceMeta(resource) {
    const meta = { path: resource.path };
    if (resource.model !== void 0) {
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
      builtInNames
    );
    operationNames.forEach((operationName) => {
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
        operationDef
      );
      this._planOperation(
        resource,
        operationName,
        effectiveOperationDef,
        registerRoute,
        openApiData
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
    if (!overridesDef || !Object.prototype.hasOwnProperty.call(overridesDef, operationName)) {
      return operationDef;
    }
    const effectiveOperationDef = {
      ...operationDef,
      ...overridesDef[operationName]
    };
    validateOperationDeclaration(
      operationName,
      effectiveOperationDef,
      this.container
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
  _createOperationOpenApi(resource, method, routePath, operationDef, schemas, openApiData) {
    const status = operationDef.status === void 0 ? 200 : operationDef.status;
    const response = { description: getStatusDescription(status) };
    if (schemas.returnsSchema && status !== 204) {
      response.content = {
        "application/json": {
          schema: createOpenApiSchemaCopy(schemas.returnsSchema)
        }
      };
    }
    const openApi = {};
    if (resource) {
      openApi.tags = [resource.model || resource.path];
    }
    openApi.summary = `${method} ${routePath}`;
    openApi.responses = { [String(status)]: response };
    const parameters = [];
    if (schemas.paramsSchema) {
      Object.entries(schemas.paramsSchema.properties).forEach(
        ([paramName, paramSchema]) => {
          parameters.push({
            name: paramName,
            in: "path",
            required: true,
            schema: createOpenApiSchemaCopy(paramSchema)
          });
        }
      );
    }
    if (schemas.querySchema) {
      Object.entries(schemas.querySchema.properties).forEach(
        ([paramName, paramSchema]) => {
          const propDef = operationDef.query[paramName];
          const required = Boolean(
            propDef && typeof propDef === "object" && propDef.required
          );
          parameters.push(
            buildQueryParameter(
              paramName,
              createOpenApiSchemaCopy(paramSchema),
              required
            )
          );
        }
      );
    }
    if (parameters.length > 0) {
      openApi.parameters = parameters;
    }
    if (schemas.bodySchema) {
      openApi.requestBody = {
        required: true,
        content: {
          "application/json": {
            schema: createOpenApiSchemaCopy(schemas.bodySchema)
          }
        }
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
    const definitionRegistry = this.getService(import_js_repository31.DefinitionRegistry);
    const generator = this.getService(ResourceSchemaGenerator);
    const resolveReference = /* @__PURE__ */ __name((reference, context) => resolveOperationModelReference(
      reference,
      context,
      definitionRegistry,
      declarationLabel
    ), "resolveReference");
    const pathParamNames = extractPathParamNames(operationDef.path, pathLabel);
    return compileOperationSchemas(
      operationDef,
      pathParamNames,
      generator,
      resolveReference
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
  _planOperation(resource, operationName, operationDef, registerRoute, openApiData) {
    const method = operationDef.method.toUpperCase();
    const relativePath = joinPaths(resource.path, operationDef.path);
    const routePath = normalizePath(
      applyBasePath(this._basePath, relativePath)
    );
    const operationLabel = this._getOperationLabel(resource, operationName);
    const schemas = this._compileOperationSchemas(
      operationDef,
      `operation ${operationLabel}`,
      `operation ${operationName}`
    );
    const handler = wrapHandlerWithStatus(
      operationDef.handler,
      operationDef.status
    );
    const meta = { resource: this._createResourceMeta(resource) };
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
        openApiData
      );
      const operationOpenApi = applyOpenApiOperationOverride(
        baseOpenApi,
        operationDef.openApi
      );
      if (operationOpenApi !== void 0) {
        meta.openApi = operationOpenApi;
      }
    }
    const hooks = createRouteHooks({
      removeReadOnly: createRemoveReadOnlyHook(
        schemas.bodyTree,
        schemas.queryTree
      ),
      stripHidden: createStripHiddenHook(schemas.returnsTree),
      preHandlers: [resource.preHandler, operationDef.preHandler],
      postHandlers: [operationDef.postHandler, resource.postHandler]
    });
    const routeDef = { method, path: routePath, handler, meta, ...hooks };
    registerRoute(
      routeDef,
      `the operation ${operationName} of the resource ${this._getResourceLabel(resource)}`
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
      routeLabel
    );
    const jsonSchema = createRouteJsonSchema(schemas);
    const hooks = createRouteHooks({
      removeReadOnly: createRemoveReadOnlyHook(
        schemas.bodyTree,
        schemas.queryTree
      ),
      preHandlers: [routeDef.preHandler],
      postHandlers: [routeDef.postHandler]
    });
    const plannedRouteDef = {
      method,
      path: routePath,
      handler: routeDef.handler,
      ...hooks
    };
    const meta = {};
    if (jsonSchema) {
      meta.jsonSchema = jsonSchema;
    }
    if (this._openApi.enabled && routeDef.openApi !== void 0 && routeDef.openApi !== false) {
      const baseOpenApi = this._createOperationOpenApi(
        void 0,
        method,
        routePath,
        routeDef,
        schemas,
        openApiData
      );
      const routeOpenApi = applyOpenApiOperationOverride(
        baseOpenApi,
        routeDef.openApi
      );
      if (routeOpenApi !== void 0) {
        meta.openApi = routeOpenApi;
      }
    }
    if (Object.keys(meta).length > 0) {
      plannedRouteDef.meta = meta;
    }
    registerRoute(plannedRouteDef, "the route declared by defineRoute");
  }
};

// src/operations/index.js
var operations = {
  find,
  findById,
  count,
  create,
  patchById,
  replaceById,
  deleteById
};

// src/index.js
var import_js_trie_router2 = require("@e22m4u/js-trie-router");
var import_js_trie_router_cors2 = require("@e22m4u/js-trie-router-cors");
var import_js_service5 = require("@e22m4u/js-service");
var import_js_repository32 = require("@e22m4u/js-repository");
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  Application,
  ApplicationHookRegistry,
  ApplicationHookType,
  DataType,
  FILTER_CLAUSE_MODEL_NAME,
  InvalidArgumentError,
  ModelMetaRegistry,
  NotFoundError,
  RelationType,
  Repository,
  ResourceRegistry,
  RouterHookType,
  Service,
  ServiceContainer,
  TrieRouterCors,
  WHERE_CLAUSE_MODEL_NAME,
  operations
});

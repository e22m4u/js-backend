import {cloneDeep, InvalidArgumentError} from '@e22m4u/js-repository';

import {pluralize} from '../utils/pluralize.js';
import {isPlainObject} from '../utils/is-plain-object.js';
import {validatePathOption} from '../utils/validate-path-option.js';
import {validateHooksOption} from '../utils/validate-hooks-option.js';
import {builtInOperations} from '../operations/built-in-operations.js';
import {validateOperationDeclaration} from '../operation-helpers/validate-operation-declaration.js';
import {validateOperationOverrideDeclaration} from '../operation-helpers/validate-operation-override-declaration.js';

/**
 * Допустимые опции декларации ресурса.
 *
 * @type {string[]}
 */
const RESOURCE_OPTION_NAMES = [
  'model',
  'path',
  'expose',
  'operations',
  'overrides',
  'preHandler',
  'postHandler',
];

/**
 * Проверить и нормализовать декларацию ресурса.
 *
 * @param {object} resourceDefinition
 * @param {import('../resource-registry.js').ResourceRegistry} resourceRegistry
 * @param {import('@e22m4u/js-service').ServiceContainer} container
 * @returns {object}
 */
export function normalizeResourceDefinition(
  resourceDefinition,
  resourceRegistry,
  container,
) {
  if (!isPlainObject(resourceDefinition)) {
    throw new InvalidArgumentError(
      'Resource definition must be an Object, but %v was given.',
      resourceDefinition,
    );
  }
  for (const optionName of Object.keys(resourceDefinition)) {
    if (!RESOURCE_OPTION_NAMES.includes(optionName)) {
      throw new InvalidArgumentError(
        'Option %v is not supported in the resource definition.',
        optionName,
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
    postHandler,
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
    if (resourceRegistry.hasModelResource(modelDef)) {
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
  validateHooksOption(preHandler, 'preHandler', 'resource');
  validateHooksOption(postHandler, 'postHandler', 'resource');
  if (opsDef !== undefined && !isPlainObject(opsDef)) {
    throw new InvalidArgumentError(
      'Option "operations" of the resource must be an Object, ' +
        'but %v was given.',
      opsDef,
    );
  }
  if (overridesDef !== undefined && !isPlainObject(overridesDef)) {
    throw new InvalidArgumentError(
      'Option "overrides" of the resource must be an Object, ' +
        'but %v was given.',
      overridesDef,
    );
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
      validateOperationDeclaration(operationName, operationDef, container);
    }
  }
  const allowedOperationNames = new Set();
  if (modelName !== undefined) {
    Object.keys(builtInOperations).forEach(name => {
      allowedOperationNames.add(name);
    });
  }
  if (opsDef) {
    Object.keys(opsDef).forEach(name => {
      allowedOperationNames.add(name);
    });
  }
  if (overridesDef) {
    for (const [operationName, overrideDef] of Object.entries(overridesDef)) {
      if (!allowedOperationNames.has(operationName)) {
        throw new InvalidArgumentError(
          'Resource overrides an unknown operation %v.',
          operationName,
        );
      }
      validateOperationOverrideDeclaration(
        operationName,
        overrideDef,
        container,
      );
    }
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
  if (overridesDef !== undefined) {
    resourceDef.overrides = cloneDeep(overridesDef);
  }
  if (preHandler !== undefined) {
    resourceDef.preHandler = cloneDeep(preHandler);
  }
  if (postHandler !== undefined) {
    resourceDef.postHandler = cloneDeep(postHandler);
  }
  return resourceDef;
}

import {isPlainObject} from '../utils/is-plain-object.js';
import {validatePathOption} from '../utils/validate-path-option.js';
import {extractPathParamNames} from './extract-path-param-names.js';

import {
  InvalidArgumentError,
  PropertiesDefinitionValidator,
} from '@e22m4u/js-repository';

/**
 * Допустимые HTTP-методы операции.
 *
 * @type {string[]}
 */
const OPERATION_HTTP_METHODS = [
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

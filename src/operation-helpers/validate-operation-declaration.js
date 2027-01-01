import {InvalidArgumentError} from '@e22m4u/js-repository';

import {isPlainObject} from '../utils/is-plain-object.js';
import {validatePathOption} from '../utils/validate-path-option.js';
import {extractPathParamNames} from './extract-path-param-names.js';
import {validateOperationOptionalOptions} from './validate-operation-optional-options.js';

import {
  OPERATION_OPTION_NAMES,
  OPERATION_HTTP_METHODS,
} from './operation-declaration-constants.js';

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
  for (const optionName of Object.keys(operationDef)) {
    if (!OPERATION_OPTION_NAMES.includes(optionName)) {
      throw new InvalidArgumentError(
        'Option %v is not supported in the operation %v.',
        optionName,
        operationName,
      );
    }
  }
  const declarationLabel = `operation ${operationName}`;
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
  validateOperationOptionalOptions(
    operationDef,
    operationName,
    declarationLabel,
    container,
  );
  const pathParamNames = extractPathParamNames(path, declarationLabel);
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

import {InvalidArgumentError} from '@e22m4u/js-repository';

import {isPlainObject} from '../utils/is-plain-object.js';
import {validatePathOption} from '../utils/validate-path-option.js';
import {
  OPERATION_HTTP_METHODS,
  OPERATION_OPTION_NAMES,
} from './operation-declaration-constants.js';
import {validateOperationOptionalOptions} from './validate-operation-optional-options.js';

/**
 * Проверить частичное переопределение операции локально.
 *
 * @param {string} operationName
 * @param {object} overrideDef
 * @param {object} [container]
 */
export function validateOperationOverrideDeclaration(
  operationName,
  overrideDef,
  container = undefined,
) {
  if (!operationName || typeof operationName !== 'string') {
    throw new InvalidArgumentError(
      'Operation name must be a non-empty String, but %v was given.',
      operationName,
    );
  }
  if (!isPlainObject(overrideDef)) {
    throw new InvalidArgumentError(
      'Override of the operation %v must be an Object, but %v was given.',
      operationName,
      overrideDef,
    );
  }
  for (const optionName of Object.keys(overrideDef)) {
    if (!OPERATION_OPTION_NAMES.includes(optionName)) {
      throw new InvalidArgumentError(
        'Option %v is not supported in the override of the operation %v.',
        optionName,
        operationName,
      );
    }
  }
  const declarationLabel = `operation ${operationName}`;
  const {method, path, handler} = overrideDef;
  if (method !== undefined) {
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
        'Option "method" of the operation %v must be one of HTTP methods: ' +
          '%l, but %v was given.',
        operationName,
        OPERATION_HTTP_METHODS,
        method,
      );
    }
  }
  if (path !== undefined) {
    validatePathOption(path, 'path');
  }
  if (handler !== undefined && typeof handler !== 'function') {
    throw new InvalidArgumentError(
      'Option "handler" of the operation %v must be a Function, ' +
        'but %v was given.',
      operationName,
      handler,
    );
  }
  validateOperationOptionalOptions(
    overrideDef,
    operationName,
    declarationLabel,
    container,
  );
}

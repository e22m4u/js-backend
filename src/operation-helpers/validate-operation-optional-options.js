import {InvalidArgumentError} from '@e22m4u/js-repository';

import {isPlainObject} from '../utils/is-plain-object.js';
import {validateHooksOption} from '../utils/validate-hooks-option.js';
import {validatePropertyMap} from './validate-property-map.js';
import {validateRootDeclaration} from './validate-root-declaration.js';

/**
 * Проверить необязательные поля декларации операции.
 *
 * @param {object} operationDef
 * @param {string} operationName
 * @param {string} declarationLabel
 * @param {object|undefined} container
 */
export function validateOperationOptionalOptions(
  operationDef,
  operationName,
  declarationLabel,
  container,
) {
  if (operationDef.status !== undefined) {
    if (
      !Number.isInteger(operationDef.status) ||
      operationDef.status < 200 ||
      operationDef.status > 299
    ) {
      throw new InvalidArgumentError(
        'Option "status" of the %v must be an Integer from 200 ' +
          'to 299, but %v was given.',
        declarationLabel,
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
  validateHooksOption(operationDef.preHandler, 'preHandler', declarationLabel);
  validateHooksOption(
    operationDef.postHandler,
    'postHandler',
    declarationLabel,
  );
  if (
    operationDef.params !== undefined &&
    !isPlainObject(operationDef.params)
  ) {
    throw new InvalidArgumentError(
      'Option "params" of the %v must be an Object, but %v was given.',
      declarationLabel,
      operationDef.params,
    );
  }
  if (operationDef.query !== undefined && !isPlainObject(operationDef.query)) {
    throw new InvalidArgumentError(
      'Option "query" of the %v must be an Object, but %v was given.',
      declarationLabel,
      operationDef.query,
    );
  }
  if (
    operationDef.description !== undefined &&
    typeof operationDef.description !== 'string'
  ) {
    throw new InvalidArgumentError(
      'Option "description" of the %v must be a String, but %v was given.',
      declarationLabel,
      operationDef.description,
    );
  }
  if (operationDef.params !== undefined) {
    validatePropertyMap(
      operationDef.params,
      'params',
      declarationLabel,
      container,
    );
  }
  if (operationDef.query !== undefined) {
    validatePropertyMap(
      operationDef.query,
      'query',
      declarationLabel,
      container,
    );
  }
  if (isPlainObject(operationDef.body)) {
    validatePropertyMap(operationDef.body, 'body', declarationLabel, container);
  }
  if (isPlainObject(operationDef.returns)) {
    validatePropertyMap(
      operationDef.returns,
      'returns',
      declarationLabel,
      container,
    );
  }
  validateRootDeclaration(operationDef.body, 'body', declarationLabel);
  validateRootDeclaration(operationDef.returns, 'returns', declarationLabel);
}

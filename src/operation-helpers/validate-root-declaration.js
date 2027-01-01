import {InvalidArgumentError} from '@e22m4u/js-repository';

import {isPlainObject} from '../utils/is-plain-object.js';

/**
 * Проверить корневое объявление body/returns.
 *
 * @param {*} value
 * @param {string} optionName
 * @param {string} declarationLabel
 */
export function validateRootDeclaration(value, optionName, declarationLabel) {
  if (value === undefined) {
    return;
  }
  if (typeof value === 'string') {
    if (!value) {
      throw new InvalidArgumentError(
        'Option %v of the %v must be a non-empty String, ' +
          'an Object or an Array, but %v was given.',
        optionName,
        declarationLabel,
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
    'Option %v of the %v must be a non-empty String, ' +
      'an Object or an Array with a single item, but %v was given.',
    optionName,
    declarationLabel,
    value,
  );
}

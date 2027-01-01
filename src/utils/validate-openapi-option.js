import {isPlainObject} from './is-plain-object.js';
import {InvalidArgumentError} from '@e22m4u/js-repository';

/**
 * Проверить значение опции OpenAPI-метаданных.
 *
 * Допускается Boolean (включить или исключить операцию из документа)
 * и Object (частичное описание операции, накладываемое на сгенерированное).
 *
 * @param {*} value
 * @param {string} optionName
 * @param {string} declarationLabel
 */
export function validateOpenApiOption(value, optionName, declarationLabel) {
  if (value === undefined || typeof value === 'boolean') {
    return;
  }
  if (!isPlainObject(value)) {
    throw new InvalidArgumentError(
      'Option %v of the %v must be a Boolean or an Object, but %v was given.',
      optionName,
      declarationLabel,
      value,
    );
  }
}

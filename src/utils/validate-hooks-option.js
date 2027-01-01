import {InvalidArgumentError} from '@e22m4u/js-repository';

/**
 * Проверить значение опции локальных хуков.
 *
 * @param {*} value
 * @param {string} optionName
 * @param {string} declarationLabel
 */
export function validateHooksOption(value, optionName, declarationLabel) {
  if (value === undefined) {
    return;
  }
  if (typeof value === 'function') {
    return;
  }
  if (!Array.isArray(value)) {
    throw new InvalidArgumentError(
      'Option %v of the %v must be a Function or an Array, but %v was given.',
      optionName,
      declarationLabel,
      value,
    );
  }
  value.forEach((hook, index) => {
    if (typeof hook !== 'function') {
      throw new InvalidArgumentError(
        'Element %d of the option %v of the %v must be a Function, ' +
          'but %v was given.',
        index,
        optionName,
        declarationLabel,
        hook,
      );
    }
  });
}

import {InvalidArgumentError} from '@e22m4u/js-repository';

/**
 * Проверить относительный путь операции или абсолютный путь ресурса.
 *
 * @param {*} value
 * @param {string} optionName
 */
export function validatePathOption(value, optionName) {
  if (!value || typeof value !== 'string') {
    throw new InvalidArgumentError(
      'Option %v must be a non-empty String, but %v was given.',
      optionName,
      value,
    );
  }
  if (!value.startsWith('/')) {
    throw new InvalidArgumentError(
      'Option %v must start with "/", but %v was given.',
      optionName,
      value,
    );
  }
  if (value.length > 1 && value.endsWith('/')) {
    throw new InvalidArgumentError(
      'Option %v must not have a trailing "/", but %v was given.',
      optionName,
      value,
    );
  }
  if (value.includes('?') || value.includes('#')) {
    throw new InvalidArgumentError(
      'Option %v must be a path without query or hash, but %v was given.',
      optionName,
      value,
    );
  }
}

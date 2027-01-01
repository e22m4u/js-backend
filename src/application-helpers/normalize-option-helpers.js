import {cloneDeep, InvalidArgumentError} from '@e22m4u/js-repository';

import {isPlainObject} from '../utils/is-plain-object.js';
import {normalizePath} from '../utils/apply-base-path.js';
import {validatePathOption} from '../utils/validate-path-option.js';

/**
 * Нормализовать basePath.
 *
 * @param {*} value
 * @returns {string}
 */
export function normalizeBasePathOption(value) {
  if (value === undefined) {
    return '';
  }
  if (typeof value !== 'string') {
    throw new InvalidArgumentError(
      'Option "basePath" must be a String, but %v was given.',
      value,
    );
  }
  if (!value || value === '/') {
    return '';
  }
  if (!value.startsWith('/')) {
    throw new InvalidArgumentError(
      'Option "basePath" must start with "/", but %v was given.',
      value,
    );
  }
  if (value.includes('?') || value.includes('#')) {
    throw new InvalidArgumentError(
      'Option "basePath" must be a path without query or hash, ' +
        'but %v was given.',
      value,
    );
  }
  const normalized = normalizePath(value);
  return normalized === '/' ? '' : normalized;
}

/**
 * Нормализовать опцию openApi.
 *
 * @param {*} value
 * @returns {{enabled: boolean, path: string, document: object|undefined}}
 */
export function normalizeOpenApiOption(value) {
  if (value === undefined || value === false) {
    return {enabled: false, path: '/openapi.json', document: undefined};
  }
  if (value === true) {
    return {enabled: true, path: '/openapi.json', document: undefined};
  }
  if (!isPlainObject(value)) {
    throw new InvalidArgumentError(
      'Option "openApi" must be a Boolean or an Object, but %v was given.',
      value,
    );
  }
  const {path: rawDocPath, ...rawDocument} = value;
  const docPath = rawDocPath === undefined ? '/openapi.json' : rawDocPath;
  validatePathOption(docPath, 'openApi.path');
  if (value.info !== undefined && !isPlainObject(value.info)) {
    throw new InvalidArgumentError(
      'Option "openApi.info" must be an Object, but %v was given.',
      value.info,
    );
  }
  const document = Object.fromEntries(
    Object.entries(rawDocument).filter(
      ([, fieldValue]) => fieldValue !== undefined,
    ),
  );
  const hasDocumentFields = Object.keys(document).length > 0;
  return {
    enabled: true,
    path: docPath,
    document: hasDocumentFields ? cloneDeep(document) : undefined,
  };
}

/**
 * Нормализовать список глобальных хуков.
 *
 * @param {*} value
 * @param {string} optionName
 * @returns {Function[]}
 */
export function normalizeHooksOption(value, optionName) {
  if (value === undefined) {
    return [];
  }
  if (typeof value === 'function') {
    return [value];
  }
  if (!Array.isArray(value)) {
    throw new InvalidArgumentError(
      'Option %v must be a Function or an Array of Functions, ' +
        'but %v was given.',
      optionName,
      value,
    );
  }
  value.forEach((hook, index) => {
    if (typeof hook !== 'function') {
      throw new InvalidArgumentError(
        'Element %d of the option %v must be a Function, but %v was given.',
        index,
        optionName,
        hook,
      );
    }
  });
  return value.slice();
}

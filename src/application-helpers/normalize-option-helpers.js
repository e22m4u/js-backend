import {cloneDeep, InvalidArgumentError} from '@e22m4u/js-repository';

import {isPlainObject} from '../utils/is-plain-object.js';
import {normalizePath} from '../utils/apply-base-path.js';
import {validatePathOption} from '../utils/validate-path-option.js';

/**
 * Лимит размера тела запроса по умолчанию (512 КБ).
 *
 * Значение фиксируется в пакете, а не берется из `js-trie-router`,
 * чтобы поведение приложения не зависело от версии зависимости.
 *
 * @type {number}
 */
export const DEFAULT_REQUEST_BODY_BYTES_LIMIT = 512 * 1024;

/**
 * Типы содержимого тела, игнорируемые по умолчанию.
 *
 * Список пуст: тела без парсера получают статус `415`, а игнорирование
 * объявляется явно опцией `ignoredMediaTypes`. Значение используется
 * только при отсутствии опции, переданный список заменяет его целиком.
 *
 * @type {string[]}
 */
export const DEFAULT_IGNORED_MEDIA_TYPES = [];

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
 * Нормализовать опцию cors.
 *
 * Значение `true` включает CORS с параметрами по умолчанию
 * (`{origin: true}`), объект передается в `TrieRouterCors` как есть,
 * а `false` и `undefined` отключают CORS.
 *
 * @param {*} value
 * @returns {{enabled: boolean, options: object|undefined}}
 */
export function normalizeCorsOption(value) {
  if (value === undefined || value === false) {
    return {enabled: false, options: undefined};
  }
  if (value === true) {
    return {enabled: true, options: {origin: true}};
  }
  if (!isPlainObject(value)) {
    throw new InvalidArgumentError(
      'Option "cors" must be a Boolean or an Object, but %v was given.',
      value,
    );
  }
  return {enabled: true, options: value};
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

/**
 * Нормализовать опцию requestBodyBytesLimit.
 *
 * @param {*} value
 * @returns {number}
 */
export function normalizeRequestBodyBytesLimitOption(value) {
  if (value === undefined) {
    return DEFAULT_REQUEST_BODY_BYTES_LIMIT;
  }
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new InvalidArgumentError(
      'Option "requestBodyBytesLimit" must be a positive Number or 0, ' +
        'but %v was given.',
      value,
    );
  }
  return value;
}

/**
 * Нормализовать опцию ignoredMediaTypes.
 *
 * Переданный список приводится к нижнему регистру и дедуплицируется.
 * Список заменяет значения по умолчанию, а не дополняет их: значений
 * по умолчанию нет, поэтому игнорирование типов содержимого является
 * явным.
 *
 * @param {*} value
 * @returns {string[]}
 */
export function normalizeIgnoredMediaTypesOption(value) {
  if (value === undefined) {
    return DEFAULT_IGNORED_MEDIA_TYPES.slice();
  }
  if (!Array.isArray(value)) {
    throw new InvalidArgumentError(
      'Option "ignoredMediaTypes" must be an Array of Strings, ' +
        'but %v was given.',
      value,
    );
  }
  const mediaTypes = [];
  value.forEach((mediaType, index) => {
    if (typeof mediaType !== 'string' || mediaType === '') {
      throw new InvalidArgumentError(
        'Element %d of the option "ignoredMediaTypes" must be ' +
          'a non-empty String, but %v was given.',
        index,
        mediaType,
      );
    }
    const mediaTypeLc = mediaType.toLowerCase();
    if (!mediaTypes.includes(mediaTypeLc)) {
      mediaTypes.push(mediaTypeLc);
    }
  });
  return mediaTypes;
}

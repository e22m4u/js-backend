import path from 'node:path';
import fs from 'node:fs/promises';
import {invokeFromDir} from '@e22m4u/js-autoload';
import {InvalidArgumentError} from '@e22m4u/js-repository';

/**
 * Стандартные подпапки автозагрузки в фиксированном порядке.
 *
 * @type {string[]}
 */
export const AUTOLOAD_SUBDIRS = [
  'datasources',
  'models',
  'resources',
  'routes',
];

/**
 * Проверить значение опции autoload.
 *
 * @param {*} value
 */
export function validateAutoloadOption(value) {
  if (value === undefined) {
    return;
  }
  if (typeof value === 'string') {
    if (!value) {
      throw new InvalidArgumentError(
        'Option "autoload" must be a non-empty String or an Object, ' +
          'but %v was given.',
        value,
      );
    }
    return;
  }
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    value instanceof String
  ) {
    throw new InvalidArgumentError(
      'Option "autoload" must be a non-empty String or an Object, ' +
        'but %v was given.',
      value,
    );
  }
  for (const [key, dirPath] of Object.entries(value)) {
    if (!AUTOLOAD_SUBDIRS.includes(key)) {
      throw new InvalidArgumentError(
        'Option "autoload" has an unknown key %v.',
        key,
      );
    }
    if (dirPath === undefined) {
      continue;
    }
    if (!dirPath || typeof dirPath !== 'string') {
      throw new InvalidArgumentError(
        'Option %v must be a non-empty String, but %v was given.',
        `autoload.${key}`,
        dirPath,
      );
    }
  }
}

/**
 * Проверить, что путь существует и является каталогом.
 *
 * @param {string} dirPath
 * @param {string|undefined} optionLabel
 * @returns {Promise<boolean>}
 */
async function checkDirectory(dirPath, optionLabel) {
  let stat;
  try {
    stat = await fs.stat(dirPath);
  } catch (error) {
    if (error && error.code === 'ENOENT') {
      if (optionLabel) {
        throw new InvalidArgumentError(
          'Option %v must be an existing directory, but %v was given.',
          optionLabel,
          dirPath,
        );
      }
      return false;
    }
    throw error;
  }
  if (!stat.isDirectory()) {
    if (optionLabel) {
      throw new InvalidArgumentError(
        'Option %v must be a directory, but %v was given.',
        optionLabel,
        dirPath,
      );
    }
    return false;
  }
  return true;
}

/**
 * Получить аргументы для вызова файла автозагрузки.
 *
 * @param {string} subdir
 * @param {object} app
 * @param {object} dbs
 * @param {object} router
 * @returns {*[]}
 */
function getInvokeArgs(subdir, app, dbs, router) {
  if (subdir === 'routes') {
    return [app, router];
  }
  return [app, dbs];
}

/**
 * Загрузить декларации приложения из каталогов.
 *
 * @param {string|object|undefined} autoload
 * @param {object} app
 * @param {object} dbs
 * @param {object} router
 * @returns {Promise<void>}
 */
export async function loadAutoload(autoload, app, dbs, router) {
  if (autoload === undefined) {
    return;
  }
  if (typeof autoload === 'string') {
    await checkDirectory(autoload, 'autoload');
    for (const subdir of AUTOLOAD_SUBDIRS) {
      const dirPath = path.join(autoload, subdir);
      const exists = await checkDirectory(dirPath, undefined);
      if (exists) {
        await invokeFromDir(
          dirPath,
          ...getInvokeArgs(subdir, app, dbs, router),
        );
      }
    }
    return;
  }
  for (const subdir of AUTOLOAD_SUBDIRS) {
    const dirPath = autoload[subdir];
    if (dirPath === undefined) {
      continue;
    }
    await checkDirectory(dirPath, `autoload.${subdir}`);
    await invokeFromDir(dirPath, ...getInvokeArgs(subdir, app, dbs, router));
  }
}

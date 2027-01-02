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
  'boot',
  'datasources',
  'models',
  'resources',
  'routes',
];

/**
 * Каталог модульной структуры проекта.
 *
 * @type {string}
 */
export const AUTOLOAD_MODULES_DIR = 'modules';

/**
 * Суффиксы файлов-деклараций внутри модулей (фаза - суффикс).
 *
 * @type {Record<string, string>}
 */
export const MODULE_DECLARATION_SUFFIXES = {
  boot: 'boot',
  datasources: 'datasource',
  models: 'model',
  resources: 'resource',
  routes: 'routes',
};

/**
 * Расширения файлов, которые загружает `@e22m4u/js-autoload`.
 *
 * @type {string[]}
 */
const DECLARATION_EXTENSIONS = ['.js', '.mjs', '.cjs'];

/**
 * Суффиксы, похожие на суффиксы деклараций (то же слово в другом числе).
 * Файл модуля с таким суффиксом ошибкой является сразу, а не молчаливым
 * пропуском (решение 25).
 *
 * @type {Map<string, string>}
 */
const NEAR_MISS_SUFFIXES = createNearMissSuffixMap();

/**
 * Допустимые ключи опции autoload.
 *
 * @type {string[]}
 */
const AUTOLOAD_OPTION_KEYS = [...AUTOLOAD_SUBDIRS, AUTOLOAD_MODULES_DIR];

/**
 * Алфавитно-числовое сравнение имен (как в `@e22m4u/js-autoload`).
 *
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
function compareNames(a, b) {
  return a.localeCompare(b, undefined, {numeric: true, sensitivity: 'base'});
}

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
    if (!AUTOLOAD_OPTION_KEYS.includes(key)) {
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
 * Создать предикат фильтрации файлов-деклараций по суффиксу.
 *
 * Предикат передается в опцию `filter` функции `invokeFromDir`
 * и получает абсолютный путь к файлу.
 *
 * @param {string} suffix
 * @returns {(filePath: string) => boolean}
 */
function createDeclarationFilter(suffix) {
  const fileSuffixes = DECLARATION_EXTENSIONS.map(ext => `.${suffix}${ext}`);
  return filePath => {
    const fileName = path.basename(filePath);
    return fileSuffixes.some(fileSuffix => fileName.endsWith(fileSuffix));
  };
}

/**
 * Создать карту «похожий суффикс - допустимый суффикс».
 *
 * @returns {Map<string, string>}
 */
function createNearMissSuffixMap() {
  const nearMissSuffixes = new Map();
  for (const suffix of Object.values(MODULE_DECLARATION_SUFFIXES)) {
    const wrongSuffix = suffix.endsWith('s')
      ? suffix.slice(0, -1)
      : `${suffix}s`;
    nearMissSuffixes.set(wrongSuffix, suffix);
  }
  return nearMissSuffixes;
}

/**
 * Проверить файлы модуля на суффиксы, похожие на суффиксы деклараций.
 * Такой файл не является декларацией, но и молча пропущен быть не должен.
 *
 * @param {string} moduleDir
 * @returns {Promise<void>}
 */
async function validateModuleSuffixes(moduleDir) {
  const entries = await fs.readdir(moduleDir, {withFileTypes: true});
  for (const entry of entries) {
    if (!entry.isFile()) {
      continue;
    }
    const ext = path.extname(entry.name).toLowerCase();
    if (!DECLARATION_EXTENSIONS.includes(ext)) {
      continue;
    }
    const name = entry.name.slice(0, -ext.length);
    for (const [wrongSuffix, suffix] of NEAR_MISS_SUFFIXES) {
      if (!name.endsWith(`.${wrongSuffix}`)) {
        continue;
      }
      const filePath = path.join(moduleDir, entry.name);
      throw new InvalidArgumentError(
        'File %v has the suffix %v, but module declarations ' +
          'must use the suffix %v instead.',
        filePath,
        `.${wrongSuffix}${ext}`,
        `.${suffix}${ext}`,
      );
    }
  }
}

/**
 * Получить отсортированный список каталогов модулей.
 *
 * @param {string} modulesDir
 * @returns {Promise<string[]>}
 */
async function getModuleDirs(modulesDir) {
  const entries = await fs.readdir(modulesDir, {withFileTypes: true});
  return entries
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
    .sort(compareNames)
    .map(name => path.join(modulesDir, name));
}

/**
 * Загрузить декларации одной фазы из каталогов модулей.
 *
 * @param {string[]} moduleDirs
 * @param {string} phase
 * @param {object} app
 * @returns {Promise<void>}
 */
async function loadModulePhase(moduleDirs, phase, app) {
  if (!moduleDirs.length) {
    return;
  }
  const suffix = MODULE_DECLARATION_SUFFIXES[phase];
  const filter = createDeclarationFilter(suffix);
  for (const moduleDir of moduleDirs) {
    await invokeFromDir({dirPath: moduleDir, filter}, app);
  }
}

/**
 * Загрузить декларации приложения из каталогов.
 *
 * @param {string|object|undefined} autoload
 * @param {object} app
 * @returns {Promise<void>}
 */
export async function loadAutoload(autoload, app) {
  if (autoload === undefined) {
    return;
  }
  const isRootAutoload = typeof autoload === 'string';
  let modulesDir;
  if (isRootAutoload) {
    await checkDirectory(autoload, 'autoload');
    const candidate = path.join(autoload, AUTOLOAD_MODULES_DIR);
    if (await checkDirectory(candidate, undefined)) {
      modulesDir = candidate;
    }
  } else if (autoload[AUTOLOAD_MODULES_DIR] !== undefined) {
    const dirPath = autoload[AUTOLOAD_MODULES_DIR];
    await checkDirectory(dirPath, `autoload.${AUTOLOAD_MODULES_DIR}`);
    modulesDir = dirPath;
  }
  const moduleDirs = modulesDir ? await getModuleDirs(modulesDir) : [];
  for (const moduleDir of moduleDirs) {
    await validateModuleSuffixes(moduleDir);
  }
  for (const phase of AUTOLOAD_SUBDIRS) {
    if (isRootAutoload) {
      const dirPath = path.join(autoload, phase);
      if (await checkDirectory(dirPath, undefined)) {
        await invokeFromDir(dirPath, app);
      }
    } else if (autoload[phase] !== undefined) {
      const dirPath = autoload[phase];
      await checkDirectory(dirPath, `autoload.${phase}`);
      await invokeFromDir(dirPath, app);
    }
    await loadModulePhase(moduleDirs, phase, app);
  }
}

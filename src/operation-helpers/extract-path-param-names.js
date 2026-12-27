import {InvalidArgumentError} from '@e22m4u/js-repository';

/**
 * Извлечь имена параметров из пути операции.
 *
 * @param {string} path
 * @param {string} operationName
 * @returns {string[]}
 */
export function extractPathParamNames(path, operationName) {
  const names = [];
  for (const segment of path.split('/')) {
    if (!segment.startsWith(':')) {
      continue;
    }
    const name = segment.slice(1);
    if (!name || !/^[A-Za-z0-9_]+$/.test(name)) {
      throw new InvalidArgumentError(
        'Operation %v has an invalid path parameter %v.',
        operationName,
        segment,
      );
    }
    names.push(name);
  }
  return names;
}

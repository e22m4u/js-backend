import {InvalidArgumentError} from '@e22m4u/js-repository';

/**
 * Извлечь имена параметров из пути операции или маршрута.
 *
 * @param {string} path
 * @param {string} declarationLabel
 * @returns {string[]}
 */
export function extractPathParamNames(path, declarationLabel) {
  const names = [];
  for (const segment of path.split('/')) {
    if (!segment.startsWith(':')) {
      continue;
    }
    const name = segment.slice(1);
    if (!name || !/^[A-Za-z0-9_]+$/.test(name)) {
      throw new InvalidArgumentError(
        '%v has an invalid path parameter %v.',
        declarationLabel,
        segment,
      );
    }
    names.push(name);
  }
  return names;
}

import {isPlainObject} from './is-plain-object.js';
import {InvalidArgumentError} from '@e22m4u/js-repository';

/**
 * Допустимые опции декларации статического маршрута.
 *
 * @type {string[]}
 */
const STATIC_ROUTE_OPTION_NAMES = ['urlPath', 'fsPath'];

/**
 * Проверить декларацию статического маршрута на неизвестные опции.
 *
 * Типы опций `urlPath` и `fsPath` проверяет `@e22m4u/js-http-static-router`,
 * поэтому не-объектные значения передаются ему без изменений.
 *
 * @param {*} staticRouteDefinition
 */
export function validateStaticRouteDeclaration(staticRouteDefinition) {
  if (!isPlainObject(staticRouteDefinition)) {
    return;
  }
  for (const optionName of Object.keys(staticRouteDefinition)) {
    if (!STATIC_ROUTE_OPTION_NAMES.includes(optionName)) {
      throw new InvalidArgumentError(
        'Option %v is not supported in the static route definition.',
        optionName,
      );
    }
  }
}

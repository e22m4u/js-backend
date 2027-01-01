import {InvalidArgumentError} from '@e22m4u/js-repository';

import {isPlainObject} from '../utils/is-plain-object.js';
import {validatePropertyMap} from './validate-property-map.js';
import {validatePathOption} from '../utils/validate-path-option.js';
import {extractPathParamNames} from './extract-path-param-names.js';
import {validateHooksOption} from '../utils/validate-hooks-option.js';
import {validateRootDeclaration} from './validate-root-declaration.js';
import {validateOpenApiOption} from '../utils/validate-openapi-option.js';
import {OPERATION_HTTP_METHODS} from './operation-declaration-constants.js';

/**
 * Допустимые опции декларации маршрута.
 *
 * @type {string[]}
 */
const ROUTE_OPTION_NAMES = [
  'method',
  'path',
  'params',
  'query',
  'body',
  'openApi',
  'preHandler',
  'postHandler',
  'handler',
];

/**
 * Проверить декларацию маршрута локально.
 *
 * @param {object} routeDefinition
 * @param {object} [container]
 */
export function validateRouteDeclaration(
  routeDefinition,
  container = undefined,
) {
  if (!isPlainObject(routeDefinition)) {
    throw new InvalidArgumentError(
      'Route definition must be an Object, but %v was given.',
      routeDefinition,
    );
  }
  for (const optionName of Object.keys(routeDefinition)) {
    if (!ROUTE_OPTION_NAMES.includes(optionName)) {
      throw new InvalidArgumentError(
        'Option %v is not supported in the route definition.',
        optionName,
      );
    }
  }
  const {method, path} = routeDefinition;
  if (!method || typeof method !== 'string') {
    throw new InvalidArgumentError(
      'Route requires the option "method" to be a non-empty String, ' +
        'but %v was given.',
      method,
    );
  }
  if (!OPERATION_HTTP_METHODS.includes(method.toUpperCase())) {
    throw new InvalidArgumentError(
      'Option "method" of the route must be one of HTTP methods: %l, ' +
        'but %v was given.',
      OPERATION_HTTP_METHODS,
      method,
    );
  }
  if (path === undefined) {
    throw new InvalidArgumentError('Route requires the option "path".');
  }
  validatePathOption(path, 'path');
  const routeLabel = `${method.toUpperCase()} ${path}`;
  const declarationLabel = `route ${routeLabel}`;
  if (typeof routeDefinition.handler !== 'function') {
    throw new InvalidArgumentError(
      'Route %v requires the option "handler" to be a Function, ' +
        'but %v was given.',
      routeLabel,
      routeDefinition.handler,
    );
  }
  validateHooksOption(
    routeDefinition.preHandler,
    'preHandler',
    declarationLabel,
  );
  validateHooksOption(
    routeDefinition.postHandler,
    'postHandler',
    declarationLabel,
  );
  validateOpenApiOption(routeDefinition.openApi, 'openApi', declarationLabel);
  if (
    routeDefinition.params !== undefined &&
    !isPlainObject(routeDefinition.params)
  ) {
    throw new InvalidArgumentError(
      'Option "params" of the route %v must be an Object, ' +
        'but %v was given.',
      routeLabel,
      routeDefinition.params,
    );
  }
  if (
    routeDefinition.query !== undefined &&
    !isPlainObject(routeDefinition.query)
  ) {
    throw new InvalidArgumentError(
      'Option "query" of the route %v must be an Object, ' +
        'but %v was given.',
      routeLabel,
      routeDefinition.query,
    );
  }
  if (routeDefinition.params !== undefined) {
    validatePropertyMap(
      routeDefinition.params,
      'params',
      declarationLabel,
      container,
    );
  }
  if (routeDefinition.query !== undefined) {
    validatePropertyMap(
      routeDefinition.query,
      'query',
      declarationLabel,
      container,
    );
  }
  if (isPlainObject(routeDefinition.body)) {
    validatePropertyMap(
      routeDefinition.body,
      'body',
      declarationLabel,
      container,
    );
  }
  validateRootDeclaration(routeDefinition.body, 'body', declarationLabel);
  const pathParamNames = extractPathParamNames(path, declarationLabel);
  const paramsDef = routeDefinition.params || {};
  pathParamNames.forEach(paramName => {
    if (!Object.prototype.hasOwnProperty.call(paramsDef, paramName)) {
      throw new InvalidArgumentError(
        'Route %v has a path parameter %v that is not declared in "params".',
        routeLabel,
        paramName,
      );
    }
  });
}

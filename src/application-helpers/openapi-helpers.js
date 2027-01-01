import {STATUS_CODES} from 'node:http';
import {cloneDeep} from '@e22m4u/js-repository';

import {buildEmptyExample} from '../utils/build-empty-example.js';

/**
 * Преобразовать внутренние $ref в ссылки на компоненты OpenAPI.
 *
 * @param {*} node
 */
function convertRefsToOpenApi(node) {
  if (Array.isArray(node)) {
    node.forEach(convertRefsToOpenApi);
    return;
  }
  if (!node || typeof node !== 'object') {
    return;
  }
  for (const [key, value] of Object.entries(node)) {
    if (key === '$ref' && typeof value === 'string' && !value.startsWith('#')) {
      node[key] = `#/components/schemas/${value}`;
    } else {
      convertRefsToOpenApi(value);
    }
  }
}

/**
 * Создать OpenAPI-копию JSON Schema.
 *
 * @param {object} schema
 * @returns {object}
 */
export function createOpenApiSchemaCopy(schema) {
  const copy = cloneDeep(schema);
  convertRefsToOpenApi(copy);
  return copy;
}

/**
 * Проставить examples в inline-схеме тела/ответа.
 *
 * @param {object} schema
 * @param {Function} resolveRef
 */
function applyInlineSchemaExamples(schema, resolveRef) {
  if (!schema || typeof schema !== 'object' || schema.$ref) {
    return;
  }
  if (schema.type === 'array' && schema.items) {
    applyInlineSchemaExamples(schema.items, resolveRef);
    return;
  }
  if (schema.properties) {
    buildEmptyExample(schema, {resolveRef, propertiesOnly: true});
  }
}

/**
 * Проставить examples в OpenAPI-метаданные операции.
 *
 * @param {object} openApi
 * @param {Function} resolveRef
 */
export function applyOpenApiOperationExamples(openApi, resolveRef) {
  if (!openApi || typeof openApi !== 'object') {
    return;
  }
  if (Array.isArray(openApi.parameters)) {
    openApi.parameters.forEach(parameter => {
      if (parameter.schema) {
        buildEmptyExample(parameter.schema, {resolveRef});
      }
      if (parameter.content && typeof parameter.content === 'object') {
        Object.values(parameter.content).forEach(media => {
          if (media && media.schema) {
            buildEmptyExample(media.schema, {resolveRef});
          }
        });
      }
    });
  }
  if (
    openApi.requestBody &&
    openApi.requestBody.content &&
    typeof openApi.requestBody.content === 'object'
  ) {
    Object.values(openApi.requestBody.content).forEach(media => {
      if (media && media.schema) {
        applyInlineSchemaExamples(media.schema, resolveRef);
      }
    });
  }
  if (openApi.responses && typeof openApi.responses === 'object') {
    Object.values(openApi.responses).forEach(response => {
      if (
        response &&
        response.content &&
        typeof response.content === 'object'
      ) {
        Object.values(response.content).forEach(media => {
          if (media && media.schema) {
            applyInlineSchemaExamples(media.schema, resolveRef);
          }
        });
      }
    });
  }
}

/**
 * Наложить пользовательские OpenAPI-метаданные на сгенерированную операцию.
 *
 * Значение `true` оставляет сгенерированное описание без изменений,
 * `false` исключает операцию из документа, а объект поверхностно
 * переопределяет его поля (приоритет у пользователя).
 *
 * @param {object} operation
 * @param {boolean|object|undefined} override
 * @returns {object|undefined}
 */
export function applyOpenApiOperationOverride(operation, override) {
  if (override === undefined || override === true) {
    return operation;
  }
  if (override === false) {
    return undefined;
  }
  return {...operation, ...cloneDeep(override)};
}

/**
 * Получить описание HTTP-статуса.
 *
 * @param {number} statusCode
 * @returns {string}
 */
export function getStatusDescription(statusCode) {
  return STATUS_CODES[statusCode] || String(statusCode);
}

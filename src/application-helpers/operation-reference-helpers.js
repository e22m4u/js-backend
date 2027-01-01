import {DataType, InvalidArgumentError} from '@e22m4u/js-repository';

/**
 * Значения DataType для проверки корневых ссылок операций.
 *
 * @type {Set<string>}
 */
const DATA_TYPE_VALUES = new Set(Object.values(DataType));

/**
 * Разрешить ссылку на модель в декларации операции или маршрута.
 *
 * Возвращает имя модели и имя базовой проекции для ссылки, либо undefined
 * для скалярного типа DataType. Некорректные ссылки приводят к ошибке.
 *
 * @param {string} reference
 * @param {string} context
 * @param {import('@e22m4u/js-repository').DefinitionRegistry} definitionRegistry
 * @param {string} declarationLabel
 * @returns {{model: string, refName: string}|undefined}
 */
export function resolveOperationModelReference(
  reference,
  context,
  definitionRegistry,
  declarationLabel,
) {
  if (typeof reference !== 'string' || !reference) {
    return undefined;
  }
  if (definitionRegistry.hasModel(reference)) {
    return {
      model: reference,
      refName: context === 'returns' ? reference : `${reference}Input`,
    };
  }
  const partialSuffix = 'Partial';
  if (reference.endsWith(partialSuffix)) {
    const baseName = reference.slice(0, -partialSuffix.length);
    if (definitionRegistry.hasModel(baseName)) {
      if (context === 'body') {
        return {model: baseName, refName: `${baseName}PartialInput`};
      }
      throw new InvalidArgumentError(
        'Partial model reference %v is not allowed in %v of the %v.',
        reference,
        context,
        declarationLabel,
      );
    }
  }
  if (DATA_TYPE_VALUES.has(reference)) {
    return undefined;
  }
  throw new InvalidArgumentError(
    'Unknown model reference %v in %v of the %v.',
    reference,
    context,
    declarationLabel,
  );
}

/**
 * Проверить ссылки на модели в карте свойств операции.
 *
 * @param {object} propertyMap
 * @param {string} context
 * @param {import('@e22m4u/js-repository').DefinitionRegistry} definitionRegistry
 * @param {string} operationLabel
 */
function validateOperationPropertyReferences(
  propertyMap,
  context,
  definitionRegistry,
  operationLabel,
) {
  if (
    !propertyMap ||
    typeof propertyMap !== 'object' ||
    Array.isArray(propertyMap)
  ) {
    return;
  }
  for (const propDef of Object.values(propertyMap)) {
    if (!propDef || typeof propDef !== 'object' || Array.isArray(propDef)) {
      continue;
    }
    if (propDef.model !== undefined) {
      resolveOperationModelReference(
        propDef.model,
        context,
        definitionRegistry,
        operationLabel,
      );
    }
    if (propDef.itemModel !== undefined) {
      resolveOperationModelReference(
        propDef.itemModel,
        context,
        definitionRegistry,
        operationLabel,
      );
    }
  }
}

/**
 * Проверить корневую ссылку body/returns.
 *
 * @param {*} declaration
 * @param {string} context
 * @param {import('@e22m4u/js-repository').DefinitionRegistry} definitionRegistry
 * @param {string} operationLabel
 */
function validateOperationRootReference(
  declaration,
  context,
  definitionRegistry,
  operationLabel,
) {
  if (declaration === undefined) {
    return;
  }
  if (typeof declaration === 'string') {
    resolveOperationModelReference(
      declaration,
      context,
      definitionRegistry,
      operationLabel,
    );
    return;
  }
  if (Array.isArray(declaration)) {
    declaration.forEach(item => {
      if (typeof item === 'string') {
        resolveOperationModelReference(
          item,
          context,
          definitionRegistry,
          operationLabel,
        );
      } else {
        validateOperationPropertyReferences(
          item,
          context,
          definitionRegistry,
          operationLabel,
        );
      }
    });
    return;
  }
  validateOperationPropertyReferences(
    declaration,
    context,
    definitionRegistry,
    operationLabel,
  );
}

/**
 * Проверить ссылки на модели в операции.
 *
 * @param {object} operationDef
 * @param {string} operationLabel
 * @param {import('@e22m4u/js-repository').DefinitionRegistry} definitionRegistry
 */
export function validateOperationModelReferences(
  operationDef,
  operationLabel,
  definitionRegistry,
) {
  if (operationDef.query !== undefined) {
    validateOperationPropertyReferences(
      operationDef.query,
      'query',
      definitionRegistry,
      operationLabel,
    );
  }
  validateOperationRootReference(
    operationDef.body,
    'body',
    definitionRegistry,
    operationLabel,
  );
  validateOperationRootReference(
    operationDef.returns,
    'returns',
    definitionRegistry,
    operationLabel,
  );
}

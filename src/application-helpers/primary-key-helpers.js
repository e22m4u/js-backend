import {DataType} from '@e22m4u/js-repository';

/**
 * Получить имя свойства первичного ключа модели.
 *
 * @param {string} modelName
 * @param {object} modelDef
 * @param {object} propsDef
 * @param {import('@e22m4u/js-repository').ModelDefinitionUtils} modelUtils
 * @returns {string|undefined}
 */
export function getPrimaryKeyPropertyName(
  modelName,
  modelDef,
  propsDef,
  modelUtils,
) {
  if (modelDef.datasource) {
    return modelUtils.getPrimaryKeyAsPropertyName(modelName);
  }
  const entry = Object.entries(propsDef).find(
    ([, propDef]) =>
      propDef && typeof propDef === 'object' && propDef.primaryKey,
  );
  return entry ? entry[0] : undefined;
}

/**
 * Получить тип данных первичного ключа модели.
 *
 * Явный первичный ключ сохраняет объявленный тип (включая DataType.ANY).
 * Неявный первичный ключ уточняется у предзагруженного адаптера.
 *
 * @param {string} modelName
 * @param {string|undefined} pkName
 * @param {Record<string, any>} propsDef
 * @param {import('@e22m4u/js-repository').ModelDefinitionUtils} modelUtils
 * @returns {string}
 */
export function resolvePrimaryKeyDataType(
  modelName,
  pkName,
  propsDef,
  modelUtils,
) {
  if (!pkName) {
    return DataType.ANY;
  }
  if (Object.prototype.hasOwnProperty.call(propsDef, pkName)) {
    return modelUtils.getDataTypeFromPropertyDefinition(propsDef[pkName]);
  }
  return (
    modelUtils.getDataTypeByPropertyName(modelName, pkName) || DataType.ANY
  );
}

/**
 * Схема параметра первичного ключа по типу данных.
 *
 * @param {string} dataType
 * @returns {object}
 */
export function createPrimaryKeySchema(dataType) {
  switch (dataType) {
    case DataType.STRING:
      return {type: 'string'};
    case DataType.NUMBER:
      return {type: 'number'};
    case DataType.BOOLEAN:
      return {type: 'boolean'};
    case DataType.ARRAY:
      return {type: 'array'};
    case DataType.OBJECT:
      return {type: 'object'};
    case DataType.ANY:
      return {};
    default:
      return {type: dataType};
  }
}

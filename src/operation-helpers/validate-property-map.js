import {
  InvalidArgumentError,
  PropertiesDefinitionValidator,
} from '@e22m4u/js-repository';

/**
 * Проверить карту свойств группы операции или маршрута.
 *
 * @param {object} propertyMap
 * @param {string} groupName
 * @param {string} declarationLabel
 * @param {object|undefined} container
 */
export function validatePropertyMap(
  propertyMap,
  groupName,
  declarationLabel,
  container,
) {
  const validator = container
    ? container.get(PropertiesDefinitionValidator)
    : undefined;
  const storageKeys = ['primaryKey', 'columnName', 'columnType', 'unique'];
  for (const [propertyName, propertyDef] of Object.entries(propertyMap)) {
    if (propertyDef && typeof propertyDef === 'object') {
      storageKeys.forEach(storageKey => {
        if (storageKey in propertyDef) {
          throw new InvalidArgumentError(
            'Option %v of the property %v in the %v ' +
              'must not be provided in %v.',
            storageKey,
            propertyName,
            declarationLabel,
            groupName,
          );
        }
      });
    }
    if (validator && typeof validator._validateProperty === 'function') {
      validator._validateProperty(declarationLabel, propertyName, propertyDef);
    }
    if (groupName === 'params') {
      const propertyType =
        typeof propertyDef === 'string' ? propertyDef : propertyDef?.type;
      if (
        propertyType === 'object' ||
        propertyDef?.model ||
        propertyDef?.itemModel ||
        propertyDef?.itemType === 'object'
      ) {
        throw new InvalidArgumentError(
          'Property %v of the %v in "params" must have ' +
            'a scalar type or an array of scalar types.',
          propertyName,
          declarationLabel,
        );
      }
    }
  }
}

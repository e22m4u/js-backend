import {InvalidArgumentError} from '@e22m4u/js-repository';
import {JsonSchemaGenerator} from '@e22m4u/js-repository-json-schema';

/**
 * Генератор JSON Schema для произвольных карт свойств.
 *
 * Расширяет JsonSchemaGenerator возможностью построить схему объекта
 * по карте свойств операции (params/query/body/returns), используя
 * общий маппинг определений свойств репозитория.
 */
export class ResourceSchemaGenerator extends JsonSchemaGenerator {
  /**
   * Сгенерировать JSON Schema объекта по карте свойств.
   *
   * @param   {object}   propertiesDef                    Карта определений свойств.
   * @param   {object}   [options]                        Опции генерации.
   * @param   {string[]} [options.excludeProperties]      Свойства для исключения.
   * @param   {Function} [options.refFactory]             Функция для создания $ref.
   * @param   {string}   [options.defaultPrimaryKeyType]  Тип первичного ключа по умолчанию.
   * @param   {string[]} [options.requiredProperties]     Свойства, обязательные независимо от определения.
   * @returns {object}                                    JSON Schema объекта.
   */
  genSchemaFromProperties(propertiesDef, options = {}) {
    if (
      !propertiesDef ||
      typeof propertiesDef !== 'object' ||
      Array.isArray(propertiesDef)
    ) {
      throw new InvalidArgumentError(
        'Parameter "propertiesDef" must be an Object, but %v was given.',
        propertiesDef,
      );
    }
    if (
      options === null ||
      typeof options !== 'object' ||
      Array.isArray(options)
    ) {
      throw new InvalidArgumentError(
        'Parameter "options" must be an Object, but %v was given.',
        options,
      );
    }
    this._validateOptions(options);
    const opts = this._normalizeOptions({...this._options, ...options});
    const requiredProperties = Array.isArray(options.requiredProperties)
      ? options.requiredProperties
      : [];
    const schema = {
      type: 'object',
      properties: {},
    };
    const requiredFields = [];
    for (const [propName, propDef] of Object.entries(propertiesDef)) {
      if (opts.excludeProperties.includes(propName)) {
        continue;
      }
      schema.properties[propName] = this._mapPropertyToSchema(propDef, opts);
      const isRequired =
        requiredProperties.includes(propName) ||
        Boolean(propDef && typeof propDef === 'object' && propDef.required);
      if (isRequired && !requiredFields.includes(propName)) {
        requiredFields.push(propName);
      }
    }
    if (requiredFields.length > 0) {
      schema.required = requiredFields;
    }
    return schema;
  }
}

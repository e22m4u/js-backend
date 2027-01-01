import {Service} from '@e22m4u/js-service';
import {cloneDeep, InvalidArgumentError} from '@e22m4u/js-repository';

/**
 * Нормализовать список свойств модели (hidden/readOnly).
 *
 * @param {string} modelName
 * @param {string} optionName
 * @param {*} value
 * @returns {string[]}
 */
export function normalizePropertyList(modelName, optionName, value) {
  if (value === undefined) {
    return [];
  }
  if (!Array.isArray(value)) {
    throw new InvalidArgumentError(
      'Option %v of the model %v must be an Array, but %v was given.',
      optionName,
      modelName,
      value,
    );
  }
  const result = [];
  const seen = new Set();
  value.forEach((propertyName, index) => {
    if (!propertyName || typeof propertyName !== 'string') {
      throw new InvalidArgumentError(
        'Element %d of the option %v of the model %v must be ' +
          'a non-empty String, but %v was given.',
        index,
        optionName,
        modelName,
        propertyName,
      );
    }
    if (seen.has(propertyName)) {
      throw new InvalidArgumentError(
        'Option %v of the model %v has a duplicate property %v.',
        optionName,
        modelName,
        propertyName,
      );
    }
    seen.add(propertyName);
    result.push(propertyName);
  });
  return result;
}

/**
 * Реестр метаданных моделей: hidden/readOnly.
 */
export class ModelMetaRegistry extends Service {
  /**
   * Metadata by model name.
   *
   * @type {Map<string, {hidden: string[], readOnly: string[]}>}
   * @private
   */
  _meta = new Map();

  /**
   * Save metadata for a model.
   *
   * @param {string} modelName
   * @param {{hidden?: string[], readOnly?: string[]}} meta
   * @returns {this}
   */
  set(modelName, meta = {}) {
    this._meta.set(modelName, {
      hidden: cloneDeep(meta.hidden ?? []),
      readOnly: cloneDeep(meta.readOnly ?? []),
    });
    return this;
  }

  /**
   * Get metadata for a model.
   *
   * @param {string} modelName
   * @returns {{hidden: string[], readOnly: string[]}}
   */
  get(modelName) {
    const meta = this._meta.get(modelName);
    if (!meta) {
      return {hidden: [], readOnly: []};
    }
    return meta;
  }

  /**
   * Check metadata existence.
   *
   * @param {string} modelName
   * @returns {boolean}
   */
  has(modelName) {
    return this._meta.has(modelName);
  }
}

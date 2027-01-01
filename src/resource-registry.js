import {Service} from '@e22m4u/js-service';

/**
 * Реестр REST-ресурсов.
 */
export class ResourceRegistry extends Service {
  /**
   * Model resources by model name.
   *
   * @type {Map<string, object>}
   * @private
   */
  _modelResources = new Map();

  /**
   * Model-less resources.
   *
   * @type {object[]}
   * @private
   */
  _customResources = [];

  /**
   * Check whether a model resource is already defined.
   *
   * @param {string} modelName
   * @returns {boolean}
   */
  hasModelResource(modelName) {
    return this._modelResources.has(modelName);
  }

  /**
   * Add a model resource.
   *
   * @param {object} resourceDef
   * @returns {this}
   */
  addModelResource(resourceDef) {
    this._modelResources.set(resourceDef.model, resourceDef);
    return this;
  }

  /**
   * Add a model-less resource.
   *
   * @param {object} resourceDef
   * @returns {this}
   */
  addCustomResource(resourceDef) {
    this._customResources.push(resourceDef);
    return this;
  }

  /**
   * Get a model resource.
   *
   * @param {string} modelName
   * @returns {object|undefined}
   */
  getModelResource(modelName) {
    return this._modelResources.get(modelName);
  }

  /**
   * Get all model resources.
   *
   * @returns {object[]}
   */
  getModelResources() {
    return Array.from(this._modelResources.values());
  }

  /**
   * Get all model-less resources.
   *
   * @returns {object[]}
   */
  getCustomResources() {
    return this._customResources.slice();
  }
}

import {isPlainObject} from '../utils/is-plain-object.js';
import {ModelMetaRegistry} from '../model-meta-registry.js';

import {
  singularize,
  RelationType,
  ModelDefinitionUtils,
} from '@e22m4u/js-repository';

/**
 * Построить дерево ссылок на модель для связи.
 *
 * @param {object} relDef
 * @param {string} relationName
 * @param {object} value
 * @param {ModelMetaRegistry} metaRegistry
 * @returns {object|undefined}
 */
function createRelationRefTree(relDef, relationName, value, metaRegistry) {
  let targetModel = relDef.model;
  if (!targetModel && relDef.polymorphic) {
    const discriminator =
      relDef.discriminator ?? `${singularize(relationName)}Type`;
    targetModel = value[discriminator];
  }
  if (typeof targetModel !== 'string' || !metaRegistry.has(targetModel)) {
    return undefined;
  }
  if (
    relDef.type === RelationType.HAS_MANY ||
    relDef.type === RelationType.REFERENCES_MANY
  ) {
    return {type: 'array', items: {type: 'model', model: targetModel}};
  }
  if (
    relDef.type === RelationType.BELONGS_TO ||
    relDef.type === RelationType.HAS_ONE
  ) {
    return {type: 'model', model: targetModel};
  }
  return undefined;
}

/**
 * Обработать значение по дереву ссылок на модели.
 *
 * @param {*} value
 * @param {object} tree
 * @param {string} metaKey
 * @param {import('@e22m4u/js-trie-router').RequestContext} ctx
 * @returns {*}
 */
export function processModelRefTree(value, tree, metaKey, ctx) {
  if (tree.type === 'array') {
    if (!Array.isArray(value)) {
      return value;
    }
    return value.map(item =>
      processModelRefTree(item, tree.items, metaKey, ctx),
    );
  }
  if (tree.type === 'object') {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return value;
    }
    for (const [propName, childTree] of Object.entries(tree.properties)) {
      if (Object.prototype.hasOwnProperty.call(value, propName)) {
        value[propName] = processModelRefTree(
          value[propName],
          childTree,
          metaKey,
          ctx,
        );
      }
    }
    return value;
  }
  // tree.type === 'model'
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return value;
  }
  const metaRegistry = ctx.container.get(ModelMetaRegistry);
  const utils = ctx.container.get(ModelDefinitionUtils);
  const relationsDef = utils.getRelationsDefinitionInBaseModelHierarchy(
    tree.model,
  );
  const relationTrees = [];
  for (const [relName, relDef] of Object.entries(relationsDef)) {
    if (!Object.prototype.hasOwnProperty.call(value, relName)) {
      continue;
    }
    if (!isPlainObject(relDef)) {
      continue;
    }
    const relationTree = createRelationRefTree(
      relDef,
      relName,
      value,
      metaRegistry,
    );
    if (relationTree) {
      relationTrees.push([relName, relationTree]);
    }
  }
  const propertyNames = metaRegistry.get(tree.model)[metaKey];
  if (Array.isArray(propertyNames)) {
    propertyNames.forEach(propertyName => {
      delete value[propertyName];
    });
  }
  const propsDef = utils.getPropertiesDefinitionInBaseModelHierarchy(
    tree.model,
  );
  for (const [propName, propDef] of Object.entries(propsDef)) {
    if (!Object.prototype.hasOwnProperty.call(value, propName)) {
      continue;
    }
    if (!isPlainObject(propDef)) {
      continue;
    }
    if (propDef.model !== undefined) {
      value[propName] = processModelRefTree(
        value[propName],
        {type: 'model', model: propDef.model},
        metaKey,
        ctx,
      );
    } else if (propDef.itemModel !== undefined) {
      value[propName] = processModelRefTree(
        value[propName],
        {type: 'array', items: {type: 'model', model: propDef.itemModel}},
        metaKey,
        ctx,
      );
    }
  }
  for (const [relName, relationTree] of relationTrees) {
    if (!Object.prototype.hasOwnProperty.call(value, relName)) {
      continue;
    }
    value[relName] = processModelRefTree(
      value[relName],
      relationTree,
      metaKey,
      ctx,
    );
  }
  return value;
}

import {findOperation} from './find.js';
import {countOperation} from './count.js';
import {createOperation} from './create.js';
import {findByIdOperation} from './find-by-id.js';
import {patchByIdOperation} from './patch-by-id.js';
import {deleteByIdOperation} from './delete-by-id.js';
import {replaceByIdOperation} from './replace-by-id.js';

/**
 * Фабрики деклараций встроенных операций.
 *
 * Порядок ключей задает порядок публикации операций по умолчанию.
 *
 * @type {object}
 */
export const builtInOperations = {
  find: findOperation,
  findById: findByIdOperation,
  count: countOperation,
  create: createOperation,
  patchById: patchByIdOperation,
  replaceById: replaceByIdOperation,
  deleteById: deleteByIdOperation,
};

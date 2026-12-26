import {find} from './find.js';
import {create} from './create.js';
import {findById} from './find-by-id.js';
import {patchById} from './patch-by-id.js';
import {deleteById} from './delete-by-id.js';
import {replaceById} from './replace-by-id.js';

/**
 * Встроенные операции.
 */
export const operations = {
  find,
  findById,
  create,
  patchById,
  replaceById,
  deleteById,
};

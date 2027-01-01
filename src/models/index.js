import {whereClauseModel} from './where-clause.js';
import {filterClauseModel} from './filter-clause.js';

export {WHERE_CLAUSE_MODEL_NAME, whereClauseModel} from './where-clause.js';
export {FILTER_CLAUSE_MODEL_NAME, filterClauseModel} from './filter-clause.js';

/**
 * Встроенные data-only модели.
 *
 * @type {object[]}
 */
export const builtInModels = [filterClauseModel, whereClauseModel];

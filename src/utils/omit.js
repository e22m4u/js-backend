/**
 * Создать копию объекта без указанных ключей.
 *
 * @param {object} object
 * @param {string[]} keys
 * @returns {object}
 */
export function omit(object, keys) {
  const result = {};
  if (!object || typeof object !== 'object') {
    return result;
  }
  const excluded = new Set(keys);
  for (const [key, value] of Object.entries(object)) {
    if (!excluded.has(key)) {
      result[key] = value;
    }
  }
  return result;
}

/**
 * Проверить, что значение является plain-объектом.
 *
 * @param {*} value
 * @returns {boolean}
 */
export function isPlainObject(value) {
  return Boolean(
    value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    value !== null,
  );
}

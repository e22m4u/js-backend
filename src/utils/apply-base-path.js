/**
 * Нормализовать путь: убрать повторяющиеся слеши и завершающий слеш.
 *
 * @param {string} path
 * @returns {string}
 */
export function normalizePath(path) {
  if (!path) {
    return '/';
  }
  const normalized = path.replace(/\/+/g, '/');
  if (normalized.length > 1 && normalized.endsWith('/')) {
    return normalized.slice(0, -1);
  }
  return normalized.startsWith('/') ? normalized : `/${normalized}`;
}

/**
 * Соединить части пути.
 *
 * @param {...string} parts
 * @returns {string}
 */
export function joinPaths(...parts) {
  const joined = parts.filter(part => part != null && part !== '').join('/');
  return normalizePath(joined);
}

/**
 * Добавить basePath к пути.
 *
 * @param {string} basePath
 * @param {string} path
 * @returns {string}
 */
export function applyBasePath(basePath, path) {
  if (!basePath) {
    return normalizePath(path);
  }
  return joinPaths(basePath, path);
}

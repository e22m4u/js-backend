/**
 * Добавить локальные хуки в целевой список.
 *
 * @param {Function[]} target
 * @param {Function|Function[]|undefined} value
 */
function appendHooks(target, value) {
  if (value === undefined) {
    return;
  }
  target.push(...[value].flat());
}

/**
 * Собрать preHandler и postHandler маршрута.
 *
 * @param {object} options
 * @param {Function|undefined} options.removeReadOnly
 * @param {Function|undefined} options.stripHidden
 * @param {Array<Function|Function[]|undefined>} options.preHandlers
 * @param {Array<Function|Function[]|undefined>} options.postHandlers
 * @returns {{preHandler?: Function[], postHandler?: Function[]}}
 */
export function createRouteHooks(options) {
  const {
    removeReadOnly,
    stripHidden,
    preHandlers = [],
    postHandlers = [],
  } = options;
  const pre = [];
  if (removeReadOnly) {
    pre.push(removeReadOnly);
  }
  preHandlers.forEach(value => appendHooks(pre, value));
  const post = [];
  postHandlers.forEach(value => appendHooks(post, value));
  if (stripHidden) {
    post.push(stripHidden);
  }
  const hooks = {};
  if (pre.length > 0) {
    hooks.preHandler = pre;
  }
  if (post.length > 0) {
    hooks.postHandler = post;
  }
  return hooks;
}

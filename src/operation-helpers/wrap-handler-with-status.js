/**
 * Обернуть handler операции, чтобы выставить объявленный статус ответа.
 *
 * @param {Function} handler
 * @param {number|undefined} status
 * @returns {Function}
 */
export function wrapHandlerWithStatus(handler, status) {
  if (status === undefined) {
    return handler;
  }
  return async ctx => {
    const data = await handler(ctx);
    ctx.response.statusCode = status;
    if (status === 204 || data == null) {
      if (!ctx.response.writableEnded) {
        ctx.response.end();
      }
      return undefined;
    }
    return data;
  };
}

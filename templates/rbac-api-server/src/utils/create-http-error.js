/**
 * Create an HTTP error understood by the router error sender.
 *
 * @param {number} statusCode
 * @param {string} message
 * @returns {Error}
 */
export function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.name = 'HttpError';
  error.statusCode = statusCode;
  return error;
}

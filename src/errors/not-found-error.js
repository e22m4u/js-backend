/**
 * NotFoundError.
 */
export class NotFoundError extends Error {
  /**
   * Constructor.
   *
   * @param {string} [message]
   */
  constructor(message = 'Not Found') {
    super(message);
    this.name = 'NotFoundError';
    this.statusCode = 404;
  }
}
